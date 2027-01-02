using System;
using System.Linq;
using System.Text.Json;

// G7c uses the existing actual G7b staging/forces, not the planar career state.
// OrbitConic is coordinate-independent except for Inclination; use the actual
// spin axis in this launch-local ECI frame for inclination.
internal sealed class G7OrbitStudy
{
    internal const double Target=250000,Tolerance=10000,VacuumFloor=200000;
    internal readonly G7StagingStudy Flight;
    internal G7FlightModel Active=>Flight.Active;
    internal G7State State=>Coast?.State??Flight.State;
    internal double Time=>Coast?.Time??Flight.Time;
    internal OrbitConic Conic=>Elements(State);
    internal G7OrbitCoast? Coast;
    internal bool Ended=>Coast==null&&Flight.Ended;
    internal bool Success=>Coast!=null;
    internal string Result="Target 250 × 250 km";
    internal double CutoffMassError,PeakLedger;
    internal readonly D3 Spin;
    readonly (double t,double pitch,double path)[] plan;
    readonly Func<double,(double,double)> wind;
    internal bool Guide=true;
    internal static OrbitConic Elements(G7State s)=>new(new(s.P,s.V,s.Fuel));
    internal static double Inclination(OrbitConic c,D3 spin)=>Math.Acos(Math.Clamp(c.Normal.Dot(spin.Unit),-1,1))/G7FlightModel.Deg;
    internal static bool TargetReached(OrbitConic c)=>c.Bound&&c.Peri>=AscentAir.Radius+VacuumFloor&&Math.Abs(c.Peri-AscentAir.Radius-Target)<=Tolerance&&Math.Abs(c.Apo-AscentAir.Radius-Target)<=Tolerance;
    internal G7OrbitStudy(VehiclePackage p,int hull,Func<double,(double,double)>? weather=null,bool fail=false){
        wind=weather??(_=>(0,0));Flight=new(p,weather);Spin=Active.Spin;Active.FailAt=fail?20:double.PositiveInfinity;
        using var doc=JsonDocument.Parse(Godot.FileAccess.GetFileAsString("res://orbit/reference.ovdata"));
        plan=doc.RootElement.GetProperty("fixtures")[hull].GetProperty("points").EnumerateArray().Select(x=>(x.GetProperty("t").GetDouble(),Math.PI/2-x.GetProperty("nose").GetDouble(),Math.Acos(Math.Clamp(x.GetProperty("climb").GetDouble(),-1,1)))).ToArray();
        SetAim();
    }
    void SetAim(){Active.OrbitalAim=Guide?Aim:null;}
    internal D3 Aim(G7State s){
        var (up,east,south)=Active.Frame(s.P);
        double r=s.P.Len,alt=r-AscentAir.Radius,vr=s.V.Dot(up);
        var h=s.P.Cross(s.V);var tangent=h.Len>1?h.Unit.Cross(up):east;
        double vh=s.V.Dot(tangent);
        var (along,across)=wind(alt);var ground=s.V-Spin.Cross(s.P);var relative=ground-east*along-south*across;
        double q=AscentAir.At(alt).Rho*relative.Dot(relative)/2;
        D3 desired;
        if(Active.Stage==1&&q<800&&alt>35000){
            // Finite-time terminal altitude/radial-velocity steering, evaluated
            // from the integrated state. Time remaining is inferred from the
            // actual propellant ledger and estimated transverse velocity deficit.
            var engine=Active.Vehicle.Stages[1];
            double ve=engine.IspVac*AscentAir.G0,flow=engine.ThrustVac/ve,mass=Active.Assembly.Mass(s.Fuel).M;
            double goal=AscentAir.Radius+Target,vc=Math.Sqrt(AscentAir.Mu/goal);
            double need=Math.Max(0,vc-vh);
            double duration=mass/flow*(1-Math.Exp(-need/(ve*.965)));
            double a=engine.ThrustVac/mass,eff=AscentAir.Mu/(r*r)-vh*vh/r;
            double t=Math.Max(6,duration);
            double sin=(6*(goal-r)/(t*t)-4*vr/t+eff)/a;
            // Stable terminal controller rather than singular time-to-go
            // as tangential speed approaches target.
            if(t<12){double weight=(12-t)/6;sin=sin*(1-weight)+weight*(eff-vr/3+(goal-r)/24)/a;}
            sin=Math.Clamp(sin,-.55,.95);
            desired=up*sin+tangent*Math.Sqrt(1-sin*sin);
        }else{
            double time=Active.Time;
            int lo=0,hi=plan.Length-1;
            while(hi-lo>1){int k=(lo+hi)/2;if(plan[k].t<=time)lo=k;else hi=k;}
            var a=plan[lo];var b=plan[hi];double f=Math.Clamp((time-a.t)/(b.t-a.t),0,1);
            double path=Math.Atan2(ground.Dot(east),ground.Dot(up)),refPath=a.path+(b.path-a.path)*f;
            double pitch=a.pitch+(b.pitch-a.pitch)*f+Math.Clamp((refPath-path)*.65,-4*G7FlightModel.Deg,4*G7FlightModel.Deg);
            if(alt<150)pitch=0;
            desired=up*Math.Cos(pitch)+east*Math.Sin(pitch);
        }
        // Aerodynamic incidence protection from actual relative air, including
        // crosswind. Clamp in 3D rather than projecting back to a pitch plane.
        if(q>800&&relative.Len>35){
            var v=relative.Unit;double angle=Math.Acos(Math.Clamp(v.Dot(desired),-1,1));
            double max=Math.Min(12,Active.Assembly.Hold*550/Math.Max(1,q))*G7FlightModel.Deg;
            if(angle>max){var side=(desired-v*v.Dot(desired)).Unit;desired=v*Math.Cos(max)+side*Math.Sin(max);}
        }
        return desired.Unit;
    }
    internal bool ToggleEngine(){
        if(Coast!=null||Ended)return false;
        bool was=Active.EngineOn;bool ok=Flight.ToggleEngine();
        if(ok&&was)BeginCoast();return ok;
    }
    internal void Step(double dt){
        if(Coast!=null||Ended||dt<=0)return;
        SetAim();
        Flight.Step(dt);SetAim();
        PeakLedger=Math.Max(PeakLedger,Math.Abs(Flight.MassLedger));
        if(Active.Stage==1&&!Flight.Ended&&Active.EngineOn&&Guide&&Active.Auto){
            var c=Conic;
            // Cut on measured elements, never altitude alone. Aim at an
            // energy target, but do not cut if eccentricity is outside band.
            double eGoal=-AscentAir.Mu/(2*(AscentAir.Radius+Target));
            if(c.Energy>=eGoal&&TargetReached(c)){
                Flight.ToggleEngine();Flight.Log("Orbital insertion cutoff");
                BeginCoast();
            }else if(c.Energy>eGoal+150000&&c.Apo>AscentAir.Radius+Target+Tolerance){
                Flight.ToggleEngine();Active.Ended=true;Result="Insertion missed · energy overshoot";Active.Status=Result;
            }
        }
        if(Flight.Ended&&!Success)Result=Active.Status;
    }
    // Manual cutoff can enter coast only on a conic meeting same target band.
    internal bool BeginCoast(){
        if(Coast!=null||Flight.Ended||Active.Stage!=1||Active.EngineOn||!TargetReached(Conic))return false;
        Active.T=Active.Evaluate(State,true).telemetry;
        CutoffMassError=Math.Abs(Flight.MassLedger);
        var m=Active.Assembly.Mass(State.Fuel);
        Coast=new(State,Time,m,Spin);
        Result="Target orbit acquired · vacuum coast";
        return true;
    }
}

