using Godot;
using System;
using System.Text.Json;
using System.Linq;
internal static class G7Checks
{
    static void Check(bool ok,string msg)=>VehiclePackage.Check(ok,"G7a "+msg);
    internal static CareerWeather Frozen(int i){
        using var d=JsonDocument.Parse(Godot.FileAccess.GetFileAsString("res://ascent/career-v4.ovdata"));
        return new CareerWeather(d.RootElement.GetProperty(i==0?"hull_1-slot1":"hull_2-slot1").GetProperty("day"));
    }
    static void RunTo(G7FlightModel m,double time,double step=.01){while(!m.Ended&&m.Time<time-1e-9)m.Step(Math.Min(step,time-m.Time));}
    static void Print(string tag,object o)=>GD.Print("G7_"+tag+" "+JsonSerializer.Serialize(o));
    internal static void Run(){
        var p=AscentChecks.Load(0);var asym=AscentChecks.Load(1);
        var a=new G7Assembly(p);var b=new G7Assembly(asym);
        double err=0;foreach(var v in new[]{p,asym})foreach(double f in new[]{0,.25,.5,1}){
            var m=new G7Assembly(v).Mass(v.Stages[0].Prop*f);var expected=v.Mass(0,v.Stages[0].Prop*f,true);
            err=Math.Max(err,Math.Abs(m.M-expected.M));Check(m.I.Positive,"tensor positive definite");
            var probe=new D3(1,-2,3);Check((m.I.Solve(m.I.Mul(probe))-probe).Len<1e-9,"tensor inverse");
        }
        Check(err<.00001&&b.Mass(asym.Stages[0].Prop).Com.X>.4,"correct mass ledger and physical side-tank offset");
        var stock=a.Mass(p.Stages[0].Prop);var am=b.Mass(asym.Stages[0].Prop);
        Check(Math.Abs(stock.I.XX-stock.I.ZZ)<.001&&Math.Abs(am.I.XY)>1,"symmetry and asymmetric inertia products");
        var q=G7Q.Axis(new D3(1,2,3).Unit,1.2);var v0=new D3(3,4,-8);
        Check((q.Conj.Rotate(q.Rotate(v0))-v0).Len<1e-12&&Math.Abs(q.Norm-1)<1e-12,"quaternion rotate/inverse");
        // Constant-inertia free rigid body: angular momentum in inertial space and energy remain invariant.
        var i0=am.I;var w=new D3(.21,-.49,.16);var q0=q;var l0=q.Rotate(i0.Mul(w));double e0=.5*w.Dot(i0.Mul(w));
        for(int n=0;n<10000;n++){
            const double dt=.002;var k=G7FlightModel.AngularAcceleration(i0,w,default);var qm=(q+G7FlightModel.QRate(q,w)*(dt/2)).Unit;var wm=w+k*(dt/2);
            q=(q+G7FlightModel.QRate(qm,wm)*dt).Unit;w+=G7FlightModel.AngularAcceleration(i0,wm,default)*dt;
        }
        double le=(q.Rotate(i0.Mul(w))-l0).Len/l0.Len,ee=Math.Abs(.5*w.Dot(i0.Mul(w))-e0)/e0;
        Check(le<.00002&&ee<.00002,"free rigid-body angular momentum and energy");
        Print("MASS_ROTATION",new{massErrorKg=err,stock,asymmetric=am,angularMomentumRelativeError=le,rotationalEnergyRelativeError=ee,quaternionNorm=q.Norm});
        // Force and torque from individual nozzles: target both lateral axes and roll.
        var j=new G7FlightModel(p);double per=p.Stages[0].ThrustSL/6;
        var neutral=j.Jets(stock,per,default,-1);
        var desired=new D3(80000,100000,-65000);var aimed=j.Jets(stock,per,desired,-1);
        var fail=j.Jets(stock,per,default,0);
        Check(neutral.torque.Len<.01&&Math.Abs(neutral.force.Y-per*6)<.01,"balanced thrust");
        Check((aimed.torque-desired).Len/desired.Len<.02&&aimed.maxAngle<=p.Stages[0].Swing+1e-10,"3-axis torque allocation");
        Check(fail.force.Y<neutral.force.Y&&fail.force.Y>per*4.9,"one engine removes thrust");
        var saturated=j.Jets(stock,per,desired*10000,-1);Check(saturated.maxAngle<=p.Stages[0].Swing+1e-10,"physical gimbal cone");
        object Jet((D3 force,D3 torque,double maxAngle) x)=>new{x.force,x.torque,gimbalDeg=x.maxAngle/G7FlightModel.Deg};
        Print("JETS",new{neutral=Jet(neutral),aimed=Jet(aimed),fail=Jet(fail),saturated=Jet(saturated),targetTorque=desired});
        // Match the existing browser-calibrated one-dimensional vertical case;
        // no rotation, winds, lateral aerodynamics or steering.
        var ref3=new G7FlightModel(p,fixedEarth:true,reference:true){Auto=false};
        var ref2=new AscentModel(p,AscentChecks.Wind(AscentChecks.ReferenceData()),true){AutoStage=false};
        ref3.ToggleEngine();ref2.ToggleEngine();double altErr=0,speedErr=0,fuelErr=0,qErr=0;
        foreach(double t in new[]{5d,20,40,60,80,100}){
            RunTo(ref3,t,.02);while(ref2.Time<t-1e-9)ref2.Step(Math.Min(.02,t-ref2.Time));
            altErr=Math.Max(altErr,Math.Abs(ref2.Telemetry.Alt-ref3.T.Alt));speedErr=Math.Max(speedErr,Math.Abs(ref2.Telemetry.Speed-ref3.T.Speed));fuelErr=Math.Max(fuelErr,Math.Abs(ref2.State.Fuel-ref3.State.Fuel));qErr=Math.Max(qErr,Math.Abs(ref2.Telemetry.Q-ref3.T.Q));
        }
        RunTo(ref3,200,.02);while(ref2.EngineOn)ref2.Step(.02);
        Check(altErr<.2&&speedErr<.01&&fuelErr<.1&&qErr<2&&Math.Abs(ref3.Time-ref2.Time)<.03,"matched planar vertical regression");
        Print("VERTICAL",new{altErr,speedErr,fuelErr,qErr,burnoutError=Math.Abs(ref3.Time-ref2.Time),ref3.Time,ref3.T.Alt,ref3.T.Speed});
        // Nonzero opposing crosswinds mirror cross-range of a symmetric hull in
        // the nonrotating frame, while independent frozen weather uses both axes.
        G7FlightModel Fly(VehiclePackage v,Func<double,(double,double)>? weather=null,double step=.01,bool fixedEarth=false,double until=240,double failAt=double.PositiveInfinity){
            var m=new G7FlightModel(v,weather,fixedEarth){FailAt=failAt};m.ToggleEngine();RunTo(m,until,step);
            Check(double.IsFinite(m.T.Alt+m.T.Speed+m.T.Yaw+m.T.Roll)&&Math.Abs(m.State.Q.Norm-1)<1e-12&&m.State.Fuel>=0,"finite integrated state");
            Check(Math.Abs(v.LaunchMass-m.T.Mass-(v.Stages[0].Prop-m.State.Fuel))<.00001,"propellant mass ledger");
            return m;
        }
        var positive=Fly(p,_=>(0,25),fixedEarth:true,until:55);
        var negative=Fly(p,_=>(0,-25),fixedEarth:true,until:55);
        Check(Math.Abs(positive.T.South)>1&&Math.Abs(positive.T.South+negative.T.South)<.01&&Math.Abs(positive.T.Alt-negative.T.Alt)<.01,"crosswind mirror symmetry");
        Print("MIRROR",new{positive=positive.T,negative=negative.T});
        var calm=Fly(p);var wx=Frozen(0);var wind=Fly(p,wx.At);var half=Fly(p,wx.At,.005);
        var offset=Fly(asym,Frozen(1).At);var fault=Fly(p,wx.At,failAt:20);
        foreach(var (label,m) in new[]{("calm",calm),("frozen",wind),("half",half),("asymmetric",offset),("engineout",fault)}){
            Print("FLIGHT",new{label,m.Status,m.Time,m.T,m.MaxQ,m.PeakAlt,m.MaxLoad,m.Failed,m.State.Fuel,omega=m.State.W,attitudeNorm=m.State.Q.Norm});
            Check(m.Ended&&(m.Status.StartsWith("First-stage")||m.Status.StartsWith("Hull load")||m.Status=="Ground impact"),"physical terminal condition: "+label);
        }
        Check(calm.Status.StartsWith("First-stage")&&wind.Status.StartsWith("First-stage")&&half.Status.StartsWith("First-stage"),"stock nominal and frozen wind burnout");
        Check(Math.Abs(wind.T.Alt-half.T.Alt)<10&&Math.Abs(wind.T.Speed-half.T.Speed)<.2&&Math.Abs(wind.T.South-half.T.South)<5&&Math.Abs(wind.Time-half.Time)<.03,"half-step convergence");
        Check(fault.Failed==0&&Math.Abs(fault.Time-wind.Time)>1,"engine-out event alters trajectory");
        var pulse=new G7FlightModel(p){FailAt=20};pulse.ToggleEngine();RunTo(pulse,19.997);
        double beforeFlow=pulse.T.Flow;Check(pulse.Failed==-1&&pulse.T.Engines==6,"failure not applied early");
        pulse.Step(.01);Check(pulse.Failed==0&&pulse.T.Engines==5&&Math.Abs(pulse.T.Flow/beforeFlow-5d/6)<.0001,"engine failure split and mass-flow change");
        Print("FAILURE_SPLIT",new{pulse.Time,pulse.Failed,beforeFlow,afterFlow=pulse.T.Flow,pulse.T.Engines});
        // Independent gravity-only three-dimensional orbital arc with both
        // transverse velocity components; no atmospheric or engine work.
        var coast=new G7FlightModel(p,fixedEarth:true);
        double radius=AscentAir.Radius+400000,speed=Math.Sqrt(AscentAir.Mu/radius);
        coast.State=new(new(0,radius,0),new(speed*.8,0,speed*.6),G7Q.Identity,default,0);
        coast.Lifted=true;var init=coast.State;double Energy(G7State x)=>x.V.Dot(x.V)/2-AscentAir.Mu/x.P.Len;
        RunTo(coast,180,.02);
        double orbitE=Math.Abs((Energy(coast.State)-Energy(init))/Energy(init));
        double orbitH=(coast.State.P.Cross(coast.State.V)-init.P.Cross(init.V)).Len/init.P.Cross(init.V).Len;
        Check(orbitE<1e-9&&orbitH<1e-9&&Math.Abs(coast.State.P.Len-radius)<.01,"3D gravity-only energy and angular momentum");
        Print("VACUUM_COAST",new{orbitE,orbitH,radiusErrorM=Math.Abs(coast.State.P.Len-radius),coast.Time});
        var man=new G7FlightModel(p){Auto=false};man.ToggleEngine();RunTo(man,5);man.PitchCommand=4*G7FlightModel.Deg;man.YawCommand=3*G7FlightModel.Deg;man.RollCommand=15*G7FlightModel.Deg;RunTo(man,10);
        Check(man.T.Pitch>2&&man.T.Yaw>1.5&&man.T.Roll>8&&!man.Ended,"independent piloting response");
        Print("MANUAL",man.T);
        GD.Print("G7_CHECK PASS mass redistribution, full tensor, quaternion, torque allocation, vertical comparison, crosswind, convergence, frozen weather, physical engine-out, manual control");
    }
}
