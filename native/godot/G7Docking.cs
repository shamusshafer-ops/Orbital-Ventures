using System;
using System.Linq;

// Optional training hardware on the actual upper stage; no career changes.
internal enum G7DockMode {Hold,Approach,Manual,Retreat,Captured,Rejected,Boundary}
internal readonly record struct G7DockRead(D3 Center,D3 Drift,D3 Port,D3 PortVelocity,D3 Nose,double Gap,double Offset,double Closing,double Tilt,double Roll,double AngularError);
internal readonly record struct G7DockRate(G7Rate Rate,D3 Force,D3 Torque,double TranslationFlow,double AttitudeFlow);
internal readonly record struct G7Contact(G7DockRead Before,OrbitState TargetBefore,OrbitState TargetAfter,G7State CraftBefore,G7State CraftAfter,D3 Impulse,D3 TargetOmegaAfter,double LinearError,double AngularError,double RelativeAfter,double NormalBefore,double NormalAfter,bool Captured,string Verdict);
internal sealed class G7Docking
{
    internal const double StepSize=.05,Jet=250,Isp=220,TargetNose=4.62,TargetMass=18000,CoreRadius=2.5;
    internal const double MaxRange=3500,CaptureOffset=.25,CaptureTilt=5,CaptureRoll=5,CaptureSpeed=.25,CaptureSlip=.08;
    internal readonly G7Maneuver Flight;
    internal readonly G7Target Target;
    internal readonly G7State Entry;
    internal readonly double EntryTime,EntryRcs,PortY,BodyRadius;
    internal G7DockMode Mode=G7DockMode.Hold;
    internal string Status="Stationkeeping available · training RCS";
    internal double GoalGap,TranslationUsed,AttitudeUsed,PeakForce,PeakTorque,PeakLedger;
    internal D3 HoldPoint,LastForce,LastTorque;
    internal bool HoldAcquired,Armed;
    internal G7Contact? Contact;
    internal bool Terminal=>Mode is G7DockMode.Captured or G7DockMode.Rejected or G7DockMode.Boundary;
    internal G7State State=>Flight.State;
    internal double Time=>Flight.Time;
    internal G7Mass Mass=>Flight.Mass;
    internal bool CanReturn=>!Terminal&&Read().Center.Len>=G7Target.KeepOut+10;
    internal static bool CanEnter(G7Maneuver m,G7Target target){
        if(m.Busy||m.State.Fuel<1||!G7Maneuver.Safe(m.Conic))return false;
        var r=target.Relative(m.State,m.Time);
        return r.Range>=G7Target.KeepOut+10&&r.Range<=3000&&r.RtnP.Y<-500&&r.RtnV.Len<=.3;
    }
    internal G7Docking(G7Maneuver m,G7Target target,bool fixture=false){
        VehiclePackage.Check(fixture||CanEnter(m,target),"G7g requires actual trailing velocity-matched rendezvous");
        Flight=m;Target=target;Entry=m.State;EntryTime=m.Time;EntryRcs=m.RcsUsed;
        var parts=m.Vehicle.Parts.Where(p=>p.Stage==1&&(m.Hood||p.Half<0)).ToArray();
        // An assumed massless training adapter above the actual visible nose.
        PortY=parts.Max(p=>(double)(p.Anchor.Y+p.Mesh.GetAabb().End.Y))+.30;
        BodyRadius=parts.Max(p=>{var a=p.Mesh.GetAabb();var lo=p.Anchor+a.Position;var hi=p.Anchor+a.End;return Math.Sqrt(Math.Pow(Math.Max(Math.Abs(lo.X),Math.Abs(hi.X)),2)+Math.Pow(Math.Max(Math.Abs(lo.Z),Math.Abs(hi.Z)),2));});
        HoldPoint=Read().Port;GoalGap=-HoldPoint.Y;m.FixedAim=null;m.Engine.EngineOn=false;
    }
    static D3 Gravity(D3 p)=>p*(-AscentAir.Mu/Math.Pow(p.Len,3));
    static D3 Limit(D3 x,double cap)=>x.Len>cap?x.Unit*cap:x;
    static double Clamp(double x,double cap)=>Math.Clamp(x,-cap,cap);
    internal D3 PortArm(G7State s)=>new D3(0,PortY,0)-Flight.Engine.Assembly.Mass(s.Fuel).Com;
    internal static G7Q Desired(Rtn f){
        var q=G7Q.FromTo(G7FlightModel.Up,f.T);var x=q.Rotate(G7FlightModel.East);
        return G7Q.Axis(f.T,Math.Atan2(f.T.Dot(x.Cross(f.R)),x.Dot(f.R)))*q;
    }
    internal G7DockRead Read()=>Read(State,Time);
    internal G7DockRead Read(G7State s,double t){
        var a=new OrbitState(s.P,s.V,s.Fuel);var b=Target.At(t);var f=Rtn.At(b);var (p,v)=f.Relative(a,b);
        var bodyArm=PortArm(s);var arm=s.Q.Rotate(bodyArm);var nose=s.Q.Rotate(G7FlightModel.Up);
        var tp=f.T*(-TargetNose);var d=s.P+arm-(b.P+tp);
        // Actual point velocity including body angular velocity and rotating
        // target frame. Instantaneous rigid-body approximation to moving CG.
        var pv=f.ToLocal(s.V+s.Q.Rotate(s.W.Cross(bodyArm))-b.V-f.Rotation(tp)-f.Rotation(d));var rp=f.ToLocal(d);
        var tilt=G7Maneuver.Angle(nose,f.T)/G7FlightModel.Deg;
        var x=s.Q.Rotate(G7FlightModel.East);var xProj=(x-f.T*x.Dot(f.T)).Unit;
        double roll=xProj.Len<.5?180:Math.Abs(Math.Atan2(f.T.Dot(xProj.Cross(f.R)),xProj.Dot(f.R))/G7FlightModel.Deg);
        return new(p,v,rp,pv,nose,-rp.Y,Math.Sqrt(rp.X*rp.X+rp.Z*rp.Z),pv.Y,tilt,roll,(s.Q.Rotate(s.W)-f.N*f.Rate).Len);
    }
    internal bool HoldHere(){
        if(Terminal)return false;var r=Read();HoldPoint=r.Port;GoalGap=r.Gap;Mode=G7DockMode.Hold;HoldAcquired=false;Armed=false;Status="Stationkeeping · hold actual relative location";return true;
    }
    internal bool CanApproach(double gap){
        if(Terminal||gap is not (100 or 20))return false;var r=Read();
        return r.Gap>=gap+.3&&r.Gap<=MaxRange&&r.Center.Len<=MaxRange&&(gap==100||r.Gap<=110&&r.Offset<=3&&r.PortVelocity.Len<=.4&&r.Tilt<=8&&r.Roll<=8);
    }
    internal bool Approach(double gap){
        if(!CanApproach(gap))return false;
        GoalGap=gap;HoldPoint=new(0,-gap,0);Mode=G7DockMode.Approach;HoldAcquired=false;Armed=false;Status=$"Approach to {gap:0} m hold";return true;
    }
    internal bool CanDock(){if(Terminal)return false;var r=Read();return r.Gap>=10&&r.Gap<=22&&r.Offset<=.5&&r.Tilt<=CaptureTilt&&r.Roll<=CaptureRoll&&r.PortVelocity.Len<=.2&&r.AngularError<=.025;}
    internal bool Dock(){
        if(!CanDock())return false;
        GoalGap=-.4;HoldPoint=new(0,.4,0);Mode=G7DockMode.Approach;HoldAcquired=false;Armed=true;Status="Dock assist · capture armed";return true;
    }
    internal bool Retreat(){
        if(Terminal)return false;var r=Read();GoalGap=Math.Min(3200,Math.Max(620,r.Gap+30));HoldPoint=new(0,-GoalGap,0);
        Mode=G7DockMode.Retreat;HoldAcquired=false;Armed=false;Status="Abort · retreat to safe stand-off";return true;
    }
    internal bool Manual(){if(Terminal)return false;Mode=G7DockMode.Manual;Armed=false;HoldAcquired=false;Status="Manual RCS · attitude tracking";return true;}
    internal bool ArmManual(){if(Mode!=G7DockMode.Manual||!CanDock())return false;Armed=true;Status="Manual RCS · capture armed";return true;}
    // Independent opposed body-axis 250 N pairs, idealized resultant through
    // current CG, plus distinct balanced attitude couples; all jets use fuel.
    internal G7DockRate Rate(G7State s,double t,D3 manual=default){
        var m=Flight.Engine.Assembly.Mass(s.Fuel);var b=Target.At(t);var f=Rtn.At(b);var r=Read(s,t);
        var des=Desired(f);var e=s.Q.Conj*des;if(e.W<0)e=e*(-1);
        var wRef=s.Q.Conj.Rotate(f.N*f.Rate);
        var want=m.I.Mul(e.Vec*1.6+(wRef-s.W)*1.9)+s.W.Cross(m.I.Mul(s.W));
        var torque=new D3(Clamp(want.X,2*Jet*Flight.PitchArm),Clamp(want.Y,2*Jet*Flight.RollArm),Clamp(want.Z,2*Jet*Flight.PitchArm));
        D3 forceWorld;
        if(Mode==G7DockMode.Manual)forceWorld=f.ToWorld(Limit(manual,1))*(2*Jet);
        else{
            var err=HoldPoint-r.Port;
            double max=r.Gap>120?4:r.Gap>35?1:r.Gap>6?.45:.13;
            if(Mode==G7DockMode.Retreat)max=r.Gap<35?.5:r.Gap<120?1.5:4;
            if(Mode==G7DockMode.Hold)max=Math.Min(max,1.2);
            double along=Clamp(err.Y*.12,max);
            if(err.Y!=0)along=Math.Sign(along)*Math.Min(Math.Abs(along),Math.Sqrt(2*.07*Math.Abs(err.Y)));
            if(along>0&&r.Gap<35&&(r.Offset>Math.Max(.20,r.Gap*.035)||r.Tilt>3||r.Roll>3))along=0;
            if(along>0&&r.Gap<6&&(r.Offset>.15||r.Tilt>2||r.Roll>2||r.AngularError>.02))along=0;
            var desired=new D3(Clamp(err.X*.12,Math.Min(max,1.7)),along,Clamp(err.Z*.12,Math.Min(max,1.7)));
            var aLocal=Limit((desired-r.PortVelocity)*.85,.35);
            var rWorld=f.ToWorld(r.Center);var vRot=f.ToWorld(r.Drift);var omega=f.N*f.Rate;
            var omegaDot=omega*(-2*b.P.Dot(b.V)/b.P.Dot(b.P));
            var ff=Gravity(b.P)-Gravity(s.P)+omega.Cross(vRot)*2+omegaDot.Cross(rWorld)+omega.Cross(omega.Cross(rWorld));
            forceWorld=(f.ToWorld(aLocal)+ff)*m.M;
        }
        var demand=s.Q.Conj.Rotate(forceWorld);
        var body=new D3(Clamp(demand.X,2*Jet),Clamp(demand.Y,2*Jet),Clamp(demand.Z,2*Jet));
        double tf=(Math.Abs(body.X)+Math.Abs(body.Y)+Math.Abs(body.Z))/(Isp*AscentAir.G0);
        double af=(Math.Abs(torque.X)/Flight.PitchArm+Math.Abs(torque.Y)/Flight.RollArm+Math.Abs(torque.Z)/Flight.PitchArm)/(Isp*AscentAir.G0);
        if(s.Fuel<=0){body=torque=default;tf=af=0;}
        return new(new(s.V,Gravity(s.P)+s.Q.Rotate(body)/m.M,G7FlightModel.QRate(s.Q,s.W),G7FlightModel.AngularAcceleration(m.I,s.W,torque),tf+af),body,torque,tf,af);
    }
    (G7State state,G7DockRate rate) Evolve(G7State s,double t,double h,D3 manual){
        var a=Rate(s,t,manual);var mid=G7FlightModel.Advance(s,a.Rate,h/2);mid=mid with{Fuel=Math.Max(0,mid.Fuel)};
        var b=Rate(mid,t+h/2,manual);
        if(b.Rate.Flow*h>s.Fuel&&b.Rate.Flow>0){
            double scale=s.Fuel/(b.Rate.Flow*h);var m=Flight.Engine.Assembly.Mass(mid.Fuel);var force=b.Force*scale;var torque=b.Torque*scale;
            b=new(new(mid.V,Gravity(mid.P)+mid.Q.Rotate(force)/m.M,G7FlightModel.QRate(mid.Q,mid.W),G7FlightModel.AngularAcceleration(m.I,mid.W,torque),b.Rate.Flow*scale),force,torque,b.TranslationFlow*scale,b.AttitudeFlow*scale);
        }
        return (G7FlightModel.Advance(s,b.Rate,h) with{Fuel=Math.Max(0,s.Fuel-b.Rate.Flow*h)},b);
    }
    void Commit(G7State s,double t,G7DockRate rate,double h){
        double used=State.Fuel-s.Fuel;double share=rate.Rate.Flow*h>0?used/(rate.Rate.Flow*h):0;
        TranslationUsed+=rate.TranslationFlow*h*share;AttitudeUsed+=rate.AttitudeFlow*h*share;
        Flight.RcsUsed+=used;Flight.State=s;Flight.Time=t;Flight.LastRcsFlow=rate.Rate.Flow;
        LastForce=rate.Force;LastTorque=rate.Torque;PeakForce=Math.Max(PeakForce,LastForce.Len);PeakTorque=Math.Max(PeakTorque,LastTorque.Len);
        PeakLedger=Math.Max(PeakLedger,Math.Max(Math.Abs(Flight.MassError),Math.Abs(Flight.FuelError)));Flight.PeakLedger=Math.Max(Flight.PeakLedger,PeakLedger);
    }
    bool CoreOverlap(G7State s,double t){
        var b=Target.At(t);var com=Flight.Engine.Assembly.Mass(s.Fuel).Com;
        var a=s.P+s.Q.Rotate(new D3(0,Flight.Vehicle.Split,0)-com);
        var z=s.P+s.Q.Rotate(new D3(0,PortY-.30,0)-com);
        var d=z-a;var u=Math.Clamp((b.P-a).Dot(d)/d.Dot(d),0,1);
        // Core clearance proxy; not a collision mesh. The outer port
        // protrudes from the sphere and permits aligned mating.
        return (a+d*u-b.P).Len<CoreRadius+Math.Min(BodyRadius,TargetNose-CoreRadius-.10);
    }
    internal static string Gate(G7DockRead r,bool armed){
        double slip=Math.Sqrt(r.PortVelocity.X*r.PortVelocity.X+r.PortVelocity.Z*r.PortVelocity.Z);
        if(!armed)return "Capture inhibited";
        if(r.Offset>CaptureOffset)return "Lateral offset";
        if(r.Tilt>CaptureTilt)return "Port tilt";
        if(r.Roll>CaptureRoll)return "Roll error";
        if(r.AngularError>.02)return "Angular speed";
        if(r.Closing<.02||r.Closing>CaptureSpeed)return "Closing speed";
        if(slip>CaptureSlip)return "Lateral speed";
        return "Soft capture";
    }
    internal void Step(double dt=StepSize,D3 manual=default){
        if(Terminal||!double.IsFinite(dt)||dt<=0)return;
        double h=Math.Min(dt,StepSize);var s=State;double t=Time;var before=Read();var x=Evolve(s,t,h,manual);var after=Read(x.state,t+h);
        bool crossing=before.Gap>0&&after.Gap<=0;
        if(crossing){
            double lo=0,hi=h;
            for(int i=0;i<30;i++){double mid=(lo+hi)/2;var y=Evolve(s,t,mid,manual);if(Read(y.state,t+mid).Gap>0)lo=mid;else hi=mid;}
            h=hi;x=Evolve(s,t,h,manual);after=Read(x.state,t+h);
        }
        if(!double.IsFinite(x.state.P.Len+x.state.V.Len+x.state.Q.Norm+x.state.W.Len+x.state.Fuel)||!G7Maneuver.Safe(G7OrbitStudy.Elements(x.state))){Mode=G7DockMode.Boundary;Status="Vacuum orbit safety limit";Armed=false;Sync();return;}
        Commit(x.state,t+h,x.rate,h);
        if(crossing){
            if(after.Offset>CoreRadius+BodyRadius){Mode=G7DockMode.Boundary;Status="Docking corridor violated · no contact model";Armed=false;Sync();return;}
            Contact=Impact(after,Gate(after,Armed));Mode=Contact.Value.Captured?G7DockMode.Captured:G7DockMode.Rejected;Status=Contact.Value.Verdict;Armed=false;Sync();return;
        }
        if(CoreOverlap(State,Time)){Mode=G7DockMode.Boundary;Armed=false;Status="Target core clearance violated";Sync();return;}
        if(after.Center.Len>MaxRange||State.Fuel<1e-7){Mode=G7DockMode.Boundary;Armed=false;Status=State.Fuel<1e-7?"RCS propellant exhausted":"Training range exceeded";Sync();return;}
        if((Mode is G7DockMode.Approach or G7DockMode.Retreat)&&!Armed&&(after.Port-HoldPoint).Len<.20&&after.PortVelocity.Len<.035&&after.Tilt<2&&after.Roll<2){
            Mode=G7DockMode.Hold;HoldAcquired=true;Status=$"{GoalGap:0} m hold acquired";
        }
    }
    G7Contact Impact(G7DockRead read,string verdict){
        var s=State;var b=Target.At(Time);var f=Rtn.At(b);var m=Mass;var omega=f.N*f.Rate;
        var cp=s.P+s.Q.Rotate(PortArm(s));var tp=b.P-f.T*TargetNose;
        // Single common impulse point for the compliant training ring.
        // Equal/opposite impulses conserve momentum; no position snap.
        var point=(cp+tp)*.5;var ac=point-s.P;var bt=point-b.P;
        D3 Ic(D3 w)=>s.Q.Rotate(m.I.Solve(s.Q.Conj.Rotate(w)));
        double it=TargetMass*(8d*8/12+CoreRadius*CoreRadius/4),ir=TargetMass*CoreRadius*CoreRadius/2;
        D3 It(D3 w){var v=f.ToLocal(w);return f.ToWorld(new(v.X/it,v.Y/ir,v.Z/it));}
        var cw=s.Q.Rotate(s.W);var rel=s.V+cw.Cross(ac)-b.V-omega.Cross(bt);var n=f.T*(-1);
        D3 K(D3 j)=>j*(1/m.M+1/TargetMass)+Ic(ac.Cross(j)).Cross(ac)+It(bt.Cross(j)).Cross(bt);
        bool captured=verdict=="Soft capture";D3 impulse;
        if(captured){var a=K(new(1,0,0));var y=K(new(0,1,0));var z=K(new(0,0,1));var rhs=rel*(-1);double det=a.Dot(y.Cross(z));impulse=new D3(rhs.Dot(y.Cross(z)),a.Dot(rhs.Cross(z)),a.Dot(y.Cross(rhs)))/det;}
        else{double closing=rel.Dot(n);impulse=closing<0?n*(-1.25*closing/n.Dot(K(n))):default;}
        var ca=s with{V=s.V+impulse/m.M,W=s.W+s.Q.Conj.Rotate(Ic(ac.Cross(impulse)))};
        var ta=b with{V=b.V-impulse/TargetMass};var tw=omega-It(bt.Cross(impulse));
        double linear=((ca.V-s.V)*m.M+(ta.V-b.V)*TargetMass).Len;
        var dw=f.ToLocal(tw-omega);
        var dh=(s.P-point).Cross((ca.V-s.V)*m.M)+s.Q.Rotate(m.I.Mul(ca.W-s.W))+(b.P-point).Cross((ta.V-b.V)*TargetMass)+f.ToWorld(new(dw.X*it,dw.Y*ir,dw.Z*it));
        var residual=ca.V+ca.Q.Rotate(ca.W).Cross(ac)-ta.V-tw.Cross(bt);
        Flight.State=ca;
        return new(read,b,ta,s,ca,impulse,tw,linear,dh.Len,residual.Len,rel.Dot(n),residual.Dot(n),captured,captured?"Soft capture · contact impulse applied":"Contact rejected · "+verdict+" · rebound impulse");
    }
    internal void Sync(){
        Flight.Engine.EngineOn=false;Flight.LastRcsFlow=0;Flight.LastThrust=0;
        // Terminal contact retains both states; no combined orbit propagation.
        if(G7Maneuver.Safe(Flight.Conic))Flight.Coast=new G7OrbitCoast(State,Time,Mass,Flight.Spin,false);
        Flight.Status=Status;Flight.Events.Add(new("G7g "+Status,Time,State.Fuel,Flight.Conic.Peri-AscentAir.Radius,Flight.Conic.Apo-AscentAir.Radius,Flight.Inclination));
        LastForce=LastTorque=default;
    }
}
