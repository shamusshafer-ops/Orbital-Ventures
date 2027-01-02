using System;
using System.Text.Json;
using Godot;

internal static class G7CoupledChecks
{
    static void Check(bool b,string s)=>VehiclePackage.Check(b,"G7h "+s);
    static void Log(string k,object o)=>GD.Print("G7H_"+k+" "+JsonSerializer.Serialize(o));
    internal static G7Docking Capture(int hull,bool failed=false){
        var (m,t)=G7DockingChecks.Rendezvous(hull,failed);return G7DockingChecks.Sequence(m,t);
    }
    static void Step(G7Coupled x,double seconds,double dt=.05){
        var end=x.Time+seconds;int n=0;
        while(end-x.Time>1e-7&&!x.Terminal&&n++<(int)Math.Ceiling(seconds/dt)+20)x.Step(Math.Min(dt,end-x.Time));
        Check(!x.Terminal&&Math.Abs(end-x.Time)<1e-6,"advance "+x.Status+" "+x.Read().Gap);
    }
    static double QDiff(G7Q a,G7Q b)=>Math.Min((a+b*(-1)).Norm,(a+b).Norm);
    static G7Coupled Sequence(G7Docking d,string name,double dt=.05,bool emit=true){
        var p=new G7Coupled(d);var c=p.Craft;var t=p.Target;var initial=d.State;double entry=p.Time;
        Check(p.CanLatch&&!p.CanRelease&&p.Craft.P==initial.P&&p.Craft.V==initial.V&&p.Target.P==d.Contact!.Value.TargetAfter.P&&p.Time==d.Time,"exact postcapture handoff");
        Check(!p.Undock()&&!p.Pulse(0,1,2),"soft capture interlocks");
        var m=p.Mass;Check(m.M==m.Craft.M+G7Docking.TargetMass&&m.I.Positive&&m.I.XX>m.Craft.I.XX&&m.I.ZZ>m.Craft.I.ZZ,"combined mass and parallel-axis inertia");
        Check(p.HardLatch()&&p.CanRelease&&!p.CanLatch,"hard latch command");
        var l=p.Latch!.Value;
        Check(l.Linear.Len<1e-6&&l.Angular.Len<1e-5&&l.EnergyLoss>=-1e-8&&l.PoseError<2e-8&&QDiff(p.Craft.Q,c.Q)<1e-12&&QDiff(p.Target.Q,t.Q)<1e-12,"latch conservation and unchanged poses "+l);
        Check(p.Read().RelativeSpin<1e-10,"shared spin");
        if(emit)Log("LATCH",new{name,mass=m.M,chaser=m.Craft.M,target=G7Docking.TargetMass,com=m.Com,m.I,l.Linear,l.Angular,l.EnergyLoss,l.PoseError,localTarget=p.TargetLocal,relativeQ=p.TargetRelativeQ});
        var E=p.Energy();var H=p.Angular(default);var pos=p.Pair.P;
        Step(p,600,dt);
        var drE=Math.Abs((p.Energy()-E)/E);var drH=(p.Angular(default)-H).Len/H.Len;
        Check((p.Pair.P-pos).Len>1000000&&p.Read().PoseError<2e-8&&p.Read().RelativeSpin<1e-9&&p.PeakGeometry<2e-8&&drE<1e-8&&drH<1e-8&&p.Fuel==p.EntryFuel,"persistent rigid coast conservation");
        if(emit)Log("COAST",new{name,seconds=p.Time-entry,travel=(p.Pair.P-pos).Len,energyRelative=drE,angularRelative=drH,p.PeakGeometry,p.Read().RelativeSpin,p.Fuel});
        var h0=p.Pair.H;var w0=p.Pair.Spin(p.Mass.I);double fuel=p.Fuel;var inertia=p.Mass.I;
        Check(p.Pulse(0,1,2)&&!p.CanRelease&&!p.Undock(),"finite pulse interlock");Step(p,2,dt);
        var delta=(p.Pair.H-h0).Len;var wdelta=(p.Pair.Spin(p.Mass.I)-w0).Len;
        Check(p.CanRelease&&p.Fuel<fuel&&p.AttitudeUsed>0&&p.Mass.M<m.M&&p.Mass.I.XX!=inertia.XX&&delta>100&&wdelta>1e-5&&p.PeakLedger<1e-6&&p.PeakGeometry<2e-8,"pulse finite mass inertia and angular response "+delta+" "+wdelta);
        if(emit)Log("PULSE",new{name,seconds=2,used=fuel-p.Fuel,p.AttitudeUsed,p.PeakTorque,spinDelta=wdelta,angularImpulseMagnitude=delta,massAfter=p.Mass.M,inertiaAfter=p.Mass.I,p.PeakLedger});
        Step(p,5,dt);c=p.Craft;t=p.Target;var total=p.Momentum();var ang=p.Angular(p.Pair.P);
        Check(p.Undock()&&!p.CanRelease&&p.Mode==G7PairMode.Separated,"undock");
        var r=p.Release!.Value;Check(r.LinearError<1e-6&&r.AngularError<1e-5&&r.PoseError==0&&r.EnergyAdded>0&&Math.Abs(r.Opening-G7Coupled.ReleaseSpeed)<1e-8&&p.Craft.P==c.P&&p.Target.P==t.P&&p.Craft.Q==c.Q&&p.Target.Q==t.Q,"release impulse closure "+r);
        Check((p.Momentum()-total).Len<1e-6&&(p.Angular(p.Pair.P)-ang).Len<1e-5,"independent momentum closure");
        if(emit)Log("RELEASE",new{name,r.Impulse,r.Opening,r.LinearError,r.AngularError,r.PoseError,r.EnergyAdded,chaserVelocityChange=(p.Craft.V-c.V).Len,targetVelocityChange=(p.Target.V-t.V).Len});
        var oldGap=p.Read().Gap;Step(p,10,dt);Check(p.Read().Gap>oldGap+1&&p.Read().PoseError>1&&p.Target.P!=t.P&&p.Craft.P!=c.P,"independent moving bodies");
        Check(p.Retreat(),"retreat after release");int i=0;while(!p.RetreatAcquired&&!p.Terminal&&i++<20000)p.Step(dt);
        Check(p.RetreatAcquired&&p.Read().Gap>=19.8&&p.Read().Offset<.25&&p.TranslationUsed>0&&p.PeakLedger<1e-6&&Math.Abs(p.Fuel-p.EntryFuel+p.AttitudeUsed+p.TranslationUsed)<1e-6,"retreat measured stand-off "+p.Status+" gap "+p.Read().Gap+" opening "+p.Read().Opening);
        if(emit)Log("RETREAT",new{name,p.Time,p.Read().Gap,p.Read().Offset,p.Read().Opening,p.Read().RelativeSpin,p.TranslationUsed,p.AttitudeUsed,p.Fuel,p.PeakLedger});
        return p;
    }
    internal static void Run(){
        var a=Sequence(Capture(0),"stock inclined");
        var b=Sequence(Capture(0),"stock inclined half step",.025);
        var cg=Math.Abs(a.Read().Gap-b.Read().Gap);var cf=Math.Abs(a.Fuel-b.Fuel);var ct=Math.Abs(a.Time-b.Time);
        Check(cg<.1&&cf<.1&&ct<2,"half-step convergence");
        Log("CONVERGENCE",new{gapDifference=cg,fuelDifference=cf,timeDifference=ct});
        Sequence(Capture(1),"asymmetric co-orbital");
        GD.Print("G7H_CHECK PASS exact capture handoff, rigid latch, mass tensor, persistent coast, finite combined RCS, conservative release, independent retreat, half-step convergence");
    }
}
