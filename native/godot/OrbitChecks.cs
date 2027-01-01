using Godot;
using System;
using System.Linq;
using System.Text.Json;
internal static class OrbitChecks
{
    internal static JsonElement Ref(){
        using var d=JsonDocument.Parse(Godot.FileAccess.GetFileAsString("res://orbit/reference.ovdata"));var x=d.RootElement.Clone();
        VehiclePackage.Check(VehiclePackage.S(x,"source")==VehiclePackage.Revision&&VehiclePackage.I(x,"schema")==1,"orbit reference");return x;
    }
    internal static OrbitPilot Pilot(int i)=>new(VehiclePackage.J(Ref(),"fixtures")[i]);
    static void Check(bool ok,string msg)=>VehiclePackage.Check(ok,"G5 "+msg);
    internal static void Run(){
        var data=Ref();double radiusError=0,velocityError=0,periodError=0;
        foreach(var f in VehiclePackage.J(data,"conics").EnumerateArray()){
            var b=VehiclePackage.J(f,"state");var s=new OrbitState(new(VehiclePackage.N(b,"r"),0,0),new(VehiclePackage.N(b,"vr"),VehiclePackage.N(b,"vh"),0),0);
            var c=new OrbitConic(s);Check(c.Bound,"browser conic bound");
            periodError=Math.Max(periodError,Math.Abs(c.Period-VehiclePackage.N(f,"period")));
            foreach(var q in VehiclePackage.J(f,"samples").EnumerateArray()){
                var n=c.At(VehiclePackage.N(q,"t"),0);radiusError=Math.Max(radiusError,Math.Abs(n.P.Len-VehiclePackage.N(q,"r")));
                velocityError=Math.Max(velocityError,Math.Max(Math.Abs(n.V.Dot(n.P.Unit)-VehiclePackage.N(q,"vr")),Math.Abs(n.P.Cross(n.V).Len/n.P.Len-VehiclePackage.N(q,"vh"))));
            }
        }
        GD.Print("G5_CONICS "+JsonSerializer.Serialize(new{radiusError,velocityError,periodError}));
        Check(radiusError<.5&&velocityError<.001&&periodError<.00001,"browser coast parity");
        var w=AscentChecks.Wind(AscentChecks.ReferenceData());OrbitSession? std=null;double stdTime=0,stdFuel=0,stdApo=0,stdPeri=0;
        foreach(var (i,windy,dt) in new[]{(0,false,.02),(0,false,.01),(0,true,.02),(1,false,.02),(1,true,.02)}){
            var v=AscentChecks.Load(i);var id=i==0?"first_sat":"asymmetric";var fixture=VehiclePackage.J(data,"fixtures")[i];
            Check(VehiclePackage.S(fixture,"sha256")==Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(VehiclePackage.ReadPack("res://vehicles/"+id+".ovvehicle"))).ToLowerInvariant(),"reference fixture hash");
            var m=new AscentModel(v,w,windy:windy);var p=new OrbitPilot(fixture);m.OrbitalPilot=p;m.ToggleEngine();
            while(!m.Ended&&!p.Complete&&m.Time<800){m.Step(dt);p.AfterStep(m);}
            Check(p.Complete&&!m.Ended&&!m.EngineOn&&m.State.Fuel>0,"target cutoff");
            var o=OrbitSession.FromAscent(m);var c=o.Conic;double ledger=Math.Abs(v.LaunchMass-m.Mass.M-m.PropConsumed-m.MassDiscarded);
            Check(Math.Abs(o.State.P.Len-m.State.P.Len)<1e-6&&Math.Abs(o.State.V.Len-m.State.V.Len)<1e-8&&Math.Abs(o.Mass-m.Mass.M)<1e-6&&o.Time==m.Time,"state handoff invariant");
            Check(c.Safe&&Math.Abs(c.Peri-(AscentAir.Radius+OrbitPilot.Target))<2500&&Math.Abs(c.Apo-(AscentAir.Radius+OrbitPilot.Target))<2500&&ledger<.005,"actual orbit within 2.5 km of target");
            GD.Print("G5_INSERTION "+JsonSerializer.Serialize(new{id,windy,dt,time=m.Time,alt=o.State.P.Len-AscentAir.Radius,peri=c.Peri-AscentAir.Radius,apo=c.Apo-AscentAir.Radius,ecc=c.Ecc,inc=c.Inclination*180/Math.PI,period=c.Period,fuel=o.State.Fuel,dv=o.DeltaV,ledger,m.MaxQ,m.MaxG}));
            if(i==0&&!windy&&dt==.02){std=o;stdTime=m.Time;stdFuel=o.State.Fuel;stdApo=c.Apo;stdPeri=c.Peri;}
            if(i==0&&!windy&&dt==.01)Check(Math.Abs(m.Time-stdTime)<.1&&Math.Abs(o.State.Fuel-stdFuel)<5&&Math.Abs(c.Apo-stdApo)<2000&&Math.Abs(c.Peri-stdPeri)<2000,"half-step insertion convergence");
        }
        Check(std!=null,"standard orbit available");var orbit=std!;var x=orbit.State;var start=orbit.Conic;
        Check(orbit.Coast(start.Period*10),"ten orbit coast");
        double posError=(orbit.State.P-x.P).Len,speedError=(orbit.State.V-x.V).Len,energyError=Math.Abs(orbit.Conic.Energy-start.Energy),hError=Math.Abs(orbit.Conic.H-start.H);
        GD.Print("G5_COAST "+JsonSerializer.Serialize(new{posError,speedError,energyError,hError,period=start.Period}));
        Check(posError<.01&&speedError<.0001&&energyError<.00001&&hError<.01&&orbit.State.Fuel==x.Fuel,"ten-orbit conservation");
        double oldApo=orbit.Conic.Apo,oldFuel=orbit.State.Fuel,oldTime=orbit.Time;Check(orbit.RaiseApo(100000),"finite transfer raise");
        var transfer=orbit.Conic;Check(Math.Abs(transfer.Apo-oldApo-100000)<.1&&orbit.State.Fuel<oldFuel,"targeted apoapsis and fuel");
        Check(orbit.ToApo(),"coast to raised apoapsis");double radial=orbit.Conic.RadialSpeed;
        Check(Math.Abs(radial)<.01,"apo radial velocity");Check(orbit.Circularize(),"finite circularization");
        var circ=orbit.Conic;
        GD.Print("G5_TRANSFER "+JsonSerializer.Serialize(new{raiseApo=transfer.Apo-AscentAir.Radius,transferPeri=transfer.Peri-AscentAir.Radius,finalApo=circ.Apo-AscentAir.Radius,finalPeri=circ.Peri-AscentAir.Radius,circ.Ecc,used=oldFuel-orbit.State.Fuel,elapsed=orbit.Time-oldTime,orbit.BurnSeconds,radial}));
        Check(circ.Safe&&circ.Ecc<.001&&Math.Abs(circ.Peri-(oldApo+100000))<2000,"circularized near target");
        var inc=circ.Inclination;Check(orbit.Burn(BurnDirection.Normal,5),"finite out of plane burn");double incDelta=Math.Abs(orbit.Conic.Inclination-inc)*180/Math.PI;
        // Depending on orbital phase, the normal burn may mostly rotate node instead of inclination.
        double normalDelta=Math.Acos(Math.Clamp(orbit.Conic.Normal.Dot(circ.Normal),-1,1))*180/Math.PI;
        double ledger2=Math.Abs(orbit.InitialFuel-orbit.State.Fuel-orbit.Consumed);
        GD.Print("G5_3D "+JsonSerializer.Serialize(new{incDelta,normalDelta,ledger2,remaining=orbit.State.Fuel}));
        Check(normalDelta>.02&&ledger2<1e-6&&orbit.State.Fuel>=0,"3D plane change and fuel ledger");
        double r=AscentAir.Radius+200000;var bad=new OrbitSession("Suborbital",new(new(r,0,0),new(0,6000,0),100),1000,114000,353,0);
        Check(!bad.Conic.Safe&&!bad.Coast(100000)&&!bad.ToPeri(),"ground-intersecting coast guard");
        var esc=new OrbitSession("Escape",new(new(r,0,0),new(0,12000,0),100),1000,114000,353,0);Check(!esc.Conic.Bound&&!esc.Coast(1),"unbound rail guard");
        GD.Print("G5_CHECK PASS insertion, continuous 3D handoff, original conics, ten orbits, finite transfer and plane change, coast guards");
    }
}
