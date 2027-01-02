using System;
using System.Collections.Generic;

// Flight study only: all vectors stay in the original launch-local ECI frame.
// No career bridge or synthetic changes to orbital elements.
internal enum G7BurnDirection {Prograde,Retrograde,RadialOut,RadialIn,Normal,AntiNormal,Tangent,AntiTangent}
internal enum G7ManeuverPhase {Coast,Align,Burn}
internal enum G7ManeuverGoal {Timed,RaiseApo,Circularize,Inclination}
internal readonly record struct G7ManeuverEvent(string Type,double Time,double Fuel,double PeriM,double ApoM,double InclinationDeg);
internal sealed class G7Maneuver
{
    internal static G7Maneuver? Pending;
    internal const double StepSize=.01,Floor=G7OrbitStudy.VacuumFloor,MaxBurn=120,MaxAlign=120;
    // Illustrative balanced reaction couples, no translational force. They
    // share the existing upper-stage propellant ledger; no additional mass
    // or unbudgeted propellant is introduced by this experimental subsystem.
    internal const double PairThrust=250,RcsIsp=220;
    internal readonly VehiclePackage Vehicle;
    internal readonly G7FlightModel Engine;
    internal readonly D3 Spin;
    internal readonly G7State Entry;
    internal readonly double EntryTime,EntryMass,EntryFuel;
    internal readonly bool Hood;
    internal readonly double PitchArm,RollArm;
    internal readonly List<G7ManeuverEvent> Events=new();
    internal G7State State;
    internal double Time,MainUsed,RcsUsed,PeakLedger,DeliveredDv,AlignSeconds,BurnSeconds,RequestedSeconds;
    internal double LastIgnitionAngle,PeakGimbal,PeakRcsTorque,LastThrust,LastRcsFlow,LastMainFlow;
    internal G7ManeuverPhase Phase=G7ManeuverPhase.Coast;
    internal G7ManeuverGoal Goal;
    internal G7BurnDirection Direction=G7BurnDirection.Prograde;
    internal D3? FixedAim;
    internal string Status="Orbital maneuver lab · coast";
    internal bool GoalMet;
    internal int Restarts,Completed;
    internal double TargetValue,TargetSign;
    internal G7OrbitCoast Coast;
    internal OrbitConic Conic=>G7OrbitStudy.Elements(State);
    internal G7Mass Mass=>Engine.Assembly.Mass(State.Fuel);
    internal double MassError=>EntryMass-Mass.M-MainUsed-RcsUsed;
    internal double FuelError=>EntryFuel-State.Fuel-MainUsed-RcsUsed;
    internal double DeltaV=>Vehicle.Stages[1].IspVac*AscentAir.G0*Math.Log(Mass.M/(Mass.M-State.Fuel));
    internal double Inclination=>G7OrbitStudy.Inclination(Conic,Spin);
    internal bool Busy=>Phase!=G7ManeuverPhase.Coast;
    internal double NoseError=>Angle(State.Q.Rotate(G7FlightModel.Up),Aim(State))/G7FlightModel.Deg;
    internal static bool Safe(OrbitConic c)=>c.Valid&&c.Bound&&c.Peri>=AscentAir.Radius+Floor;
    internal static double Angle(D3 a,D3 b)=>Math.Atan2(a.Cross(b).Len,a.Dot(b));
    internal G7Maneuver(G7OrbitStudy source):this(source.Active.Vehicle,source.State,source.Time,source.Spin,source.Flight.Hood){
        VehiclePackage.Check(source.Success&&source.Coast!=null,"G7d requires live G7c coast");
    }
    // Internal for independent numerical tests, never exposed as a
    // fabricated trajectory in the player-facing maneuver screen.
    internal G7Maneuver(VehiclePackage vehicle,G7State state,double time,D3 spin,bool hood){
        Vehicle=vehicle;Entry=State=state;EntryTime=Time=time;Spin=spin;Hood=hood;EntryFuel=state.Fuel;
        Engine=new(vehicle,stage:1,initial:state,initialTime:time);
        Engine.Assembly.Hood=hood;Engine.OrbitalAim=Aim;
        VehiclePackage.Check(Safe(Conic)&&state.Fuel>=0&&Math.Abs(state.Q.Norm-1)<1e-8,"G7d invalid maneuver handoff");
        EntryMass=Mass.M;
        PitchArm=Math.Max(.5,(VehiclePackage.N(vehicle.Body,"top")-vehicle.Split)*.35);RollArm=Math.Max(.1,vehicle.Stages[1].Diameter/2);
        Coast=new(state,time,Mass,Spin,false);
        Record("Maneuver handoff");
    }
    internal D3 Aim(G7State s){
        if(FixedAim is D3 fixedAim)return fixedAim;
        var radial=s.P.Unit;var normal=s.P.Cross(s.V).Unit;var tangent=normal.Cross(radial).Unit;
        return Direction switch{
            G7BurnDirection.Prograde=>s.V.Unit,G7BurnDirection.Retrograde=>s.V.Unit*(-1),
            G7BurnDirection.RadialOut=>radial,G7BurnDirection.RadialIn=>radial*(-1),
            G7BurnDirection.Normal=>normal,G7BurnDirection.AntiNormal=>normal*(-1),
            G7BurnDirection.Tangent=>tangent,_=>tangent*(-1)};
    }
    void Record(string kind){var c=Conic;Events.Add(new(kind,Time,State.Fuel,c.Peri-AscentAir.Radius,c.Apo-AscentAir.Radius,Inclination));}
    bool Reject(string reason){Status=reason;return false;}
    bool Start(G7BurnDirection dir,double maxSeconds,G7ManeuverGoal goal,double target=0,double sign=0,D3? fixedAim=null){
        if(Busy)return Reject("Maneuver already active");
        if(!double.IsFinite(maxSeconds)||maxSeconds<=0||maxSeconds>MaxBurn)return Reject("Burn duration must be 0–120 s");
        if(!Safe(Conic)||State.Fuel<=1e-5)return Reject("No safe orbit or propellant");
        Direction=dir;FixedAim=fixedAim;Goal=goal;TargetValue=target;TargetSign=sign;
        RequestedSeconds=maxSeconds;BurnSeconds=AlignSeconds=0;GoalMet=false;Phase=G7ManeuverPhase.Align;Status="Aligning with balanced reaction couples";
        Record("Command "+goal+" "+(fixedAim.HasValue?"Inertial vector":dir.ToString()));return true;
    }
    internal bool Timed(G7BurnDirection dir,double seconds)=>Start(dir,seconds,G7ManeuverGoal.Timed);
    // G7f only: a fixed inertial aim vector, not an applied velocity impulse.
    // All attitude, nozzle, mass and safety dynamics use the same Step().
    internal bool TimedVector(D3 vector,double seconds){
        if(!double.IsFinite(vector.Len)||vector.Len<1e-9||seconds<StepSize)return Reject("Invalid finite vector burn");
        return Start(G7BurnDirection.Prograde,seconds,G7ManeuverGoal.Timed,fixedAim:vector.Unit);
    }
    internal bool NearApsis(bool apo){
        var c=Conic;return c.Bound&&Math.Abs(c.RadialSpeed)<15&&Math.Abs(State.P.Len-(apo?c.Apo:c.Peri))<1500;
    }
    internal bool RaiseApo(double meters){
        if(Busy)return Reject("Maneuver already active");
        if(!double.IsFinite(meters)||meters<1000||meters>300000)return Reject("Raise apoapsis by 1–300 km");
        if(!NearApsis(false))return Reject("Coast to periapsis before raising apoapsis");
        return Start(G7BurnDirection.Tangent,MaxBurn,G7ManeuverGoal.RaiseApo,Conic.Apo+meters);
    }
    internal bool Circularize(){
        if(Busy)return Reject("Maneuver already active");
        var c=Conic;
        if(c.Ecc<.0001)return Reject("Orbit already near-circular");
        if(!NearApsis(true)&&!NearApsis(false))return Reject("Coast to an apsis before circularization");
        double residual=Math.Sqrt(AscentAir.Mu/State.P.Len)-c.TangentialSpeed;
        if(Math.Abs(residual)<.03)return Reject("Tangential speed already circular");
        return Start(residual>0?G7BurnDirection.Tangent:G7BurnDirection.AntiTangent,MaxBurn,G7ManeuverGoal.Circularize,0,Math.Sign(residual));
    }
    internal double NodeTime(bool ascending){
        var c=Conic;var pole=Spin.Unit;
        var a=pole.Cross(c.Normal);
        if(!c.Bound||a.Len<1e-7)return double.PositiveInfinity;
        var v=a.Unit*(ascending?1:-1);double f=Math.Atan2(v.Dot(c.SideAxis),v.Dot(c.PeriAxis));
        double e=Math.Atan2(Math.Sqrt(1-c.Ecc*c.Ecc)*Math.Sin(f),c.Ecc+Math.Cos(f));
        double m=OrbitConic.Mod(e-c.Ecc*Math.Sin(e));
        double delta=OrbitConic.Mod(m-c.Mean);
        if(delta>OrbitConic.Tau-1e-8||delta<1e-8)return 0;
        return delta/c.MeanRate;
    }
    internal bool ChangeInclination(double degrees){
        if(Busy)return Reject("Maneuver already active");
        if(!double.IsFinite(degrees)||Math.Abs(degrees)<.1||Math.Abs(degrees)>5)return Reject("Inclination change must be 0.1–5°");
        double current=Inclination,target=current+degrees;
        if(target<.1||target>179.9)return Reject("Inclination target outside supported range");
        var radial=State.P.Unit;var tangent=Conic.Normal.Cross(radial);
        if(Math.Abs(radial.Dot(Spin.Unit))>Math.Sin(1*G7FlightModel.Deg))return Reject("Coast to an equatorial node first");
        bool ascending=tangent.Dot(Spin.Unit)>0;
        var dir=(degrees>0)==ascending?G7BurnDirection.Normal:G7BurnDirection.AntiNormal;
        return Start(dir,MaxBurn,G7ManeuverGoal.Inclination,target,Math.Sign(degrees));
    }
    internal bool CoastFor(double dt){
        if(Busy||!double.IsFinite(dt)||dt<=0||dt>172800)return Reject("Coast unavailable while maneuvering");
        double left=dt;
        while(left>1e-9){double h=Math.Min(600,left);Coast.Advance(h);left-=h;}
        State=Coast.State;Time=Coast.Time;Status="Coasting · engines off";return true;
    }
    internal bool CoastToApsis(bool apo){
        if(Busy)return Reject("Complete maneuver before coasting");
        var c=Conic;if(c.Ecc<1e-8)return Reject("Apsides undefined for circular orbit");
        if(NearApsis(apo))return Reject("Already near "+(apo?"apoapsis":"periapsis"));
        return CoastFor(apo?c.ToApo:c.ToPeri);
    }
    internal bool CoastToNode(bool asc){
        if(Busy)return Reject("Complete maneuver before coasting");
        double d=NodeTime(asc);if(!double.IsFinite(d)||d<1e-5)return Reject("Node undefined or already at requested node");
        return CoastFor(d);
    }
    void Finish(string status,bool success){
        Phase=G7ManeuverPhase.Coast;Engine.EngineOn=false;LastThrust=LastMainFlow=LastRcsFlow=0;
        Status=status;GoalMet=success;if(success)Completed++;
        Coast=new(State,Time,Mass,Spin,false);Record(status);
    }
    internal bool Abort(){if(!Busy)return false;Finish("Maneuver aborted · measured state retained",false);return true;}
    bool GoalReached(){
        var c=Conic;
        return Goal switch{
            G7ManeuverGoal.RaiseApo=>c.Apo>=TargetValue,
            G7ManeuverGoal.Circularize=>TargetSign*(Math.Sqrt(AscentAir.Mu/State.P.Len)-c.TangentialSpeed)<=0||c.Ecc<.00008,
            G7ManeuverGoal.Inclination=>TargetSign*(Inclination-TargetValue)>=0,
            _=>BurnSeconds>=RequestedSeconds-1e-8
        };
    }
    internal readonly record struct Rate(G7Rate K,double Main,double Rcs,double Thrust,double Gimbal,D3 RcsTorque);
    // Actual per-nozzle force and torque from G7FlightModel.Evaluate, plus
    // explicitly limited balanced RCS couples. RCS torque cap per axis is
    // 2 F l; propellant flow follows the two physical jet forces.
    internal Rate Rates(G7State s,bool fire){
        var m=Engine.Assembly.Mass(s.Fuel);
        var nose=s.Q.Rotate(G7FlightModel.Up);var aim=Aim(s);
        var target=G7Q.FromTo(nose,aim)*s.Q;var e=s.Q.Conj*target;if(e.W<0)e=e*(-1);
        var residual=e.Vec*1.4-s.W*1.9;
        var want=m.I.Mul(residual)+s.W.Cross(m.I.Mul(s.W));
        // Preserve the current roll reference when asking the TVC allocator
        // to track a burn direction. During burns RCS only damps roll.
        var roll=G7Q.FromTo(G7FlightModel.Up,nose).Conj*s.Q;
        Engine.RollCommand=Math.Atan2(roll.Y,roll.W)*2;
        Engine.EngineOn=fire;Engine.Time=Time;
        var physical=Engine.Evaluate(s,true);
        double Cap(double torque,double arm)=>Math.Clamp(torque,-2*PairThrust*arm,2*PairThrust*arm);
        var extra=fire?new D3(0,Cap(want.Y-physical.telemetry.Torque.Y,RollArm),0):
            new D3(Cap(want.X,PitchArm),Cap(want.Y,RollArm),Cap(want.Z,PitchArm));
        double rcs=(Math.Abs(extra.X)/PitchArm+Math.Abs(extra.Y)/RollArm+Math.Abs(extra.Z)/PitchArm)/(RcsIsp*AscentAir.G0);
        var k=physical.rate with{W=G7FlightModel.AngularAcceleration(m.I,s.W,physical.telemetry.Torque+extra),Flow=physical.rate.Flow+rcs};
        return new(k,physical.rate.Flow,rcs,physical.telemetry.Thrust,physical.telemetry.Gimbal,extra);
    }
    internal void Step(double dt){
        if(!Busy||!double.IsFinite(dt)||dt<=0)return;
        dt=Math.Min(dt,StepSize);
        bool fire=Phase==G7ManeuverPhase.Burn;
        if(!fire&&NoseError<.5&&State.W.Len<.018){
            if(State.Fuel<1e-5){Finish("Fuel exhausted before ignition",false);return;}
            LastIgnitionAngle=NoseError;Phase=G7ManeuverPhase.Burn;Restarts++;Record("Main engine restart");Status="Main engine firing";fire=true;
        }
        double remain=fire?RequestedSeconds-BurnSeconds:MaxAlign-AlignSeconds;
        if(remain<1e-9){Finish(fire?"Burn time limit":"Attitude alignment timeout",false);return;}
        double h=Math.Min(dt,remain);
        var a=Rates(State,fire);
        if(a.K.Flow>0)h=Math.Min(h,State.Fuel/a.K.Flow);
        if(h<1e-9){Finish("Propellant exhausted",false);return;}
        var mid=G7FlightModel.Advance(State,a.K,h/2);var b=Rates(mid,fire);
        if(b.K.Flow*h>State.Fuel){h=State.Fuel/b.K.Flow;mid=G7FlightModel.Advance(State,a.K,h/2);b=Rates(mid,fire);}
        var next=G7FlightModel.Advance(State,b.K,h) with {Fuel=Math.Max(0,State.Fuel-b.K.Flow*h)};
        // Refuse an unsafe candidate before committing the state; never
        // propagate below the model's hard vacuum floor or onto escape paths.
        if(!double.IsFinite(next.P.Len+next.V.Len+next.W.Len+next.Q.Norm+next.Fuel)||!Safe(G7OrbitStudy.Elements(next))){
            Finish("Safety cutoff · next step would leave safe bound orbit",false);return;
        }
        if(fire){BurnSeconds+=h;DeliveredDv+=b.Thrust/Engine.Assembly.Mass(mid.Fuel).M*h;}
        else AlignSeconds+=h;
        double used=State.Fuel-next.Fuel,flowUsed=b.K.Flow*h,share=flowUsed>0?used/flowUsed:0;
        MainUsed+=b.Main*h*share;RcsUsed+=b.Rcs*h*share;State=next;Time+=h;
        LastThrust=b.Thrust;LastMainFlow=b.Main;LastRcsFlow=b.Rcs;PeakGimbal=Math.Max(PeakGimbal,b.Gimbal);PeakRcsTorque=Math.Max(PeakRcsTorque,b.RcsTorque.Len);
        PeakLedger=Math.Max(PeakLedger,Math.Max(Math.Abs(MassError),Math.Abs(FuelError)));
        if(fire&&GoalReached()){
            bool met=Goal!=G7ManeuverGoal.Circularize||Conic.Ecc<=.0003;
            Finish(!met?"Circular-speed cutoff · residual radial error":Goal==G7ManeuverGoal.Timed?"Timed burn complete":"Maneuver target reached",met);
        }
        else if(State.Fuel<1e-7)Finish("Propellant exhausted",false);
        else if(fire&&BurnSeconds>=RequestedSeconds-1e-8)Finish("Burn time limit · target unmet",false);
        else if(!fire&&AlignSeconds>=MaxAlign-1e-8)Finish("Attitude alignment timeout",false);
    }
}
