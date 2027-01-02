using System;
using System.Collections.Generic;

// A single scheduled finite maneuver. The selected event is the epoch at
// which alignment STARTS (not ignition). A positive lead starts alignment
// before that event. Forecasts must run the same integrator as actual burns.
internal enum G7PlanWhen {AfterDelay,Periapsis,Apoapsis,AscendingNode,DescendingNode}
internal readonly record struct G7PlanRequest(G7PlanWhen When,double DelayOrLead,G7BurnDirection Direction,double Duration);
internal readonly record struct G7PlanMark(double Time,G7State State);
internal sealed class G7Planner
{
    internal readonly G7Maneuver Owner;
    internal readonly G7PlanRequest Request;
    internal readonly G7State Initial;
    internal readonly double Epoch,Delay,EventTime,StartTime;
    internal readonly double MainBefore,RcsBefore,DvBefore;
    internal readonly int CompletedBefore,RestartsBefore,EventsBefore;
    internal readonly G7PlanMark AlignStart,Ignition,Cutoff;
    internal readonly G7PlanMark[] PoweredPath;
    internal readonly double MainKg,RcsKg,Dv,Inclination,AlignSeconds,BurnSeconds;
    internal readonly bool Approved,Ignited;
    internal readonly string Reason;
    internal OrbitConic Forecast=>G7OrbitStudy.Elements(Cutoff.State);
    internal bool Started,Cancelled;
    internal bool Current=>!Started&&!Cancelled&&!Owner.Busy&&Owner.State==Initial&&Owner.Time==Epoch&&
        Owner.MainUsed==MainBefore&&Owner.RcsUsed==RcsBefore&&Owner.DeliveredDv==DvBefore&&
        Owner.Events.Count==EventsBefore&&Owner.Restarts==RestartsBefore&&Owner.Completed==CompletedBefore;
    internal double PositionError=> (Owner.State.P-Cutoff.State.P).Len;
    internal double VelocityError=> (Owner.State.V-Cutoff.State.V).Len;
    internal double FuelError=> Math.Abs(Owner.State.Fuel-Cutoff.State.Fuel);
    internal double TimeError=>Math.Abs(Owner.Time-Cutoff.Time);
    internal bool Matched=>Started&&!Cancelled&&!Owner.Busy&&Owner.GoalMet&&Owner.Completed==CompletedBefore+1&&
        PositionError<.001&&VelocityError<1e-6&&FuelError<1e-6&&TimeError<1e-7&&
        (Owner.State.W-Cutoff.State.W).Len<1e-8&&
        G7Maneuver.Angle(Owner.State.Q.Rotate(G7FlightModel.Up),Cutoff.State.Q.Rotate(G7FlightModel.Up))<1e-8&&
        G7Maneuver.Angle(Owner.State.Q.Rotate(G7FlightModel.East),Cutoff.State.Q.Rotate(G7FlightModel.East))<1e-8;
    G7Planner(G7Maneuver live,G7PlanRequest req,double delay,double evt)
    {
        Owner=live;Request=req;Initial=live.State;Epoch=live.Time;Delay=delay;EventTime=Epoch+evt;StartTime=Epoch+delay;
        MainBefore=live.MainUsed;RcsBefore=live.RcsUsed;DvBefore=live.DeliveredDv;
        CompletedBefore=live.Completed;RestartsBefore=live.Restarts;EventsBefore=live.Events.Count;
        // The preview has independent engine, ledger, events and coast.
        // Copy the *original coast anchor*, not a newly fitted conic;
        // continued analytic propagation must evaluate the same epoch.
        var sim=new G7Maneuver(live.Vehicle,live.State,live.Time,live.Spin,live.Hood);
        var coast=live.Coast;
        sim.Coast=new G7OrbitCoast(coast.Initial,coast.Epoch,coast.Mass,coast.Spin,false){State=coast.State,Time=coast.Time};
        if(delay>0)VehiclePackage.Check(sim.CoastFor(delay),"G7e forecast coast");
        AlignStart=new(sim.Time,sim.State);Ignition=AlignStart;
        var path=new List<G7PlanMark>{AlignStart};
        VehiclePackage.Check(sim.Timed(req.Direction,req.Duration),"G7e forecast timed command");
        int steps=0;double nextSample=sim.Time+1;
        while(sim.Busy&&steps++<25000){
            var before=new G7PlanMark(sim.Time,sim.State);int restarts=sim.Restarts;
            sim.Step(G7Maneuver.StepSize);
            if(sim.Restarts>restarts){Ignition=before;path.Add(before);}
            if(sim.Time>=nextSample){path.Add(new(sim.Time,sim.State));nextSample=sim.Time+1;}
        }
        VehiclePackage.Check(!sim.Busy,"G7e finite forecast");
        Cutoff=new(sim.Time,sim.State);path.Add(Cutoff);PoweredPath=path.ToArray();
        MainKg=sim.MainUsed;RcsKg=sim.RcsUsed;Dv=sim.DeliveredDv;Inclination=sim.Inclination;
        AlignSeconds=sim.AlignSeconds;BurnSeconds=sim.BurnSeconds;
        Ignited=sim.Restarts==1;
        Approved=sim.GoalMet&&sim.Restarts==1&&Math.Abs(sim.BurnSeconds-req.Duration)<1e-7&&G7Maneuver.Safe(sim.Conic);
        Reason=Approved?"Forecast complete · ready to execute":sim.Status;
    }
    internal static bool TryCreate(G7Maneuver live,G7PlanRequest req,out G7Planner? plan,out string message)
    {
        plan=null;message="Invalid planning inputs";
        if(live.Busy){message="Wait for the current maneuver to finish";return false;}
        if(!Enum.IsDefined(req.When)||!Enum.IsDefined(req.Direction)||
            !double.IsFinite(req.Duration)||req.Duration<.1||req.Duration>G7Maneuver.MaxBurn||
            !double.IsFinite(req.DelayOrLead)||req.DelayOrLead<0||req.DelayOrLead>172800)return false;
        if(!G7Maneuver.Safe(live.Conic)||live.State.Fuel<=1e-5){message="No safe orbit or propellant";return false;}
        var c=live.Conic;
        double evt=req.When switch{
            G7PlanWhen.AfterDelay=>req.DelayOrLead,
            G7PlanWhen.Periapsis=>c.Ecc<1e-8?double.PositiveInfinity:c.ToPeri,
            G7PlanWhen.Apoapsis=>c.Ecc<1e-8?double.PositiveInfinity:c.ToApo,
            G7PlanWhen.AscendingNode=>live.NodeTime(true),
            G7PlanWhen.DescendingNode=>live.NodeTime(false),
            _=>double.PositiveInfinity};
        if(!double.IsFinite(evt)){message="Selected event undefined on this orbit";return false;}
        // At the exact event, a lead would be in the past. Select its
        // following revolution instead; do not silently clamp the lead.
        if(req.When!=G7PlanWhen.AfterDelay){
            if(req.DelayOrLead>=c.Period){message="Lead must be shorter than one orbital period";return false;}
            if(evt<req.DelayOrLead-1e-8)evt+=c.Period;
        }
        double delay=Math.Max(0,evt-(req.When==G7PlanWhen.AfterDelay?0:req.DelayOrLead));
        if(!double.IsFinite(delay)||delay>172800){message="Schedule is outside the 48 h coast limit";return false;}
        plan=new(live,req,delay,evt);message=plan.Reason;return true;
    }
    // No preview state is copied back into the vehicle. Execute the
    // scheduled coast on the real object, then use the original command.
    internal bool Execute(out string message)
    {
        if(!Current){message="Plan stale or cancelled · preview again";return false;}
        if(!Approved){message="Rejected forecast · revise the command";return false;}
        if(Delay>0&&!Owner.CoastFor(Delay)){message="Scheduled coast failed";return false;}
        if(Owner.State!=AlignStart.State||Owner.Time!=AlignStart.Time){
            Cancelled=true;message="Coast differs from forecast · burn not started";return false;
        }
        if(!Owner.Timed(Request.Direction,Request.Duration)){Cancelled=true;message=Owner.Status;return false;}
        Started=true;message="Scheduled alignment started";return true;
    }
    internal void Cancel(){Cancelled=true;}
}
