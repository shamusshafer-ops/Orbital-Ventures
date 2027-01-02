using Godot;
using System;
using System.Linq;
using System.Text.Json;

internal static class G7PlannerChecks
{
    static void Check(bool b,string s)=>VehiclePackage.Check(b,"G7e "+s);
    static void Print(string type,object o)=>GD.Print("G7E_"+type+" "+JsonSerializer.Serialize(o));
    static G7Maneuver Fly(int hull,bool fail=false){
        var s=new G7OrbitStudy(AscentChecks.Load(hull),hull,G7Checks.Frozen(hull).At,fail);s.ToggleEngine();
        while(!s.Ended&&!s.Success)s.Step(.01);
        Check(s.Success,"actual live insertion");return new(s);
    }
    static G7Planner Preview(G7Maneuver m,G7PlanRequest r){
        var state=m.State;var t=m.Time;var events=m.Events.ToArray();var coast=m.Coast;var anchor=coast.Initial;
        var main=m.MainUsed;var rcs=m.RcsUsed;var dv=m.DeliveredDv;var direction=m.Direction;var status=m.Status;var pending=G7Maneuver.Pending;
        var deflections=m.Engine.Deflections.ToArray();
        Check(G7Planner.TryCreate(m,r,out var p,out _)&&p!=null,"plan constructed");
        Check(m.State==state&&m.Time==t&&m.Coast==coast&&coast.Initial==anchor&&coast.State==state&&coast.Time==t&&m.Events.SequenceEqual(events)&&m.MainUsed==main&&m.RcsUsed==rcs&&m.DeliveredDv==dv&&m.Direction==direction&&m.Status==status&&m.Engine.Deflections.SequenceEqual(deflections)&&G7Maneuver.Pending==pending,"preview isolation");
        Check(p!.Current&&p.AlignStart.State.Fuel==state.Fuel&&Math.Abs(p.StartTime-p.AlignStart.Time)<1e-6,"planned coast ledger and epoch");
        return p;
    }
    static void Advance(G7Maneuver m){int guard=0;while(m.Busy&&guard++<25000)m.Step(.01);Check(!m.Busy,"finite maneuver");}
    static void Execute(G7Planner plan,string name){
        var m=plan.Owner;
        Check(plan.Approved&&plan.Execute(out _),"approved plan execution");
        Check(m.State==plan.AlignStart.State&&m.Time==plan.AlignStart.Time&&m.Busy&&!m.Engine.EngineOn,"actual coast and alignment command, no snap");
        Check(!plan.Execute(out _),"no double execute");
        Advance(m);
        Check(plan.Matched&&m.State==plan.Cutoff.State&&m.Time==plan.Cutoff.Time,"exact independent forecast matches actual cutoff");
        Check(Math.Abs(m.MainUsed-plan.MainBefore-plan.MainKg)<1e-8&&Math.Abs(m.RcsUsed-plan.RcsBefore-plan.RcsKg)<1e-8&&Math.Abs(m.DeliveredDv-plan.DvBefore-plan.Dv)<1e-8&&Math.Abs(m.MassError)<1e-6&&Math.Abs(m.FuelError)<1e-6,"actual ledger and delivered delta-v match");
        var ignition=m.Events[plan.EventsBefore+1];
        Check(ignition.Type=="Main engine restart"&&ignition.Time==plan.Ignition.Time&&plan.Cutoff.Time>plan.Ignition.Time,"ignition chronology");
        var c=m.Conic;
        Print("EXECUTE",new{name,hull=m.Vehicle.Id,when=plan.Request.When.ToString(),direction=plan.Request.Direction.ToString(),plan.Epoch,plan.Delay,plan.EventTime,plan.StartTime,ignition=plan.Ignition.Time,cutoff=plan.Cutoff.Time,plan.AlignSeconds,plan.BurnSeconds,plan.MainKg,plan.RcsKg,plan.Dv,remainingFuel=m.State.Fuel,peri=c.Peri-AscentAir.Radius,apo=c.Apo-AscentAir.Radius,inclination=m.Inclination,plan.PositionError,plan.VelocityError,plan.FuelError,plan.TimeError,exactState=true});
    }
    internal static void Run(){
        var m=Fly(0);
        // Advance the real clock before building the first plan. This
        // exercises preservation of the original analytic coast anchor.
        m.CoastFor(17.37);m.CoastFor(83.125);
        var req=new G7PlanRequest(G7PlanWhen.AfterDelay,60,G7BurnDirection.Prograde,2);
        var first=Preview(m,req);var repeated=Preview(m,req);
        Check(first.Approved&&first.Cutoff==repeated.Cutoff&&first.Ignition==repeated.Ignition&&first.MainKg==repeated.MainKg&&first.RcsKg==repeated.RcsKg,"deterministic repeated preview");
        Execute(first,"delayed prograde after previous coast");
        Check(!repeated.Current&&!repeated.Execute(out _),"same-source second plan invalidated");
        var apo=Preview(m,new(G7PlanWhen.Apoapsis,10,G7BurnDirection.Tangent,1));
        Check(Math.Abs(apo.EventTime-apo.StartTime-10)<1e-6,"lead epoch before apoapsis");
        var atApo=m.Conic.At(apo.EventTime-m.Time,m.State.Fuel);
        Check(Math.Abs(atApo.P.Len-m.Conic.Apo)<1e-4,"scheduled event is actual apoapsis");
        Execute(apo,"tangential before apoapsis");
        var node=Preview(m,new(G7PlanWhen.AscendingNode,15,G7BurnDirection.Normal,.5));
        var pNode=m.Conic.At(node.EventTime-m.Time,m.State.Fuel);
        Check(Math.Abs(pNode.P.Unit.Dot(m.Spin.Unit))<1e-7&&pNode.V.Dot(m.Spin.Unit)>0,"actual ascending node epoch");
        Execute(node,"normal before ascending node");
        var asym=Fly(1);
        var per=Preview(asym,new(G7PlanWhen.Periapsis,0,G7BurnDirection.Prograde,1));
        Check(Math.Abs(per.AlignStart.State.P.Len-asym.Conic.Peri)<1e-4,"actual periapsis epoch");
        Execute(per,"asymmetric frozen-weather hull");
        var fault=Fly(0,true);
        var dn=Preview(fault,new(G7PlanWhen.DescendingNode,10,G7BurnDirection.AntiNormal,.5));
        var dp=fault.Conic.At(dn.EventTime-fault.Time,fault.State.Fuel);
        Check(Math.Abs(dp.P.Unit.Dot(fault.Spin.Unit))<1e-7&&dp.V.Dot(fault.Spin.Unit)<0,"actual descending node epoch");
        Execute(dn,"engine-out frozen-weather ascent");
        // Unsafe command forecast is visible, but execution cannot begin.
        var fresh=Fly(0);var initial=fresh.State;double epoch=fresh.Time;
        var unsafePlan=Preview(fresh,new(G7PlanWhen.AfterDelay,0,G7BurnDirection.Retrograde,10));
        Check(!unsafePlan.Approved&&unsafePlan.Reason.StartsWith("Safety cutoff")&&unsafePlan.BurnSeconds>0&&G7Maneuver.Safe(unsafePlan.Forecast)&&!unsafePlan.Execute(out _)&&fresh.State==initial&&fresh.Time==epoch,"unsafe forecast blocked without cost");
        Print("BLOCKED",new{unsafePlan.Reason,unsafePlan.BurnSeconds,forecastPeri=unsafePlan.Forecast.Peri-AscentAir.Radius,liveStateUnchanged=true});
        var cancel=Preview(fresh,req);cancel.Cancel();
        Check(!cancel.Current&&!cancel.Execute(out _)&&fresh.State==initial&&fresh.Time==epoch,"cancel has no side effect");
        var stale=Preview(fresh,req);fresh.CoastFor(.5);var now=fresh.State;
        Check(!stale.Current&&!stale.Execute(out _)&&fresh.State==now&&fresh.Time>epoch,"stale epoch cannot execute");
        var running=Preview(fresh,req);Check(running.Execute(out _),"abort case started");
        for(int k=0;k<50;k++)fresh.Step(.01);
        now=fresh.State;double stop=fresh.Time;Check(fresh.Abort(),"abort active planned maneuver");running.Cancel();
        Check(!running.Matched&&fresh.State==now&&fresh.Time==stop&&fresh.RcsUsed>0&&fresh.MainUsed==0,"abort retains actual state and consumed fuel");
        Print("INTERLOCKS",new{cancel=true,stale=true,repeated=true,abort=true,fresh.RcsUsed});
        Check(!G7Planner.TryCreate(fresh,req with{Duration=double.NaN},out _,out _)&&
            !G7Planner.TryCreate(fresh,req with{DelayOrLead=-1},out _,out _)&&
            !G7Planner.TryCreate(fresh,req with{DelayOrLead=172801},out _,out _)&&
            !G7Planner.TryCreate(fresh,req with{When=(G7PlanWhen)999},out _,out _)&&
            !G7Planner.TryCreate(fresh,req with{When=G7PlanWhen.Apoapsis,DelayOrLead=fresh.Conic.Period},out _,out _),"invalid request rejection");
        // Circular and equatorial ambiguity, explicitly internal fixture.
        double radius=AscentAir.Radius+500000,speed=Math.Sqrt(AscentAir.Mu/radius);
        var axis=G7FlightModel.Up;var pole=axis.Cross(G7FlightModel.East).Unit;
        var circular=new G7State(axis*radius,G7FlightModel.East*speed,G7Q.FromTo(axis,G7FlightModel.East),default,.25);
        var dry=new G7Maneuver(fresh.Vehicle,circular,0,pole,false);
        Check(!G7Planner.TryCreate(dry,req with{When=G7PlanWhen.Periapsis},out _,out _)&&!G7Planner.TryCreate(dry,req with{When=G7PlanWhen.AscendingNode},out _,out _),"undefined orbital events rejected");
        var depletion=Preview(dry,req with{DelayOrLead=0});
        Check(!depletion.Approved&&depletion.Reason.StartsWith("Propellant exhausted")&&!depletion.Execute(out _)&&dry.State==circular,"fuel depletion forecast blocked");
        Print("EMPTY",new{depletion.Reason,remaining=depletion.Cutoff.State.Fuel,depletion.MainKg,depletion.RcsKg,exactLiveFuel=dry.State.Fuel});
        GD.Print("G7E_CHECK PASS independent finite forecasts, five scheduled executions, epoch/lead, safety, stale/cancel/abort, fuel, same physical integrator");
    }
}
