using Godot;
using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Security.Cryptography;

internal sealed class CareerBridge
{
    internal const string Protocol="ov-career-flight-v1", Package="7aaf396d4c582e6705c19d6cd070105f0a8e379b0c67f38261e9db7389c32bf7";
    internal static string Hash(string s)=>Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(s))).ToLowerInvariant();
    static void Check(bool ok,string what)=>VehiclePackage.Check(ok,"G6 "+what);
    internal readonly string JobHash,JobId,Hull,Transaction,Program;
    bool cutoff;
    internal bool Complete {get;private set;}
    internal CareerBridge(string filename,string program)
    {
        Check(program is "nominal" or "upper-cutoff","unsupported program");Program=program;
        Check(filename.EndsWith(".ovjob",StringComparison.OrdinalIgnoreCase)&&new FileInfo(filename).Length<16384,"job file required");
        using var envelope=JsonDocument.Parse(File.ReadAllText(filename));var e=envelope.RootElement;
        string payload=VehiclePackage.S(e,"payload");JobHash=VehiclePackage.S(e,"sha256");Check(Hash(payload)==JobHash,"job checksum");
        using var data=JsonDocument.Parse(payload);var j=data.RootElement;
        Check(VehiclePackage.S(j,"protocol")==Protocol&&VehiclePackage.S(j,"source")==VehiclePackage.Revision&&VehiclePackage.I(j,"saveVersion")==142&&VehiclePackage.S(j,"mission")=="first_sat"&&VehiclePackage.S(j,"package")==Package&&VehiclePackage.S(j,"fixture")=="disposable-engineer-602","unsupported job");
        JobId=VehiclePackage.S(j,"jobId");Hull=VehiclePackage.S(j,"hull");Transaction=VehiclePackage.S(j,"transaction");
        Check(Guid.TryParse(JobId,out _)&&Hull=="hull_1"&&Transaction=="ltx1"&&VehiclePackage.S(j,"pendingHash").Length==64,"job identity");
        var vehicle=AscentChecks.Load(0);Check(Math.Abs(VehiclePackage.N(j,"launchMass")-vehicle.LaunchMass)<.001&&Math.Abs(VehiclePackage.N(j,"lowerFuel")-vehicle.Stages[0].Prop)<.001&&Math.Abs(VehiclePackage.N(j,"upperFuel")-vehicle.Stages[1].Prop)<.001,"hardware ledger");
        Check(Convert.ToHexString(SHA256.HashData(VehiclePackage.ReadPack("res://vehicles/first_sat.ovvehicle"))).ToLowerInvariant()==Package,"native hardware changed");
    }
    internal void Tick(AscentModel m)
    {
        if(Complete)return;
        m.Step(.02);
        if(Program=="upper-cutoff"&&!cutoff&&m.EngineOn&&m.Stage==1&&m.Time>=125){m.ToggleEngine();cutoff=true;}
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
        return JsonSerializer.Serialize(new {payload=result,sha256=Hash(result)});
    }
    internal void Export(AscentModel m,string filename){
        Check(filename.EndsWith(".ovresult",StringComparison.OrdinalIgnoreCase),"result extension required");
        string temp=filename+"."+Guid.NewGuid()+".tmp";try{File.WriteAllText(temp,Result(m));File.Move(temp,filename,true);}finally{if(File.Exists(temp))File.Delete(temp);}
    }
    internal static void Run(string[] args){
        var i=Array.IndexOf(args,"--g6-run-job");Check(i>=0&&args.Length==i+4,"usage: --g6-run-job JOB PROGRAM RESULT");
        var b=new CareerBridge(args[i+1],args[i+2]);var m=new AscentModel(AscentChecks.Load(0),AscentChecks.Wind(AscentChecks.ReferenceData()));m.OrbitalPilot=OrbitChecks.Pilot(0);m.ToggleEngine();
        while(!b.Complete)b.Tick(m);b.Export(m,args[i+3]);GD.Print("G6_RUN PASS "+b.Program+" "+m.Time+" "+m.Status);
    }
}
