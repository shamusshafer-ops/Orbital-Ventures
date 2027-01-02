using System;
using System.Linq;
using System.Text.Json;
using Godot;

internal static class G7RendezvousChecks
{
    static void Check(bool b,string s)=>VehiclePackage.Check(b,"G7f "+s);
    static void Log(string k,object o)=>GD.Print("G7F_"+k+" "+JsonSerializer.Serialize(o));
    static G7Maneuver Fly(int hull,bool fail=false){
        var src=new G7OrbitStudy(AscentChecks.Load(hull),hull,G7Checks.Frozen(hull).At,fail);
        src.ToggleEngine();while(!src.Ended&&!src.Success)src.Step(.01);
        Check(src.Success,"actual insertion");return new(src);
    }
    static G7RendezvousPlan Preview(G7Maneuver m,G7Target target,G7RendezvousMode mode,double seconds){
        var state=m.State;var time=m.Time;var prev=m.Events.ToArray();var coast=m.Coast;var main=m.MainUsed;var rcs=m.RcsUsed;var aim=m.FixedAim;
        var initial=target.Initial;var epoch=target.Epoch;
        bool made=G7RendezvousPlan.TryCreate(m,target,mode,seconds,out var plan,out string reason);
        Check(made&&plan is {Approved:true},"approved "+mode+" "+reason);
        Check(m.State==state&&m.Time==time&&m.Events.SequenceEqual(prev)&&m.Coast==coast&&m.MainUsed==main&&m.RcsUsed==rcs&&m.FixedAim==aim&&target.Initial==initial&&target.Epoch==epoch,"forecast does not mutate live/chaser target");
        return plan!;
    }
    static void Execute(G7RendezvousPlan p,string name){
        var m=p.Owner;
        Check(p.Execute(out _)&&!p.Execute(out _)&&m.State==p.Initial&&m.Time==p.Epoch&&!m.Engine.EngineOn,"burn starts without snapping, double execution blocked");
        int guard=0;while(m.Busy&&guard++<25000)m.Step(.01);
        Check(p.CutoffMatches&&m.State==p.Shot.Cutoff&&m.Time==p.Shot.Time,"exact independent cutoff");
        Check(Math.Abs(m.MainUsed-p.MainBefore-p.Shot.Main)<1e-7&&Math.Abs(m.RcsUsed-p.RcsBefore-p.Shot.Rcs)<1e-7&&Math.Abs(m.FuelError)<1e-6&&Math.Abs(m.MassError)<1e-6,"actual fuel and mass ledger");
        Check(p.CoastToArrival(out _)&&p.ArrivalMatches&&!p.CoastToArrival(out _),"exact actual arrival once");
        var r=p.Target.Relative(m.State,m.Time);
        Check(r.Range>=G7Target.KeepOut&&p.LowerBound>=G7Target.KeepOut,"safe predicted and actual arrival");
        Check(p.Mode==G7RendezvousMode.Intercept?(r.RtnP-G7Target.Waypoint).Len<=G7RendezvousPlan.InterceptTolerance:r.RtnV.Len<=G7RendezvousPlan.MatchTolerance,"measured target tolerance");
        Log("ARRIVAL",new{name,hull=m.Vehicle.Id,mode=p.Mode.ToString(),p.Evaluations,p.Epoch,p.ArrivalTime,p.CoastSeconds,p.Shot.Align,p.Shot.Duration,p.Shot.Main,p.Shot.Rcs,p.Shot.Dv,p.Error,p.LowerBound,r.Range,r.RangeRate,r.RtnP,r.RtnV,inertialRelativeSpeed=r.InertialV.Len,rotatingRelativeSpeed=r.RtnV.Len,remainingFuel=m.State.Fuel,exactCutoff=true,exactArrival=true});
    }
    internal static void Run(){
        var m=Fly(0);var target=G7Target.Create(m,1);var initial=m.State;var t=m.Time;
        var rel=target.Relative(m.State,t);
        Check(rel.Range>24000&&rel.Range<26000,"independent target initial range");
        Check(G7Maneuver.Angle(m.Conic.Normal,target.Orbit.Normal)>.0005,"actual different plane");
        // Independently differentiate the rotating-frame position and
        // compare its derivative to the velocity including frame rotation.
        var c=m.Conic;const double dt=.02;
        D3 Local(double d){var s=c.At(d,0);return target.Relative(m.State with{P=s.P,V=s.V},t+d).RtnP;}
        double derivative=((Local(dt)-Local(-dt))/(2*dt)-rel.RtnV).Len;
        Check(derivative<1e-5,"RTN rotating derivative");
        var repeated=target.At(t+target.Orbit.Period);
        double closure=(repeated.P-target.Initial.P).Len;
        Check(closure<.001,"independent target period closure");
        Log("FRAME",new{rel.Range,rel.RangeRate,rel.RtnP,rel.RtnV,derivative,closure,planeDeg=G7Maneuver.Angle(c.Normal,target.Orbit.Normal)/G7FlightModel.Deg});
        var transfer=Preview(m,target,G7RendezvousMode.Intercept,1800);
        Check(m.State==initial&&m.Time==t,"transfer preview isolation");
        Execute(transfer,"stock inclined transfer");
        double speed=target.Relative(m.State,m.Time).RtnV.Len;
        var match=Preview(m,target,G7RendezvousMode.MatchVelocity,0);Execute(match,"stock arrival velocity match");
        Check(target.Relative(m.State,m.Time).RtnV.Len<speed*.05,"relative speed reduced");
        var asym=Fly(1);var a=G7Target.Create(asym,0);
        var other=Preview(asym,a,G7RendezvousMode.Intercept,1800);Execute(other,"asymmetric co-orbital transfer");
        var fault=Fly(0,true);var f=G7Target.Create(fault,1);
        var failure=Preview(fault,f,G7RendezvousMode.Intercept,1800);Execute(failure,"engine-out insertion inclined transfer");
        // A collision would be missed if one tested only distant endpoints.
        // This fixture uses the exact same orbit and a coincident state,
        // and the bound refuses clearance. No fake chaser in the UI.
        var coincident=new G7Target(new(m.State.P,m.State.V,0),m.Time,"test");
        var scan=coincident.Scan(m.Conic,m.Time,60);
        Check(scan.LowerBound<G7Target.KeepOut&&!G7RendezvousPlan.TryCreate(m,coincident,G7RendezvousMode.Intercept,1800,out _,out _),"keep-out guard");
        Check(G7Target.SegmentLower(new(-1000,0,0),new(1000,0,0),5,G7Target.RelativeGravityBound)<0,"between-sample crossing detected");
        Log("GUARD",new{scan.LowerBound,scan.ClosestSample,betweenSampleCrossing=true});
        var fresh=Fly(0);var ft=G7Target.Create(fresh,0);
        var cancel=Preview(fresh,ft,G7RendezvousMode.Intercept,1800);cancel.Cancel();Check(!cancel.Execute(out _)&&fresh.Time==cancel.Epoch&&fresh.State==cancel.Initial,"cancel");
        var stale=Preview(fresh,ft,G7RendezvousMode.Intercept,1800);fresh.CoastFor(1);Check(!stale.Execute(out _),"stale state");
        var abort=Preview(fresh,ft,G7RendezvousMode.Intercept,1800);Check(abort.Execute(out _),"abort plan starts");
        for(int i=0;i<50;i++)fresh.Step(.01);
        var stop=fresh.State;var stopTime=fresh.Time;Check(fresh.Abort(),"active abort");abort.Cancel();
        Check(fresh.State==stop&&fresh.Time==stopTime&&fresh.RcsUsed>0&&!abort.CoastToArrival(out _),"abort preserves physical state");
        Check(!G7RendezvousPlan.TryCreate(fresh,ft,G7RendezvousMode.Intercept,double.NaN,out _,out _)&&!G7RendezvousPlan.TryCreate(fresh,ft,G7RendezvousMode.Intercept,10,out _,out _),"invalid horizon");
        Log("INTERLOCKS",new{cancelled=true,stale=true,aborted=true,fresh.RcsUsed});
        GD.Print("G7F_CHECK PASS independent inclined/co-orbital target, RTN derivative, finite shooting, exact cutoff/arrival, velocity match, clearance and interlocks");
    }
}
