using Godot;
using System;
using System.Linq;
using System.Text.Json;

internal static class G7ManeuverChecks
{
    static void Check(bool b,string what)=>VehiclePackage.Check(b,"G7d "+what);
    static void Print(string kind,object o)=>GD.Print("G7D_"+kind+" "+JsonSerializer.Serialize(o));
    static double E(G7State s)=>s.V.Dot(s.V)/2-AscentAir.Mu/s.P.Len;
    static D3 H(G7State s)=>s.P.Cross(s.V);
    static void Advance(G7Maneuver m,double dt=.01){
        int guard=0;while(m.Busy&&guard++<70000){
            double t=m.Time,f=m.State.Fuel;var q=m.State.Q;
            m.Step(dt);
            Check(m.Time>=t&&m.State.Fuel<=f+1e-9&&m.State.Fuel>=0&&Math.Abs(m.State.Q.Norm-1)<1e-9&&G7Maneuver.Safe(m.Conic),"state and safety invariants");
            Check(G7Maneuver.Angle(q.Rotate(G7FlightModel.Up),m.State.Q.Rotate(G7FlightModel.Up))<.05,"finite attitude increment");
            if(m.Busy)Check(m.Time>t,"active step made progress");
        }
        Check(!m.Busy&&m.PeakLedger<1e-6&&Math.Abs(m.MassError)<1e-6&&Math.Abs(m.FuelError)<1e-6,"finite event and propellant closure");
        Check(m.Coast.State==m.State&&m.Coast.Time==m.Time&&!m.Engine.EngineOn&&m.LastThrust==0,"exact powered to coast handoff");
    }
    static object Result(G7Maneuver m,string name)=>new{name,m.Status,m.GoalMet,m.Time,m.AlignSeconds,m.BurnSeconds,m.MainUsed,m.RcsUsed,m.DeliveredDv,m.DeltaV,m.Restarts,m.LastIgnitionAngle,m.PeakGimbal,m.PeakRcsTorque,m.PeakLedger,m.MassError,m.FuelError,m.State.Fuel,peri=m.Conic.Peri-AscentAir.Radius,apo=m.Conic.Apo-AscentAir.Radius,m.Conic.Ecc,m.Inclination,m.Conic.Period,events=m.Events,state=m.State};
    internal static void Run(){
        var source=new G7OrbitStudy(AscentChecks.Load(0),0,G7Checks.Frozen(0).At);
        source.ToggleEngine();while(!source.Ended&&!source.Success)source.Step(.01);
        Check(source.Success,"live stock frozen insertion");
        var init=new G7Maneuver(source);
        Check(init.State==source.State&&init.Time==source.Time&&init.Mass==source.Coast!.Mass&&init.MassError==0&&init.FuelError==0,"exact source handoff");
        Print("HANDOFF",new{init.EntryTime,init.EntryMass,init.EntryFuel,init.Hood,init.PitchArm,init.RollArm,init.Vehicle.Id,state=init.State});
        // Training is never a fabricated player-facing state. All six burn
        // directions here start from the same actually integrated cutoff.
        G7Maneuver Run(G7BurnDirection dir,double seconds,string name,double dt=.01){
            var m=new G7Maneuver(source);var s=m.State;double time=m.Time;
            Check(m.Timed(dir,seconds)&&m.State==s&&m.Time==time&&!m.Engine.EngineOn&&m.Phase==G7ManeuverPhase.Align,"command cannot snap state, coast fuel untouched");
            Check(!m.CoastFor(100)&&!m.Timed(dir,1),"busy interlocks");
            Advance(m,dt);
            Check(m.GoalMet&&m.Restarts==1&&Math.Abs(m.BurnSeconds-seconds)<1e-7&&m.LastIgnitionAngle<.5&&m.MainUsed>0&&m.RcsUsed>0,"timed maneuver, ignition after alignment");
            Check(m.Events[1].Type.StartsWith("Command")&&m.Events[2].Type=="Main engine restart"&&m.Events[2].Time>=m.Events[1].Time&&m.Events[3].Time>m.Events[2].Time,"event chronology");
            Print("BURN",Result(m,name));return m;
        }
        var pro=Run(G7BurnDirection.Prograde,2,"prograde");
        var retro=Run(G7BurnDirection.Retrograde,.25,"retrograde");
        var nor=Run(G7BurnDirection.Normal,2,"normal");
        var anti=Run(G7BurnDirection.AntiNormal,2,"anti-normal");
        var radialOut=Run(G7BurnDirection.RadialOut,1,"radial out");
        var radialIn=Run(G7BurnDirection.RadialIn,1,"radial in");
        Check(E(pro.State)>E(init.State)&&pro.Conic.Apo>init.Conic.Apo+100000&&E(retro.State)<E(init.State)&&retro.Conic.Peri<init.Conic.Peri-10000,"prograde and retrograde consequences");
        Check((nor.Conic.Normal-init.Conic.Normal).Len>.005&&(anti.Conic.Normal-init.Conic.Normal).Len>.005&&nor.Inclination<init.Inclination&&anti.Inclination>init.Inclination,"opposite normal-plane rotations");
        Check(radialOut.Conic.RadialSpeed-init.Conic.RadialSpeed>25&&init.Conic.RadialSpeed-radialIn.Conic.RadialSpeed>25,"radial burns change actual radial speed");
        var fine=Run(G7BurnDirection.Prograde,2,"prograde half-step",.005);
        double dp=Math.Abs(pro.Conic.Peri-fine.Conic.Peri),da=Math.Abs(pro.Conic.Apo-fine.Conic.Apo),df=Math.Abs(pro.State.Fuel-fine.State.Fuel);
        Check(dp<300&&da<500&&df<.2&&Math.Abs(pro.DeliveredDv-fine.DeliveredDv)<.15,"half step convergence");
        Print("CONVERGENCE",new{periDifferenceM=dp,apoDifferenceM=da,fuelDifferenceKg=df,dvDifferenceMps=Math.Abs(pro.DeliveredDv-fine.DeliveredDv),alignDifferenceS=Math.Abs(pro.AlignSeconds-fine.AlignSeconds)});
        // Intentional overburn: rejected candidate never violates floor.
        var safety=new G7Maneuver(source);safety.Timed(G7BurnDirection.Retrograde,10);Advance(safety);
        Check(!safety.GoalMet&&safety.Status.StartsWith("Safety cutoff")&&safety.BurnSeconds>0&&safety.BurnSeconds<1&&safety.Conic.Peri>=AscentAir.Radius+G7Maneuver.Floor,"unsafe retrograde cutoff");
        Print("SAFETY",Result(safety,"retrograde guard"));
        var abort=new G7Maneuver(source);abort.Timed(G7BurnDirection.Retrograde,10);for(int i=0;i<50;i++)abort.Step(.01);
        var stopped=abort.State;var timeStop=abort.Time;Check(abort.Abort()&&abort.State==stopped&&abort.Time==timeStop&&abort.RcsUsed>0&&abort.MainUsed==0&&!abort.GoalMet,"abort during slew retains exact state");
        Check(!abort.Timed(G7BurnDirection.Prograde,double.NaN)&&!abort.Timed(G7BurnDirection.Prograde,121)&&!abort.Timed(G7BurnDirection.Prograde,0),"invalid durations reject");
        Print("ABORT",Result(abort,"align abort"));
        // Sequential maneuver program on a single actual vehicle, including
        // warp to apsides and equatorial node, never replace state with target.
        var m=new G7Maneuver(source);
        double oldApo=m.Conic.Apo;
        Check(m.CoastToApsis(false)&&m.NearApsis(false)&&m.State.Fuel==init.State.Fuel,"warp to periapsis");
        Check(m.RaiseApo(100000),"raise apo command");Advance(m);
        Check(m.GoalMet&&m.Conic.Apo>=oldApo+100000&&m.Conic.Apo<oldApo+102000,"raise apo target tolerance");
        Print("GUIDED",Result(m,"raise apoapsis"));
        double raised=m.Conic.Apo,preEcc=m.Conic.Ecc;
        Check(m.CoastToApsis(true)&&m.NearApsis(true),"warp to raised apoapsis");
        Check(m.Circularize(),"circularization command");Advance(m);
        Check(m.GoalMet&&m.Conic.Ecc<.0003&&m.Conic.Ecc<preEcc*.06&&Math.Abs(m.Conic.Apo-raised)<3000&&Math.Abs(m.Conic.Peri-raised)<3000,"physical circularization");
        Print("GUIDED",Result(m,"circularize"));
        Check(m.CoastToNode(true)&&Math.Abs(m.State.P.Unit.Dot(m.Spin.Unit))<1e-7&&m.Conic.Normal.Cross(m.State.P.Unit).Dot(m.Spin.Unit)>0,"warp to ascending node");
        double initialIncl=m.Inclination;
        Check(m.ChangeInclination(1),"inclination command");Advance(m);
        Check(m.GoalMet&&m.Inclination>=initialIncl+1&&m.Inclination<initialIncl+1.01&&m.Restarts==3,"target inclination change");
        Print("GUIDED",Result(m,"inclination +1 degree"));
        double before=m.State.Fuel;var co=m.State;var epoch=m.Time;double period=m.Conic.Period;
        Check(m.CoastFor(period)&&m.State.Fuel==before&&Math.Abs(m.Time-epoch-period)<1e-6,"one orbit after three burns");
        double closure=(m.State.P-co.P).Len,velClosure=(m.State.V-co.V).Len;
        Check(closure<.001&&velClosure<1e-5&&Math.Abs((E(m.State)-E(co))/E(co))<1e-10&&(H(m.State)-H(co)).Len/H(co).Len<1e-10,"post-maneuver coast invariants");
        Print("COAST",new{closure,velClosure,period,m.State.Fuel,m.MassError,m.FuelError,m.Time});
        // Independent burn-ledger edge: 250 g propellant at a safe circular
        // training orbit, aligned prograde; no user entry to fabricated state.
        double radius=AscentAir.Radius+500000,speed=Math.Sqrt(AscentAir.Mu/radius);
        var empty=new G7State(G7FlightModel.Up*radius,G7FlightModel.East*speed,G7Q.FromTo(G7FlightModel.Up,G7FlightModel.East),default,.25);
        var dry=new G7Maneuver(init.Vehicle,empty,0,init.Spin,false);Check(dry.Timed(G7BurnDirection.Prograde,2),"low fuel command");Advance(dry);
        Check(!dry.GoalMet&&dry.Status.StartsWith("Propellant exhausted")&&dry.State.Fuel<1e-7&&Math.Abs(dry.MainUsed+dry.RcsUsed-.25)<1e-7&&!dry.Timed(G7BurnDirection.Prograde,1),"exact propellant exhaustion and no restart");
        Print("EMPTY",Result(dry,"exact fuel depletion"));
        GD.Print("G7D_CHECK PASS live-state handoff, six finite burns, RCS alignment, measured targets, cutoff guards, fuel accounting and vacuum coast");
    }
}
