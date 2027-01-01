using Godot;
using System;
using System.Linq;
using System.Text.Json;
internal static class AscentChecks
{
    internal static JsonElement ReferenceData(){
        using var doc=JsonDocument.Parse(Godot.FileAccess.GetFileAsString("res://ascent/reference.ovdata"));
        var r=doc.RootElement.Clone();VehiclePackage.Check(VehiclePackage.S(r,"source")==VehiclePackage.Revision&&VehiclePackage.I(r,"schema")==1,"Ascent reference source");return r;
    }
    internal static double[] Wind(JsonElement r)=>VehiclePackage.J(r,"windAlong").EnumerateArray().Select(x=>x.GetDouble()).ToArray();
    internal static VehiclePackage Load(int i){
        using var doc=JsonDocument.Parse(Godot.FileAccess.GetFileAsString("res://vehicles/manifest.ovdata"));
        var e=VehiclePackage.J(doc.RootElement,"cases")[i];return new VehiclePackage("res://vehicles/"+(i==0?"first_sat":"asymmetric")+".ovvehicle",VehiclePackage.S(e,"sha256"));
    }
    static void Check(bool pass,string what)=>VehiclePackage.Check(pass,"G4b "+what);
    internal static void Run(){
        var r=ReferenceData();var wind=Wind(r);var p=Load(0);var asym=Load(1);
        Check(VehiclePackage.S(r,"fixtureSha")==Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(VehiclePackage.ReadPack("res://vehicles/first_sat.ovvehicle"))).ToLowerInvariant(),"reference uses exact bundled package");
        foreach(var v in VehiclePackage.J(r,"air").EnumerateArray()){
            double h=VehiclePackage.N(v,"h");var a=AscentAir.Exact(h);
            Check(Math.Abs(a.Rho-VehiclePackage.N(v,"rho"))<1e-10&&Math.Abs(a.P-VehiclePackage.N(v,"p"))<1e-6&&Math.Abs(a.Sound-VehiclePackage.N(v,"a"))<1e-6,"original atmosphere");
        }
        var vert=new AscentModel(p,wind,true);var initialAlt=vert.Telemetry.Alt;vert.ToggleEngine();
        double altError=0,speedError=0,fuelError=0,qError=0;
        foreach(var row in VehiclePackage.J(r,"samples").EnumerateArray()){
            double at=VehiclePackage.N(row,"t");while(vert.Time<at-1e-8)vert.Step(Math.Min(.02,at-vert.Time));
            double alt=vert.Telemetry.Alt-initialAlt,speed=vert.Telemetry.Speed;
            altError=Math.Max(altError,Math.Abs(alt-VehiclePackage.N(row,"alt")));
            speedError=Math.Max(speedError,Math.Abs(speed-VehiclePackage.N(row,"air")));
            fuelError=Math.Max(fuelError,Math.Abs(vert.State.Fuel-VehiclePackage.N(row,"left")));
            qError=Math.Max(qError,Math.Abs(vert.Telemetry.Q-VehiclePackage.N(row,"q")));
        }
        GD.Print("G4B_VERTICAL "+JsonSerializer.Serialize(new{altError,speedError,fuelError,qError,vert.MaxQ,browserMaxQ=VehiclePackage.N(r,"maxQ")}));
        Check(altError<15&&speedError<.5&&fuelError<5&&qError<180,"browser vertical parity tolerances");
        while(vert.Stage==0&&!vert.Ended)vert.Step(.02);
        var ev=VehiclePackage.J(r,"events").EnumerateArray().First(x=>VehiclePackage.S(x,"kind")=="stage");
        var timeError=Math.Abs(vert.Events.First(x=>x.Kind=="Stage separation").Time-VehiclePackage.N(ev,"t"));
        GD.Print("G4B_VERTICAL_STAGE "+JsonSerializer.Serialize(new{timeError,vert.Time,alt=vert.Telemetry.Alt}));
        Check(timeError<.03,"browser first-stage time");
        AscentModel? normal=null;
        foreach(var (vehicle,wx,dt) in new[]{(p,false,.02),(p,false,.01),(p,true,.02),(asym,false,.02),(asym,true,.02)}){
            var m=new AscentModel(vehicle,wind,windy:wx);m.ToggleEngine();
            while(!m.Ended&&m.Time<850)m.Step(dt);
            double ledger=Math.Abs(vehicle.LaunchMass-m.Mass.M-m.PropConsumed-m.MassDiscarded);
            GD.Print("G4B_RESULT "+JsonSerializer.Serialize(new{id=vehicle.Id,wind=wx,dt,time=m.Time,stage=m.Stage,status=m.Status,alt=m.Telemetry.Alt,speed=m.Telemetry.Speed,range=m.Telemetry.Downrange,maxQ=m.MaxQ,maxG=m.MaxG,peakAlt=m.PeakAlt,remaining=m.State.Fuel,ledger,m.SeparationMomentumError,m.SeparationCenterError,pieces=m.Pieces.Count,events=m.Events}));
            Check(ledger<.005&&m.SeparationMomentumError<.1&&m.SeparationCenterError<.0001&&m.State.Fuel>=0,"mass/momentum/COM ledger");
            Check(m.Stage==1&&m.Events.Any(x=>x.Kind=="Upper ignition")&&m.Pieces.Any(x=>x.Kind=="Lower stage"),"staging and ignition");
            if(vehicle==p&&!wx){if(normal==null)normal=m;else{Check(Math.Abs(normal.Telemetry.Alt-m.Telemetry.Alt)<100&&Math.Abs(normal.Telemetry.Speed-m.Telemetry.Speed)<1&&Math.Abs(normal.Time-m.Time)<.01,"half-step convergence");}}
            Check(m.Ended&&m.State.Fuel==0&&m.Status.StartsWith("Upper-stage burnout"),"controlled ascent completion");
        }
        var steer=new AscentModel(p,wind);steer.Auto=false;steer.ToggleEngine();while(steer.Time<5)steer.Step(.02);steer.ManualAngle=4*AscentModel.Deg;while(steer.Time<8)steer.Step(.02);Check(AscentModel.Wrap(steer.State.Angle-AscentModel.Angle(steer.State.P))>2*AscentModel.Deg&&!steer.Ended,"bounded manual pitch response");
        var cut=new AscentModel(p,wind);cut.ToggleEngine();while(cut.Time<90)cut.Step(.02);cut.ToggleEngine();double fuel=cut.State.Fuel;for(int i=0;i<100;i++)cut.Step(.02);Check(cut.State.Fuel==fuel&&cut.Telemetry.Thrust==0,"manual cutoff");cut.ToggleEngine();Check(cut.EngineOn,"manual restart");cut.AutoStage=false;
        Check(cut.Separate()&&cut.Stage==1&&cut.Pieces.Count==1&&cut.StageWait==2,"manual early separation");double f=cut.State.Fuel;for(int i=0;i<99;i++)cut.Step(.02);Check(!cut.EngineOn&&cut.State.Fuel==f,"ignition interlock");cut.Step(.02);Check(cut.EngineOn,"upper ignition after delay");
        Check(Math.Abs(p.LaunchMass-cut.Mass.M-cut.PropConsumed-cut.MassDiscarded)<.005,"early separation mass");
        GD.Print("G4B_CHECK PASS browser parity, assisted ascent, stage and fairing release, conservation, manual cutoff/restart");
    }
}