// Exact two-body translation from the original cutoff state, with torque-free
// rigid-body attitude evolved independently. No fabricated position/velocity
// or propellant changes at the transition. No atmosphere below 200 km assumed.
internal sealed class G7OrbitCoast
{
    internal readonly G7State Initial;
    internal readonly double Epoch;
    internal readonly G7Mass Mass;
    internal readonly OrbitConic Conic;
    internal readonly D3 Spin;
    internal G7State State;
    internal double Time;
    internal G7OrbitCoast(G7State state,double t,G7Mass mass,D3 spin,bool requireInsertionTarget=true){
        Initial=State=state;Time=Epoch=t;Mass=mass;Spin=spin;Conic=G7OrbitStudy.Elements(state);
        VehiclePackage.Check(requireInsertionTarget?G7OrbitStudy.TargetReached(Conic):Conic.Bound&&Conic.Peri>=AscentAir.Radius+G7OrbitStudy.VacuumFloor,"G7 invalid coast handoff");
    }
    internal double Elapsed=>Time-Epoch;
    internal int Revolutions=>(int)Math.Floor(Elapsed/Conic.Period+1e-10);
    internal double DeltaV(double isp)=>isp*AscentAir.G0*Math.Log(Mass.M/(Mass.M-Initial.Fuel));
    internal void Advance(double dt){
        if(!double.IsFinite(dt)||dt<=0||dt>600)throw new ArgumentOutOfRangeException(nameof(dt));
        // Attitude: RK4 of Euler's torque-free rigid-body equations. Bound
        // angular increments independent of time-warp and keep quaternion unit.
        double left=dt;var q=State.Q;var w=State.W;
        D3 F(D3 x)=>G7FlightModel.AngularAcceleration(Mass.I,x,default);
        G7Q Q(G7Q a,D3 b)=>G7FlightModel.QRate(a,b);
        while(left>1e-10){
            double h=Math.Min(left,Math.Min(.5,.04/Math.Max(.04,w.Len)));
            var a=F(w);var qa=Q(q,w);
            var b=F(w+a*(h/2));var qb=Q(q+qa*(h/2),w+a*(h/2));
            var c=F(w+b*(h/2));var qc=Q(q+qb*(h/2),w+b*(h/2));
            var d=F(w+c*h);var qd=Q(q+qc*h,w+c*h);
            w+=(a+b*2+c*2+d)*(h/6);q=(q+(qa+qb*2+qc*2+qd)*(h/6)).Unit;
            left-=h;
        }
        Time+=dt;var o=Conic.At(Elapsed,Initial.Fuel);
        State=new(o.P,o.V,q,w,Initial.Fuel);
    }
}
