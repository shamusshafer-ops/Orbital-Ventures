using Godot;
using System;
using System.Globalization;

internal static class RendezvousChecks
{
    static void Assert(bool ok,string why)=>VehiclePackage.Check(ok,"G5b "+why);
    static void RunFor(RendezvousModel m,double t,D3 manual=default,D3 turn=default,double step=.05){for(int i=0;i<(int)Math.Round(t/step)&&!m.Terminal;i++)m.Advance(step,manual,turn);}
    internal static void Run(){
        CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
        foreach(double closing in new[]{.03,.35}){var boundary=new DockRead(default,default,default,default,default,0,closing,.25,.1,5);Assert(boundary.Verdict=="Within limits","inclusive source thresholds");}
        var m=RendezvousModel.Create(0);var w=m.Read();var p=w.Position;var v=w.Velocity;var n=m.N;
        var hill=Hill.At(p,v,n,600);var analytic=new OrbitConic(m.Craft).At(600,m.Craft.Fuel);var target=new OrbitConic(m.Target).At(600,0);var truth=Rtn.At(target).Relative(analytic,target);
        RunFor(m,600);var actual=m.Read();
        double err=(actual.Position-truth.P).Len,vel=(actual.Velocity-truth.V).Len,hillError=(hill.P-truth.P).Len;
        Assert(err<.002&&vel<.00001&&hillError<1,"nonlinear drift vs independent Kepler and CW");
        Assert(m.Consumed<1e-12,"unpowered coast spends no fuel");
        GD.Print($"G5B_DRIFT position_error_m={err:F9} velocity_error_mps={vel:F10} cw_error_m={hillError:F6}");
        var desired=Hill.VelocityFor(p,RendezvousModel.Waypoint,n,600);
        Assert((Hill.At(p,desired,n,600).P-RendezvousModel.Waypoint).Len<1e-8,"CW targeting inversion");
        var result=RendezvousModel.Create(0);Assert(result.Rendezvous(),"transfer start");
        for(int i=0;i<24000&&result.Mode!=RendezvousMode.Hold&&!result.Terminal;i++)result.Advance(.05);
        w=result.Read();GD.Print($"G5B_TRANSFER mode={result.Mode} t={result.Time:F3} gap={w.Gap:F6} offset={w.Offset:F6} speed={w.Velocity.Len:F6} coast={result.CoastSeconds:F3} departure={result.DepartureSeconds:F3} fuel={result.Consumed:F6}");
        Assert(result.Mode==RendezvousMode.Hold&&Math.Abs(w.Gap-30)<.6&&w.Offset<.6&&w.Velocity.Len<.04&&result.CoastSeconds>400,"finite departure, coast and brake to hold");
        Assert(result.Approach(),"approach from rendezvous");
        RunFor(result,360);w=result.Read();
        GD.Print($"G5B_DOCK mode={result.Mode} t={result.Time:F3} gap={w.Gap:F8} closing={result.LastContactSpeed:F6} offset={w.Offset:F6} tilt={w.Tilt:F6} spent={result.Consumed:F6} momentum_error={result.LastImpulseError:F9}");
        Assert(result.Latched&&result.LastContactSpeed>=.03&&result.LastContactSpeed<=.35&&result.LastImpulseError<.0001,"rendezvous capture");
        Assert(Math.Abs(result.InitialCraft.Fuel-result.Craft.Fuel-result.Consumed)<1e-8&&Math.Abs(result.TranslationSpent+result.AttitudeSpent-result.Consumed)<1e-8,"fuel ledger");
        foreach(double dt in new[]{.05,.025}){
            var a=RendezvousModel.Create(1);Assert(a.Approach(),"close start");RunFor(a,400,step:dt);w=a.Read();
            GD.Print($"G5B_CLOSE dt={dt:F3} mode={a.Mode} t={a.Time:F5} contact={a.LastContactSpeed:F7} offset={w.Offset:F7} tilt={w.Tilt:F6} fuel={a.Consumed:F7}");
            Assert(a.Latched,"close capture");
        }
        void Impact(string label,double speed,double offset,double yaw,double slip,bool capture,bool damage){
            var c=RendezvousModel.Create(1);var t=c.Target;
            c=new RendezvousModel(t,new(offset-2.67*Math.Sin(yaw),-RendezvousModel.TargetNose-RendezvousModel.NoseLength*Math.Cos(yaw)-.01,0),new(slip,speed,0),yaw);
            for(int i=0;i<500&&!c.Terminal&&c.Bounces==0;i++)c.Advance(.05);
            GD.Print($"G5B_CONTACT {label} mode={c.Mode} bounces={c.Bounces} in={c.LastContactSpeed:F6} out={c.LastExitSpeed:F6} momentum_error={c.LastImpulseError:F9}");
            Assert(c.Latched==capture&&c.Damaged==damage&&(capture||damage||c.Bounces==1),label+" outcome");
            Assert(c.LastImpulseError<.0001,label+" momentum");
            if(!capture)Assert(c.LastExitSpeed<0,label+" rebound");
        }
        Impact("nominal",.15,0,0,0,true,false);Impact("fast",.65,0,0,0,false,false);
        Impact("damaged",1.25,0,0,0,false,true);Impact("offset",.15,.4,0,0,false,false);
        Impact("tilted",.15,0,.20,0,false,false);Impact("slip",.15,0,0,.2,false,false);Impact("slow",.015,0,0,0,false,false);
        var abort=RendezvousModel.Create(2);abort.Abort();RunFor(abort,180);w=abort.Read();
        GD.Print($"G5B_ABORT gap={w.Gap:F5} mode={abort.Mode} bounces={abort.Bounces} fuel={abort.Consumed:F6}");
        Assert(!abort.Latched&&!abort.LatchArmed&&abort.Bounces>=1,"late abort inhibits latch; cannot guarantee avoidance");
        // Verify a recoverable abort separately.
        var safe=RendezvousModel.Create(1);safe.Abort();RunFor(safe,180);Assert(!safe.Terminal&&safe.Bounces==0&&safe.Read().Gap>=34,"safe stand-off abort");
        var man=RendezvousModel.Create(1);RunFor(man,2,new(1,0,0),new(0,0,1));Assert(man.Consumed>0&&man.AttitudeSpent>0&&man.TranslationSpent>0&&man.Pitch>-.08,"manual attitude/translation");
        var outside=new RendezvousModel(man.Target,new(1.3,-7.30,0),new(0,.2,0));RunFor(outside,1);Assert(outside.Boundary&&!outside.Latched,"out-of-ring boundary");
        var empty=new RendezvousModel(man.Target,new(0,-40,0),default,fuel:0);RunFor(empty,5,new(0,1,0));Assert(empty.Craft.Fuel==0&&empty.Consumed==0&&empty.Jet.Len==0,"empty tank guard");
        GD.Print($"G5B_MANUAL translation_kg={man.TranslationSpent:F7} attitude_kg={man.AttitudeSpent:F7} empty_guard=PASS");
        GD.Print("G5B_CHECKS PASS nonlinear rendezvous, capture, contacts, fuel and controls");
    }
}
