using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text.Json;
using Godot;

// Generated owner data only: no second editable engineering table.
internal sealed class EngineeringCatalog
{
    internal JsonElement Manifest {get;}
    internal JsonElement Data {get;}
    internal JsonElement Traces {get;}
    internal string Commit=>S(Manifest,"sourceCommit");
    internal int SaveVersion=>Manifest.GetProperty("sourceSaveVersion").GetInt32();
    internal string Digest=>S(Manifest,"catalogSha256");
    internal JsonElement Counts=>Manifest.GetProperty("counts");
    internal EngineeringCatalog():this(Read("manifest"),Read("engineering"),Read("thermal-reference")){}
    internal EngineeringCatalog(byte[] manifest,byte[] catalog,byte[] trace){
        Manifest=Parse(manifest); Data=Parse(catalog);Traces=Parse(trace);
        Require(S(Manifest,"protocol")=="ov-integration-manifest-v1"&&S(Data,"protocol")=="ov-engineering-catalog-v1"&&Data.GetProperty("schema").GetInt32()==1&&S(Traces,"protocol")=="ov-thermal-reference-v1","unsupported protocol");
        Require(Commit.Length==40&&Commit.All(Uri.IsHexDigit)&&S(Data,"sourceCommit")==Commit&&S(Traces,"sourceCommit")==Commit&&Data.GetProperty("sourceSaveVersion").GetInt32()==SaveVersion,"mixed source");
        Require(Sha(catalog)==Digest&&Sha(trace)==S(Manifest,"thermalSha256")&&S(Traces,"catalogSha256")==Digest,"digest mismatch");
        Validate();
    }
    internal static byte[] Read(string name)=>FileAccess.GetFileAsBytes("res://integration/"+name+".ovdata");
    static JsonElement Parse(byte[] b){using var doc=JsonDocument.Parse(b);return doc.RootElement.Clone();}
    static string Sha(byte[] b)=>Convert.ToHexString(SHA256.HashData(b)).ToLowerInvariant();
    internal static string S(JsonElement e,string k)=>e.GetProperty(k).GetString()??throw new InvalidOperationException(k);
    internal static double N(JsonElement e,string k){var d=e.GetProperty(k).GetDouble();Require(double.IsFinite(d),k);return d;}
    internal static double Opt(JsonElement e,string k)=>e.TryGetProperty(k,out var a)&&a.ValueKind!=JsonValueKind.Null?N(e,k):0;
    internal static void Require(bool b,string what){if(!b)throw new InvalidOperationException("I1: "+what);}
    internal static void Near(double a,double b,string what,double absolute=1e-8,double relative=1e-10)=>Require(double.IsFinite(a)&&double.IsFinite(b)&&Math.Abs(a-b)<=absolute+relative*Math.Abs(b),what+": "+a+" != "+b);
    void Count(string k,int v)=>Require(Counts.GetProperty(k).GetInt32()==v,k+" count");
    static void Fields(JsonElement e,bool positive,params string[] fields){foreach(string k in fields){double x=N(e,k);Require(positive?x>0:x>=0,k+" range");}}
    static double Density(JsonElement fuel){
        double mass=0,volume=0;foreach(var e in fuel.GetProperty("components").EnumerateArray()){Fields(e,true,"massParts","densityKgM3");var m=N(e,"massParts");mass+=m;volume+=m/N(e,"densityKgM3");}Require(volume>0,"empty mixture");return mass/volume;
    }
    void Validate(){
        var units=Data.GetProperty("units");foreach(var (k,v) in new[]{("length","m"),("mass","kg"),("force","N"),("time","s"),("pressure","Pa"),("heatFlux","W/m2")})Require(S(units,k)==v,"unit "+k);
        var fuels=Data.GetProperty("propellants");var engines=Data.GetProperty("engines");var thermal=Data.GetProperty("thermal");var materials=thermal.GetProperty("materials");var pieces=thermal.GetProperty("pieces");
        double reference=Density(fuels.GetProperty(S(Data,"referenceFuelId")));
        Count("propellants",fuels.EnumerateObject().Count());foreach(var f in fuels.EnumerateObject()){
            double density=Density(f.Value),room=reference/density;Near(density,N(f.Value,"densityKgM3"),f.Name+" density");Near(room,N(f.Value,"volumeFactor"),f.Name+" volume");
            Near(f.Value.GetProperty("stored").GetBoolean()||room<1.05?1:Math.Pow(room,.4),N(f.Value,"tankMassFactor"),f.Name+" tank factor");
            Fields(f.Value,false,"boiloffRelative","priceUsdPerKg");
        }
        Count("engines",engines.EnumerateObject().Count());foreach(var e in engines.EnumerateObject()){
            Require(fuels.TryGetProperty(S(e.Value,"fuelId"),out _),"engine fuel link "+e.Name);Fields(e.Value,true,"massKg","thrustVacuumN","ispVacuumS");Fields(e.Value,false,"thrustSeaLevelN","ispSeaLevelS","gimbalRad","priceUsd","nominalReliability");
        }
        var bench=Data.GetProperty("benchParts");Count("benchParts",bench.EnumerateObject().Count());foreach(var p in bench.EnumerateObject()){
            Require(S(p.Value,"id")==p.Name,"part id");var engine=p.Value.GetProperty("engineId");if(engine.ValueKind!=JsonValueKind.Null)Require(engines.TryGetProperty(engine.GetString()!,out _),"part engine link");
        }
        var outside=Data.GetProperty("outsideParts");Count("outsideParts",outside.EnumerateObject().Count());foreach(var p in outside.EnumerateObject())Fields(p.Value,false,"referenceWidthM","referenceHeightM","referenceMassKg","referenceFuelKg");
        Count("thermalMaterials",materials.EnumerateObject().Count());foreach(var m in materials.EnumerateObject())Fields(m.Value,true,"specificHeatJkgK","softeningC","latentHeatJkg");
        Count("thermalPieces",pieces.EnumerateObject().Count());foreach(var p in pieces.EnumerateObject()){
            Require(materials.TryGetProperty(S(p.Value,"materialId"),out _),"thermal material link");Fields(p.Value,true,"skinKgM2","faceFactor","coldFailurePa");Fields(p.Value,false,"foamEnergyJm2");
        }
        var shields=thermal.GetProperty("shields");Count("shields",shields.EnumerateObject().Count());foreach(var s in shields.EnumerateObject())Fields(s.Value,true,"absorbedJkg","maxFluxWm2","diameterFactor");
        var canopies=thermal.GetProperty("canopies");Count("canopies",canopies.EnumerateObject().Count());foreach(var c in canopies.EnumerateObject())Fields(c.Value,true,"clothKgM2","maxPressurePa");
        var rcs=Data.GetProperty("rcs");var layouts=rcs.GetProperty("layouts");Count("rcsLayouts",layouts.GetArrayLength());int nozzles=0;var ids=new HashSet<string>();
        foreach(var layout in layouts.EnumerateArray()){
            Require(ids.Add(S(layout,"id")),"duplicate layout");var jets=layout.GetProperty("nozzles");Require(jets.GetArrayLength()>0&&jets.GetArrayLength()<=N(rcs,"maxNozzles"),"jet count");nozzles+=jets.GetArrayLength();
            foreach(var j in jets.EnumerateArray()){
                var a=j.GetProperty("exhaustDirection").EnumerateArray().Select(e=>e.GetDouble()).ToArray();var p=j.GetProperty("positionM").EnumerateArray().Select(e=>e.GetDouble()).ToArray();
                Require(a.Length==3&&p.Length==3&&p.All(double.IsFinite),"nozzle vector");Near(a.Sum(x=>x*x),1,"unit exhaust");Fields(j,true,"mouthRadiusM");
            }
        }Count("nozzles",nozzles);
        Require(Traces.GetProperty("inputColumns").EnumerateArray().Select(x=>x.GetString()).SequenceEqual(new[]{"timeS","stepS","altitudeM","heatFluxWm2","dynamicPressurePa"}),"trace columns");
        var cases=Traces.GetProperty("cases");Count("thermalCases",cases.GetArrayLength());Count("thermalSteps",cases.EnumerateArray().Sum(c=>c.GetProperty("inputs").GetArrayLength()));
    }
    internal string Summary()=>string.Join(" · ",Counts.EnumerateObject().Where(p=>p.Name is "propellants" or "engines" or "benchParts" or "outsideParts" or "thermalMaterials" or "rcsLayouts").Select(p=>$"{p.Value.GetInt32()} {p.Name}"));
    internal static void NegativeChecks(){
        var m=Read("manifest");var t=Read("thermal-reference");
        void Reject(byte[] a,byte[] b,byte[] d){bool rejected=false;try{_=new EngineeringCatalog(a,b,d);}catch(InvalidOperationException){rejected=true;}Require(rejected,"accepted corrupt or incompatible package");}
        Reject(m,Read("engineering").Concat(new byte[]{32}).ToArray(),t);
        Reject(m,Read("engineering"),t.Concat(new byte[]{32}).ToArray());
        var bad=System.Text.Encoding.UTF8.GetBytes(System.Text.Encoding.UTF8.GetString(m).Replace("ov-integration-manifest-v1","ov-integration-manifest-v0"));
        Reject(bad,Read("engineering"),t);
    }
}
