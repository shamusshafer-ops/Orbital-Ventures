using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Text.Json.Nodes;
using static EngineeringCatalog;

// I1b additive fields, not a second source of gameplay balance or a career unlock evaluator.
internal static class EngineeringExtensions
{
    internal static bool Present(JsonElement d,JsonElement counts)=>d.TryGetProperty("research",out _)||d.TryGetProperty("tankStructure",out _)||d.TryGetProperty("resolvedReferences",out _)||d.TryGetProperty("engineeringSemantics",out _)||counts.TryGetProperty("research",out _)||counts.TryGetProperty("tankMaterials",out _)||counts.TryGetProperty("tankWalls",out _)||counts.TryGetProperty("tankDomes",out _)||counts.TryGetProperty("resolvedReferences",out _)||d.GetProperty("engines").EnumerateObject().Any(e=>e.Value.TryGetProperty("chambers",out _)||e.Value.TryGetProperty("requiresAnyOf",out _)||e.Value.TryGetProperty("availableAtStart",out _));
    static string[] IDs(JsonElement a,string what){
        Require(a.ValueKind==JsonValueKind.Array,what+" must be array");
        var x=a.EnumerateArray().Select(i=>i.GetString()??throw new InvalidOperationException(what)).ToArray();
        Require(x.All(i=>!string.IsNullOrWhiteSpace(i))&&x.Distinct(StringComparer.Ordinal).Count()==x.Length,what+" duplicate/empty ID");
        return x;
    }
    static bool Flag(JsonElement e,string k)=>e.GetProperty(k).GetBoolean();
    static void Count(JsonElement counts,string k,int n)=>Require(counts.GetProperty(k).GetInt32()==n,k+" count");
    static void Positive(JsonElement obj,params string[] fields){foreach(string k in fields)Require(N(obj,k)>0,k+" positive");}
    static int Int(JsonElement obj,string key){int x=obj.GetProperty(key).GetInt32();Require(x>0,key+" positive integer");return x;}
    static void VerifyLink(JsonElement group,string id,string what)=>Require(group.TryGetProperty(id,out _),what+" unknown ID "+id);
    static string[] Granted(JsonElement effect){
        var list=new HashSet<string>(StringComparer.Ordinal);
        if(effect.TryGetProperty("engines",out var e))foreach(var s in IDs(e,"effect.engines"))list.Add(s);
        if(effect.TryGetProperty("engine",out var x))list.Add(x.GetString()??throw new InvalidOperationException("effect.engine"));
        return list.ToArray();
    }
    internal static bool EngineGateSatisfied(JsonElement engine,IReadOnlySet<string> completed)=>Flag(engine,"availableAtStart")||IDs(engine.GetProperty("requiresAnyOf"),"engine gates").Any(completed.Contains);
    static bool PartGateSatisfied(JsonElement p,IReadOnlySet<string> completed)=>p.GetProperty("requires").ValueKind==JsonValueKind.Null||completed.Contains(S(p,"requires"));
    internal static void Validate(JsonElement data,JsonElement counts){
        if(!Present(data,counts))return; // original I1/v153 catalog is valid, no invented research values
        var research=data.GetProperty("research");var engines=data.GetProperty("engines");var tank=data.GetProperty("tankStructure");
        var sem=data.GetProperty("engineeringSemantics");
        foreach(string key in new[]{"engineRatings","rcsReferenceMid","rcsReferenceAcceleration","benchSourcePhys"})Require(!string.IsNullOrWhiteSpace(S(sem,key)),key);
        Count(counts,"research",research.EnumerateObject().Count());
        var prereqs=new Dictionary<string,string[]>(StringComparer.Ordinal);
        var grants=new Dictionary<string,HashSet<string>>(StringComparer.Ordinal);
        foreach(var e in engines.EnumerateObject())grants.Add(e.Name,new(StringComparer.Ordinal));
        foreach(var r in research.EnumerateObject()){
            var p=r.Value;Require(!string.IsNullOrWhiteSpace(S(p,"name"))&&!string.IsNullOrWhiteSpace(S(p,"track"))&&p.GetProperty("era").GetInt32()>=0,"research metadata "+r.Name);
            var needs=IDs(p.GetProperty("requires"),"research prerequisites "+r.Name);foreach(string n in needs)VerifyLink(research,n,"research "+r.Name);
            prereqs.Add(r.Name,needs);
            foreach(string e in Granted(p.GetProperty("effect"))){VerifyLink(engines,e,"research grant "+r.Name);grants[e].Add(r.Name);}
        }
        var done=new HashSet<string>(StringComparer.Ordinal);var visiting=new HashSet<string>(StringComparer.Ordinal);
        void Visit(string k){if(done.Contains(k))return;Require(visiting.Add(k),"research cycle "+k);foreach(var p in prereqs[k])Visit(p);visiting.Remove(k);done.Add(k);}
        foreach(var r in prereqs.Keys)Visit(r);
        foreach(var e in engines.EnumerateObject()){
            Int(e.Value,"chambers");_=Flag(e.Value,"vacuumNozzle");
            string[] gates=IDs(e.Value.GetProperty("requiresAnyOf"),"engine gates "+e.Name);
            foreach(string n in gates)VerifyLink(research,n,"engine gate "+e.Name);
            Require(grants[e.Name].SetEquals(gates),"engine gate does not match owner effect "+e.Name);
            Require(Flag(e.Value,"availableAtStart")||gates.Length>0,"unavailable engine without research "+e.Name);
        }
        var materials=tank.GetProperty("materials");
        foreach(var (key,count) in new[]{("materials","tankMaterials"),("walls","tankWalls"),("domes","tankDomes")}){
            var group=tank.GetProperty(key);Count(counts,count,group.EnumerateObject().Count());
            foreach(var p in group.EnumerateObject()){
                Positive(p.Value,"dryMassFactor","costFactor","hazardFactor");
                var req=p.Value.GetProperty("requires");if(req.ValueKind!=JsonValueKind.Null)VerifyLink(research,req.GetString()!,"tank choice "+p.Name);
                var only=p.Value.GetProperty("onlyMaterials");if(only.ValueKind!=JsonValueKind.Null){
                    var ids=IDs(only,"tank material compatibility "+p.Name);Require(ids.Length>0,"empty material compatibility");
                    foreach(string id in ids)VerifyLink(materials,id,"tank material compatibility "+p.Name);
                }
            }
        }
        var refs=data.GetProperty("resolvedReferences");Count(counts,"resolvedReferences",refs.GetArrayLength());var refIds=new HashSet<string>(StringComparer.Ordinal);
        foreach(var r in refs.EnumerateArray()){
            Require(refIds.Add(S(r,"id")),"duplicate resolved reference");
            var granted=IDs(r.GetProperty("researchIds"),"reference research").ToHashSet(StringComparer.Ordinal);
            foreach(string id in granted){VerifyLink(research,id,"reference research");Require(prereqs[id].All(granted.Contains),"reference research prerequisite "+id);}
            var choice=r.GetProperty("tankChoice");var parts=new List<JsonElement>();
            string material=S(choice,"material");
            foreach(var (key,id) in new[]{("materials",material),("walls",S(choice,"wall")),("domes",S(choice,"dome"))}){
                var p=tank.GetProperty(key).GetProperty(id);Require(PartGateSatisfied(p,granted),"unresearched tank choice "+id);
                var only=p.GetProperty("onlyMaterials");Require(only.ValueKind==JsonValueKind.Null||IDs(only,"compatibility").Contains(material),"incompatible material "+id);parts.Add(p);
            }
            // Compare the documented composition of factors against actual tankBuild() output,
            // not a replacement implementation of the owner's curSigma or reliability model.
            var resolvedTank=r.GetProperty("tankResolved");
            Near(parts.Aggregate(1d,(x,p)=>x*N(p,"dryMassFactor")),N(resolvedTank,"structuralMassFactor"),"resolved tank mass factor");
            Near(parts.Aggregate(1d,(x,p)=>x*N(p,"costFactor")),N(resolvedTank,"costFactor"),"resolved tank cost factor");
            Positive(r,"thrustMultiplier","ispMultiplier","liftoffKg","payloadKg");
            double tm=N(r,"thrustMultiplier"),im=N(r,"ispMultiplier"),total=N(r,"payloadKg");
            foreach(var stage in r.GetProperty("stages").EnumerateArray()){
                var e=engines.GetProperty(S(stage,"engineId"));int n=Int(stage,"engineCount");Require(EngineGateSatisfied(e,granted),"reference engine gate");
                Positive(stage,"propellantKg","dryKg","wetKg","diameterM","resolvedThrustVacuumN","resolvedIspVacuumS");
                Near(N(stage,"dryKg")+N(stage,"propellantKg"),N(stage,"wetKg"),"resolved wet mass");total+=N(stage,"wetKg");
                // Whole engine ratings are multiplied by engine COUNT only, not chamber count;
                // the multipliers are captured from the owner, not replicated research rules.
                Near(N(e,"thrustSeaLevelN")*n*tm,N(stage,"resolvedThrustSeaLevelN"),"resolved SL thrust");
                Near(N(e,"thrustVacuumN")*n*tm,N(stage,"resolvedThrustVacuumN"),"resolved vacuum thrust");
                Near(N(e,"ispSeaLevelS")*im,N(stage,"resolvedIspSeaLevelS"),"resolved SL Isp");
                Near(N(e,"ispVacuumS")*im,N(stage,"resolvedIspVacuumS"),"resolved vacuum Isp");
            }
            Near(total,N(r,"liftoffKg"),"resolved liftoff mass");
        }
    }
    static D3 Vec(JsonElement a){var v=a.EnumerateArray().Select(e=>e.GetDouble()).ToArray();Require(v.Length==3&&v.All(double.IsFinite),"3D vector");return new(v[0],v[1],v[2]);}
    // Thrust must be supplied by a future physical rating; geometry cannot provide it.
    internal static (D3 Force,D3 Torque) NozzleWrench(D3 position,D3 exhaust,D3 trueCom,double thrustN){
        Require(double.IsFinite(thrustN)&&thrustN>=0,"explicit RCS thrust");
        Near(exhaust.Len,1,"unit exhaust");
        D3 force=exhaust*(-thrustN);return(force,(position-trueCom).Cross(force));
    }
    internal static void GeometryChecks(EngineeringCatalog c){
        // A 1 N synthetic load, explicitly NOT a real RCS rating.
        var (f,t)=NozzleWrench(new(2,1,0),new(0,0,1),new(1,1,0),1);
        Near((f-new D3(0,0,-1)).Len,0,"opposite exhaust force");Near((t-new D3(0,1,0)).Len,0,"lever-arm sign");
        var l=c.Data.GetProperty("rcs").GetProperty("layouts")[0];var nozzle=l.GetProperty("nozzles")[0];
        var pos=Vec(nozzle.GetProperty("positionM"));var exhaust=Vec(nozzle.GetProperty("exhaustDirection"));
        // Origin and hypothetical COM deliberately differ. Translate both and prove wrench invariance.
        var origin=Vec(l.GetProperty("referenceMidM"));var com=origin+new D3(.3,.9,.2);var shift=new D3(5,-3,2);
        var a=NozzleWrench(pos,exhaust,com,1);var b=NozzleWrench(pos+shift,exhaust,com+shift,1);
        Near((a.Force-b.Force).Len,0,"force frame invariance");Near((a.Torque-b.Torque).Len,0,"torque translation invariance");
        Near((a.Torque-(pos-origin).Cross(a.Force)-(origin-com).Cross(a.Force)).Len,0,"torque about COM");
    }
}
