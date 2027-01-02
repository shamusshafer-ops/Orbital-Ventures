using System;
using System.Collections.Generic;

// An independent, passive *training target* on its own central-gravity
// trajectory. The chaser is the genuine G7c/d/e upper-stage object.
internal readonly record struct G7Relative(D3 InertialP,D3 InertialV,D3 RtnP,D3 RtnV,double Range,double RangeRate);
internal readonly record struct G7Clearance(double ClosestSample,double ClosestTime,double LowerBound,D3[] Trail);
internal sealed class G7Target
{
    internal readonly OrbitState Initial;
    internal readonly OrbitConic Orbit;
    internal readonly double Epoch;
    internal readonly string Name;
    internal const double Hold=2000,KeepOut=500;
    internal static readonly D3 Waypoint=new(0,-Hold,0);
    internal const double RelativeGravityBound=2*AscentAir.Mu/((AscentAir.Radius+G7Maneuver.Floor)*(AscentAir.Radius+G7Maneuver.Floor));
    internal G7Target(OrbitState state,double epoch,string name){
        Initial=state;Orbit=new(state);Epoch=epoch;Name=name;
        VehiclePackage.Check(G7Maneuver.Safe(Orbit),"G7f target must be on safe bound orbit");
    }
    internal static G7Target Create(G7Maneuver flight,int scenario){
        // Preserve the real chaser. Place a passive target 25 km ahead in
        // phase on the parent conic, optionally rotate that target's entire
        // orbit about the initial radial axis. Its trajectory is thereafter
        // independent of chaser thrust and the rendering frame.
        var c=flight.Conic;double lead=25000/flight.State.V.Len;
        var s=c.At(lead,0);
        if(scenario==1){
            var q=G7Q.Axis(flight.State.P.Unit,.045*G7FlightModel.Deg);
            s=new(q.Rotate(s.P),q.Rotate(s.V),0);
        }
        return new(s,flight.Time,scenario==1?"Inclined survey satellite":"Co-orbital survey satellite");
    }
    internal OrbitState At(double t)=>t==Epoch?Initial:Orbit.At(t-Epoch,0);
    internal G7Relative Relative(G7State s,double t){
        var a=new OrbitState(s.P,s.V,s.Fuel);var b=At(t);var p=a.P-b.P;var v=a.V-b.V;
        var (r,u)=Rtn.At(b).Relative(a,b);
        return new(p,v,r,u,p.Len,p.Len>1e-12?p.Dot(v)/p.Len:0);
    }
    internal D3 HoldAt(double t){var s=At(t);return s.P+Rtn.At(s).ToWorld(Waypoint);}
    // Distance of the closest point on the chord minus a conservative
    // curvature bound for a twice differentiable relative trajectory:
    // ||r(t)-linear(t)|| <= a_max * h^2 / 8. Both objects stay above the
    // vacuum floor, so their summed gravity magnitudes bound acceleration.
    internal static double SegmentLower(D3 p,D3 q,double h,double acceleration){
        var d=q-p;double u=d.Dot(d)>0?Math.Clamp(-p.Dot(d)/d.Dot(d),0,1):0;
        return (p+d*u).Len-acceleration*h*h/8-1e-6;
    }
    internal G7Clearance Scan(OrbitConic chaser,double start,double seconds){
        VehiclePackage.Check(G7Maneuver.Safe(chaser)&&seconds>=0&&double.IsFinite(seconds)&&seconds<=172800,"G7f invalid coast scan");
        var a=chaser.At(0,0);var b=At(start);
        D3 previous=a.P-b.P;double nearest=previous.Len,when=start,lower=nearest;
        var trail=new List<D3>{Rtn.At(b).ToLocal(previous)};
        double elapsed=0;
        int stride=Math.Max(1,(int)Math.Ceiling(seconds/5/300)),i=0;
        while(elapsed<seconds-1e-9){
            double h=Math.Min(5,seconds-elapsed);elapsed+=h;
            a=chaser.At(elapsed,0);b=At(start+elapsed);var p=a.P-b.P;
            lower=Math.Min(lower,SegmentLower(previous,p,h,RelativeGravityBound));
            if(p.Len<nearest){nearest=p.Len;when=start+elapsed;}
            if(++i%stride==0||elapsed>=seconds-1e-9)trail.Add(Rtn.At(b).ToLocal(p));
            previous=p;
        }
        return new(nearest,when,Math.Max(0,lower),trail.ToArray());
    }
}
internal enum G7RendezvousMode {Intercept,MatchVelocity}
internal readonly record struct G7RendezvousShot(G7State Cutoff,double Time,double Duration,double Align,double Main,double Rcs,double Dv,double LowerBound,double NearestSample,D3[] Trail);
internal sealed class G7RendezvousPlan
{
    internal readonly G7Maneuver Owner;
    internal readonly G7Target Target;
    internal readonly G7RendezvousMode Mode;
    internal readonly G7State Initial,Arrival;
    internal readonly double Epoch,ArrivalTime,MainBefore,RcsBefore,DvBefore;
    internal readonly int BeforeEvents,BeforeCompleted,BeforeRestarts,Evaluations;
    internal readonly D3 Vector;
    internal readonly G7RendezvousShot Shot;
    internal readonly G7Clearance Clearance;
    internal readonly double Error;
    internal readonly bool Approved;
    internal readonly string Reason;
    internal bool Started,Arrived,Cancelled;
    internal bool Current=>!Started&&!Cancelled&&!Owner.Busy&&Owner.State==Initial&&Owner.Time==Epoch&&Owner.Events.Count==BeforeEvents&&Owner.Completed==BeforeCompleted&&Owner.Restarts==BeforeRestarts&&Owner.MainUsed==MainBefore&&Owner.RcsUsed==RcsBefore&&Owner.DeliveredDv==DvBefore;
    internal bool CutoffMatches=>Started&&!Cancelled&&!Owner.Busy&&Owner.GoalMet&&Owner.Completed==BeforeCompleted+1&&Owner.Restarts==BeforeRestarts+1&&Owner.State==Shot.Cutoff&&Owner.Time==Shot.Time;
    internal bool ArrivalMatches=>Arrived&&!Cancelled&&Owner.State==Arrival&&Owner.Time==ArrivalTime;
    internal double CoastSeconds=>Math.Max(0,ArrivalTime-Shot.Time);
    internal double LowerBound=>Math.Min(Shot.LowerBound,Clearance.LowerBound);
    internal G7Relative Predicted=>Target.Relative(Arrival,ArrivalTime);
    internal const double InterceptTolerance=12,MatchTolerance=.08;
    G7RendezvousPlan(G7Maneuver owner,G7Target target,G7RendezvousMode mode,D3 vector,G7RendezvousShot shot,G7State arrival,double arrivalTime,G7Clearance clearance,double error,int evaluations,bool approved,string reason){
        Owner=owner;Target=target;Mode=mode;Initial=owner.State;Epoch=owner.Time;BeforeEvents=owner.Events.Count;BeforeCompleted=owner.Completed;BeforeRestarts=owner.Restarts;
        MainBefore=owner.MainUsed;RcsBefore=owner.RcsUsed;DvBefore=owner.DeliveredDv;
        Vector=vector;Shot=shot;Arrival=arrival;ArrivalTime=arrivalTime;Clearance=clearance;Error=error;Evaluations=evaluations;Approved=approved;Reason=reason;
    }
    internal static G7Maneuver Copy(G7Maneuver live)=>new(live.Vehicle,live.State,live.Time,live.Spin,live.Hood);
    // Direction and duration are optimization variables expressed by an
    // equivalent delta-v vector. No impulse is ever applied to a live
    // vessel (or a finite forecast). The rocket equation provides only a
    // parameterization of the finite engine firing time.
    internal static bool Finite(G7Maneuver live,G7Target target,D3 dv,out G7Maneuver sim,out G7RendezvousShot shot){
        sim=Copy(live);shot=default;
        double ve=live.Vehicle.Stages[1].IspVac*AscentAir.G0,flow=live.Vehicle.Stages[1].ThrustVac/ve;
        double used=live.Mass.M*(1-Math.Exp(-dv.Len/ve));
        double duration=used/flow;
        if(!double.IsFinite(duration)||duration<G7Maneuver.StepSize||duration>G7Maneuver.MaxBurn||used>=live.State.Fuel)return false;
        if(!sim.TimedVector(dv,duration))return false;
        var read=target.Relative(sim.State,sim.Time);var rel=read.InertialP;
        var trail=new List<D3>{read.RtnP};double nextSample=sim.Time+1;
        double lo=rel.Len,near=rel.Len;
        double bound=G7Target.RelativeGravityBound+live.Vehicle.Stages[1].ThrustVac/(live.Mass.M-live.State.Fuel);
        int steps=0;
        while(sim.Busy&&steps++<25000){
            double t=sim.Time;sim.Step(G7Maneuver.StepSize);
            read=target.Relative(sim.State,sim.Time);var p=read.InertialP;
            if(sim.Time>=nextSample){trail.Add(read.RtnP);nextSample=sim.Time+1;}
            lo=Math.Min(lo,G7Target.SegmentLower(rel,p,sim.Time-t,bound));near=Math.Min(near,p.Len);rel=p;
        }
        if(sim.Busy||!sim.GoalMet||sim.Restarts!=1||Math.Abs(sim.BurnSeconds-duration)>1e-7)return false;
        trail.Add(read.RtnP);
        shot=new(sim.State,sim.Time,duration,sim.AlignSeconds,sim.MainUsed,sim.RcsUsed,sim.DeliveredDv,Math.Max(0,lo),near,trail.ToArray());
        return true;
    }
    // Bounded damped shooting solver. The impulse-only conic below is
    // *only* a seed; every accepted solution is re-solved/verified using
    // actual 100 Hz finite burns and attitude alignment.
    delegate bool Residual(D3 x,out D3 error);
    static bool Solve(Residual evaluate,ref D3 x,double tol,int iterations,double step,out D3 error){
        if(!evaluate(x,out error)){error=new(double.PositiveInfinity,0,0);return false;}
        for(int i=0;i<iterations&&error.Len>tol;i++){
            // local state copies avoid capturing ref/out parameters.
            var origin=x;var old=error;
            bool Column(D3 axis,out D3 col){
                if(evaluate(origin+axis*step,out var e)){col=(e-old)/step;return true;}
                if(evaluate(origin-axis*step,out e)){col=(old-e)/step;return true;}
                col=default;return false;
            }
            if(!Column(new(1,0,0),out var a)||!Column(new(0,1,0),out var b)||!Column(new(0,0,1),out var c))break;
            double det=a.Dot(b.Cross(c));if(!double.IsFinite(det)||Math.Abs(det)<1e-10*Math.Max(1,a.Len*b.Len*c.Len))break;
            var rhs=old*(-1);
            var dx=new D3(rhs.Dot(b.Cross(c)),a.Dot(rhs.Cross(c)),a.Dot(b.Cross(rhs)))/det;
            if(!double.IsFinite(dx.Len))break;
            if(dx.Len>50)dx=dx.Unit*50;
            bool improved=false;
            for(int k=0;k<7;k++){
                var next=origin+dx/Math.Pow(2,k);
                if(evaluate(next,out var e)&&e.Len<old.Len){x=next;error=e;improved=true;break;}
            }
            if(!improved)break;
        }
        return error.Len<=tol;
    }
    internal static bool TryCreate(G7Maneuver live,G7Target target,G7RendezvousMode mode,double seconds,out G7RendezvousPlan? plan,out string status){
        plan=null;status="Invalid rendezvous inputs";
        if(!Enum.IsDefined(mode)||live.Busy||live.State.Fuel<=1e-5||!G7Maneuver.Safe(live.Conic)||!double.IsFinite(seconds))return false;
        if(mode==G7RendezvousMode.MatchVelocity&&seconds!=0)return false;
        if(mode==G7RendezvousMode.Intercept&&(seconds<600||seconds>3600))return false;
        var start=target.Relative(live.State,live.Time);
        if(start.Range<G7Target.KeepOut){status="Inside training keep-out zone · no automated burn";return false;}
        if(mode==G7RendezvousMode.MatchVelocity&&(start.Range>10000||start.RangeRate<-60||start.RtnV.Len<.1)){status="Velocity match requires 0.5–10 km range and measurable relative drift";return false;}
        double end=live.Time+seconds;
        D3 goal=mode==G7RendezvousMode.Intercept?target.HoldAt(end):default;
        D3 vector;
        if(mode==G7RendezvousMode.Intercept){
            // Solve the idealized osculating conic endpoint to initialize
            // the finite shooting algorithm. Choose bounded trajectories.
            var free=live.Conic.At(seconds,0);
            vector=(goal-free.P)/seconds;
            bool Ideal(D3 x,out D3 e){
                var c=new OrbitConic(new(live.State.P,live.State.V+x,0));e=default;
                if(!G7Maneuver.Safe(c))return false;e=c.At(seconds,0).P-goal;return double.IsFinite(e.Len);
            }
            if(!Solve(Ideal,ref vector,2,10,.1,out _)){status="No safe preliminary transfer for this horizon · try another";return false;}
        }else vector=Rtn.At(target.At(live.Time)).ToWorld(start.RtnV)*(-1);
        int evaluations=0;
        bool Actual(D3 x,out D3 e){
            evaluations++;e=default;
            if(!Finite(live,target,x,out var trial,out var cut))return false;
            if(mode==G7RendezvousMode.Intercept){
                if(cut.Time>=end)return false;e=trial.Conic.At(end-cut.Time,0).P-goal;
            }else e=target.Relative(cut.Cutoff,cut.Time).RtnV;
            return double.IsFinite(e.Len);
        }
        double tol=mode==G7RendezvousMode.Intercept?InterceptTolerance:MatchTolerance;
        bool solved=Solve(Actual,ref vector,tol*.5,9,.08,out var residual);
        if(!solved&&residual.Len>tol) {status="Finite target solver did not converge · revise the transfer";return false;}
        evaluations++;
        if(!Finite(live,target,vector,out var sim,out var shot)){status="Finite burn unavailable · check fuel or orbit";return false;}
        double lag=mode==G7RendezvousMode.Intercept?end-shot.Time:0;
        if(lag<0){status="Transfer horizon expired during alignment";return false;}
        var scan=target.Scan(sim.Conic,sim.Time,lag);
        if(lag>1e-9)VehiclePackage.Check(sim.CoastFor(lag),"G7f forecast arrival coast");
        var arrival=target.Relative(sim.State,sim.Time);
        double error=mode==G7RendezvousMode.Intercept?(arrival.RtnP-G7Target.Waypoint).Len:arrival.RtnV.Len;
        bool clear=Math.Min(shot.LowerBound,scan.LowerBound)>=G7Target.KeepOut;
        bool approved=error<=tol&&clear;
        status=!clear?"Forecast crosses keep-out zone · execution blocked":!approved?"Residual exceeds targeting tolerance · revise plan":"Finite forecast ready · clearance verified";
        plan=new(live,target,mode,vector,shot,sim.State,sim.Time,scan,error,evaluations,approved,status);
        return true;
    }
    internal bool Execute(out string status){
        if(!Current||!Approved){status="Plan stale, cancelled or blocked";return false;}
        if(!Owner.TimedVector(Vector,Shot.Duration)){status=Owner.Status;return false;}
        Started=true;status="Executing finite target burn";return true;
    }
    internal bool CoastToArrival(out string status){
        if(!CutoffMatches||Arrived){status="Cutoff differs, plan cancelled or arrival already completed";return false;}
        if(CoastSeconds>1e-9&&!Owner.CoastFor(CoastSeconds)){status="Coast refused";return false;}
        Arrived=true;status=ArrivalMatches?"Arrival matches forecast":"Arrival differs from forecast";
        return ArrivalMatches;
    }
    internal void Cancel()=>Cancelled=true;
}
