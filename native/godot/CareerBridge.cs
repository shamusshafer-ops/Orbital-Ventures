using Godot;
using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Security.Cryptography;

internal sealed class CareerBridge
{
    internal const string Protocol="ov-career-flight-v1", ProtocolV2="ov-career-flight-v2", Package="7aaf396d4c582e6705c19d6cd070105f0a8e379b0c67f38261e9db7389c32bf7";
    internal static string Hash(string s)=>Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(s))).ToLowerInvariant();
    static void Check(bool ok,string what)=>VehiclePackage.Check(ok,"G6 "+what);
    internal readonly string JobHash,JobId,Hull,Transaction,Program;
    internal readonly string Design,PackageHash,Campaign,Request,Order,Risk;
    internal readonly bool V2;
    internal readonly int VehicleIndex;
    static bool Digest(string s)=>s.Length==64&&s.All(c=>c is >= '0' and <= '9' or >= 'a' and <= 'f');
    bool cutoff;
    internal bool Complete {get;private set;}
    internal CareerBridge(string filename,string program)
    {
        Check(program is "nominal" or "upper-cutoff","unsupported program");Program=program;
        Check(filename.EndsWith(".ovjob",StringComparison.OrdinalIgnoreCase)&&new FileInfo(filename).Length<16384,"job file required");
        using var envelope=JsonDocument.Parse(File.ReadAllText(filename));var e=envelope.RootElement;
        string payload=VehiclePackage.S(e,"payload");JobHash=VehiclePackage.S(e,"sha256");Check(Hash(payload)==JobHash,"job checksum");
        using var data=JsonDocument.Parse(payload);var j=data.RootElement;
        string protocol=VehiclePackage.S(j,"protocol");V2=protocol==ProtocolV2;
        Check((protocol==Protocol||V2)&&VehiclePackage.S(j,"source")==VehiclePackage.Revision&&VehiclePackage.I(j,"saveVersion")==142&&VehiclePackage.S(j,"mission")=="first_sat","unsupported job");
        JobId=VehiclePackage.S(j,"jobId");Hull=VehiclePackage.S(j,"hull");Transaction=VehiclePackage.S(j,"transaction");
        Check(Guid.TryParse(JobId,out _)&&Digest(VehiclePackage.S(j,"pendingHash")),"job identity");
        if(V2){
            Check(VehiclePackage.S(j,"fixture")=="disposable-two-hulls-602","unsupported fixture");
            Design=VehiclePackage.S(j,"design");VehicleIndex=Design=="first_sat"?0:Design=="asymmetric"?1:-1;Check(VehicleIndex>=0,"unknown design");
            PackageHash=VehicleIndex==0?Package:"59427ce12e5c4cc848cbf8895733f9898b40395ce0ff7f124bcdc7d6b7faf578";
            Campaign=VehiclePackage.S(j,"campaignId");Request=VehiclePackage.S(j,"request");Order=VehiclePackage.S(j,"order");Risk=VehiclePackage.S(j,"risk");
            Check(Guid.TryParse(Campaign,out _)&&Request=="lab-launch:"+JobId&&Hull=="hull_"+(VehicleIndex+1)&&Order=="ord"+(VehicleIndex+1)&&(Transaction=="ltx1"||Transaction=="ltx2")&&Digest(VehiclePackage.S(j,"readyHash"))&&VehiclePackage.S(j,"package")==PackageHash,"G6b exact hull/design identity");
            Check(Risk==(VehicleIndex==0?"nominal":"physical-steering"),"unsupported risk class");
        }else{
            Design="first_sat";VehicleIndex=0;PackageHash=Package;Campaign=Request=Order="";Risk="nominal";
            Check(Hull=="hull_1"&&Transaction=="ltx1"&&VehiclePackage.S(j,"package")==Package&&VehiclePackage.S(j,"fixture")=="disposable-engineer-602","unsupported legacy job");
        }
        var vehicle=AscentChecks.Load(VehicleIndex);Check(Math.Abs(VehiclePackage.N(j,"launchMass")-vehicle.LaunchMass)<.001&&Math.Abs(VehiclePackage.N(j,"lowerFuel")-vehicle.Stages[0].Prop)<.001&&Math.Abs(VehiclePackage.N(j,"upperFuel")-vehicle.Stages[1].Prop)<.001,"hardware ledger");
        Check(Convert.ToHexString(SHA256.HashData(VehiclePackage.ReadPack("res://vehicles/"+Design+".ovvehicle"))).ToLowerInvariant()==PackageHash,"native hardware changed");
    }
    internal void Tick(AscentModel m)
    {
        if(Complete)return;
        m.Step(.02);
        if(Program=="upper-cutoff"&&!cutoff&&m.EngineOn&&m.Stage==1&&(V2?m.Events.Any(e=>e.Kind=="Upper ignition"&&m.Time>=e.Time+15):m.Time>=125)){m.ToggleEngine();cutoff=true;}
        m.OrbitalPilot!.AfterStep(m);
        Complete=m.Ended||m.OrbitalPilot.Complete;
        Check(m.Time<900,"simulation timeout");
    }
    internal string Result(AscentModel m)
    {
        Check(Complete,"flight has not ended");
        var conic=new OrbitConic(new OrbitState(new(m.State.P.Y,m.State.P.X,0),new(m.State.V.Y,m.State.V.X,0),m.State.Fuel));
        bool success=m.OrbitalPilot!.Complete&&conic.Safe&&!m.Ended&&Program=="nominal";
        Check(success||Program=="upper-cutoff"&&m.Ended&&cutoff,"unexpected terminal");
        var result=JsonSerializer.Serialize(new {protocol=Protocol,source=VehiclePackage.Revision,saveVersion=142,jobId=JobId,jobHash=JobHash,hull=Hull,transaction=Transaction,program=Program,terminal=success?"orbit":"loss",status=m.Status,time=m.Time,peak=m.PeakAlt,stage=m.Stage,fuel=m.State.Fuel,mass=m.Mass.M,consumed=m.PropConsumed,discarded=m.MassDiscarded,px=m.State.P.X,py=m.State.P.Y,vx=m.State.V.X,vy=m.State.V.Y,peri=conic.Peri-AscentAir.Radius,apo=double.IsFinite(conic.Apo)?conic.Apo-AscentAir.Radius:(double?)null,events=m.Events.Select(x=>new{kind=x.Kind,time=x.Time,stage=x.Stage,alt=x.Alt,speed=x.Speed,mass=x.Mass}).ToArray()});
        if(V2){
            var obj=JsonSerializer.Deserialize<System.Collections.Generic.Dictionary<string,JsonElement>>(result)!;
            obj["protocol"]=JsonSerializer.SerializeToElement(ProtocolV2);
            obj["design"]=JsonSerializer.SerializeToElement(Design);obj["package"]=JsonSerializer.SerializeToElement(PackageHash);
            obj["campaignId"]=JsonSerializer.SerializeToElement(Campaign);obj["request"]=JsonSerializer.SerializeToElement(Request);obj["order"]=JsonSerializer.SerializeToElement(Order);obj["risk"]=JsonSerializer.SerializeToElement(Risk);obj["downrange"]=JsonSerializer.SerializeToElement(m.Telemetry.Downrange);obj["peakQ"]=JsonSerializer.SerializeToElement(m.MaxQ);obj["peakG"]=JsonSerializer.SerializeToElement(m.MaxG);
            result=JsonSerializer.Serialize(obj);
        }
        return JsonSerializer.Serialize(new {payload=result,sha256=Hash(result)});
    }
    internal void Export(AscentModel m,string filename){
        Check(filename.EndsWith(".ovresult",StringComparison.OrdinalIgnoreCase),"result extension required");
        string temp=filename+"."+Guid.NewGuid()+".tmp";try{File.WriteAllText(temp,Result(m));File.Move(temp,filename,true);}finally{if(File.Exists(temp))File.Delete(temp);}
    }
    internal static void Run(string[] args){
        var i=Array.IndexOf(args,"--g6-run-job");Check(i>=0&&args.Length==i+4,"usage: --g6-run-job JOB PROGRAM RESULT");
        var b=new CareerBridge(args[i+1],args[i+2]);var m=new AscentModel(AscentChecks.Load(b.VehicleIndex),AscentChecks.Wind(AscentChecks.ReferenceData()));m.OrbitalPilot=OrbitChecks.Pilot(b.VehicleIndex);m.ToggleEngine();
        while(!b.Complete)b.Tick(m);b.Export(m,args[i+3]);GD.Print("G6_RUN PASS "+b.Program+" "+m.Time+" "+m.Status);
    }
}
