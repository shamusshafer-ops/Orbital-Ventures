using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;

// Numerical flight state is double precision, independent of Godot transform precision.
// Inertial XY plane; X downrange, Earth centre at (0,0), Y radial at launch.
// Angle measured clockwise from +Y. This is deliberately the first planar powered-flight study.
internal readonly record struct A2(double X,double Y)
{
    internal double Len=>Math.Sqrt(X*X+Y*Y);
    internal A2 Unit=>Len>1e-12?this/Len:new(0,1);
    internal A2 Right=>new(Y,-X);
    internal double Dot(A2 o)=>X*o.X+Y*o.Y;
    internal double Moment(A2 f)=>Y*f.X-X*f.Y;
    public static A2 operator +(A2 a,A2 b)=>new(a.X+b.X,a.Y+b.Y);
    public static A2 operator -(A2 a,A2 b)=>new(a.X-b.X,a.Y-b.Y);
    public static A2 operator *(A2 a,double k)=>new(a.X*k,a.Y*k);
    public static A2 operator /(A2 a,double k)=>a*(1/k);
}
internal readonly record struct AirSample(double Rho,double P,double Sound);
internal static class AscentAir
{
    internal const double Radius=6371000,Mu=3.986004418e14,G0=9.80665,P0=101325,Spin=7.2921159e-5;
    const double R=287.053,Gamma=1.4;
    static readonly double[] H={0,11000,20000,32000,47000,51000,71000},T={288.15,216.65,216.65,228.65,270.65,270.65,214.65},L={-.0065,0,.001,.0028,0,-.0028,-.002};
    static readonly double[] High={86000,90000,100000,110000,120000,130000,140000,150000,180000,200000},Density={6.958e-6,3.416e-6,5.604e-7,9.708e-8,2.222e-8,8.152e-9,3.831e-9,2.076e-9,5.194e-10,2.541e-10};
    static readonly double[] Mach={0,.6,.8,.95,1.1,1.3,1.5,2,3,4,5,8},CdValues={.30,.28,.30,.42,.54,.52,.47,.38,.28,.23,.20,.18};
    static readonly double[] P=MakePressure();
    static readonly AirSample[] Table=Enumerable.Range(0,2001).Select(i=>i==2000?new AirSample(0,0,274):Exact(i*100)).ToArray();
    static double[] MakePressure(){var p=new double[H.Length];p[0]=P0;for(int i=1;i<p.Length;i++){var d=H[i]-H[i-1];var l=L[i-1];var t=T[i-1];p[i]=p[i-1]*(l==0?Math.Exp(-G0*d/(R*t)):Math.Pow(1+l*d/t,-G0/(R*l)));}return p;}
    internal static AirSample Exact(double z){
        z=Math.Max(0,z);if(z<86000){double h=z*6356766/(6356766+z);int i=H.Length-1;while(i>0&&h<H[i])i--;double d=h-H[i],t=T[i]+L[i]*d,p=P[i]*(L[i]==0?Math.Exp(-G0*d/(R*T[i])):Math.Pow(t/T[i],-G0/(R*L[i])));return new(p/(R*t),p,Math.Sqrt(Gamma*R*t));}
        int j=0;while(j<High.Length-2&&z>=High[j+1])j++;return new(Density[j]*Math.Pow(Density[j+1]/Density[j],(z-High[j])/(High[j+1]-High[j])),0,274);
    }
    internal static AirSample At(double h){if(h>=200000)return new(0,0,274);double f=Math.Max(0,h)/100;int i=(int)f;double k=f-i;var a=Table[i];var b=Table[i+1];return new(a.Rho+(b.Rho-a.Rho)*k,a.P+(b.P-a.P)*k,a.Sound+(b.Sound-a.Sound)*k);}
    internal static double Cd(double m){if(m>=8)return .18;int i=0;while(m>=Mach[i+1])i++;return CdValues[i]+(CdValues[i+1]-CdValues[i])*(m-Mach[i])/(Mach[i+1]-Mach[i]);}
    internal static (double thrust,double flow) Engine(VehicleStage e,double pressure,double level){
        double k=1-Math.Clamp(pressure/P0,0,1),f=e.ThrustSL+(e.ThrustVac-e.ThrustSL)*k,isp=e.IspSL+(e.IspVac-e.IspSL)*k;
        return(Math.Max(0,f-(1-level)*e.ThrustVac),f/(isp*G0)*level);
    }
}
internal readonly record struct AscentState(A2 P,A2 V,double Angle,double Omega,double Fuel);
internal readonly record struct AscentRates(A2 V,A2 A,double Omega,double Alpha,double Flow);
internal readonly record struct AscentTelemetry(double Alt,double Speed,double Vertical,double Downrange,double Q,double Mach,double AoA,double Thrust,double Flow,double Mass,double G,double Gimbal,double TurnLoad,double Wind,double ComX,double ComY);
internal sealed record AscentEvent(string Kind,double Time,int Stage,double Alt,double Speed,double Mass);
internal sealed class AscentPiece
{
    internal string Kind;
    internal A2 P,V;
    internal double Angle,Omega,Mass,Area,CenterX,CenterY;
    internal bool Landed;
    internal AscentPiece(string kind,A2 p,A2 v,double angle,double omega,double mass,double area,double cx,double cy){Kind=kind;P=p;V=v;Angle=angle;Omega=omega;Mass=mass;Area=area;CenterX=cx;CenterY=cy;}
}
internal sealed class AscentModel
{
    internal readonly VehiclePackage Vehicle;
    internal OrbitPilot? OrbitalPilot;
    internal AscentState State;
    internal AscentTelemetry Telemetry;
    internal readonly List<AscentEvent> Events=new();
    internal readonly List<AscentPiece> Pieces=new();
    internal int Stage;
    internal bool Hood=true,EngineOn=false,Lifted=false,Ended=false,Auto=true,AutoStage=true,UseWind=false,Reference=false;
    internal double Time,StageWait,MaxQ,PeakAlt,MaxG,MassDiscarded,PropConsumed,SeparationMomentumError,SeparationCenterError,ManualAngle,Throttle=1;
    bool bare;
    internal string Status="On pad · awaiting ignition";
    internal const double Deg=Math.PI/180;
    readonly double[] areas=new double[2];
    readonly (double h,double slope,double cross)[][] aero=new (double,double,double)[2][];
    readonly double[] wind;
    readonly CareerWeather? careerWeather;
    readonly double spin,initialHeight;
    internal AscentModel(VehiclePackage vehicle,double[] wind,bool reference=false,bool windy=false,CareerWeather? careerWeather=null){
        Vehicle=vehicle;this.wind=wind;this.careerWeather=careerWeather;Reference=reference;UseWind=windy;spin=reference?0:AscentAir.Spin*Math.Cos(28.5*Deg);
        var m=vehicle.Mass(0,vehicle.Stages[0].Prop,true);initialHeight=m.Com.Y;
        State=new(new(m.Com.X,AscentAir.Radius+initialHeight),new(spin*(AscentAir.Radius+initialHeight),-spin*m.Com.X),0,spin,vehicle.Stages[0].Prop);
        var b=vehicle.Body;var hull=VehiclePackage.J(b,"hulls");
        double Area(double d)=>Math.PI*d*d/4;double top=VehiclePackage.N(b,"top"),nose=VehiclePackage.N(b,"noseD");
        for(int i=0;i<2;i++){
            var s=VehiclePackage.J(vehicle.Fm,"stages");double a=0,side=0;for(int k=i;k<2;k++){a=Math.Max(a,VehiclePackage.N(s[k],"area"));side+=VehiclePackage.N(s[k],"side");}
            areas[i]=Math.Max(.7*a,a*VehiclePackage.N(vehicle.Fm,"dragK")+side);
            var points=new List<(double,double,double)>{(top-VehiclePackage.N(b,"noseLen")*.55,2*Area(nose),0)};double was=nose;
            for(int k=1;k>=i;k--){var h=hull[k];double d=VehiclePackage.N(h,"D");if(Math.Abs(d-was)>.01)points.Add((VehiclePackage.N(h,"y0")+VehiclePackage.N(h,"H"),2*(Area(d)-Area(was)),0));was=d;}
            double foot=VehiclePackage.N(hull[i],"foot"),dy=(top-foot)/8;
            for(int j=0;j<8;j++){double h=foot+dy*(j+.5),d=nose;for(int k=i;k<2;k++)if(h<VehiclePackage.N(hull[k],"y0")+VehiclePackage.N(hull[k],"H")){d=VehiclePackage.N(hull[k],"D");break;}points.Add((h,0,.75*d*dy));}
            aero[i]=points.ToArray();
        }
        Telemetry=Measure(State);
    }
    internal static A2 Nose(double a)=>new(Math.Sin(a),Math.Cos(a));
    internal static double Angle(A2 x)=>Math.Atan2(x.X,x.Y);
    internal static double Wrap(double a)=>Math.Atan2(Math.Sin(a),Math.Cos(a));
    internal MassSample Mass=>Vehicle.Mass(Stage,Math.Clamp(State.Fuel,0,Vehicle.Stages[Stage].Prop),Hood);
    internal A2 CenterOffset(MassSample m,double angle)=>Nose(angle)*m.Com.Y+Nose(angle).Right*m.Com.X;
    internal A2 Datum=>State.P-CenterOffset(Mass,State.Angle);
    internal double Wind(double altitude){if(careerWeather!=null)return careerWeather.Along(altitude);if(!UseWind||altitude>=60000)return 0;double f=Math.Max(0,altitude)/100;int i=Math.Min(wind.Length-2,(int)f);return wind[i]+(wind[i+1]-wind[i])*(f-i);}
    internal void FrozenPropulsionFailure(){
        VehiclePackage.Check(EngineOn&&StageWait==0&&!Ended,"G6c frozen propulsion failure must occur during firing");
        EngineOn=false;AutoStage=false;Telemetry=Measure(State);Event("Frozen propulsion failure");Status="Propulsion failure · uncontrolled coast";
    }
    internal void ToggleEngine(){
        if(Ended||StageWait>0||State.Fuel<=1e-7)return;
        EngineOn=!EngineOn;Event(EngineOn?"Ignition":"Cutoff");Status=EngineOn?"Engine firing":"Engine shut down";
    }
    internal double Level=>Vehicle.Stages[Stage].MinThrottle is float min?Math.Clamp(Throttle,min,1):1;
    internal double Altitude(A2 p)=>p.Len-AscentAir.Radius;
    internal double Range(A2 p)=>Wrap(Angle(p)-spin*Time)*AscentAir.Radius;
    double Area=>areas[Stage]*(bare?Math.Max(1,1.4/VehiclePackage.N(Vehicle.Fm,"dragK")):1);
    internal AscentTelemetry Measure(AscentState s)=>Evaluate(s).telemetry;
    (AscentRates rates,AscentTelemetry telemetry) Evaluate(AscentState s){
        double radius=s.P.Len;var up=s.P/radius;var east=up.Right;var n=Nose(s.Angle);var side=n.Right;
        double alt=Altitude(s.P),w=Wind(alt);var ground=s.V-s.P.Right*spin;var rel=ground-east*w;
        double speed=rel.Len,vertical=ground.Dot(up);var air=AscentAir.At(alt);
        double q=.5*air.Rho*speed*speed,mach=speed/air.Sound,aoa=speed>5?Wrap(Angle(rel)-s.Angle):0;
        var mass=Vehicle.Mass(Stage,Math.Clamp(s.Fuel,0,Vehicle.Stages[Stage].Prop),Hood);double g=AscentAir.Mu/(radius*radius);
        var e=Vehicle.Stages[Stage];var engine=EngineOn?(AscentAir.Engine(e,air.P,Level)):(0d,0d);double thrust=engine.Item1,flow=engine.Item2;
        double drag=q*AscentAir.Cd(mach)*Area,axial=rel.Dot(n),cross=rel.Dot(side),torque=0,sideForce=0;
        if(!Reference&&air.Rho>0){
            double hr=.5*air.Rho,foot=VehiclePackage.N(VehiclePackage.J(Vehicle.Body,"hulls")[Stage],"foot");
            foreach(var p in aero[Stage]){double arm=(p.slope!=0&&axial<0?foot:p.h)-mass.Com.Y, v=cross+s.Omega*arm;
                double f=-hr*(p.slope!=0?p.slope*Math.Abs(axial):p.cross*Math.Abs(v)*(mach>1?1.25:1))*v;
                torque+=arm*f;sideForce+=f;
            }
        }
        double armT=mass.Com.Y-VehiclePackage.N(VehiclePackage.J(Vehicle.Body,"hulls")[Stage],"foot"),gimbal=0;
        if(!Reference&&thrust>1&&Lifted){
            double target=Angle(up)+ManualAngle;
            if(Auto){double path=ground.Len>20?Wrap(Angle(ground)-Angle(up)):0;
                // Start vertical, gently tip, follow velocity in thick air, flatten as air thins.
                double desired=alt<150?0:alt<1500?Math.Min(7*Deg,(alt-150)/1350*7*Deg):
                    Math.Clamp(path+(alt>35000?4:1.2)*Deg,0,alt>100000?78*Deg:65*Deg);
                double limit=Math.Clamp(250000/Math.Max(1,q),1.0,12)*Deg;
                if(q>1500&&speed>35)desired=Math.Clamp(desired,Wrap(Angle(rel)-Angle(up))-limit,Wrap(Angle(rel)-Angle(up))+limit);
                target=Angle(up)+desired;
                if(OrbitalPilot!=null)target=Angle(up)+OrbitalPilot.Pitch(this,s,up,ground,rel,q,thrust,mass.M);
            }
            double desiredAlpha=Math.Clamp(2.2*Wrap(target-s.Angle)-2.8*(s.Omega-spin),-.9,.9);
            // moment from displaced thrust line; opposed gimbal angle turns nose toward target.
            gimbal=Math.Clamp((torque+mass.Com.X*thrust-mass.Pitch*desiredAlpha)/(Math.Max(.05,armT)*thrust),-e.Swing,e.Swing);
        }
        A2 force=n*(thrust*Math.Cos(gimbal))+side*(thrust*Math.Sin(gimbal)+sideForce)-(speed>.001?rel*(drag/speed):new A2());
        if(!Reference)torque+=mass.Com.X*thrust*Math.Cos(gimbal)-armT*thrust*Math.Sin(gimbal);
        double aa=Reference?0:torque/mass.Pitch;
        var rates=new AscentRates(s.V,force/mass.M-up*g,s.Omega,aa,flow);
        var t=new AscentTelemetry(alt,ground.Len,vertical,Range(s.P),q,mach,aoa,thrust,flow,mass.M,force.Len/(mass.M*AscentAir.G0),gimbal,q/1000*Math.Abs(aoa/Deg),w,mass.Com.X,mass.Com.Y);
        return(rates,t);
    }
    static AscentState Advance(AscentState s,AscentRates k,double dt)=>new(s.P+k.V*dt,s.V+k.A*dt,s.Angle+k.Omega*dt,s.Omega+k.Alpha*dt,s.Fuel-k.Flow*dt);
    internal void Step(double dt){
        if(Ended||dt<=0)return;
        // Split a fixed step exactly at fuel exhaustion or delayed ignition.
        double remain=dt;
        for(int guard=0;guard<8&&remain>1e-9&&!Ended;guard++){
            if(StageWait>0&&StageWait<1e-9){StageWait=0;EngineOn=true;Status="Upper stage firing";Event("Upper ignition");}
            var before=Evaluate(State);double h=remain;
            if(StageWait>0)h=Math.Min(h,StageWait);
            if(EngineOn&&before.rates.Flow>0)h=Math.Min(h,State.Fuel/before.rates.Flow);
            // At the pad the mount reacts to force and torque until vertical thrust overcomes weight.
            if(!Lifted&&before.rates.A.Dot(State.P.Unit)<=0){
                var s=State;double newFuel=Math.Max(0,s.Fuel-before.rates.Flow*h),angle=spin*(Time+h);
                var m=Vehicle.Mass(Stage,newFuel,Hood);
                var p=Nose(angle)*(AscentAir.Radius+m.Com.Y)+Nose(angle).Right*m.Com.X;
                State=new(p,p.Right*spin,angle,spin,newFuel);
            }else{
                if(!Lifted){Lifted=true;Event("Liftoff");}
                var mid=Advance(State,before.rates,h/2);var rate=Evaluate(mid).rates;
                if(rate.Flow>0&&rate.Flow*h>State.Fuel){h=State.Fuel/rate.Flow;mid=Advance(State,before.rates,h/2);rate=Evaluate(mid).rates;}
                var s=Advance(State,rate,h);
                State=s with {Fuel=Math.Max(0,s.Fuel),Angle=Wrap(s.Angle)};
            }
            PropConsumed+=Math.Max(0,before.telemetry.Mass-Vehicle.Mass(Stage,State.Fuel,Hood).M);
            AdvancePieces(h);Time+=h;remain-=h;
            Telemetry=Measure(State);PeakAlt=Math.Max(PeakAlt,Telemetry.Alt);MaxQ=Math.Max(MaxQ,Telemetry.Q);MaxG=Math.Max(MaxG,Telemetry.G);
            if(StageWait>0){StageWait=Math.Max(0,StageWait-h);if(StageWait<=1e-9){StageWait=0;EngineOn=true;Status="Upper stage firing";Event("Upper ignition");}}
            if(State.Fuel<1e-5&&EngineOn){PropConsumed+=State.Fuel;State=State with{Fuel=0};EngineOn=false;Telemetry=Measure(State);Event("Burnout");Status=Stage==0?"Stage 1 spent · separate":"Upper stage burnout";
                if(Stage==0&&AutoStage)Separate();else if(Stage==1){Ended=true;Status="Upper-stage burnout · flight study complete";}}
            if(!Reference&&Hood&&AutoStage&&Telemetry.Alt>85000&&Telemetry.Q*AirSpeed(State)<1135)Jettison();
            if(!Reference&&Lifted&&Telemetry.TurnLoad>VehiclePackage.N(Vehicle.Body,"hold")){Ended=true;EngineOn=false;Status="Flight stopped · hull load envelope exceeded";Event("Load limit");}
            if(Lifted&&Datum.Len<AscentAir.Radius-1&&Telemetry.Vertical<0){Ended=true;EngineOn=false;Status="Ground impact · simulation stopped";Event("Ground impact");}
            if(Time>900||!double.IsFinite(State.P.Len)||!double.IsFinite(State.Omega)){Ended=true;EngineOn=false;Status="Flight study limit";Event("Study limit");}
            if(h<1e-10)break;
        }
        Telemetry=Measure(State);
    }
    double AirSpeed(AscentState s)=>(s.V-s.P.Right*spin-s.P.Unit.Right*Wind(Altitude(s.P))).Len;
    void Event(string kind)=>Events.Add(new(kind,Time,Stage,Telemetry.Alt,Telemetry.Speed,Mass.M));
    // Release by conservation of mass, centre of mass, and linear momentum. Two separate dynamic bodies.
    internal bool Separate(){
        if(Stage!=0||!Lifted||Ended||Telemetry.Alt<150)return false;
        var old=Mass;var upper=Vehicle.Mass(1,Vehicle.Stages[1].Prop,Hood);double lower=old.M-upper.M;
        double lx=(old.Com.X*old.M-upper.Com.X*upper.M)/lower,ly=(old.Com.Y*old.M-upper.Com.Y*upper.M)/lower;
        var n=Nose(State.Angle);var upOffset=n*(upper.Com.Y-old.Com.Y)+n.Right*(upper.Com.X-old.Com.X);
        var loOffset=n*(ly-old.Com.Y)+n.Right*(lx-old.Com.X);
        var oldP=State.P;var oldV=State.V;var upP=oldP+upOffset;var loP=oldP+loOffset;
        // 2 m/s relative separation is an explicit experiment assumption, not known hardware performance.
        double impulse=2*upper.M*lower/old.M;var uv=oldV+upOffset.Right*State.Omega+n*(impulse/upper.M);var lv=oldV+loOffset.Right*State.Omega-n*(impulse/lower);
        SeparationMomentumError=Math.Max(SeparationMomentumError,(uv*upper.M+lv*lower-oldV*old.M).Len);
        SeparationCenterError=Math.Max(SeparationCenterError,(upOffset*upper.M+loOffset*lower).Len/old.M);
        Pieces.Add(new("Lower stage",loP,lv,State.Angle,State.Omega,lower,areas[0],lx,ly));
        Event("Stage separation");MassDiscarded+=lower;Stage=1;State=new(upP,uv,State.Angle,State.Omega,Vehicle.Stages[1].Prop);
        EngineOn=false;StageWait=2;Status="Stage separated · upper ignition in 2 s";
        Telemetry=Measure(State);return true;
    }
    internal bool Jettison(){
        if(!Hood||!Lifted||Ended||Telemetry.Alt<150)return false;
        bool early=Telemetry.Q*AirSpeed(State)>1135;var before=Mass;Hood=false;bare=early;var after=Mass;var n=Nose(State.Angle);var oldP=State.P;var oldV=State.V;
        var off=n*(after.Com.Y-before.Com.Y)+n.Right*(after.Com.X-before.Com.X);
        double m=Vehicle.Hood,hx=(before.Com.X*before.M-after.Com.X*after.M)/m,hy=(before.Com.Y*before.M-after.Com.Y*after.M)/m;
        var hoodOff=n*(hy-before.Com.Y)+n.Right*(hx-before.Com.X);
        State=State with{P=oldP+off,V=oldV+off.Right*State.Omega};
        for(int i=0;i<2;i++){
            var v=oldV+hoodOff.Right*State.Omega+n.Right*(i==0?2:-2);
            Pieces.Add(new("Fairing "+i,oldP+hoodOff,v,State.Angle,State.Omega+(i==0?.15:-.15),m/2,1,hx,hy));
        }
        SeparationMomentumError=Math.Max(SeparationMomentumError,(State.V*after.M+(oldV+hoodOff.Right*State.Omega)*m-oldV*before.M).Len);
        SeparationCenterError=Math.Max(SeparationCenterError,(off*after.M+hoodOff*m).Len/before.M);
        MassDiscarded+=m;Event(early?"Early fairing release":"Fairing release");Telemetry=Measure(State);return true;
    }
    void AdvancePieces(double h){
        foreach(var p in Pieces){if(p.Landed)continue;var up=p.P.Unit;double r=p.P.Len;var rel=p.V-p.P.Right*spin-up.Right*Wind(r-AscentAir.Radius);double drag=.5*AscentAir.At(r-AscentAir.Radius).Rho*rel.Len*rel.Len*AscentAir.Cd(rel.Len/340)*p.Area;
            var a=up*(-AscentAir.Mu/(r*r))-rel.Unit*(drag/p.Mass);p.P+=p.V*h+a*(h*h/2);p.V+=a*h;p.Angle=Wrap(p.Angle+p.Omega*h);
            if(p.P.Len<AscentAir.Radius){p.P=p.P.Unit*AscentAir.Radius;p.V=p.P.Right*spin;p.Landed=true;}
        }
    }
}
