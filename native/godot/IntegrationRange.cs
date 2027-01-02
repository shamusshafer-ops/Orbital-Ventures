using Godot;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Net;
using System.Text.Json;

public partial class IntegrationRange:Control
{
    EngineeringCatalog catalog=null!;
    List<HeatReference.Result> results=null!;
    OptionButton category=null!;
    ItemList items=null!;
    RichTextLabel detail=null!;
    readonly List<string> names=new(),details=new();
    static readonly Color Cyan=new("74e3d8"),Ink=new("edf4f7"),Muted=new("a9bcc8");
    Label L(string text,int size,Color color,bool wrap=false){var x=new Label{Text=text,AutowrapMode=wrap?TextServer.AutowrapMode.WordSmart:TextServer.AutowrapMode.Off};x.AddThemeFontSizeOverride("font_size",size);x.AddThemeColorOverride("font_color",color);return x;}
    public override void _Ready(){
        CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
        var args=OS.GetCmdlineUserArgs();
        bool checks=args.Contains("--i1-check")||args.Contains("--i1b-check"),ui=args.Contains("--i1-ui-check")||args.Contains("--i1b-ui-check"),legacy=args.Contains("--i1b-legacy-check");
        try{
            if(legacy){
                int i=Array.IndexOf(args,"--i1b-legacy-check");string p=args[i+1];
                byte[] ReadOld(string name)=>System.IO.File.ReadAllBytes(System.IO.Path.Combine(p,name+".ovdata"));
                catalog=new(ReadOld("manifest"),ReadOld("engineering"),ReadOld("thermal-reference"));
                EngineeringCatalog.Require(!catalog.HasExtensions&&catalog.SaveVersion==153,"expected original I1 fixture");
                results=HeatReference.Run(catalog);
                GD.Print("I1B_LEGACY PASS original v153 catalog and "+results.Sum(r=>r.Temperatures)+" temperatures");GetTree().Quit();return;
            }
            catalog=new();results=HeatReference.Run(catalog);
            if(checks){
                GD.Print("I1_CATALOG "+JsonSerializer.Serialize(new{source=catalog.Commit,save=catalog.SaveVersion,digest=catalog.Digest,counts=catalog.Counts}));
                foreach(var r in results)GD.Print("I1_HEAT "+JsonSerializer.Serialize(new{r.Id,r.Steps,r.Events,r.Samples,r.Temperatures,r.MaxTemperatureError}));
                EngineeringCatalog.NegativeChecks();GD.Print("I1_REJECT PASS catalog, trace, protocol");GD.Print("I1_CHECK PASS owner catalog and heat parity");
                if(catalog.HasExtensions){
                    int rejected=EngineeringCatalog.ExtendedChecks(catalog);
                    foreach(var r in catalog.Data.GetProperty("resolvedReferences").EnumerateArray())GD.Print("I1B_RESOLVED "+r.GetRawText());
                    GD.Print("I1B_SEMANTIC PASS "+rejected+" rehashed invalid cases rejected; owner tuning accepted; 1 N RCS direction and COM torque PASS");
                    GD.Print("I1B_CHECK PASS research links, tank compatibility, whole-engine ratings and owner resolved references");
                }
                GetTree().Quit();return;
            }
            Build();
            if(ui){Callable.From(VerifyUI).CallDeferred();}
        }catch(Exception e){
            GD.PushError(e.ToString());
            if(checks||ui||legacy){GetTree().Quit(1);return;}
            var box=new VBoxContainer();AddChild(box);box.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);
            box.AddChild(L("Integration snapshot rejected",24,Ink));box.AddChild(L(e.Message,16,Muted,true));var back=new Button{Text="Back to launch"};back.Pressed+=()=>GetTree().ChangeSceneToFile("res://OrbitLaunch.tscn");box.AddChild(back);
        }
    }
    void Build(){
        var bg=new ColorRect{Color=new("080e1b"),MouseFilter=MouseFilterEnum.Ignore};AddChild(bg);bg.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);
        var margin=new MarginContainer();AddChild(margin);margin.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);foreach(var edge in new[]{"left","right","top","bottom"})margin.AddThemeConstantOverride("margin_"+edge,20);
        var root=new VBoxContainer();root.AddThemeConstantOverride("separation",12);margin.AddChild(root);
        var title=new HBoxContainer();root.AddChild(title);title.AddChild(L("ORBITAL VENTURES  /  INTEGRATION LAB",24,Ink));title.AddChild(new Control{SizeFlagsHorizontal=SizeFlags.ExpandFill});title.AddChild(L(catalog.HasExtensions?"I1b · SHARED ENGINEERING":"I1 · SHARED ENGINEERING",16,Cyan));
        var back=new Button{Text="Back to launch"};back.Pressed+=()=>GetTree().ChangeSceneToFile("res://OrbitLaunch.tscn");title.AddChild(back);
        var assets=new Button{Text="I2 · Current spacecraft / Blender assets"};assets.Pressed+=()=>GetTree().ChangeSceneToFile("res://I2Range.tscn");title.AddChild(assets);
        root.AddChild(L($"Claude main · save v{catalog.SaveVersion} · {catalog.Commit[..12]}  |  verified snapshot / SHA-256",17,Cyan));
        root.AddChild(L(catalog.Summary(),16,Muted,true));
        root.AddChild(L($"Thermal reference: {results.Sum(x=>x.Steps):N0} owner steps · {results.Sum(x=>x.Events)} matched removals · all three scenarios pass",16,Ink,true));
        root.AddChild(new HSeparator());
        category=new OptionButton();foreach(string s in new[]{"Thermal replay results","Propellants","Engines (nameplate ratings)","Bench parts","External parts","Thermal materials","Heat shields","Parachutes","RCS layouts"})category.AddItem(s);
        if(catalog.HasExtensions)foreach(string s in new[]{"Research projects","Tank materials","Tank wall construction","Tank bulkheads","Resolved flight references"})category.AddItem(s);category.ItemSelected+=i=>Populate((int)i);root.AddChild(category);
        var columns=new HBoxContainer{SizeFlagsVertical=SizeFlags.ExpandFill};columns.AddThemeConstantOverride("separation",16);root.AddChild(columns);
        items=new ItemList{CustomMinimumSize=new(340,0),SizeFlagsVertical=SizeFlags.ExpandFill};items.ItemSelected+=i=>Show((int)i);columns.AddChild(items);
        var panel=new PanelContainer{SizeFlagsHorizontal=SizeFlags.ExpandFill};columns.AddChild(panel);
        detail=new RichTextLabel{SizeFlagsHorizontal=SizeFlags.ExpandFill,SizeFlagsVertical=SizeFlags.ExpandFill,ScrollActive=true,SelectionEnabled=true};detail.AddThemeFontSizeOverride("normal_font_size",16);panel.AddChild(detail);
        root.AddChild(L("Read-only reference lab. G7h live flight and the existing career bridge are unchanged. Live thermal, current vehicle meshes and current career integration are later gates.",15,Muted,true));
        Populate(0);
    }
    void Show(int i){if(i>=0&&i<details.Count)detail.Text=details[i];}
    void Populate(int k){
        names.Clear();details.Clear();items.Clear();
        void Add(string name,string value){names.Add(name);details.Add(value);items.AddItem(name);}
        var d=catalog.Data;var t=d.GetProperty("thermal");
        if(k==0){foreach(var r in results)Add(r.Id.Replace('_',' '),$"{r.Id.Replace('_',' ').ToUpperInvariant()}\n\nPASS · {r.Steps:N0} steps · {r.Samples} time samples · {r.Temperatures:N0} temperatures\nMaximum temperature error: {r.MaxTemperatureError:E3} °C\n\nMatched events (seconds since entry)\n{r.EventSummary}\n\nComparison uses original atmosphere / heat-flux samples. Not a live reentry trajectory.");}
        else if(k==8){foreach(var l in d.GetProperty("rcs").GetProperty("layouts").EnumerateArray())Add(EngineeringCatalog.S(l,"id"),JsonSerializer.Serialize(l,new JsonSerializerOptions{WriteIndented=true})+"\n\nReference geometry only. referenceMidM is the model origin, NOT the center of mass. Force is opposite to exhaustDirection; torque = (position − actual COM) × force. Reference accelerations animate the jets, not physical thrust ratings. No jet force inferred.");}
        else if(k==13){foreach(var r in d.GetProperty("resolvedReferences").EnumerateArray())Add(EngineeringCatalog.S(r,"id").Replace('_',' '),ResolvedText(r,d.GetProperty("engines")));}
        else{
            var group=k switch{1=>d.GetProperty("propellants"),2=>d.GetProperty("engines"),3=>d.GetProperty("benchParts"),4=>d.GetProperty("outsideParts"),5=>t.GetProperty("materials"),6=>t.GetProperty("shields"),7=>t.GetProperty("canopies"),9=>d.GetProperty("research"),10=>d.GetProperty("tankStructure").GetProperty("materials"),11=>d.GetProperty("tankStructure").GetProperty("walls"),12=>d.GetProperty("tankStructure").GetProperty("domes"),_=>throw new InvalidOperationException("unknown integration category")};
            foreach(var x in group.EnumerateObject()){
                string name=x.Value.TryGetProperty("name",out var n)?WebUtility.HtmlDecode(n.GetString()!)+" ("+x.Name+")":x.Name;
                string extra=k switch{
                    2 when catalog.HasExtensions=>EngineText(x.Name,x.Value,d.GetProperty("research")),
                    3=>"Source bench coefficients are legacy gameplay data, not measured aerodynamic areas. Current flight geometry comes from flightPhysicsSpec.\n\n",
                    9=>"Research project definition; not a live career unlock state.\n\n",
                    10 or 11 or 12=>TankText(x.Value,d.GetProperty("research")),
                    _=>""
                };
                Add(name,name+"\n\n"+extra+JsonSerializer.Serialize(x.Value,new JsonSerializerOptions{WriteIndented=true}));
            }
        }
        if(names.Count>0){items.Select(0);Show(0);}
    }
    static string EngineText(string id,JsonElement e,JsonElement research){
        int n=e.GetProperty("chambers").GetInt32();double thrust=EngineeringCatalog.N(e,"thrustVacuumN"),sl=EngineeringCatalog.N(e,"thrustSeaLevelN");
        var gates=e.GetProperty("requiresAnyOf").EnumerateArray().Select(x=>x.GetString()!).Select(x=>WebUtility.HtmlDecode(EngineeringCatalog.S(research.GetProperty(x),"name"))+" ["+x+"]").ToArray();
        string availability=e.GetProperty("availableAtStart").GetBoolean()?"Available at start":"Requires any: "+string.Join(" / ",gates);
        string notes=e.GetProperty("vacuumNozzle").GetBoolean()?"Vacuum-nozzle sea-level figures may be estimates.\n":"";
        if(id=="corporal")notes+="Corporal Isp estimated by owner.\n";
        if(id=="solid_scout")notes+="Scout solid motor thrust/Isp consistency unresolved (owner F4).\n";
        return $"NAMEPLATE · whole engine, {n} chamber(s)\nVacuum: {thrust/1000:N2} kN · SL: {sl/1000:N2} kN\nMass: {EngineeringCatalog.N(e,"massKg"):N1} kg · vacuum Isp: {EngineeringCatalog.N(e,"ispVacuumS"):N1} s\nEqual-share illustration: {thrust/n/1000:N2} kN per chamber in vacuum (do not multiply total by nozzle count).\n{availability}\n{notes}Use owner-resolved flightPhysicsSpec for actual flight thrust, mass and Isp; no career changes here.\n\n";
    }
    static string TankText(JsonElement p,JsonElement research){
        var required=p.GetProperty("requires");var only=p.GetProperty("onlyMaterials");
        string gate=required.ValueKind==JsonValueKind.Null?"No project gate":WebUtility.HtmlDecode(EngineeringCatalog.S(research.GetProperty(required.GetString()!),"name"))+" ["+required.GetString()+"]";
        string compat=only.ValueKind==JsonValueKind.Null?"Any material":string.Join(", ",only.EnumerateArray().Select(x=>x.GetString()));
        return $"Structural factor ×{EngineeringCatalog.N(p,"dryMassFactor"):F3} | build cost ×{EngineeringCatalog.N(p,"costFactor"):F3} | nominal hazard ×{EngineeringCatalog.N(p,"hazardFactor"):F3}\nResearch: {gate}\nCompatible materials: {compat}\nFactors are source-defined. Career qualification and risk are not calculated here.\n\n";
    }
    static string ResolvedText(JsonElement r,JsonElement engines){
        var id=EngineeringCatalog.S(r,"id");var t=r.GetProperty("tankChoice");var m=r.GetProperty("tankResolved");
        var text=$"{id.Replace('_',' ').ToUpperInvariant()} · OWNER RESOLVED REFERENCE\nSynthetic in-memory design, not a launch job. Actual flightPhysicsSpec: mission {EngineeringCatalog.S(r,"missionId")}.\n{r.GetProperty("researchIds").GetArrayLength()} completed research projects (fixture)\nTank: {EngineeringCatalog.S(t,"material")} / {EngineeringCatalog.S(t,"wall")} / {EngineeringCatalog.S(t,"dome")}\nSource tankBuild: mass factor ×{EngineeringCatalog.N(m,"structuralMassFactor"):F5}, cost ×{EngineeringCatalog.N(m,"costFactor"):F5}\nSource thrust ×{EngineeringCatalog.N(r,"thrustMultiplier"):F3}, Isp ×{EngineeringCatalog.N(r,"ispMultiplier"):F3}\nLiftoff {EngineeringCatalog.N(r,"liftoffKg"):N2} kg\n\n";
        int i=0;foreach(var s in r.GetProperty("stages").EnumerateArray()){
            string eng=EngineeringCatalog.S(s,"engineId");var e=engines.GetProperty(eng);int n=s.GetProperty("engineCount").GetInt32(),ch=e.GetProperty("chambers").GetInt32();
            text+=$"STAGE {++i} · {EngineeringCatalog.S(e,"name")}\n{n} engines, {n*ch} chambers\nNameplate vacuum (all engines): {EngineeringCatalog.N(e,"thrustVacuumN")*n/1000:N2} kN\nResolved vacuum: {EngineeringCatalog.N(s,"resolvedThrustVacuumN")/1000:N2} kN · Isp {EngineeringCatalog.N(s,"resolvedIspVacuumS"):N2} s\nDry {EngineeringCatalog.N(s,"dryKg"):N2} kg · fuel {EngineeringCatalog.N(s,"propellantKg"):N0} kg · diameter {EngineeringCatalog.N(s,"diameterM"):F3} m\n\n";
        }
        return text+"No simulation or career settlement performed. Current flight and vehicle assets remain pinned to their older fixtures.";
    }
    void VerifyUI(){
        try{
            int[] expected={3,14,36,42,31,5,4,2,5,119,4,8,2,2};
            if(!catalog.HasExtensions)expected=new[]{3,10,20,26,31,5,4,2,5};
            for(int k=0;k<expected.Length;k++){category.Select(k);Populate(k);EngineeringCatalog.Require(items.ItemCount==expected[k]&&detail.Text.Length>30,"category "+k);items.Select(expected[k]-1);Show(expected[k]-1);EngineeringCatalog.Require(detail.Text==details[^1],"selection");}
            if(catalog.HasExtensions){Populate(2);int rd=names.FindIndex(n=>n.EndsWith("(rd107)"));Show(rd);EngineeringCatalog.Require(detail.Text.Contains("4 chamber(s)")&&detail.Text.Contains("250.00 kN")&&detail.Text.Contains("Requires any:"),"RD-107 nameplate");Populate(11);int balloon=names.FindIndex(n=>n.EndsWith("(balloon)"));Show(balloon);EngineeringCatalog.Require(detail.Text.Contains("Compatible materials: steel"),"tank compatibility");Populate(13);Show(1);EngineeringCatalog.Require(detail.Text.Contains("2,280.00 kN")&&detail.Text.Contains("8 chambers"),"resolved display");}
            Populate(0);EngineeringCatalog.Require(detail.Text.Contains("PASS"),"thermal view");
            GD.Print(catalog.HasExtensions?"I1B_UI PASS 14 categories, 3 thermal summaries, nameplate, tank and resolved fixtures, read-only":"I1_UI PASS 9 categories, 3 replay summaries, read-only");GetTree().Quit();
        }
        catch(Exception e){GD.PushError(e.ToString());GetTree().Quit(1);}
    }
}
