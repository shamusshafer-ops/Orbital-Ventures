using Godot;
using System;
using System.Linq;
using System.Text.Json;
internal static class G7StagingChecks
{
    static void Check(bool ok,string msg)=>VehiclePackage.Check(ok,"G7b "+msg);
    static void Print(string kind,object x)=>GD.Print("G7B_"+kind+" "+JsonSerializer.Serialize(x));
    static void Proof(G7Transition p){
        Check(p.MassErrorKg<1e-7&&p.CenterErrorM<1e-8&&p.LinearErrorNs<.0001&&p.AngularErrorNms<.0001,"conservation "+p.Kind);
        Check(double.IsFinite(p.EnergyAddedJ)&&p.EnergyAddedJ>0,"positive spring work");
    }
    static void To(G7StagingStudy s,double t,double dt=.01){while(!s.Ended&&s.Time<t-1e-9){double b=s.Time;s.Step(Math.Min(dt,t-b));Check(s.Time>b,"progress");}}
    internal static void Run(){
        var stock=AscentChecks.Load(0);var asym=AscentChecks.Load(1);
        var v=new D3(2,3,-1);
        foreach(var p in new[]{stock,asym}){
            Check(p.Parts.Single(x=>x.Half==0).Mesh.GetAabb().Position.X>=-.0001f&&p.Parts.Single(x=>x.Half==1).Mesh.GetAabb().End.X<=.0001f,"fairing geometry");
            foreach(double f in new[]{0d,.4,1d}){
                var all=new G7Assembly(p).Mass(p.Stages[0].Prop*f);
                var s=new G7State(new(12000,AscentAir.Radius+120000,-4500),new(2200,1300,500),G7Q.Axis(new D3(1,2,3).Unit,1.1),new(.25,-.18,.12),p.Stages[0].Prop*f);
                var (u,um,d,lm,proof)=G7Breakup.Stage(p,s,all,40);Proof(proof);
                Check(Math.Abs(lm.M-(p.Stages[0].Dry+s.Fuel))<1e-7&&um.I.Positive&&lm.I.Positive,"residual propellant and tensor");
                var datum=s.P-s.Q.Rotate(all.Com);
                Check((datum-(u.P-u.Q.Rotate(um.Com))).Len<2e-8&&(datum-(d.P-d.Q.Rotate(lm.Com))).Len<2e-8,"continuous original mesh datum");
                Check(((G7Breakup.About(um,all.Com)+G7Breakup.About(lm,all.Com)).Mul(v)-all.I.Mul(v)).Len<1e-7,"inertia recomposition");
                Print("SPLIT",new{p.Id,f,proof,upperMass=um.M,lowerMass=lm.M,upperCom=um.Com,lowerCom=lm.Com,upperOmega=u.W,lowerOmega=d.W});
            }
            foreach(double f in new[]{0d,.6,1d}){
                var all=new G7Assembly(p,1).Mass(p.Stages[1].Prop*f);
                var s=new G7State(new(12000,AscentAir.Radius+120000,-4500),new(2200,1300,500),G7Q.Axis(new D3(1,2,3).Unit,1.1),new(.25,-.18,.12),p.Stages[1].Prop*f);
                var (c,cm,kids,proof)=G7Breakup.Fairing(p,s,all,70);Proof(proof);
                var datum=s.P-s.Q.Rotate(all.Com);
                Check((datum-(c.P-c.Q.Rotate(cm.Com))).Len<2e-8&&kids.All(k=>(k.state.P-k.state.Q.Rotate(k.mass.Com)-datum).Len<2e-8),"fairing datum");
                Check(Math.Abs(cm.M-(all.M-p.Hood))<1e-8&&kids[0].state.W.Z<s.W.Z&&kids[1].state.W.Z>s.W.Z,"outward panel spin");
                Check(((G7Breakup.About(cm,all.Com)+G7Breakup.About(kids[0].mass,all.Com)+G7Breakup.About(kids[1].mass,all.Com)).Mul(v)-all.I.Mul(v)).Len<1e-7,"panel inertia recomposition");
                Print("FAIRING",new{p.Id,f,proof,coreMass=cm.M,panels=kids.Select(k=>new{k.mass.M,k.mass.Com,k.state.W})});
            }
        }
        var old=new G7FlightModel(stock,G7Checks.Frozen(0).At){FailAt=20};var wrapped=new G7StagingStudy(stock,G7Checks.Frozen(0).At);wrapped.Active.FailAt=20;old.ToggleEngine();wrapped.ToggleEngine();
        for(int n=0;n<10000;n++){old.Step(.01);wrapped.Step(.01);}
        Check(old.State==wrapped.State&&old.T==wrapped.T&&old.Time==wrapped.Time,"intact G7a bit-identical");
        Print("INTACT",new{wrapped.Time,wrapped.T.Alt,wrapped.T.Speed,identical=true});
        var manual=new G7StagingStudy(stock){AutoEvents=false};
        Check(!manual.Separate()&&!manual.Fairing(),"pad interlocks");manual.ToggleEngine();To(manual,70);
        Check(!manual.Separate(),"live thrust interlock");manual.ToggleEngine();double residual=manual.State.Fuel;
        Check(residual>1000&&manual.Separate(),"partial fuel separation");Check(!manual.ToggleEngine()&&!manual.Separate()&&!manual.Fairing(),"cold delay/duplicate/early release");
        double release=manual.Time;To(manual,release+1.999);Check(!manual.ToggleEngine()&&manual.State.Fuel==stock.Stages[1].Prop,"cold coast fuel");
        To(manual,release+2.001);Check(manual.ToggleEngine()&&manual.IgnitionClearanceM>=1,"manual delayed clearance");
        To(manual,release+8);Check(Math.Abs(manual.MassLedger)<1e-6&&Math.Abs(manual.Debris[0].ResidualPropellant-residual)<1e-6,"manual ledger");
        Print("MANUAL",new{release,manual.UpperIgnitionTime,manual.IgnitionClearanceM,residual,manual.MassLedger});
        G7StagingStudy Fly(VehiclePackage p,Func<double,(double,double)>? wind,string name,double dt=.01,bool fail=false){
            var s=new G7StagingStudy(p,wind);s.Active.FailAt=fail?20:double.PositiveInfinity;s.ToggleEngine();double maxLedger=0;
            while(!s.Ended){
                double start=s.Time;s.Step(dt);Check(s.Time>start,"auto progress");maxLedger=Math.Max(maxLedger,Math.Abs(s.MassLedger));
                Check(s.State.Fuel>=0&&double.IsFinite(s.State.P.Len+s.State.W.Len+s.State.Q.Norm)&&Math.Abs(s.State.Q.Norm-1)<1e-9,"active finite");
                foreach(var d in s.Debris)Check(!d.NumericalStop&&double.IsFinite(d.State.P.Len+d.State.W.Len+d.State.V.Len)&&Math.Abs(d.State.Q.Norm-1)<1e-9,"passive finite");
            }
            Check(maxLedger<.0001&&s.Stage==1&&s.FirstBurnout&&s.UpperIgnited&&Math.Abs(s.UpperIgnitionTime-s.FirstBurnoutTime-2)<1e-7&&s.IgnitionClearanceM>=1,"event and mass ledger");
            Check(s.Debris.Count==3&&!s.Hood&&s.Proofs.Count==2&&s.Active.Status.StartsWith("Upper-stage burnout")&&s.State.Fuel==0,"complete two stage study");
            foreach(var proof in s.Proofs)Proof(proof);
            Check(s.Debris.All(d=>(d.State.P-s.State.P).Len>1000),"independent trajectories");
            Print("FLIGHT",new{name,p.Id,dt,s.Time,s.FirstBurnoutTime,s.UpperIgnitionTime,s.IgnitionClearanceM,s.FirstFailed,s.T,s.PeakQ,s.PeakLoad,maxLedger,events=s.Events.Select(e=>new{e.t,e.type}),proofs=s.Proofs,debris=s.Debris.Select(d=>new{d.Name,d.Mass.M,d.ResidualPropellant,d.ReleaseTime,d.Altitude,d.PeakAltitude,d.PeakSpin,separationM=(d.State.P-s.State.P).Len})});
            return s;
        }
        var calm=Fly(stock,null,"calm");var wx=Fly(stock,G7Checks.Frozen(0).At,"frozen");var half=Fly(stock,G7Checks.Frozen(0).At,"half-step",.005);
        var asymFlight=Fly(asym,G7Checks.Frozen(1).At,"asymmetric");var failed=Fly(stock,G7Checks.Frozen(0).At,"engine-out",fail:true);
        Check(failed.FirstFailed==0&&failed.FirstBurnoutTime>wx.FirstBurnoutTime+1,"engine-out persists");
        double altErr=Math.Abs(wx.T.Alt-half.T.Alt),speedErr=Math.Abs(wx.T.Speed-half.T.Speed);
        Check(altErr<100&&speedErr<.4&&Math.Abs(wx.Time-half.Time)<.05,"two-stage convergence");
        Print("CONVERGENCE",new{altitudeDifferenceM=altErr,speedDifferenceMps=speedErr,timeDifference=Math.Abs(wx.Time-half.Time),fairingDifference=Math.Abs(wx.Proofs[1].Time-half.Proofs[1].Time)});
        // A separately controlled low-altitude test of the point-impact policy
        // on both debris geometries. No claim of full high-speed reentry.
        var spin=wx.Active.Spin;
        foreach(var d0 in wx.Debris){
            var p=G7FlightModel.Up*(AscentAir.Radius+30);
            var d=new G7Debris(stock,d0.Kind,d0.Mass,new(p,spin.Cross(p)-G7FlightModel.Up*12,G7Q.Identity,new(.03,.03,.03),0),0,0,spin,_=>(0,0));
            for(int i=0;i<12000&&!d.Impacted;i++){d.Advance(.01,i*.01);Check(!d.NumericalStop,"debris descent remains finite");}
            Check(d.Impacted,"point surface impact");
            d.Advance(100,d.ImpactTime!.Value);Check(Math.Abs(d.Altitude)<1e-7&&d.GroundSpeed<1e-7,"rotating surface hold");
            Print("IMPACT",new{d.Name,d.ImpactTime,d.Altitude,d.GroundSpeed});
        }
        GD.Print("G7B_CHECK PASS full mass/COM/angular and linear momentum, stage interlocks, independent debris, two-stage convergence");
    }
}
