using System;
using System.Linq;
using System.Collections.Generic;
using System.Text.Json;

// Experimental 6-DOF first-stage dynamics. SI, launch-local Earth-centred inertial
// axes: +X east, +Y pad radial, +Z south. Attitude maps body -> inertial.
// This model deliberately does not produce career results.
internal readonly record struct G7Q(double W,double X,double Y,double Z)
{
    internal static G7Q Identity=>new(1,0,0,0);
    internal double Norm=>Math.Sqrt(W*W+X*X+Y*Y+Z*Z);
    internal G7Q Unit=>this*(1/Norm);
    internal G7Q Conj=>new(W,-X,-Y,-Z);
    internal D3 Vec=>new(X,Y,Z);
    internal D3 Rotate(D3 v){var t=Vec.Cross(v)*2;return v+t*W+Vec.Cross(t);}
    internal static G7Q Axis(D3 v,double angle)=>new(Math.Cos(angle/2),v.X*Math.Sin(angle/2),v.Y*Math.Sin(angle/2),v.Z*Math.Sin(angle/2));
    internal static G7Q FromTo(D3 a,D3 b){
        double d=a.Dot(b);
        if(d<-.999999){var axis=a.Cross(Math.Abs(a.X)<.8?new D3(1,0,0):new D3(0,0,1)).Unit;return Axis(axis,Math.PI);}
        var c=a.Cross(b);return new G7Q(1+d,c.X,c.Y,c.Z).Unit;
    }
    internal static G7Q Pure(D3 v)=>new(0,v.X,v.Y,v.Z);
    public static G7Q operator +(G7Q a,G7Q b)=>new(a.W+b.W,a.X+b.X,a.Y+b.Y,a.Z+b.Z);
    public static G7Q operator *(G7Q a,double k)=>new(a.W*k,a.X*k,a.Y*k,a.Z*k);
    public static G7Q operator *(G7Q a,G7Q b)=>new(a.W*b.W-a.Vec.Dot(b.Vec),a.W*b.X+b.W*a.X+a.Y*b.Z-a.Z*b.Y,a.W*b.Y+b.W*a.Y+a.Z*b.X-a.X*b.Z,a.W*b.Z+b.W*a.Z+a.X*b.Y-a.Y*b.X);
}
// Symmetric inertia (kg m²), including products of inertia; also used for the
// 3x3 regularized control allocation matrix.
internal readonly record struct G7Tensor(double XX,double YY,double ZZ,double XY,double XZ,double YZ)
{
    internal D3 Mul(D3 v)=>new(XX*v.X+XY*v.Y+XZ*v.Z,XY*v.X+YY*v.Y+YZ*v.Z,XZ*v.X+YZ*v.Y+ZZ*v.Z);
    internal double Det=>XX*YY*ZZ+2*XY*XZ*YZ-XX*YZ*YZ-YY*XZ*XZ-ZZ*XY*XY;
    internal bool Positive=>XX>0&&XX*YY>XY*XY&&Det>0;
    internal D3 Solve(D3 v){
        double a=YY*ZZ-YZ*YZ,b=XZ*YZ-XY*ZZ,c=XY*YZ-XZ*YY,d=XX*ZZ-XZ*XZ,e=XY*XZ-XX*YZ,f=XX*YY-XY*XY;
        return new D3(a*v.X+b*v.Y+c*v.Z,b*v.X+d*v.Y+e*v.Z,c*v.X+e*v.Y+f*v.Z)/Det;
    }
    internal static G7Tensor Outer(D3 a)=>new(a.X*a.X,a.Y*a.Y,a.Z*a.Z,a.X*a.Y,a.X*a.Z,a.Y*a.Z);
    internal static G7Tensor Shift(double m,D3 a)=>new(m*(a.Y*a.Y+a.Z*a.Z),m*(a.X*a.X+a.Z*a.Z),m*(a.X*a.X+a.Y*a.Y),-m*a.X*a.Y,-m*a.X*a.Z,-m*a.Y*a.Z);
    public static G7Tensor operator +(G7Tensor a,G7Tensor b)=>new(a.XX+b.XX,a.YY+b.YY,a.ZZ+b.ZZ,a.XY+b.XY,a.XZ+b.XZ,a.YZ+b.YZ);
}
internal readonly record struct G7Mass(double M,D3 Com,G7Tensor I);
internal sealed class G7Assembly
{
    readonly VehiclePackage p;
    readonly (int stage,double dry,double fuel,D3 at)[] external;
    readonly (double y0,double H,double r,double foot,double eng)[] hull;
    readonly double ly,ll,noseR;
    readonly (D3 at,double slope,double cross)[] hoodAero,bareAero;
    internal (D3 at,double slope,double cross)[] Aero=>Hood?hoodAero:bareAero;
    internal readonly D3[] Nozzles;
    internal readonly double Area,Hold;
    internal readonly int Stage;
    internal bool Hood=true;
    internal static D3 V(Godot.Vector3 v)=>new(v.X,v.Y,v.Z);
    static D3 JsonV(JsonElement v)=>new(v[0].GetDouble(),v[1].GetDouble(),v[2].GetDouble());
    internal G7Assembly(VehiclePackage p,int stage=0){
        this.p=p;Stage=stage;var b=p.Body;
        double N(JsonElement e,string k)=>VehiclePackage.N(e,k);
        var l=b.GetProperty("load");ly=N(l,"y");ll=N(l,"len");noseR=N(b,"noseD")/2;
        hull=b.GetProperty("hulls").EnumerateArray().Select(h=>(N(h,"y0"),N(h,"H"),N(h,"D")/2,N(h,"foot"),N(h,"eng"))).ToArray();
        // Stage totals already INCLUDE side equipment. Move these masses out of
        // the core cylinders before adding their exact exported attachment centres.
        external=p.Root.GetProperty("extern").EnumerateArray().Select(e=>(VehiclePackage.I(e,"stage"),N(e,"dry"),N(e,"fuel"),JsonV(e.GetProperty("massCenter")))).ToArray();
        Nozzles=p.Stages[stage].Nozzles.Select(n=>V(n.At)).ToArray();
        var fs=p.Fm.GetProperty("stages").EnumerateArray().ToArray();
        double a=stage==0?fs.Max(s=>N(s,"area")):N(fs[1],"area"),side=stage==0?fs.Sum(s=>N(s,"side")):N(fs[1],"side");Area=Math.Max(.7*a,a*N(p.Fm,"dragK")+side);
        Hold=N(b,"hold");double A(double r)=>Math.PI*r*r;
        double top=N(b,"top"),foot=hull[stage].foot;
        var list=new List<(D3,double,double)>{(new(0,top-N(b,"noseLen")*.55,0),2*A(noseR),0)};
        double old=noseR;
        for(int k=1;k>=stage;k--){var h=hull[k];if(Math.Abs(h.r-old)>.005)list.Add((new(0,h.y0+h.H,0),2*(A(h.r)-A(old)),0));old=h.r;}
        double dy=(top-foot)/8;
        for(int j=0;j<8;j++){double y=foot+dy*(j+.5),r=y<hull[0].y0+hull[0].H?hull[0].r:y<hull[1].y0+hull[1].H?hull[1].r:noseR;list.Add((new(0,y,0),0,1.5*r*dy));}
        // Lumped attachment crossflow area at physical locations, proportional to
        // external exported side area (not CFD; per-component projected area unavailable).
        var s0=external.Where(e=>e.stage==0).ToArray();
        if(stage==0&&s0.Length>0){double share=N(fs[0],"side")/s0.Length;foreach(var x in s0)list.Add((x.at,0,share));}
        var s1=external.Where(e=>e.stage==1).ToArray();
        if(s1.Length>0){double share=N(fs[1],"side")/s1.Length;foreach(var x in s1)list.Add((x.at,0,share));}
        hoodAero=list.ToArray();bareAero=hoodAero;
        if(stage==1){
            double exposedTop=p.Parts.Where(x=>x.Stage==1&&x.Half<0).Max(x=>(double)(x.Anchor.Y+x.Mesh.GetAabb().End.Y));
            double step=(exposedTop-foot)/8;
            var bare=new List<(D3,double,double)>{(new(0,exposedTop,0),2*A(hull[1].r),0)};
            for(int j=0;j<8;j++)bare.Add((new(0,foot+step*(j+.5),0),0,1.5*hull[1].r*step));
            if(s1.Length>0){double share=N(fs[1],"side")/s1.Length;foreach(var x in s1)bare.Add((x.at,0,share));}
            bareAero=bare.ToArray();
        }
    }
    internal G7Mass Mass(double left){
        double m=0;D3 moment=default;G7Tensor i0=default;
        void Put(double kg,D3 at,double len,double r){
            if(kg<=0)return;double tr=kg*(len*len/12+r*r/4);
            m+=kg;moment+=at*kg;i0+=new G7Tensor(tr,kg*r*r/2,tr,0,0,0)+G7Tensor.Shift(kg,at);
        }
        for(int k=Stage;k<2;k++){
            var h=hull[k];var s=p.Stages[k];double f=k==Stage?Math.Clamp(left/s.Prop,0,1):1;
            var ex=external.Where(e=>e.stage==k).ToArray();
            double dry=s.Dry-ex.Sum(e=>e.dry),prop=s.Prop-ex.Sum(e=>e.fuel),eng=Math.Min(dry*.7,h.eng);
            Put(eng,new(0,(h.foot+h.y0)/2,0),h.y0-h.foot,h.r*.5);
            double c=k==1?ll*.5/(ll*.5+h.H):0;
            Put((dry-eng)*(1-c),new(0,h.y0+h.H/2,0),h.H,h.r*1.41);
            Put((dry-eng)*c,new(0,ly-ll*.12,0),ll*.8,h.r);
            Put(prop*f/2,new(0,h.y0+h.H*f/4,0),h.H*f/2,h.r);
            Put(prop*f/2,new(0,h.y0+h.H*(.5+f/4),0),h.H*f/2,h.r);
            foreach(var x in ex)Put(x.dry+x.fuel*f,x.at,0,0);
        }
        Put(p.Payload+(Hood?p.Hood:0),new(0,ly,0),ll,noseR);
        var com=moment/m;return new(m,com,i0+G7Tensor.Shift(-m,com));
    }
}
internal readonly record struct G7State(D3 P,D3 V,G7Q Q,D3 W,double Fuel);
internal readonly record struct G7Rate(D3 P,D3 V,G7Q Q,D3 W,double Flow);
internal readonly record struct G7Telemetry(double Alt,double Speed,double Vertical,double East,double South,double Q,double Mach,double AoA,double Thrust,double Flow,double Mass,double G,double Pitch,double Yaw,double Roll,double Along,double Across,double Gimbal,double Load,D3 Torque,D3 Com,int Engines);
internal sealed class G7FlightModel
{
    internal const double Deg=Math.PI/180,StepSize=.01;
    internal static readonly D3 Up=new(0,1,0),East=new(1,0,0),South=new(0,0,1);
    internal readonly VehiclePackage Vehicle;
    internal readonly G7Assembly Assembly;
    internal int Stage=>Assembly.Stage;
    internal readonly D3 Spin;
    readonly bool reference;
    readonly Func<double,(double along,double across)> wind;
    internal G7State State;
    internal G7Telemetry T;
    internal bool EngineOn,Lifted,Ended,Auto=true;
    internal double Time,MaxQ,PeakAlt,MaxLoad,PitchCommand,YawCommand,RollCommand,Throttle=1,FailAt=double.PositiveInfinity;
    internal int Failed=-1;
    internal string Status="On pad · ready";
    internal D3[] Deflections;
    // Optional isolated G7c guidance. Existing G7a/b paths are unchanged when null.
    internal Func<G7State,D3>? OrbitalAim;
    internal G7FlightModel(VehiclePackage p,Func<double,(double,double)>? weather=null,bool fixedEarth=false,bool reference=false,int stage=0,G7State? initial=null,double initialTime=0){
        Vehicle=p;Assembly=new(p,stage);Deflections=new D3[Assembly.Nozzles.Length];
        this.reference=reference;wind=weather??(_=>(0,0));Spin=fixedEarth?default:new D3(0,Math.Sin(28.5*Deg),-Math.Cos(28.5*Deg))*AscentAir.Spin;
        var m=Assembly.Mass(p.Stages[stage].Prop);
        D3 pos=Up*AscentAir.Radius+m.Com;
        State=initial??new(pos,Spin.Cross(pos),G7Q.Identity,Spin,p.Stages[stage].Prop);Time=initialTime;Lifted=initial.HasValue;T=Evaluate(State).telemetry;
    }
    internal void ToggleEngine(){if(!Ended){EngineOn=!EngineOn;Status=EngineOn?"Engines firing":"Engine cutoff · coast";}}
    internal void CutNozzle(int i){if(i>=0&&i<Assembly.Nozzles.Length){Failed=i;Status="Engine "+(i+1)+" failed · thrust imbalance";}}
    internal (D3 up,D3 east,D3 south) Frame(D3 p){
        var u=p.Unit;var e=(Spin.Len>0?Spin.Cross(u):East-u*East.Dot(u)).Unit;
        return(u,e,e.Cross(u).Unit);
    }
    internal static D3 AngularAcceleration(G7Tensor i,D3 w,D3 torque)=>i.Solve(torque-w.Cross(i.Mul(w)));
    internal static G7Q QRate(G7Q q,D3 w)=>q*G7Q.Pure(w)*.5;
    // Least-squares small-angle torque allocator for each live main nozzle.
    // The nonlinear force uses the resulting bounded direction, not an ideal torque.
    internal (D3 force,D3 torque,double maxAngle) Jets(G7Mass m,double per,D3 wanted,int failed,D3[]? output=null){
        var n=Assembly.Nozzles;G7Tensor gram=new(.0001,.0001,.0001,0,0,0);D3 baseTorque=default;
        for(int k=0;k<n.Length;k++)if(k!=failed){
            var arm=n[k]-m.Com;baseTorque+=arm.Cross(Up*per);
            gram+=G7Tensor.Outer(arm.Cross(East))+G7Tensor.Outer(arm.Cross(South));
        }
        D3 lambda=per>0?gram.Solve((wanted-baseTorque)/per):default;
        D3 f=default,t=default;double max=0,limit=Math.Tan(Vehicle.Stages[Stage].Swing);
        for(int k=0;k<n.Length;k++){
            if(k==failed||per<=0){if(output!=null)output[k]=default;continue;}
            var r=n[k]-m.Com;
            D3 v=new(r.Cross(East).Dot(lambda),0,r.Cross(South).Dot(lambda));
            if(v.Len>limit)v=v*(limit/v.Len);
            var u=(Up+v).Unit;var load=u*per;f+=load;t+=r.Cross(load);max=Math.Max(max,Math.Atan(v.Len));
            if(output!=null)output[k]=u;
        }
        return(f,t,max);
    }
    internal (G7Rate rate,G7Telemetry telemetry) Evaluate(G7State s,bool capture=false){
        var (up,east,south)=Frame(s.P);double r=s.P.Len,alt=r-AscentAir.Radius;
        var m=Assembly.Mass(s.Fuel);var q=s.Q;var nose=q.Rotate(Up);
        var (along,across)=wind(alt);var ambient=Spin.Cross(s.P)+east*along+south*across;
        var ground=s.V-Spin.Cross(s.P);var rel=s.V-ambient;double speed=rel.Len;
        var air=AscentAir.At(alt);double dyn=.5*air.Rho*speed*speed,mach=speed/air.Sound;
        double aoa=speed>5?Math.Acos(Math.Clamp(nose.Dot(rel.Unit),-1,1)):0;
        D3 force=speed>1e-6?rel*(-dyn*AscentAir.Cd(mach)*Assembly.Area/speed):default;
        D3 torque=default;
        if(!reference&&air.Rho>0){
            D3 bodyRel=q.Conj.Rotate(rel);
            foreach(var station in Assembly.Aero){
                var arm=station.at-m.Com;var v=bodyRel+s.W.Cross(arm)-q.Conj.Rotate(Spin.Cross(q.Rotate(arm)));
                var lateral=new D3(v.X,0,v.Z);
                var f=lateral*(-.5*air.Rho*(station.slope*Math.Abs(v.Y)+station.cross*lateral.Len*(mach>1?1.25:1)));
                force+=q.Rotate(f);torque+=arm.Cross(f);
            }
        }
        var stage=Vehicle.Stages[Stage];double level=stage.MinThrottle is float min?Math.Clamp(Throttle,min,1):1;
        var (full,flow)=EngineOn&&s.Fuel>0?AscentAir.Engine(stage,air.P,level):(0d,0d);
        int alive=Assembly.Nozzles.Length-(Failed>=0?1:0);double per=full/Assembly.Nozzles.Length;flow*=alive/(double)Assembly.Nozzles.Length;
        // Attitude command: hold a relative pitch/crossrange tilt and roll, or
        // use a gravity-turn programme limited by aerodynamic incidence.
        double pitch=PitchCommand,yaw=YawCommand;
        if(Auto&&OrbitalAim==null){
            double path=Math.Atan2(ground.Dot(east),Math.Max(1,ground.Dot(up)));
            pitch=alt<150?0:alt<1500?Math.Clamp((alt-150)/1350*7,0,7)*Deg:Math.Clamp(path+1.2*Deg,0,65*Deg);
            yaw=0;
            if(dyn>1500&&speed>35){double lim=Math.Clamp(250000/Math.Max(1,dyn),1,12)*Deg;
                var proposed=(up+east*Math.Tan(pitch)+south*Math.Tan(yaw)).Unit;var a=rel.Unit;double ang=Math.Acos(Math.Clamp(a.Dot(proposed),-1,1));
                if(ang>lim){var sideways=(proposed-a*a.Dot(proposed)).Unit;var limited=a*Math.Cos(lim)+sideways*Math.Sin(lim);pitch=Math.Atan2(limited.Dot(east),Math.Max(.001,limited.Dot(up)));yaw=Math.Atan2(limited.Dot(south),Math.Max(.001,limited.Dot(up)));}
            }
        }
        // Construct a local frame from pad radial to target nose, with fixed
        // launch-frame roll reference (parallel-transport approximation).
        var desired=Auto&&OrbitalAim!=null?OrbitalAim(s).Unit:(up+east*Math.Tan(pitch)+south*Math.Tan(yaw)).Unit;
        var target=G7Q.FromTo(Up,desired)*G7Q.Axis(Up,RollCommand);
        var error=q.Conj*target;if(error.W<0)error=error*(-1);
        var wRel=s.W-q.Conj.Rotate(Spin);
        var cmd=error.Vec*4.4-wRel*2.8;if(cmd.Len>.9)cmd=cmd*(.9/cmd.Len);
        D3 desiredTorque=m.I.Mul(cmd)+s.W.Cross(m.I.Mul(s.W))-torque;
        if(reference||!Lifted)desiredTorque=default;
        var jets=Jets(m,per,desiredTorque,Failed,capture?Deflections:null);
        force+=q.Rotate(jets.force);torque+=jets.torque;
        D3 acc=force/m.M-up*(AscentAir.Mu/(r*r));
        D3 alpha=reference?default:AngularAcceleration(m.I,s.W,torque);
        var pad=G7Q.Axis(Spin.Unit,Spin.Len*Time).Conj.Rotate(s.P);
        double down=AscentAir.Radius*Math.Atan2(pad.X,pad.Y),cross=AscentAir.Radius*Math.Atan2(pad.Z,Math.Sqrt(pad.X*pad.X+pad.Y*pad.Y));
        double roll=Math.Atan2((G7Q.FromTo(Up,nose).Conj*q).Y,(G7Q.FromTo(Up,nose).Conj*q).W)*2;
        var t=new G7Telemetry(alt,ground.Len,ground.Dot(up),down,cross,dyn,mach,aoa/Deg,full*alive/Assembly.Nozzles.Length,flow,m.M,force.Len/(m.M*AscentAir.G0),Math.Atan2(nose.Dot(east),nose.Dot(up))/Deg,Math.Atan2(nose.Dot(south),nose.Dot(up))/Deg,Math.IEEERemainder(roll/Deg,360),along,across,jets.maxAngle/Deg,dyn/1000*aoa/Deg,torque,m.Com,EngineOn?alive:0);
        return(new(s.V,acc,QRate(q,s.W),alpha,flow),t);
    }
    internal static G7State Advance(G7State s,G7Rate k,double dt)=>new(s.P+k.P*dt,s.V+k.V*dt,(s.Q+k.Q*dt).Unit,s.W+k.W*dt,s.Fuel-k.Flow*dt);
    internal void Step(double dt){
        if(Ended||dt<=0||(!EngineOn&&!Lifted))return;
        double remain=dt;
        for(int guard=0;guard<6&&remain>1e-10&&!Ended;guard++){
            if(Failed<0&&Time>=FailAt-1e-9)CutNozzle(0);
            double h=Math.Min(remain,Failed<0&&FailAt>Time?FailAt-Time:remain);
            var b=Evaluate(State);if(b.rate.Flow>0)h=Math.Min(h,State.Fuel/b.rate.Flow);
            if(!Lifted&&b.rate.V.Dot(State.P.Unit)<=0){
                double fuel=Math.Max(0,State.Fuel-b.rate.Flow*h);
                var q=G7Q.Axis(Spin.Unit,Spin.Len*(Time+h));var pos=q.Rotate(Up*AscentAir.Radius+Assembly.Mass(fuel).Com);
                State=new(pos,Spin.Cross(pos),q,q.Conj.Rotate(Spin),fuel);
            }else{
                if(!Lifted){Lifted=true;Status="Liftoff";}
                var mid=Advance(State,b.rate,h/2);var k=Evaluate(mid).rate;
                if(k.Flow*h>State.Fuel){h=State.Fuel/k.Flow;mid=Advance(State,b.rate,h/2);k=Evaluate(mid).rate;}
                State=Advance(State,k,h) with {Fuel=Math.Max(0,State.Fuel-k.Flow*h)};
            }
            Time+=h;remain-=h;T=Evaluate(State,true).telemetry;MaxQ=Math.Max(MaxQ,T.Q);PeakAlt=Math.Max(PeakAlt,T.Alt);MaxLoad=Math.Max(MaxLoad,T.Load);
            var datum=State.P-State.Q.Rotate(T.Com-Up*Vehicle.Stages[Stage].Base);
            if(!double.IsFinite(State.P.Len+State.W.Len+State.Q.Norm)){Ended=true;Status="Numerical limit";}
            else if(EngineOn&&State.Fuel<1e-5){State=State with {Fuel=0};Ended=true;Status=Stage==0?"First-stage burnout · study complete":"Upper-stage burnout · study complete";}
            else if(!reference&&Lifted&&T.Load>Assembly.Hold){Ended=true;Status="Hull load envelope exceeded";}
            else if(Lifted&&datum.Len<AscentAir.Radius-1&&T.Vertical<0){Ended=true;Status="Ground impact";}
            else if(Time>=(Stage==0?240:800)){Ended=true;Status=Stage==0?"240 s study limit":"800 s study limit";}
            if(Ended){EngineOn=false;T=Evaluate(State,true).telemetry;}
            if(h<1e-10)break;
        }
    }
}
