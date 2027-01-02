using System;
using System.Text.Json;
using Godot;

internal static class G7DockingChecks
{
    static void Check(bool b,string s)=>VehiclePackage.Check(b,"G7g "+s);
    static void Log(string k,object o)=>GD.Print("G7G_"+k+" "+JsonSerializer.Serialize(o));
    internal static (G7Maneuver,G7Target) Rendezvous(int hull,bool fail=false){
        var src=new G7OrbitStudy(AscentChecks.Load(hull),hull,G7Checks.Frozen(hull).At,fail);
        src.ToggleEngine();while(!src.Ended&&!src.Success)src.Step(.01);Check(src.Success,"live ascent");
        var m=new G7Maneuver(src);var target=G7Target.Create(m,hull==1?0:1);
        foreach(var mode in new[]{G7RendezvousMode.Intercept,G7RendezvousMode.MatchVelocity}){
            Check(G7RendezvousPlan.TryCreate(m,target,mode,mode==G7RendezvousMode.Intercept?1800:0,out var plan,out _)&&plan is {Approved:true},"actual G7f plan");
            Check(plan!.Execute(out _),"finite departure");while(m.Busy)m.Step(.01);
            Check(plan.CutoffMatches&&plan.CoastToArrival(out _)&&plan.ArrivalMatches,"G7f exact arrival");
        }
        return(m,target);
    }
    static void Step(G7Docking d,double seconds,double dt=.05){int count=(int)Math.Ceiling(seconds/dt);for(int i=0;i<count&&!d.Terminal;i++)d.Step(dt);}
    static void ToHold(G7Docking d,double gap,double dt=.05){
        Check(d.Approach(gap),"approach command "+gap);
        int n=0;while(!d.Terminal&&!d.HoldAcquired&&n++<Math.Ceiling(2500/dt))d.Step(dt);
        var r=d.Read();Check(d.HoldAcquired&&!d.Terminal&&Math.Abs(r.Gap-gap)<.2&&r.Offset<.2&&r.PortVelocity.Len<.035,"hold "+gap+" "+d.Status+" "+r.Gap+" "+r.Offset);
    }
    internal static G7Docking Sequence(G7Maneuver m,G7Target target,double dt=.05,bool hold=true){
        var initial=m.State;double t=m.Time;var d=new G7Docking(m,target);
        Check(d.State==initial&&d.Time==t&&d.Target==target,"no state reset");
        if(hold){var holdPoint=d.HoldPoint;Step(d,60,dt);var r=d.Read();Check((r.Port-holdPoint).Len<.3&&r.PortVelocity.Len<.035,"stationkeeping "+(r.Port-holdPoint).Len+" "+r.PortVelocity.Len);}
        ToHold(d,100,dt);ToHold(d,20,dt);
        Check(d.Dock(),"capture arm");int n=0;while(!d.Terminal&&n++<Math.Ceiling(400/dt))d.Step(dt);
        var c=d.Contact;Check(d.Mode==G7DockMode.Captured&&c is {Captured:true},"actual soft capture "+d.Status+" gap "+d.Read().Gap+" offset "+d.Read().Offset);
        Check(c!.Value.CraftBefore.P==c.Value.CraftAfter.P&&c.Value.CraftBefore.Q==c.Value.CraftAfter.Q&&c.Value.TargetBefore.P==c.Value.TargetAfter.P,"no contact pose snapping");
        Check(c.Value.LinearError<1e-6&&c.Value.AngularError<1e-5&&c.Value.RelativeAfter<1e-8,"contact momentum and common point arrest");
        Check(d.TranslationUsed>0&&d.AttitudeUsed>0&&Math.Abs(d.State.Fuel-d.Entry.Fuel+d.TranslationUsed+d.AttitudeUsed)<1e-6&&d.PeakLedger<1e-6&&Math.Abs(d.Flight.FuelError)<1e-6,"fuel ledger");
        return d;
    }
    static void Result(G7Docking d,string name){
        var c=d.Contact!.Value;Log("CAPTURE",new{name,d.Flight.Vehicle.Id,d.EntryTime,d.Time,d.TranslationUsed,d.AttitudeUsed,remainingFuel=d.State.Fuel,d.PeakForce,d.PeakTorque,d.PeakLedger,d.PortY,d.BodyRadius,c.Before.Gap,c.Before.Closing,c.Before.Offset,c.Before.Tilt,c.Before.Roll,c.Before.AngularError,impulse=c.Impulse.Len,c.LinearError,angularMomentumError=c.AngularError,c.RelativeAfter,exactPose=true});
    }
    internal static void Run(){
        var (m,t)=Rendezvous(0);var entry=m.State;double epoch=m.Time;
        var d=Sequence(m,t);Result(d,"stock inclined");
        var clone=new G7Maneuver(m.Vehicle,entry,epoch,m.Spin,m.Hood);
        var half=Sequence(clone,t,.025);Result(half,"stock inclined half step");
        var fullContact=d.Contact!.Value;var halfContact=half.Contact!.Value;
        var delta=Math.Abs(d.Time-half.Time);Check(delta<5&&Math.Abs(d.State.Fuel-half.State.Fuel)<.5&&Math.Abs(d.Contact!.Value.Before.Closing-half.Contact!.Value.Before.Closing)<.01,"half-step convergence");
        Log("CONVERGENCE",new{timeDifference=delta,fuelDifference=Math.Abs(d.State.Fuel-half.State.Fuel),closingDifference=Math.Abs(fullContact.Before.Closing-halfContact.Before.Closing)});
        var (ma,ta)=Rendezvous(1);Result(Sequence(ma,ta),"asymmetric co-orbital");
        var (mf,tf)=Rendezvous(0,true);var abort=new G7Docking(mf,tf);Step(abort,60);ToHold(abort,100);ToHold(abort,20);
        var manualM=new G7Maneuver(mf.Vehicle,abort.State,abort.Time,mf.Spin,mf.Hood);
        var manual=new G7Docking(manualM,tf,true);Check(manual.Manual()&&manual.ArmManual()&&manual.Armed,"manual capture arm");
        var vr=manual.Read().PortVelocity;var fuel=manual.State.Fuel;for(int i=0;i<20;i++)manual.Step(.05,new D3(1,0,0));
        Check(manual.Read().PortVelocity.X-vr.X>.07&&manual.State.Fuel<fuel&&manual.TranslationUsed>0&&manual.PeakForce<=866.026,"manual finite translation");
        Check(manual.HoldHere()&&!manual.Armed,"manual capture disarm");
        Log("MANUAL",new{radialDelta=manual.Read().PortVelocity.X-vr.X,used=fuel-manual.State.Fuel,manual.TranslationUsed,manual.PeakForce});
        Check(abort.Dock(),"abort after arm");Step(abort,4);Check(abort.Retreat()&&!abort.Armed,"abort inhibits docking");
        int j=0;while(!abort.Terminal&&!abort.HoldAcquired&&j++<50000)abort.Step();
        Check(abort.CanReturn&&abort.HoldAcquired&&!abort.Terminal&&abort.Read().Gap>619,"retreat measured safe range "+abort.Status);
        var a=abort.State;var at=abort.Time;abort.Sync();Check(mf.State==a&&mf.Time==at&&mf.Coast.State==a&&mf.Coast.Time==at,"return exact coast");
        Log("RETREAT",new{abort.Read().Gap,abort.Read().Offset,abort.TranslationUsed,abort.AttitudeUsed,abort.PeakLedger,remainingFuel=abort.State.Fuel});
        // Internal contact fixture: actual finite step and contact root,
        // not an injected pose in the player's training workflow.
        var b=t.At(epoch);var f=Rtn.At(b);var q=G7Docking.Desired(f);
        var baseM=new G7Maneuver(m.Vehicle,entry,epoch,m.Spin,m.Hood);
        var geometry=new G7Docking(baseM,t,true);
        var arm=q.Rotate(geometry.PortArm(entry));var p=b.P-f.T*(G7Docking.TargetNose+.05)-arm;
        var v=b.V+f.Rotation(p-b.P)+f.T*.8;
        var cs=entry with{P=p,V=v,Q=q,W=q.Conj.Rotate(f.N*f.Rate)};
        var hitM=new G7Maneuver(m.Vehicle,cs,epoch,m.Spin,m.Hood);
        var hit=new G7Docking(hitM,t,true);hit.Manual();Step(hit,1);
        Check(hit.Mode==G7DockMode.Rejected&&hit.Contact is {Captured:false},"unarmed high speed contact rejects");
        var h=hit.Contact!.Value;Check(h.NormalBefore<-.5&&Math.Abs(h.NormalAfter+h.NormalBefore*.25)<1e-7&&h.LinearError<1e-6&&h.AngularError<1e-5,"rebound restitution and momentum");
        Check(G7Docking.Gate(h.Before,true)=="Closing speed"&&G7Docking.Gate(h.Before with{Offset=.4,Closing=.1},true)=="Lateral offset"&&G7Docking.Gate(h.Before with{Offset=0,Closing=.1,Tilt=9},true)=="Port tilt","contact rejection gates");
        Log("REBOUND",new{h.NormalBefore,h.NormalAfter,h.LinearError,h.AngularError,h.Before.Gap,h.Before.Closing,h.Verdict});
        GD.Print("G7G_CHECK PASS live G7f handoff, stationkeeping, staged approach, physical soft capture, half-step convergence, abort retreat, rejected contact restitution");
    }
}
