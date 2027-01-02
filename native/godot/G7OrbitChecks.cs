using Godot;
using System;
using System.Linq;
using System.Text.Json;

internal static class G7OrbitChecks
{
    static void Assert(bool b,string s)=>VehiclePackage.Check(b,"G7c "+s);
    static void Log(string k,object x)=>GD.Print("G7C_"+k+" "+JsonSerializer.Serialize(x));
    static double Energy(G7State x)=>x.V.Dot(x.V)/2-AscentAir.Mu/x.P.Len;
    static D3 H(G7State x)=>x.P.Cross(x.V);
    internal static void Run(){
        var spin=G7FlightModel.Up*Math.Sin(28.5*G7FlightModel.Deg)-G7FlightModel.South*Math.Cos(28.5*G7FlightModel.Deg);
        double r=AscentAir.Radius+G7OrbitStudy.Target,v=Math.Sqrt(AscentAir.Mu/r);
        var circ=new G7State(G7FlightModel.Up*r,G7FlightModel.East*v,G7Q.Identity,default,100);
        var circular=G7OrbitStudy.Elements(circ);
        Assert(G7OrbitStudy.TargetReached(circular)&&Math.Abs(G7OrbitStudy.Inclination(circular,spin)-28.5)<1e-9,"launch-frame inclination");
        var highSuborbital=G7OrbitStudy.Elements(circ with {V=G7FlightModel.East*(v*.8)});
        Assert(!G7OrbitStudy.TargetReached(highSuborbital)&&highSuborbital.Peri<AscentAir.Radius,"altitude alone not orbit");
        Assert(!G7OrbitStudy.TargetReached(G7OrbitStudy.Elements(circ with {V=G7FlightModel.East*v*1.5})),"escape not orbit");
        Log("ELEMENTS",new{circular.Peri,circular.Apo,circular.Ecc,circular.Period,inclination=G7OrbitStudy.Inclination(circular,spin),suborbitalPeri=highSuborbital.Peri});
        G7OrbitStudy Fly(int hull,bool weather,bool fail,double dt,bool cross=false){
            var p=AscentChecks.Load(hull);Func<double,(double,double)>? wind=cross?_ => (0,25):weather?G7Checks.Frozen(hull).At:null;
            var s=new G7OrbitStudy(p,hull,wind,fail);s.ToggleEngine();
            while(!s.Ended&&!s.Success){
                double prev=s.Time;s.Step(dt);Assert(s.Time>prev&&double.IsFinite(s.State.P.Len+s.State.V.Len+s.State.W.Len)&&s.State.Fuel>=0,"finite live ascent");
            }
            Assert(s.Success,"target orbit "+s.Result);
            var coast=s.Coast!;var c=s.Conic;
            Assert(s.State==s.Flight.State&&s.Time==s.Flight.Time&&coast.Initial==s.State&&coast.Epoch==s.Time,"exact ECI handoff");
            Assert(s.State.Fuel>0&&!s.Active.EngineOn&&s.Active.T.Thrust==0&&s.PeakLedger<1e-5&&s.CutoffMassError<1e-5&&s.Flight.Proofs.Count==2&&s.Flight.Debris.Count==3,"ledger and staging");
            Assert(G7OrbitStudy.TargetReached(c)&&coast.Conic.Bound&&Math.Abs(coast.Conic.Peri-c.Peri)<1e-6&&Math.Abs(coast.Conic.Apo-c.Apo)<1e-6,"cutoff band");
            Assert(!s.ToggleEngine(),"no analytic-coast engine toggle");
            Log("INSERTION",new{p.Id,weather,fail,dt,cross,cutoff=s.Time,alt=(s.State.P.Len-AscentAir.Radius),speed=s.State.V.Len,peri=c.Peri-AscentAir.Radius,apo=c.Apo-AscentAir.Radius,c.Ecc,c.Period,inclination=G7OrbitStudy.Inclination(c,s.Spin),c.RadialSpeed,c.TangentialSpeed,fuel=s.State.Fuel,deltaV=coast.DeltaV(p.Stages[1].IspVac),s.PeakLedger,s.CutoffMassError,firstFailed=s.Flight.FirstFailed,clearance=s.Flight.IgnitionClearanceM,events=s.Flight.Events.Select(e=>new{e.t,e.type}),state=s.State});
            return s;
        }
        var calm=Fly(0,false,false,.01);var frozen=Fly(0,true,false,.01);var asym=Fly(1,true,false,.01);var fault=Fly(0,true,true,.01);
        var half=Fly(0,true,false,.005);var cross=Fly(0,false,false,.01,true);
        Assert(fault.Flight.FirstFailed==0&&fault.Time>frozen.Time&&fault.State.Fuel<frozen.State.Fuel,"consequence of engine-out");
        double dp=Math.Abs(frozen.Conic.Peri-half.Conic.Peri),da=Math.Abs(frozen.Conic.Apo-half.Conic.Apo),df=Math.Abs(frozen.State.Fuel-half.State.Fuel);
        Assert(dp<600&&da<600&&df<3&&Math.Abs(frozen.Time-half.Time)<.12,"cutoff half-step convergence");
        Log("CONVERGENCE",new{periDifferenceM=dp,apoDifferenceM=da,fuelDifferenceKg=df,timeDifferenceS=Math.Abs(frozen.Time-half.Time)});
        // Compare exact analytical solution to independent kick-drift-kick
        // numerical integration of actual cutoff vectors (no redevelopment
        // of the initial orbit). Check complete revolutions and rotational
        // invariants on both centered and asymmetric trajectories.
        foreach(var s in new[]{calm,frozen,asym,fault}){
            var coast=s.Coast!;var initial=coast.Initial;double period=coast.Conic.Period;
            double e0=Energy(initial);var h0=H(initial);
            var angular=initial.Q.Rotate(coast.Mass.I.Mul(initial.W));double rot=.5*initial.W.Dot(coast.Mass.I.Mul(initial.W));
            var p=initial.P;var v0=initial.V;double elapsed=0;
            D3 Gravity(D3 x)=>x*(-AscentAir.Mu/Math.Pow(x.Len,3));
            double maxE=0,maxH=0,maxRot=0,maxAng=0,maxP=0,maxV=0,minRad=double.PositiveInfinity,maxRad=0;
            for(int i=1;i<=240;i++){
                double boundary=period*i/120;double step=boundary-elapsed;
                coast.Advance(step);
                while(elapsed<boundary-1e-9){
                    double h=Math.Min(.5,boundary-elapsed);
                    v0+=Gravity(p)*(h/2);p+=v0*h;v0+=Gravity(p)*(h/2);elapsed+=h;
                }
                var state=coast.State;double rad=state.P.Len;
                maxE=Math.Max(maxE,Math.Abs((Energy(state)-e0)/e0));maxH=Math.Max(maxH,(H(state)-h0).Len/h0.Len);
                maxRot=Math.Max(maxRot,Math.Abs(.5*state.W.Dot(coast.Mass.I.Mul(state.W))-rot)/Math.Max(1e-9,Math.Abs(rot)));
                maxAng=Math.Max(maxAng,(state.Q.Rotate(coast.Mass.I.Mul(state.W))-angular).Len/Math.Max(1e-9,angular.Len));
                maxP=Math.Max(maxP,(state.P-p).Len);maxV=Math.Max(maxV,(state.V-v0).Len);
                minRad=Math.Min(minRad,rad);maxRad=Math.Max(maxRad,rad);
                Assert(state.Fuel==initial.Fuel&&Math.Abs(state.Q.Norm-1)<1e-10&&rad>=AscentAir.Radius+G7OrbitStudy.VacuumFloor,"coast fuel/attitude/safety");
            }
            double closure=(coast.State.P-initial.P).Len,closureV=(coast.State.V-initial.V).Len;
            Assert(coast.Revolutions==2&&closure<.001&&closureV<1e-6&&maxE<1e-10&&maxH<1e-10&&maxP<30&&maxV<.04,"two revolutions and independent integration");
            Assert(maxRot<1e-4&&maxAng<1e-4,"torque-free attitude invariants");
            Log("COAST",new{s.Active.Vehicle.Id,epoch=coast.Epoch,period,coast.Revolutions,closure,closureV,maxE,maxH,maxRot,maxAng,maxP,maxV,minAltitude=minRad-AscentAir.Radius,maxAltitude=maxRad-AscentAir.Radius,fuel=coast.State.Fuel});
        }
        // Disable guidance before launch: no auto target qualification or synthetic
        // coast; explicit manual cutoff still refuses below-target trajectories.
        var manual=new G7OrbitStudy(AscentChecks.Load(0),0);manual.Active.Auto=false;manual.ToggleEngine();while(manual.Time<10)manual.Step(.01);
        Assert(manual.ToggleEngine()&&!manual.BeginCoast()&&!manual.Success,"manual early cutoff rejected");
        GD.Print("G7C_CHECK PASS measured 3D insertion, exact cutoff handoff, two full orbits, independent numerical comparison, preserved fuel and attitude");
    }
}
