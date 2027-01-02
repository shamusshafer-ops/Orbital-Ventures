using Godot;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;
using System.Text.Json.Nodes;
using static VehiclePackage;

public partial class I2Range:Control
{
    static readonly Color Ink=new("edf4f7"),Cyan=new("74e3d8"),Muted=new("a9bcc8"),Gold=new("ffcc80");
    EngineeringCatalog catalog=null!;
    JsonElement manifest;
    I2Asset asset=null!;
    readonly Dictionary<int,I2Asset> assets=new();
    Node3D scene=null!,model=null!,overlays=null!;
    Camera3D camera=null!;
    OptionButton picker=null!,stage=null!;
    ItemList list=null!;
    RichTextLabel detail=null!;
    Label status=null!,fuelLabel=null!;
    CheckButton markers=null!,isolate=null!,fairing=null!;
    HSlider fuel=null!;
    readonly Dictionary<string,MeshInstance3D> meshes=new();
    float yaw=.72f,pitch=.2f,zoom=1;
    bool loading,drag;
    int selected=-1;
    public override void _Ready(){
        CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
        var args=OS.GetCmdlineUserArgs();bool check=args.Contains("--i2-check"),ui=args.Contains("--i2-ui-check");
        try{
            catalog=new();manifest=I2Asset.Manifest(catalog);
            if(check){RunChecks();GetTree().Quit();return;}
            Build();Choose(0);
            if(ui)Callable.From(CheckUI).CallDeferred();
        }catch(Exception e){GD.PushError(e.ToString());if(check||ui){GetTree().Quit(1);return;}
            var box=new VBoxContainer();AddChild(box);box.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);box.AddChild(L("I2 asset snapshot rejected",24,Ink));box.AddChild(L(e.Message,16,Muted));var b=new Button{Text="Back to integration"};b.Pressed+=()=>GetTree().ChangeSceneToFile("res://IntegrationRange.tscn");box.AddChild(b);}
    }
    Label L(string t,int sz,Color c){var l=new Label{Text=t,AutowrapMode=TextServer.AutowrapMode.WordSmart};l.AddThemeFontSizeOverride("font_size",sz);l.AddThemeColorOverride("font_color",c);return l;}
    Button B(string text,Action action){var b=new Button{Text=text};b.Pressed+=action;return b;}
    void Build(){
        var bg=new ColorRect{Color=new("080e1b"),MouseFilter=MouseFilterEnum.Ignore};AddChild(bg);bg.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);
        var margin=new MarginContainer();AddChild(margin);margin.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);foreach(var edge in new[]{"left","right","top","bottom"})margin.AddThemeConstantOverride("margin_"+edge,16);
        var root=new VBoxContainer();root.AddThemeConstantOverride("separation",8);margin.AddChild(root);
        var header=new HBoxContainer();root.AddChild(header);header.AddChild(L("ORBITAL VENTURES  /  SPACECRAFT ASSET LAB",23,Ink));header.AddChild(new Control{SizeFlagsHorizontal=SizeFlags.ExpandFill});header.AddChild(L("I2 · CURRENT OWNER ASSETS",16,Cyan));header.AddChild(B("Engineering catalog",()=>GetTree().ChangeSceneToFile("res://IntegrationRange.tscn")));header.AddChild(B("Back to launch",()=>GetTree().ChangeSceneToFile("res://OrbitLaunch.tscn")));
        root.AddChild(L($"Owner main {catalog.Commit[..12]} · save v{catalog.SaveVersion} · SI metres · read-only inspection, no campaign writes",15,Muted));
        var controls=new HBoxContainer();root.AddChild(controls);picker=new OptionButton{CustomMinimumSize=new(380,0)};foreach(var e in J(manifest,"cases").EnumerateArray())picker.AddItem(S(e,"name"));controls.AddChild(picker);picker.ItemSelected+=i=>Choose((int)i);
        controls.AddChild(B("Orbit left",()=>{yaw-=.4f;View();}));controls.AddChild(B("Orbit right",()=>{yaw+=.4f;View();}));controls.AddChild(B("Top",()=>{pitch=1.48f;View();}));controls.AddChild(B("Reset view",ResetView));
        markers=new CheckButton{Text="Nozzles / port / COM",ButtonPressed=true};controls.AddChild(markers);markers.Toggled+=_=>Refresh();
        var panel=new HBoxContainer{SizeFlagsVertical=SizeFlags.ExpandFill};panel.AddThemeConstantOverride("separation",12);root.AddChild(panel);
        var view=new SubViewportContainer{Stretch=true,SizeFlagsHorizontal=SizeFlags.ExpandFill,SizeFlagsVertical=SizeFlags.ExpandFill,CustomMinimumSize=new(650,300)};panel.AddChild(view);view.GuiInput+=OrbitInput;
        var viewport=new SubViewport{RenderTargetUpdateMode=SubViewport.UpdateMode.Always,OwnWorld3D=true};view.AddChild(viewport);scene=new Node3D();viewport.AddChild(scene);
        scene.AddChild(new WorldEnvironment{Environment=new Godot.Environment{BackgroundMode=Godot.Environment.BGMode.Color,BackgroundColor=new Color("17283b"),AmbientLightSource=Godot.Environment.AmbientSource.Color,AmbientLightColor=new Color("c7d8ed"),AmbientLightEnergy=.7f}});
        scene.AddChild(new DirectionalLight3D{LightEnergy=2.5f,LightColor=new Color("fff3e1"),RotationDegrees=new(-44,-28,0)});
        scene.AddChild(new DirectionalLight3D{LightEnergy=.9f,LightColor=new Color("b5d6ff"),RotationDegrees=new(-18,140,0)});
        camera=new Camera3D{Current=true,Fov=43,Near=.025f,Far=500};scene.AddChild(camera);
        var side=new VBoxContainer{CustomMinimumSize=new(420,0)};panel.AddChild(side);
        status=L("",17,Cyan);side.AddChild(status);
        var tools=new HBoxContainer();side.AddChild(tools);stage=new OptionButton();stage.AddItem("Entire assembly");stage.AddItem("Upper stack only");tools.AddChild(stage);stage.ItemSelected+=_=>Refresh();
        fairing=new CheckButton{Text="Fairing",ButtonPressed=true};tools.AddChild(fairing);fairing.Toggled+=_=>Refresh();
        fuelLabel=L("",15,Muted);side.AddChild(fuelLabel);fuel=new HSlider{MinValue=0,MaxValue=1,Step=.05,Value=1};side.AddChild(fuel);fuel.ValueChanged+=_=>Refresh();
        var partsHeader=new HBoxContainer();side.AddChild(partsHeader);partsHeader.AddChild(L("Assembly parts",17,Ink));partsHeader.AddChild(new Control{SizeFlagsHorizontal=SizeFlags.ExpandFill});isolate=new CheckButton{Text="Isolate selected"};partsHeader.AddChild(isolate);isolate.Toggled+=_=>Refresh();
        list=new ItemList{CustomMinimumSize=new(0,145),SizeFlagsVertical=SizeFlags.ExpandFill,SizeFlagsStretchRatio=.7f};side.AddChild(list);list.ItemSelected+=i=>{selected=(int)i;Refresh();};
        detail=new RichTextLabel{SizeFlagsVertical=SizeFlags.ExpandFill,SizeFlagsStretchRatio=1.3f,FitContent=false,ScrollActive=true,CustomMinimumSize=new(0,170)};detail.AddThemeFontSizeOverride("normal_font_size",15);side.AddChild(detail);
        root.AddChild(L("Drag to orbit · mouse wheel to zoom · select a part to inspect or isolate it. Markers are geometry / mass references, not collision or thrust simulation.",14,Muted));
    }
    I2Asset Load(int i){if(!assets.TryGetValue(i,out var a)){a=new(catalog,J(manifest,"cases")[i]);assets[i]=a;}return a;}
    void Choose(int i){
        if(loading)return;loading=true;
        try{
            asset=Load(i);picker.Select(i);if(model!=null){scene.RemoveChild(model);model.QueueFree();}if(overlays!=null){scene.RemoveChild(overlays);overlays.QueueFree();}
            model=new Node3D();scene.AddChild(model);overlays=new Node3D();scene.AddChild(overlays);meshes.Clear();list.Clear();
            foreach(var p in asset.Parts){var mi=new MeshInstance3D{Mesh=p.Mesh,Position=p.Anchor,Name=p.Id};model.AddChild(mi);meshes.Add(p.Id,mi);list.AddItem($"{p.Label}  [{p.Id}]");}
            selected=-1;stage.Select(0);isolate.ButtonPressed=false;fairing.ButtonPressed=true;fuel.Value=1;bool rocket=asset.Type=="rocket";stage.Visible=rocket;fairing.Visible=rocket;fuel.Visible=rocket;fuelLabel.Visible=rocket;
            status.Text=$"{asset.Parts.Length} parts · {asset.Triangles:N0} triangles · {asset.Textures} textures";
            ResetView();
        }finally{loading=false;}Refresh();
    }
    void ResetView(){yaw=.72f;pitch=.14f;zoom=1;View();}
    void View(){
        if(asset==null||camera==null)return;
        Vector3 center=(asset.Min+asset.Max)*.5f;float extent=(asset.Max-asset.Min).Length();
        float a=extent*1.65f*zoom;camera.Position=center+new Vector3(Mathf.Cos(pitch)*Mathf.Sin(yaw),Mathf.Sin(pitch),Mathf.Cos(pitch)*Mathf.Cos(yaw))*a;
        camera.LookAt(center,Vector3.Up);
    }
    void OrbitInput(InputEvent e){
        if(e is InputEventMouseButton b){
            if(b.ButtonIndex==MouseButton.Left||b.ButtonIndex==MouseButton.Right)drag=b.Pressed;
            if(b.Pressed&&b.ButtonIndex==MouseButton.WheelUp){zoom=Mathf.Clamp(zoom*.88f,.28f,2.5f);View();}
            if(b.Pressed&&b.ButtonIndex==MouseButton.WheelDown){zoom=Mathf.Clamp(zoom*1.14f,.28f,2.5f);View();}
        }else if(e is InputEventMouseMotion m&&(drag||m.ButtonMask!=0)){yaw-=m.Relative.X*.008f;pitch=Mathf.Clamp(pitch+m.Relative.Y*.008f,-1.49f,1.49f);View();}
    }
    StandardMaterial3D MarkerMat(Color c)=>new(){AlbedoColor=c,ShadingMode=BaseMaterial3D.ShadingModeEnum.Unshaded,NoDepthTest=true};
    void Refresh(){
        if(loading||asset==null)return;
        bool rocket=asset.Type=="rocket";int active=rocket?stage.Selected:0;bool hood=fairing.ButtonPressed;double fraction=fuel.Value;
        foreach(var p in asset.Parts)meshes[p.Id].Visible=(!rocket||p.Stage>=active&&(hood||p.Half<0))&&(!isolate.ButtonPressed||selected<0||asset.Parts[selected].Id==p.Id);
        foreach(Node n in overlays.GetChildren()){overlays.RemoveChild(n);n.QueueFree();}
        float size=Mathf.Clamp((asset.Max-asset.Min).Length()*.007f,.04f,.28f);
        var line=new ImmediateMesh();line.SurfaceBegin(Mesh.PrimitiveType.Lines,MarkerMat(Cyan));int lineCount=0;
        void Ray(Vector3 p,Vector3 direction,float length){line.SurfaceAddVertex(p);line.SurfaceAddVertex(p+direction*length);lineCount++;}
        void Dot(Vector3 p,Color c){overlays.AddChild(new MeshInstance3D{Position=p,Mesh=new SphereMesh{Radius=size,Height=2*size,RadialSegments=10,Rings=5},MaterialOverride=MarkerMat(c)});}
        var root=asset.Root;Vector3 dimensions=asset.Max-asset.Min;
        var txt=$"SI bounds: {dimensions.X:F2} × {dimensions.Y:F2} × {dimensions.Z:F2} m\nSource: {catalog.Commit[..12]}  /  {asset.Id}\n";
        if(rocket){
            var ss=J(root,"stages");var s=ss[active];var m=asset.Mass(active,N(s,"prop")*fraction,hood);fuelLabel.Text=$"Selected stage propellant: {fraction:P0}";
            txt+=$"Tank: {S(J(root,"tankChoice"),"material")} / {S(J(root,"tankChoice"),"wall")} / {S(J(root,"tankChoice"),"dome")}\nMass {m.M:N1} kg   /   COM Y {m.Com.Y:F3} m\nPitch / roll inertia {m.Pitch:N0} / {m.Roll:N0} kg·m²\n";
            for(int i=active;i<2;i++){
                var st=ss[i];var eng=S(st,"engine");int count=I(J(J(root,"design"),"stages")[i],"count");int chambers=J(st,"nozzles").GetArrayLength();
                txt+=$"Stage {i+1} · {eng.ToUpperInvariant()} · {count} engines / {chambers} chambers\nResolved vacuum thrust {N(st,"thrustVac")/1000:N1} kN · Isp {N(st,"ispVac"):F1} s\n";
                foreach(var q in J(st,"nozzles").EnumerateArray()){var p=V(J(q,"at"));Ray(p,V(J(q,"direction")),size*5);Dot(p,Cyan);}
            }
            Dot(m.Com,Gold);
            if(J(root,"extern").GetArrayLength()>0)txt+=$"Exterior: {J(root,"extern").GetArrayLength()} pieces · {J(root,"extern").EnumerateArray().Sum(q=>N(q,"dry")+N(q,"fuel")):N1} kg added wet mass\n";
        }else{
            var port=J(root,"port");var p=V(J(port,"at"));Dot(p,Gold);Ray(p,V(J(port,"axis")),size*8);
            int count=0;if(J(root,"rcs").ValueKind!=JsonValueKind.Null)foreach(var q in J(J(root,"rcs"),"list").EnumerateArray()){p=V(J(q,"p"));Dot(p,Cyan);Ray(p,V(J(q,"n")),size*3);count++;}
            txt+=$"Docking datum Y {N(J(root,"plan"),S(root,"kind")=="station"?"nose":"top"):F3} m, +Y facing\n{count} owner visual RCS nozzles\nNo resolved orbital mass, inertia or RCS force supplied.\n";
        }
        if(selected>=0){var p=asset.Parts[selected];txt+=$"\nSELECTED: {p.Label} / {p.Def}\nID {asset.Id}:{p.Id} (revision-scoped)\nPivot ({p.Anchor.X:F3}, {p.Anchor.Y:F3}, {p.Anchor.Z:F3}) m\n{p.Mesh.GetSurfaceCount()} material surfaces\n";}
        if(lineCount>0){line.SurfaceEnd();overlays.AddChild(new MeshInstance3D{Mesh=line});}overlays.Visible=markers.ButtonPressed;detail.Text=txt;
    }
    void RunChecks(){
        for(int i=0;i<6;i++){
            var a=Load(i);GD.Print("I2_ASSET "+JsonSerializer.Serialize(new{id=a.Id,parts=a.Parts.Length,a.Vertices,a.Triangles,a.Surfaces,a.Textures,a.JointSurfaces,mass=a.Type=="rocket"?N(a.Root,"launchMass"):(double?)null,a.MassError,a.ComError,a.InertiaError,bounds=new[]{a.Min.X,a.Min.Y,a.Min.Z,a.Max.X,a.Max.Y,a.Max.Z}}));
        }
        // Rehash invalid payloads: integrity alone is not semantic validation.
        int rejected=0;
        void Bad(int i,Action<JsonNode> change){
            var entry=J(manifest,"cases")[i];var node=JsonNode.Parse(Load(i).Root.GetRawText())!;change(node);
            byte[] raw=System.Text.Encoding.UTF8.GetBytes(node.ToJsonString());var en=JsonNode.Parse(entry.GetRawText())!;en["sha256"]=Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(raw)).ToLowerInvariant();
            try{using var d=JsonDocument.Parse(en.ToJsonString());_ = new I2Asset(catalog,d.RootElement,raw);}
            catch(System.IO.InvalidDataException){rejected++;return;}throw new Exception("I2 invalid rehashed fixture accepted");
        }
        Bad(0,n=>n["visualScale"]=1);Bad(0,n=>n["stages"]![0]!["thrustVac"]=8720000);
        Bad(0,n=>n["stages"]![0]!["nozzles"]!.AsArray().RemoveAt(0));Bad(0,n=>n["meshes"]![0]!["part"]="wrong");
        Bad(0,n=>n["baseBounds"]!["max"]![1]=80);Bad(2,n=>n["extern"]![0]!["dry"]=1);Bad(3,n=>n["port"]!["axis"]![1]=-1);
        Bad(3,n=>n["rcs"]!["list"]![0]!["n"]![0]=5);Bad(5,n=>n["launchMass"]=100);
        Check(rejected==9,"I2 rejection check");GD.Print("I2_CHECK PASS 6 source-linked assets; 36 mass-property samples; 9 invalid rehashed fixtures rejected");
    }
    void CheckUI(){
        try{
            for(int i=0;i<6;i++){
                Choose(i);Check(meshes.Count==asset.Parts.Length&&list.ItemCount==meshes.Count&&camera.Position.IsFinite()&&detail.Text.Length>90,"I2 UI assembly");
                list.Select(0);selected=0;isolate.ButtonPressed=true;Refresh();Check(meshes.Values.Count(x=>x.Visible)==1&&detail.Text.Contains("SELECTED"),"I2 UI isolate");isolate.ButtonPressed=false;
                if(i<3){stage.Select(1);fuel.Value=.5;fairing.ButtonPressed=false;Refresh();Check(asset.Parts.Where(p=>p.Stage==0||p.Half>=0).All(p=>!meshes[p.Id].Visible)&&detail.Text.Contains("inertia"),"I2 UI stage and fuel");}
                else Check(!fuel.Visible&&detail.Text.Contains("No resolved orbital mass"),"I2 UI orbital");
                markers.ButtonPressed=false;Refresh();Check(!overlays.Visible,"I2 overlay");markers.ButtonPressed=true;ResetView();
            }
            GD.Print("I2_UI PASS six assemblies, part isolation, stage/fairing, fuel mass, markers and camera");GetTree().Quit();
        }catch(Exception e){GD.PushError(e.ToString());GetTree().Quit(1);}
    }
}
