using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using static EngineeringCatalog;

// Port of the owner heatRun step, driven by the owner's measured air samples.
// Does not yet alter live Godot flight, integrate trajectory, or grant campaign rewards.
internal static class HeatReference
{
    sealed class Piece
    {
        internal string Id;internal double T,Foam,Left,Kg,Area,Edge,C,Most,Fuel,Face,Bears;internal bool Gone;
        internal Piece(JsonElement p){Id=S(p,"id");T=N(p,"T");Foam=N(p,"foam");Left=N(p,"left");Kg=N(p,"kg");Area=N(p,"area");Edge=N(p,"edge");C=N(p,"c");Most=N(p,"most");Fuel=Opt(p,"fuel");Face=N(p,"face");Bears=N(p,"bears");Require(Edge>0&&C>0&&Most>0,"invalid piece "+Id);}
    }
    internal record Result(string Id,int Steps,int Events,int Samples,int Temperatures,double MaxTemperatureError,string EventSummary);
    internal static List<Result> Run(EngineeringCatalog catalog){
        var result=new List<Result>();double burst=N(catalog.Data.GetProperty("thermal"),"tankBurstC");
        foreach(var c in catalog.Traces.GetProperty("cases").EnumerateArray()){
            string id=S(c,"id");var initial=c.GetProperty("initial");var expected=c.GetProperty("expected");
            var pieces=initial.GetProperty("pieces").EnumerateArray().Select(p=>new Piece(p)).ToList();
            var cap=initial.GetProperty("cap");double mass=N(cap,"kg"),area=N(cap,"area"),nose=N(cap,"nose");
            string? root=initial.GetProperty("root").GetString();
            var tied=initial.GetProperty("tied").EnumerateArray().ToArray();
            var events=expected.GetProperty("events").EnumerateArray().ToArray();var samples=expected.GetProperty("heat").EnumerateArray().ToArray();
            int ei=0,si=0,steps=0,temps=0;double? burstAt=null,noted=null;double maxError=0,t=0,alt=0;bool ended=false;
            var eventText=new List<string>();
            void Go(Piece p,string how){
                Require(ei<events.Length,id+" extra removal");var e=events[ei++];
                Require(S(e,"id")==p.Id&&S(e,"how")==how,id+" removal order/reason");
                Near(t,N(e,"t"),id+" removal time");Near(Math.Floor(p.T+.5),N(e,"T"),id+" rounded removal temperature");Near(alt,N(e,"alt"),id+" removal altitude");Near(p.Kg,N(e,"kg"),id+" removal mass");Near(p.Area,N(e,"area"),id+" removal area");
                p.Gone=true;mass=Math.Max(80,mass-p.Kg);area=Math.Max(.3,area-p.Area);eventText.Add($"{t:F2}s {p.Id}: {how}");
            }
            bool Has(string name)=>pieces.Any(p=>p.Id==name&&!p.Gone);
            bool Had(string name)=>pieces.Any(p=>p.Id==name);
            void Free(string name){var p=pieces.Find(x=>x.Id==name&&!x.Gone);if(p!=null)Go(p,"loose");}
            foreach(var row in c.GetProperty("inputs").EnumerateArray()){
                var a=row.EnumerateArray().Select(e=>e.GetDouble()).ToArray();Require(a.Length==5&&a.All(double.IsFinite)&&a[1]>0&&a[3]>=0&&a[4]>=0&&!ended,id+" invalid step");
                t=a[0];double h=a[1];alt=a[2];double heat=a[3],pressure=a[4];steps++;
                foreach(var p in pieces){
                    if(p.Gone)continue;double soft=Math.Clamp(1-Math.Pow(Math.Max(0,p.T-60)/p.Most,2)*.9,.05,1);
                    double q=heat*Math.Sqrt(nose/p.Edge)*p.Face-.8*5.67e-8*(Math.Pow(p.T+273,4)-7.4e9);
                    if(q>0&&p.Foam>0){p.Foam-=q*h*.8;q*=.2;}
                    if(q>0&&p.T>=p.Most)p.Left-=q*h;else p.T=Math.Min(p.Most,Math.Max(-60,p.T+q*h/p.C));
                    if(p.Fuel>0&&p.T>burst){Go(p,"burst");burstAt=t;}else if(p.Left<=0)Go(p,"heat");else if(pressure*p.Face*2.4>p.Bears*soft)Go(p,"push");
                }
                bool end=false;
                if(root!=null){foreach(var pair in tied){var name=pair[0].GetString()!;if(Had(name)&&!Has(name))foreach(var j in pair[1].EnumerateArray())Free(j.GetString()!);}end=!Has(root);}
                else{if(Had("tank")&&!Has("tank")){Free("eng");Free("neck");}if(burstAt.HasValue&&t-burstAt.Value>1.5)end=true;if(!Has("core"))end=true;else if(Had("home")&&!Has("home")&&!Has("neck"))Free("tank");}
                if(t-(noted??-9)>=1||end){
                    noted=t;Require(si<samples.Length,id+" extra sample");var sample=samples[si++];Near(t,N(sample,"t"),id+" sample time");
                    var values=sample.GetProperty("T");Require(values.GetArrayLength()==pieces.Count,id+" sample width");
                    for(int i=0;i<pieces.Count;i++){var p=pieces[i];var v=values[i];Require(p.Gone==(v.ValueKind==JsonValueKind.Null),id+" presence mismatch");if(!p.Gone){double x=v.GetDouble();Near(p.T,x,id+" temperature",1e-7,0);maxError=Math.Max(maxError,Math.Abs(p.T-x));temps++;}}
                }
                if(end){foreach(var p in pieces)if(!p.Gone)Go(p,"end");ended=true;}
            }
            Require(ei==events.Length&&si==samples.Length,id+" missing events/samples");Require(ended&&S(expected,"entryEnd")=="burnt",id+" termination");
            Near(mass,N(expected,"finalMassKg"),id+" final mass");Near(area,N(expected,"finalAreaM2"),id+" final area");
            var final=expected.GetProperty("finalPieces");Require(final.GetArrayLength()==pieces.Count,id+" final pieces");
            for(int i=0;i<pieces.Count;i++){var p=pieces[i];var e=final[i];Require(p.Id==S(e,"id")&&p.Gone==e.GetProperty("gone").GetBoolean(),id+" final state");Near(p.T,N(e,"T"),id+" final temperature",1e-7,0);Near(p.Foam,N(e,"foam"),id+" foam",1e-5);Near(p.Left,N(e,"left"),id+" remaining energy",1e-5);}
            result.Add(new(id,steps,ei,si,temps,maxError,string.Join("\n",eventText)));
        }
        return result;
    }
}
