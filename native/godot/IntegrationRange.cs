using Godot;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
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
        bool checks=OS.GetCmdlineUserArgs().Contains("--i1-check"),ui=OS.GetCmdlineUserArgs().Contains("--i1-ui-check");
        try{
            catalog=new();results=HeatReference.Run(catalog);
            if(checks){
                GD.Print("I1_CATALOG "+JsonSerializer.Serialize(new{source=catalog.Commit,save=catalog.SaveVersion,digest=catalog.Digest,counts=catalog.Counts}));
                foreach(var r in results)GD.Print("I1_HEAT "+JsonSerializer.Serialize(new{r.Id,r.Steps,r.Events,r.Samples,r.Temperatures,r.MaxTemperatureError}));
                EngineeringCatalog.NegativeChecks();GD.Print("I1_REJECT PASS catalog, trace, protocol");GD.Print("I1_CHECK PASS owner catalog and heat parity");GetTree().Quit();return;
            }
            Build();
            if(ui){Callable.From(VerifyUI).CallDeferred();}
        }catch(Exception e){
            GD.PushError(e.ToString());
            if(checks||ui){GetTree().Quit(1);return;}
            var box=new VBoxContainer();AddChild(box);box.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);
            box.AddChild(L("Integration snapshot rejected",24,Ink));box.AddChild(L(e.Message,16,Muted,true));var back=new Button{Text="Back to launch"};back.Pressed+=()=>GetTree().ChangeSceneToFile("res://OrbitLaunch.tscn");box.AddChild(back);
        }
    }
    void Build(){
        var bg=new ColorRect{Color=new("080e1b"),MouseFilter=MouseFilterEnum.Ignore};AddChild(bg);bg.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);
        var margin=new MarginContainer();AddChild(margin);margin.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);foreach(var edge in new[]{"left","right","top","bottom"})margin.AddThemeConstantOverride("margin_"+edge,20);
        var root=new VBoxContainer();root.AddThemeConstantOverride("separation",12);margin.AddChild(root);
        var title=new HBoxContainer();root.AddChild(title);title.AddChild(L("ORBITAL VENTURES  /  INTEGRATION LAB",24,Ink));title.AddChild(new Control{SizeFlagsHorizontal=SizeFlags.ExpandFill});title.AddChild(L("I1 · SHARED ENGINEERING",16,Cyan));
        var back=new Button{Text="Back to launch"};back.Pressed+=()=>GetTree().ChangeSceneToFile("res://OrbitLaunch.tscn");title.AddChild(back);
        root.AddChild(L($"Claude main · save v{catalog.SaveVersion} · {catalog.Commit[..12]}  |  verified snapshot / SHA-256",17,Cyan));
        root.AddChild(L(catalog.Summary(),16,Muted,true));
        root.AddChild(L($"Thermal reference: {results.Sum(x=>x.Steps):N0} owner steps · {results.Sum(x=>x.Events)} matched removals · all three scenarios pass",16,Ink,true));
        root.AddChild(new HSeparator());
        category=new OptionButton();foreach(string s in new[]{"Thermal replay results","Propellants","Engines","Bench parts","External parts","Thermal materials","Heat shields","Parachutes","RCS layouts"})category.AddItem(s);category.ItemSelected+=i=>Populate((int)i);root.AddChild(category);
        var columns=new HBoxContainer{SizeFlagsVertical=SizeFlags.ExpandFill};columns.AddThemeConstantOverride("separation",16);root.AddChild(columns);
        items=new ItemList{CustomMinimumSize=new(340,0),SizeFlagsVertical=SizeFlags.ExpandFill};items.ItemSelected+=i=>Show((int)i);columns.AddChild(items);
        var panel=new PanelContainer{SizeFlagsHorizontal=SizeFlags.ExpandFill};columns.AddChild(panel);
        detail=new RichTextLabel{SizeFlagsHorizontal=SizeFlags.ExpandFill,SizeFlagsVertical=SizeFlags.ExpandFill,ScrollActive=true,SelectionEnabled=true};detail.AddThemeFontSizeOverride("normal_font_size",16);panel.AddChild(detail);
        root.AddChild(L("Read-only reference lab. G7h live flight and the existing career bridge are unchanged. Live thermal, current vehicle meshes and save-v153 career integration are later gates.",15,Muted,true));
        Populate(0);
    }
    void Show(int i){if(i>=0&&i<details.Count)detail.Text=details[i];}
    void Populate(int k){
        names.Clear();details.Clear();items.Clear();
        void Add(string name,string value){names.Add(name);details.Add(value);items.AddItem(name);}
        var d=catalog.Data;var t=d.GetProperty("thermal");
        if(k==0){foreach(var r in results)Add(r.Id.Replace('_',' '),$"{r.Id.Replace('_',' ').ToUpperInvariant()}\n\nPASS · {r.Steps:N0} steps · {r.Samples} time samples · {r.Temperatures:N0} temperatures\nMaximum temperature error: {r.MaxTemperatureError:E3} °C\n\nMatched events (seconds since entry)\n{r.EventSummary}\n\nComparison uses original atmosphere / heat-flux samples. Not a live reentry trajectory.");}
        else if(k==8){foreach(var l in d.GetProperty("rcs").GetProperty("layouts").EnumerateArray())Add(EngineeringCatalog.S(l,"id"),JsonSerializer.Serialize(l,new JsonSerializerOptions{WriteIndented=true})+"\n\nReference geometry only; exhaust direction is not thrust direction. No jet force inferred.");}
        else{
            var group=k switch{1=>d.GetProperty("propellants"),2=>d.GetProperty("engines"),3=>d.GetProperty("benchParts"),4=>d.GetProperty("outsideParts"),5=>t.GetProperty("materials"),6=>t.GetProperty("shields"),_=>t.GetProperty("canopies")};
            foreach(var x in group.EnumerateObject()){
                string name=x.Value.TryGetProperty("name",out var n)?n.GetString()!+" ("+x.Name+")":x.Name;
                Add(name,x.Name+"\n\n"+JsonSerializer.Serialize(x.Value,new JsonSerializerOptions{WriteIndented=true}));
            }
        }
        if(names.Count>0){items.Select(0);Show(0);}
    }
    void VerifyUI(){
        try{int[] expected={3,10,20,26,31,5,4,2,5};for(int k=0;k<expected.Length;k++){category.Select(k);Populate(k);EngineeringCatalog.Require(items.ItemCount==expected[k]&&detail.Text.Length>30,"category "+k);items.Select(expected[k]-1);Show(expected[k]-1);EngineeringCatalog.Require(detail.Text==details[^1],"selection");}Populate(0);EngineeringCatalog.Require(detail.Text.Contains("PASS"),"thermal view");GD.Print("I1_UI PASS 9 categories, 3 replay summaries, read-only");GetTree().Quit();}
        catch(Exception e){GD.PushError(e.ToString());GetTree().Quit(1);}
    }
}
