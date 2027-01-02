using System;
using System.Collections.Generic;
using System.Linq;

// All topology changes are calculated in the parent COM frame, in SI.
internal readonly record struct G7Transition(string Kind,double Time,double MassErrorKg,double CenterErrorM,double LinearErrorNs,double AngularErrorNms,double EnergyAddedJ,double RelativeSpeedMps);
internal static class G7Breakup
{
    internal static G7Tensor Scale(G7Tensor i,double x)=>new(i.XX*x,i.YY*x,i.ZZ*x,i.XY*x,i.XZ*x,i.YZ*x);
    internal static G7Tensor About(G7Mass m,D3 origin)=>m.I+G7Tensor.Shift(m.M,m.Com-origin);
    internal static G7Mass Remainder(G7Mass all,G7Mass keep){
        double m=all.M-keep.M;var c=(all.Com*all.M-keep.Com*keep.M)/m;
        var i=About(all,c)+Scale(About(keep,c),-1);
        VehiclePackage.Check(m>0&&i.Positive,"G7b invalid separated inertia");return new(m,c,i);
    }
    // Equivalent solid semicylinders partition the G7a cylindrical hood
    // exactly; original meshes span +X and -X respectively.
    internal static G7Mass Panel(VehiclePackage p,int half){
        double m=p.Hood/2,r=VehiclePackage.N(p.Body,"noseD")/2;
        var l=p.Body.GetProperty("load");
        double y=VehiclePackage.N(l,"y"),len=VehiclePackage.N(l,"len"),d=4*r/(3*Math.PI),tr=m*(len*len/12+r*r/4);
        var offset=new D3(half==0?d:-d,0,0);
        var i=new G7Tensor(tr,m*r*r/2,tr,0,0,0)+G7Tensor.Shift(-m,offset);
        VehiclePackage.Check(m>0&&i.Positive,"G7b invalid fairing inertia");return new(m,new D3(0,y,0)+offset,i);
    }
    internal static G7State Inherit(G7State parent,G7Mass before,G7Mass child,double fuel){
        var off=child.Com-before.Com;
        return new(parent.P+parent.Q.Rotate(off),parent.V+parent.Q.Rotate(parent.W.Cross(off)),parent.Q,parent.W,fuel);
    }
    // The same application point is used for paired equal/opposite impulses.
    internal static G7State Impulse(G7State s,G7Mass m,D3 at,D3 j)=>s with {V=s.V+s.Q.Rotate(j)/m.M,W=s.W+m.I.Solve((at-m.Com).Cross(j))};
    internal static G7Transition Measure(string kind,double time,G7State s,G7Mass parent,(G7State state,G7Mass mass)[] kids,double speed){
        double mass=0,energy=0;D3 center=default,p=default,l=default;
        foreach(var (c,m) in kids){
            var off=c.P-s.P;var v=c.V-s.V;mass+=m.M;center+=off*m.M;p+=v*m.M;
            l+=off.Cross(v*m.M)+c.Q.Rotate(m.I.Mul(c.W));energy+=.5*m.M*v.Dot(v)+.5*c.W.Dot(m.I.Mul(c.W));
        }
        return new(kind,time,Math.Abs(mass-parent.M),center.Len/parent.M,p.Len,(l-s.Q.Rotate(parent.I.Mul(s.W))).Len,energy-.5*s.W.Dot(parent.I.Mul(s.W)),speed);
    }
    internal static (G7State upper,G7Mass upperMass,G7State lower,G7Mass lowerMass,G7Transition proof) Stage(VehiclePackage p,G7State s,G7Mass all,double time){
        double upperFuel=p.Stages[1].Prop;
        var upper=new G7Assembly(p,1).Mass(upperFuel);var lower=Remainder(all,upper);
        double magnitude=2/(1/upper.M+1/lower.M);var at=new D3(0,p.Split,0);var j=G7FlightModel.Up*magnitude;
        var u=Impulse(Inherit(s,all,upper,upperFuel),upper,at,j);var d=Impulse(Inherit(s,all,lower,0),lower,at,j*(-1));
        return(u,upper,d,lower,Measure("Stage separation",time,s,all,new[]{(u,upper),(d,lower)},(u.V-d.V).Dot(s.Q.Rotate(G7FlightModel.Up))));
    }
    internal static (G7State core,G7Mass coreMass,(G7State state,G7Mass mass)[] panels,G7Transition proof) Fairing(VehiclePackage p,G7State s,G7Mass all,double time){
        var core=new G7Assembly(p,1){Hood=false}.Mass(s.Fuel);var c=Inherit(s,all,core,s.Fuel);
        var kids=new (G7State state,G7Mass mass)[2];double len=VehiclePackage.N(p.Body.GetProperty("load"),"len");
        for(int half=0;half<2;half++){
            var m=Panel(p,half);var at=new D3(0,m.Com.Y+len*.12,0);var j=G7FlightModel.East*((half==0?1:-1)*2*m.M);
            kids[half]=(Impulse(Inherit(s,all,m,0),m,at,j),m);c=Impulse(c,core,at,j*(-1));
        }
        return(c,core,kids,Measure("Fairing release",time,s,all,new[]{(c,core),kids[0],kids[1]},(kids[0].state.V-kids[1].state.V).Dot(s.Q.Rotate(G7FlightModel.East))));
    }
}
// Independent passive rigid bodies, distributed aero drag and torques. Point
// surface impact only; no collision or fragmentation model.
internal sealed class G7Debris
{
    internal readonly string Name;
    internal readonly int Kind;
    internal readonly G7Mass Mass;
    internal readonly double ResidualPropellant,ReleaseTime;
    internal G7State State;
    internal bool Impacted,NumericalStop;
    internal double? ImpactTime;
    internal double PeakSpin,PeakAltitude;
    readonly D3 spin;
    readonly Func<double,(double,double)> wind;
    readonly (D3 at,double axial,double lateral)[] stations;
    internal G7Debris(VehiclePackage p,int kind,G7Mass m,G7State s,double releaseTime,double residual,D3 spin,Func<double,(double,double)> wind){
        Kind=kind;Name=kind==0?"Lower stage":kind==1?"Fairing +X":"Fairing −X";Mass=m;State=s;ReleaseTime=releaseTime;ResidualPropellant=residual;this.spin=spin;this.wind=wind;
        double length=kind==0?p.Split:VehiclePackage.N(p.Body.GetProperty("load"),"len"),radius=kind==0?p.Stages[0].Diameter/2:VehiclePackage.N(p.Body,"noseD")/2,center=kind==0?length/2:m.Com.Y;
        double axial=Math.PI*radius*radius*(kind==0?1:.5),lateral=2*radius*length*(kind==0?1:.5);
        if(kind==0)lateral+=VehiclePackage.N(p.Fm.GetProperty("stages")[0],"side");
        stations=new[]{(new D3(kind==0?0:m.Com.X,center-length*.28,0),axial/2,lateral/2),(new D3(kind==0?0:m.Com.X,center+length*.28,0),axial/2,lateral/2)};
        PeakAltitude=Altitude;PeakSpin=s.W.Len;
    }
    internal double Altitude=>State.P.Len-AscentAir.Radius;
    internal double GroundSpeed=>(State.V-spin.Cross(State.P)).Len;
    internal G7Rate Rates(G7State s){
        double r=s.P.Len,alt=r-AscentAir.Radius;var up=s.P/r;
        var east=(spin.Len>0?spin.Cross(up):G7FlightModel.East-up*G7FlightModel.East.Dot(up)).Unit;var south=east.Cross(up).Unit;
        var (along,across)=wind(alt);var rel=s.Q.Conj.Rotate(s.V-spin.Cross(s.P)-east*along-south*across);var bodySpin=s.W-s.Q.Conj.Rotate(spin);
        var air=AscentAir.At(alt);D3 force=default,torque=default;
        foreach(var station in stations){
            var arm=station.at-Mass.Com;var v=rel+bodySpin.Cross(arm);var cross=new D3(v.X,0,v.Z);
            var f=new D3(0,-.5*air.Rho*station.axial*Math.Max(.4,AscentAir.Cd(Math.Abs(v.Y)/air.Sound))*Math.Abs(v.Y)*v.Y,0)-cross*(.5*air.Rho*station.lateral*1.05*cross.Len);
            force+=f;torque+=arm.Cross(f);
        }
        return new(s.V,s.Q.Rotate(force)/Mass.M-up*(AscentAir.Mu/(r*r)),G7FlightModel.QRate(s.Q,s.W),G7FlightModel.AngularAcceleration(Mass.I,s.W,torque),0);
    }
    void SurfaceRotate(double dt){
        var r=G7Q.Axis(spin.Unit,spin.Len*dt);var p=r.Rotate(State.P).Unit*AscentAir.Radius;State=State with{P=p,V=spin.Cross(p),Q=(r*State.Q).Unit};
    }
    internal void Advance(double dt,double from){
        if(dt<=0||NumericalStop)return;if(Impacted){SurfaceRotate(dt);return;}
        double left=dt;int guard=0;
        while(left>1e-11&&guard++<512&&!Impacted){
            var s=State;var k=Rates(s);
            double h=Math.Min(left,Math.Min(.12/Math.Max(1,s.W.Len),Math.Sqrt(.03/Math.Max(1,k.W.Len))));
            h=Math.Min(h,.08*Math.Max(1,(s.V-spin.Cross(s.P)).Len)/Math.Max(1,k.V.Len));
            if(!double.IsFinite(h)||h<1e-7){NumericalStop=true;break;}
            var mid=G7FlightModel.Advance(s,k,h*.5);var next=G7FlightModel.Advance(s,Rates(mid),h);
            if(!double.IsFinite(next.P.Len+next.V.Len+next.Q.Norm+next.W.Len)){NumericalStop=true;break;}
            if(next.P.Len<=AscentAir.Radius){
                double f=Math.Clamp((s.P.Len-AscentAir.Radius)/Math.Max(1e-10,s.P.Len-next.P.Len),0,1);
                var contact=(s.P+(next.P-s.P)*f).Unit*AscentAir.Radius;
                State=next with{P=contact,V=spin.Cross(contact),W=next.Q.Conj.Rotate(spin)};
                Impacted=true;ImpactTime=from+(dt-left)+h*f;SurfaceRotate(left-h*f);
            }else{State=next;PeakAltitude=Math.Max(PeakAltitude,Altitude);PeakSpin=Math.Max(PeakSpin,State.W.Len);}
            left-=h;
        }
        if(!Impacted&&left>1e-8)NumericalStop=true;
    }
}
internal sealed class G7StagingStudy
{
    internal readonly VehiclePackage Vehicle;
    internal G7FlightModel Active;
    readonly Func<double,(double,double)> wind;
    readonly bool fixedEarth;
    internal readonly List<G7Debris> Debris=new();
    internal readonly List<G7Transition> Proofs=new();
    internal readonly List<(double t,string type)> Events=new();
    internal bool AutoEvents=true,FirstBurnout,UpperIgnited;
    internal double IgniteAt=double.PositiveInfinity,FirstBurnoutTime=double.NaN,UpperIgnitionTime=double.NaN,IgnitionClearanceM=double.NaN,PeakQ,PeakLoad;
    internal int FirstFailed=-1;
    internal double Time=>Active.Time;
    internal int Stage=>Active.Stage;
    internal bool Hood=>Active.Assembly.Hood;
    internal G7State State=>Active.State;
    internal G7Telemetry T=>Active.T;
    internal bool Ended=>Active.Ended;
    internal double MassLedger=>Vehicle.LaunchMass-Active.Assembly.Mass(State.Fuel).M-Debris.Sum(d=>d.Mass.M)-Consumed;
    internal double Consumed;
    internal string Notice="";
    internal G7StagingStudy(VehiclePackage p,Func<double,(double,double)>? weather=null,bool fixedEarth=false){Vehicle=p;wind=weather??(_=>(0,0));this.fixedEarth=fixedEarth;Active=new(p,weather,fixedEarth);}
    internal void Log(string kind){Events.Add((Time,kind));Notice=kind;Active.Status=kind;}
    internal double Clearance {
        get{
            if(Stage==0||Debris.Count==0)return 0;
            var d=Debris[0];var point=new D3(0,Vehicle.Split,0);
            var u=State.P+State.Q.Rotate(point-Active.Assembly.Mass(State.Fuel).Com);
            var l=d.State.P+d.State.Q.Rotate(point-d.Mass.Com);
            return (u-l).Dot(State.Q.Rotate(G7FlightModel.Up));
        }
    }
    internal bool CanIgnite=>!Ended&&Active.State.Fuel>1e-5&&(Stage==0||UpperIgnited||Time>=IgniteAt-1e-9&&Clearance>=1);
    internal bool ToggleEngine(){
        if(Active.EngineOn){Active.ToggleEngine();Log("Engine cutoff · coast");return true;}
        if(!CanIgnite){Notice="Ignition interlock · fuel, 2 s delay and 1 m axial clearance required";return false;}
        Active.ToggleEngine();
        if(Stage==1&&!UpperIgnited){UpperIgnited=true;UpperIgnitionTime=Time;IgnitionClearanceM=Clearance;Log("Upper-stage ignition");}
        else Log(Stage==0?"First-stage ignition":"Upper-stage restart");return true;
    }
    internal bool CanSeparate=>Stage==0&&Active.Lifted&&!Active.EngineOn&&(!Ended||Active.Status.StartsWith("First-stage burnout"))&&T.Alt>=150;
    internal bool Separate(){
        if(!CanSeparate){Notice="Separation interlock · cut engines, altitude ≥ 150 m";return false;}
        var a=Active;var s=a.State;var (upper,um,lower,lm,proof)=G7Breakup.Stage(Vehicle,s,a.Assembly.Mass(s.Fuel),Time);
        Proofs.Add(proof);Debris.Add(new(Vehicle,0,lm,lower,Time,s.Fuel,a.Spin,wind));FirstFailed=a.Failed;
        Active=new(Vehicle,wind,fixedEarth,stage:1,initial:upper,initialTime:a.Time){Auto=a.Auto,PitchCommand=a.PitchCommand,YawCommand=a.YawCommand,RollCommand=a.RollCommand,Throttle=a.Throttle};
        IgniteAt=Time+2;Log("Stage separated · upper ignition delay 2 s");return true;
    }
    internal double AirSpeed=>Math.Sqrt(Math.Max(0,2*T.Q/Math.Max(1e-30,AscentAir.At(T.Alt).Rho)));
    internal bool CanFairing=>Stage==1&&Hood&&!Ended&&Vehicle.Hood>0&&T.Alt>=85000&&T.Q*AirSpeed<=1135;
    internal bool Fairing(){
        if(!CanFairing){Notice="Fairing interlock · ≥ 85 km and q × airspeed ≤ 1135";return false;}
        var a=Active;var (core,cm,panels,proof)=G7Breakup.Fairing(Vehicle,State,a.Assembly.Mass(State.Fuel),Time);
        Proofs.Add(proof);
        for(int i=0;i<2;i++)Debris.Add(new(Vehicle,i+1,panels[i].mass,panels[i].state,Time,0,a.Spin,wind));
        a.Assembly.Hood=false;a.State=core;a.T=a.Evaluate(core,true).telemetry;Log("Fairing released · two independent panels");return true;
    }
    internal void Step(double dt){
        if(Ended||dt<=0)return;double left=dt;
        for(int guard=0;guard<8&&left>1e-10&&!Ended;guard++){
            if(Stage==1&&!UpperIgnited&&AutoEvents&&CanIgnite)ToggleEngine();
            double start=Time,oldFuel=State.Fuel;
            double h=Stage==1&&!UpperIgnited&&AutoEvents&&Time<IgniteAt?Math.Min(left,IgniteAt-Time):left;
            Active.Step(h);double elapsed=Time-start;Consumed+=oldFuel-State.Fuel;PeakQ=Math.Max(PeakQ,Active.MaxQ);PeakLoad=Math.Max(PeakLoad,Active.MaxLoad);
            foreach(var d in Debris)d.Advance(elapsed,start);left-=elapsed;
            if(Stage==0&&Active.Ended&&Active.Status.StartsWith("First-stage burnout")){
                FirstBurnout=true;FirstBurnoutTime=Time;Log("First-stage burnout");Active.Ended=false;
                if(AutoEvents)Separate();else Log("First-stage burnout · stage armed");
            }
            if(Stage==1&&!UpperIgnited&&AutoEvents&&CanIgnite)ToggleEngine();
            if(AutoEvents&&CanFairing)Fairing();if(elapsed<=1e-10)break;
        }
    }
}
