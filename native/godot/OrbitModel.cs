using System;
using System.Collections.Generic;
using System.Linq;

// Earth-centred inertial SI coordinates, right-handed equatorial XYZ.
// All authoritative orbital calculations use double precision, never rendering vectors.
internal readonly record struct D3(double X,double Y,double Z)
{
    internal double Len=>Math.Sqrt(Dot(this));
    internal double Dot(D3 b)=>X*b.X+Y*b.Y+Z*b.Z;
    internal D3 Cross(D3 b)=>new(Y*b.Z-Z*b.Y,Z*b.X-X*b.Z,X*b.Y-Y*b.X);
    internal D3 Unit=>Len>1e-14?this/Len:default;
    public static D3 operator +(D3 a,D3 b)=>new(a.X+b.X,a.Y+b.Y,a.Z+b.Z);
    public static D3 operator -(D3 a,D3 b)=>new(a.X-b.X,a.Y-b.Y,a.Z-b.Z);
    public static D3 operator *(D3 a,double k)=>new(a.X*k,a.Y*k,a.Z*k);
    public static D3 operator /(D3 a,double k)=>a*(1/k);
}
internal readonly record struct OrbitState(D3 P,D3 V,double Fuel);
internal sealed class OrbitConic
{
    internal const double Mu=AscentAir.Mu,R=AscentAir.Radius,Tau=2*Math.PI;
    internal readonly double Energy,H,Ecc,SemiMajor,Peri,Apo,Period,Inclination,Mean,MeanRate,RadialSpeed,TangentialSpeed;
    internal readonly D3 PeriAxis,SideAxis,Normal;
    internal readonly bool Bound,Valid;
    internal OrbitConic(OrbitState s){
        double r=s.P.Len,v2=s.V.Dot(s.V);var h=s.P.Cross(s.V);H=h.Len;Energy=v2/2-Mu/r;
        var ev=s.V.Cross(h)/Mu-s.P.Unit;Ecc=ev.Len;Normal=h.Unit;
        Inclination=Math.Acos(Math.Clamp(Normal.Z,-1,1));
        RadialSpeed=s.V.Dot(s.P.Unit);TangentialSpeed=H/r;
        Valid=double.IsFinite(Energy)&&r>0&&H>1&&double.IsFinite(Ecc);
        Bound=Valid&&Energy<0&&Ecc<1;
        SemiMajor=Energy==0?double.PositiveInfinity:-Mu/(2*Energy);
        Peri=Valid?H*H/Mu/(1+Ecc):0;
        Apo=Bound?SemiMajor*(1+Ecc):double.PositiveInfinity;
        Period=Bound?Tau*Math.Sqrt(SemiMajor*SemiMajor*SemiMajor/Mu):double.PositiveInfinity;
        PeriAxis=Ecc>1e-10?ev.Unit:s.P.Unit;
        SideAxis=Normal.Cross(PeriAxis).Unit;
        MeanRate=Bound?Tau/Period:0;
        if(Bound){
            double eccAnom=Math.Atan2(s.P.Dot(SideAxis)/(SemiMajor*Math.Sqrt(1-Ecc*Ecc)),s.P.Dot(PeriAxis)/SemiMajor+Ecc);
            Mean=Mod(eccAnom-Ecc*Math.Sin(eccAnom));
        }else Mean=0;
    }
    internal static double Mod(double x){double a=x%Tau;return a<0?a+Tau:a;}
    internal double ToApo=>Bound?Mod(Math.PI-Mean)/MeanRate:double.PositiveInfinity;
    internal double ToPeri=>Bound?Mod(-Mean)/MeanRate:double.PositiveInfinity;
    internal bool Safe=>Bound&&Peri>=R+150000;
    internal OrbitState At(double dt,double fuel){
        if(!Bound||!double.IsFinite(dt))throw new InvalidOperationException("Only bound conics can coast analytically");
        double m=Mod(Mean+MeanRate*dt);
        // Monotone equation E - e sin(E) = M; bisection with guaranteed root bracket.
        double lo=0,hi=Tau;
        for(int j=0;j<60;j++){double x=(lo+hi)/2;if(x-Ecc*Math.Sin(x)>m)hi=x;else lo=x;}
        double e=(lo+hi)/2,c=Math.Cos(e),s=Math.Sin(e),b=Math.Sqrt(1-Ecc*Ecc);
        var p=PeriAxis*(SemiMajor*(c-Ecc))+SideAxis*(SemiMajor*b*s);
        var v=(PeriAxis*(-s)+SideAxis*(b*c))*(SemiMajor*MeanRate/(1-Ecc*c));
        return new(p,v,fuel);
    }
    internal D3 Point(double anomaly){
        double r=H*H/Mu/(1+Ecc*Math.Cos(anomaly));return (PeriAxis*Math.Cos(anomaly)+SideAxis*Math.Sin(anomaly))*r;
    }
}
internal enum BurnDirection {Prograde,Retrograde,RadialOut,RadialIn,Normal,AntiNormal,Tangent,AntiTangent}
internal sealed class OrbitSession
{
    internal static OrbitSession? Pending;
    internal readonly string VehicleName;
    internal readonly double DryMass,Thrust,Isp,InitialFuel,InitialTime;
    internal OrbitState State;
    internal double Time,Consumed,BurnSeconds;
    internal string Status="Orbital cutoff";
    internal readonly List<string> Log=new();
    internal OrbitConic Conic=>new(State);
    internal double Mass=>DryMass+State.Fuel;
    internal double DeltaV=>Isp*AscentAir.G0*Math.Log(Mass/DryMass);
    internal OrbitSession(string name,OrbitState state,double dry,double thrust,double isp,double time){
        VehicleName=name;State=state;DryMass=dry;Thrust=thrust;Isp=isp;Time=InitialTime=time;InitialFuel=state.Fuel;
        VehiclePackage.Check(dry>0&&thrust>0&&isp>0&&state.Fuel>=0&&state.P.Len>AscentAir.Radius,"orbital session ledger");
    }
    internal static OrbitSession FromAscent(AscentModel a){
        VehiclePackage.Check(a.Stage==1&&!a.EngineOn&&a.OrbitalPilot?.Complete==true,"handoff requires actual cutoff");
        // Embed the ascent plane into a nominal 28.5° inclination. Earth launch longitude
        // and full heading are not simulated by the previous planar integrator.
        double i=28.5*Math.PI/180;D3 Lift(A2 v)=>new(v.Y,v.X*Math.Cos(i),v.X*Math.Sin(i));
        var o=new OrbitSession(a.Vehicle.Name,new(Lift(a.State.P),Lift(a.State.V),a.State.Fuel),a.Mass.M-a.State.Fuel,a.Vehicle.Stages[1].ThrustVac,a.Vehicle.Stages[1].IspVac,a.Time);
        o.Log.Add("Ascent cutoff · live inertial state");return o;
    }
    internal static OrbitSession Training(){
        double r=AscentAir.Radius+200000;return new("Orbital practice upper stage",new(new(r,0,0),new(0,Math.Sqrt(AscentAir.Mu/r)*Math.Cos(28.5*Math.PI/180),Math.Sqrt(AscentAir.Mu/r)*Math.Sin(28.5*Math.PI/180)),1800),2000,114000,353.1,0);
    }
    internal void Add(string s){Status=s;Log.Add($"T+{Time:F1} s · {s}");}
    // Coast safety: never advance through Earth or the study's 150 km vacuum floor.
    internal bool Coast(double dt){
        if(dt<=0||!double.IsFinite(dt))return false;var c=Conic;
        if(!c.Bound||State.P.Len<AscentAir.Radius+150000)return false;
        if(!c.Safe){
            // An unsafe orbit may coast outbound only as far as the next apoapsis.
            if(c.RadialSpeed<=0||dt>c.ToApo+1e-5)return false;
        }
        State=c.At(dt,State.Fuel);Time+=dt;return true;
    }
    internal bool ToApo(){
        var c=Conic;
        if(!c.Bound||c.Ecc<1e-8)return false;
        if(Math.Abs(c.RadialSpeed)<.05&&Math.Abs(State.P.Len-c.Apo)<10){Add("Already at apoapsis");return true;}
        if(!Coast(c.ToApo))return false;Add("Coasted to apoapsis");return true;
    }
    internal bool ToPeri(){
        var c=Conic;if(!c.Safe||c.Ecc<1e-8)return false;
        if(Math.Abs(c.RadialSpeed)<.05&&Math.Abs(State.P.Len-c.Peri)<10){Add("Already at periapsis");return true;}
        if(!Coast(c.ToPeri))return false;Add("Coasted to periapsis");return true;
    }
    static D3 Direction(OrbitState s,BurnDirection d){
        var radial=s.P.Unit;var normal=s.P.Cross(s.V).Unit;var tangent=normal.Cross(radial).Unit;
        return d switch{BurnDirection.Prograde=>s.V.Unit,BurnDirection.Retrograde=>s.V.Unit*(-1),BurnDirection.RadialOut=>radial,BurnDirection.RadialIn=>radial*(-1),BurnDirection.Normal=>normal,BurnDirection.AntiNormal=>normal*(-1),BurnDirection.Tangent=>tangent,_=>tangent*(-1)};
    }
    static D3 Gravity(D3 p)=>p*(-AscentAir.Mu/Math.Pow(p.Len,3));
    // Finite vacuum burn with midpoint force update, exact constant mass-flow ledger.
    OrbitState BurnAt(OrbitState s,double dt,BurnDirection d){
        double flow=Thrust/(Isp*AscentAir.G0),fuel0=s.Fuel,midMass=DryMass+fuel0-flow*dt/2;
        var a0=Gravity(s.P)+Direction(s,d)*(Thrust/(DryMass+fuel0));
        var mid=new OrbitState(s.P+s.V*(dt/2),s.V+a0*(dt/2),fuel0-flow*dt/2);
        var a=Gravity(mid.P)+Direction(mid,d)*(Thrust/midMass);
        return new(s.P+mid.V*dt,s.V+a*dt,Math.Max(0,fuel0-flow*dt));
    }
    internal bool Burn(BurnDirection d,double seconds){
        if(seconds<=0||!double.IsFinite(seconds)||seconds>300||State.Fuel<=0||State.P.Len<AscentAir.Radius+150000)return false;
        double flow=Thrust/(Isp*AscentAir.G0),left=Math.Min(seconds,State.Fuel/flow),start=State.Fuel;
        while(left>1e-8){double h=Math.Min(.02,left);var next=BurnAt(State,h,d);if(next.P.Len<AscentAir.Radius+150000)break;State=next;Time+=h;BurnSeconds+=h;left-=h;}
        Consumed+=start-State.Fuel;Add($"Finite {d} burn · {start-State.Fuel:F2} kg");return start>State.Fuel;
    }
    bool BurnUntil(BurnDirection d,Func<OrbitState,double> residual,string label,double maxSeconds=180){
        if(State.Fuel<=0||State.P.Len<AscentAir.Radius+150000)return false;
        double init=residual(State),start=State.Fuel,flow=Thrust/(Isp*AscentAir.G0),left=Math.Min(maxSeconds,State.Fuel/flow);
        if(!double.IsFinite(init)||init<=0)return false;
        bool reached=false;
        while(left>1e-8){
            double h=Math.Min(.02,left);var next=BurnAt(State,h,d);if(next.P.Len<AscentAir.Radius+150000)break;
            if(residual(next)<=0){double lo=0,hi=h;for(int j=0;j<24;j++){double mid=(lo+hi)/2;if(residual(BurnAt(State,mid,d))>0)lo=mid;else hi=mid;}h=hi;next=BurnAt(State,h,d);reached=true;}
            State=next;Time+=h;BurnSeconds+=h;left-=h;if(reached)break;
        }
        Consumed+=start-State.Fuel;
        Add(reached?label:$"{label} · fuel/time limit");return reached;
    }
    internal bool RaiseApo(double meters){
        var c=Conic;if(!c.Safe||meters<=0||meters>500000)return false;
        double goal=c.Apo+meters;
        return BurnUntil(BurnDirection.Prograde,s=>goal-new OrbitConic(s).Apo,"Apoapsis raised");
    }
    internal bool Circularize(){
        var c=Conic;
        if(!c.Bound||State.P.Len<AscentAir.Radius+150000||Math.Abs(c.RadialSpeed)>35||Math.Abs(State.P.Len-c.Apo)>1000)return false;
        double error=Math.Sqrt(AscentAir.Mu/State.P.Len)-c.TangentialSpeed;
        if(Math.Abs(error)<.05){Add("Already near circular");return true;}
        double sign=Math.Sign(error);
        return BurnUntil(sign>0?BurnDirection.Tangent:BurnDirection.AntiTangent,s=>sign*(Math.Sqrt(AscentAir.Mu/s.P.Len)-new OrbitConic(s).TangentialSpeed),"Circularization cutoff",100);
    }
}
