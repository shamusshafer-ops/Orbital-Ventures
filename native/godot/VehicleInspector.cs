using Godot;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;

// G4a is a static pad/assembly laboratory: never run an ascent here.
public partial class VehicleInspector : Node3D
{
    static readonly Color Ink=new("e6edf2"),Muted=new("a8b9c5"),Cyan=new("72e4d3"),Gold=new("ffcd86"),Red=new("ff8f7e");
    VehiclePackage data=null!;
    Node3D stack=null!,overlay=null!,datum=null!;
    Node3D[] stageNodes=Array.Empty<Node3D>();
    readonly Dictionary<string,Node3D> nodes=new();
    readonly List<Node3D> halfNodes=new();
    MeshInstance3D com=null!;
    Camera3D cam=null!;
    Label title=null!,status=null!,numbers=null!,engine=null!,balance=null!,parts=null!,fuelLabel=null!,gapLabel=null!,notice=null!;
    OptionButton select=null!,stageSelect=null!;
    CheckButton hoodToggle=null!,overlayToggle=null!;
    HSlider fuelSlider=null!,gapSlider=null!;
    bool changing,ready,show=true,hood=true,open=false;
    int activeStage=0,view=0;
    float yaw=.65f,pitch=.12f,zoom=1,gap;
    double fraction=1;
    JsonElement manifest;
    string[] files={"first_sat","asymmetric"};
    public override void _Ready()
    {
        CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
        var args=OS.GetCmdlineUserArgs();
        if(args.Contains("--g01")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://Range.tscn");return;}
        if(args.Contains("--g2")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://Replay.tscn");return;}
        if(args.Contains("--g3")||args.Contains("--benchmark")||args.Contains("--smoke-test")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://Flight.tscn");return;}
        try{
            using(var doc=JsonDocument.Parse(Godot.FileAccess.GetFileAsString("res://vehicles/manifest.ovdata")))manifest=doc.RootElement.Clone();
            BuildWorld();BuildUi();
            if(args.Contains("--g4a-check")){
                RunChecks();GetTree().Quit();return;
            }
            int custom=Array.IndexOf(args,"--g4a-check-package");
            if(custom>=0){VehiclePackage.Check(custom+1<args.Length,"Expected package path");var package=new VehiclePackage(args[custom+1]);SetVehicle(package);GD.Print($"G4A_IMPORT PASS {package.Name} parts={package.Parts.Length} mass={package.LaunchMass:F3} kg");GetTree().Quit();return;}
            LoadBundled(0);ready=true;
        }catch(Exception e){GD.PushError(e.ToString());GetTree().Quit(1);}
    }
    VehiclePackage ReadBundled(int i)
    {
        var entry=VehiclePackage.J(manifest,"cases")[i];return new VehiclePackage("res://vehicles/"+files[i]+".ovvehicle",VehiclePackage.S(entry,"sha256"));
    }
    void RunChecks()
    {
        foreach(int i in new[]{0,1}){
            var p=ReadBundled(i);SetVehicle(p);var m=p.Mass(0,p.Stages[0].Prop,true);var upper=p.Mass(1,p.Stages[1].Prop,false);
            VehiclePackage.Check(Math.Abs(m.M-p.LaunchMass)<.0001&&upper.M<m.M,"Mass ledger");
            VehiclePackage.Check(p.Parts.All(x=>nodes[x.Id].GetParent()==stageNodes[x.Stage]),"Stage node ownership");
            // Exercise poses/controls and bounds in the same instantiated scene.
            gap=8;open=true;UpdatePose();
            VehiclePackage.Check(Math.Abs(stageNodes[1].Position.Y-p.Split-8)<1e-4&&stageNodes[0].Position.Y==0,"Exploded SI split");
            VehiclePackage.Check(halfNodes.Count==2&&halfNodes.All(h=>Math.Abs(h.Position.X)>p.Radius),"Fairing split");
            activeStage=1;fraction=.5;hood=false;gap=0;open=false;UpdatePose();
            VehiclePackage.Check(!stageNodes[0].Visible&&stageNodes[1].Visible&&halfNodes.All(h=>!h.Visible),"Upper stage and fairing visibility");
            VehiclePackage.Check(Math.Abs(p.Mass(1,p.Stages[1].Prop*.5,false).M-(upper.M-p.Stages[1].Prop*.5))<.0001,"Fuel mass");
            GD.Print("G4A_RESULT "+JsonSerializer.Serialize(new{id=p.Id,height=p.Height,diameter=p.Radius*2,mass=m.M,com=new[]{m.Com.X,m.Com.Y,m.Com.Z},upperMass=upper.M,split=p.Split,nozzles=p.Stages.Select(s=>s.Nozzles.Length),parts=p.Parts.Length,vertices=p.CountVertices,triangles=p.CountTriangles,massError=p.MaxMassError,comError=p.MaxComError,inertiaError=p.MaxInertiaError,boundsError=p.MaxBoundsError}));
        }
        GD.Print("G4A_CHECK PASS two packages, 24 mass states, assembly ownership, scale and controls");
    }
    void LoadBundled(int i)
    {
        try{var p=ReadBundled(i);SetVehicle(p);notice.Text="Pinned hangar fixture · original source geometry";}
        catch(Exception ex){notice.Text="Package rejected: "+ex.Message;GD.PushError(ex.ToString());}
    }
    void SetVehicle(VehiclePackage p)
    {
        if(stack!=null){RemoveChild(stack);stack.QueueFree();}
        if(overlay!=null){RemoveChild(overlay);overlay.QueueFree();datum=null!;}
        data=p;stack=new Node3D();AddChild(stack);overlay=new Node3D();AddChild(overlay);nodes.Clear();halfNodes.Clear();
        stageNodes=p.Stages.Select(s=>{var n=new Node3D{Name="Stage_"+(s.Index+1),Position=new(0,s.Base,0)};stack.AddChild(n);return n;}).ToArray();
        foreach(var part in p.Parts){
            var node=new Node3D{Name=part.Id,Position=part.Anchor-Vector3.Up*p.Stages[part.Stage].Base};stageNodes[part.Stage].AddChild(node);
            node.AddChild(new MeshInstance3D{Mesh=part.Mesh});nodes.Add(part.Id,node);if(part.Half>=0)halfNodes.Add(node);
        }
        var gold=Mat(Gold,true);
        com=new MeshInstance3D{Mesh=new SphereMesh{Radius=.20f,Height=.4f,RadialSegments=24,Rings=12},MaterialOverride=gold};overlay.AddChild(com);
        activeStage=0;fraction=1;gap=0;hood=true;open=false;view=0;yaw=.65f;pitch=.12f;zoom=1;
        changing=true;stageSelect.Select(0);fuelSlider.Value=1;gapSlider.Value=0;hoodToggle.ButtonPressed=true;changing=false;
        BuildDatum();UpdatePose();ready=true;
    }
    StandardMaterial3D Mat(Color c,bool overlay=false)=>new(){AlbedoColor=c,Roughness=.78f,ShadingMode=overlay?BaseMaterial3D.ShadingModeEnum.Unshaded:BaseMaterial3D.ShadingModeEnum.PerPixel,NoDepthTest=overlay};
    void BuildWorld()
    {
        AddChild(new WorldEnvironment{Environment=new Godot.Environment{BackgroundMode=Godot.Environment.BGMode.Color,BackgroundColor=new Color("31495b"),AmbientLightSource=Godot.Environment.AmbientSource.Color,AmbientLightColor=new Color("c6d9eb"),AmbientLightEnergy=.65f}});
        AddChild(new DirectionalLight3D{LightEnergy=2.1f,LightColor=new Color("fff2d6"),ShadowEnabled=true,DirectionalShadowMaxDistance=150,RotationDegrees=new(-44,-32,0)});
        AddChild(new DirectionalLight3D{LightEnergy=.35f,LightColor=new Color("c1ddff"),RotationDegrees=new(-20,140,0)});
        cam=new Camera3D{Current=true,Fov=43,Near=.08f,Far=1200};AddChild(cam);
        AddChild(new MeshInstance3D{Mesh=new PlaneMesh{Size=new(200,200)},Position=new(0,-.16f,0),MaterialOverride=Mat(new Color("687781"))});
        AddChild(new MeshInstance3D{Mesh=new CylinderMesh{TopRadius=7,BottomRadius=7.4f,Height=.15f,RadialSegments=64},Position=new(0,-.085f,0),MaterialOverride=Mat(new Color("38424a"))});
        var line=new ImmediateMesh();line.SurfaceBegin(Mesh.PrimitiveType.Lines,Mat(new Color("84949d")));
        for(int i=-45;i<=45;i+=5){Line(line,new(i,-.14f,-45),new(i,-.14f,45));Line(line,new(-45,-.14f,i),new(45,-.14f,i));}line.SurfaceEnd();AddChild(new MeshInstance3D{Mesh=line});
        var ring=new ImmediateMesh();ring.SurfaceBegin(Mesh.PrimitiveType.Lines,Mat(new Color("eebc65"),true));
        for(int i=0;i<96;i++){Vector3 Pt(int q)=>new(Mathf.Cos(q*Mathf.Tau/96)*6.5f,.015f,Mathf.Sin(q*Mathf.Tau/96)*6.5f);Line(ring,Pt(i),Pt(i+1));}ring.SurfaceEnd();AddChild(new MeshInstance3D{Mesh=ring});
    }
    static void Line(ImmediateMesh m,Vector3 a,Vector3 b){m.SurfaceAddVertex(a);m.SurfaceAddVertex(b);}
    void BuildDatum()
    {
        if(datum!=null){overlay.RemoveChild(datum);datum.QueueFree();}
        datum=new Node3D();overlay.AddChild(datum);
        var mesh=new ImmediateMesh();mesh.SurfaceBegin(Mesh.PrimitiveType.Lines,Mat(Cyan,true));
        float x=-data.Radius-2;Line(mesh,new(x,0,0),new(x,data.Height,0));
        for(int y=0;y<=data.Height;y++){float w=y%5==0?.65f:.24f;Line(mesh,new(x-w,y,0),new(x+w,y,0));if(y%5==0)datum.AddChild(new Label3D{Text=y+" m",Position=new(x-1.25f,y,0),Billboard=BaseMaterial3D.BillboardModeEnum.Enabled,FontSize=38,PixelSize=.013f,Modulate=Cyan,NoDepthTest=true});}
        mesh.SurfaceEnd();datum.AddChild(new MeshInstance3D{Mesh=mesh,CastShadow=GeometryInstance3D.ShadowCastingSetting.Off});
        foreach(var s in data.Stages){
            var marker=new ImmediateMesh();marker.SurfaceBegin(Mesh.PrimitiveType.Lines,Mat(Cyan,true));
            foreach(var n in s.Nozzles){
                var p=n.At-Vector3.Up*s.Base;float r=n.Radius*1.05f;Vector3 P(int k)=>p+new Vector3(Mathf.Cos(k*Mathf.Tau/24)*r,.025f,Mathf.Sin(k*Mathf.Tau/24)*r);
                for(int j=0;j<24;j++)Line(marker,P(j),P(j+1));Line(marker,p,p+Vector3.Up*1.4f);Line(marker,p+Vector3.Up*1.4f,p+new Vector3(.20f,1.1f,0));Line(marker,p+Vector3.Up*1.4f,p+new Vector3(-.20f,1.1f,0));
            }
            marker.SurfaceEnd();var nmesh=new MeshInstance3D{Name="Nozzles",Mesh=marker,CastShadow=GeometryInstance3D.ShadowCastingSetting.Off};stageNodes[s.Index].AddChild(nmesh);
        }
        foreach(var e in VehiclePackage.J(data.Root,"extern").EnumerateArray()){
            string id=VehiclePackage.S(e,"uid")+"_"+VehiclePackage.I(e,"index");var a=new MeshInstance3D{Name="Mount",Mesh=new SphereMesh{Radius=.11f,Height=.22f,RadialSegments=10,Rings=5},MaterialOverride=Mat(Cyan,true)};nodes[id].AddChild(a);
        }
    }
    PanelContainer Panel()
    {
        var st=new StyleBoxFlat{BgColor=new Color(.035f,.062f,.089f,.97f),BorderColor=new Color("435564"),CornerRadiusTopLeft=9,CornerRadiusTopRight=9,CornerRadiusBottomLeft=9,CornerRadiusBottomRight=9,ContentMarginLeft=12,ContentMarginRight=12,ContentMarginTop=9,ContentMarginBottom=9};st.SetBorderWidthAll(1);
        var p=new PanelContainer();p.AddThemeStyleboxOverride("panel",st);return p;
    }
    Label Label(string txt,int size,Color c,bool wrap=false)
    {var l=new Label{Text=txt,AutowrapMode=wrap?TextServer.AutowrapMode.WordSmart:TextServer.AutowrapMode.Off};l.AddThemeFontSizeOverride("font_size",size);l.AddThemeColorOverride("font_color",c);return l;}
    Button Btn(string txt,Action f){var b=new Button{Text=txt,FocusMode=Control.FocusModeEnum.None,CustomMinimumSize=new(85,34)};b.Pressed+=f;return b;}
    Control Spacer()=>new(){SizeFlagsHorizontal=Control.SizeFlags.ExpandFill};
    void BuildUi()
    {
        var layer=new CanvasLayer();AddChild(layer);var root=new Control{MouseFilter=Control.MouseFilterEnum.Ignore};layer.AddChild(root);root.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.FullRect);
        var top=Panel();root.AddChild(top);top.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopWide);top.OffsetLeft=14;top.OffsetTop=10;top.OffsetRight=-14;
        var col=new VBoxContainer();top.AddChild(col);var head=new HBoxContainer();col.AddChild(head);
        title=Label("ORBITAL VENTURES  /  ROCKET LAB",21,Ink);head.AddChild(title);head.AddChild(Spacer());head.AddChild(Label("G4a · ASSEMBLY INSPECTION",16,Cyan));
        var row=new HBoxContainer();col.AddChild(row);
        select=new OptionButton{CustomMinimumSize=new(252,34),FocusMode=Control.FocusModeEnum.None};select.AddItem("First satellite · two stages");select.AddItem("Asymmetric equipment test");select.ItemSelected+=i=>{if(!changing&&i<2)LoadBundled((int)i);};row.AddChild(select);
        row.AddChild(Btn("Load package",Import));row.AddChild(Spacer());
        row.AddChild(Btn("Camera [C]",()=>{view=(view+1)%3;UpdateCamera();}));row.AddChild(Btn("Fairing [F]",()=>{open=!open;UpdatePose();}));
        row.AddChild(Btn("Ascent range",()=>GetTree().ChangeSceneToFile("res://AscentRange.tscn")));
        row.AddChild(Btn("G3 Lunar flight",()=>GetTree().ChangeSceneToFile("res://Flight.tscn")));
        var side=Panel();root.AddChild(side);side.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopRight);side.OffsetTop=108;side.OffsetLeft=-374;side.OffsetRight=-14;
        var info=new VBoxContainer();side.AddChild(info);status=Label("",20,Cyan,true);status.CustomMinimumSize=new(326,0);info.AddChild(status);
        numbers=Label("",17,Ink,true);info.AddChild(numbers);engine=Label("",16,Ink,true);info.AddChild(engine);balance=Label("",16,Gold,true);info.AddChild(balance);parts=Label("",14,Muted,true);info.AddChild(parts);notice=Label("",13,Muted,true);info.AddChild(notice);
        var bottom=Panel();root.AddChild(bottom);bottom.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.BottomWide);bottom.OffsetLeft=14;bottom.OffsetRight=-14;bottom.OffsetBottom=-12;bottom.OffsetTop=-124;
        var bc=new VBoxContainer();bottom.AddChild(bc);var controls=new HBoxContainer();bc.AddChild(controls);
        stageSelect=new OptionButton{CustomMinimumSize=new(185,34),FocusMode=Control.FocusModeEnum.None};stageSelect.AddItem("Full stack · stage 1");stageSelect.AddItem("Upper stage only");stageSelect.ItemSelected+=i=>{if(changing)return;activeStage=(int)i;UpdatePose();};controls.AddChild(stageSelect);
        fuelLabel=Label("Fuel 100%",15,Muted);controls.AddChild(fuelLabel);fuelSlider=new HSlider{MinValue=0,MaxValue=1,Step=.01,Value=1,SizeFlagsHorizontal=Control.SizeFlags.ExpandFill,CustomMinimumSize=new(120,30),FocusMode=Control.FocusModeEnum.None};fuelSlider.ValueChanged+=x=>{if(!changing){fraction=x;UpdatePose();}};controls.AddChild(fuelSlider);
        gapLabel=Label("Stage gap 0.0 m",15,Muted);controls.AddChild(gapLabel);gapSlider=new HSlider{MinValue=0,MaxValue=8,Step=.1,SizeFlagsHorizontal=Control.SizeFlags.ExpandFill,CustomMinimumSize=new(105,30),FocusMode=Control.FocusModeEnum.None};gapSlider.ValueChanged+=x=>{if(!changing){gap=(float)x;UpdatePose();}};controls.AddChild(gapSlider);
        hoodToggle=new CheckButton{Text="Fairing attached",ButtonPressed=true,FocusMode=Control.FocusModeEnum.None};hoodToggle.Toggled+=x=>{if(!changing){hood=x;UpdatePose();}};controls.AddChild(hoodToggle);
        overlayToggle=new CheckButton{Text="Markers",ButtonPressed=true,FocusMode=Control.FocusModeEnum.None};overlayToggle.Toggled+=x=>{show=x;UpdatePose();};controls.AddChild(overlayToggle);
        bc.AddChild(Label("Drag right mouse to orbit · wheel zoom · C view · F open fairing · R reset · Esc exit",15,Muted));
        bc.AddChild(Label("Cyan = physical nozzle thrust axes and attachment points   ·   Amber = assembled center of mass   ·   Stage gap is inspection only, not flight.",13,Muted));
    }
    void Import()
    {
        var dialog=new FileDialog{FileMode=FileDialog.FileModeEnum.OpenFile,Access=FileDialog.AccessEnum.Filesystem,Title="Open a G4a vehicle package",Filters=new[]{"*.ovvehicle ; Orbital Ventures vehicle"}};
        AddChild(dialog);dialog.FileSelected+=path=>{try{var p=new VehiclePackage(path);SetVehicle(p);changing=true;if(select.ItemCount>2)select.RemoveItem(2);select.AddItem(p.Name);select.Select(2);changing=false;notice.Text="External package · validated schema and mass states";}catch(Exception e){notice.Text="Rejected: "+e.Message;}dialog.QueueFree();};dialog.Canceled+=()=>dialog.QueueFree();dialog.PopupCenteredRatio(.78f);
    }
    void UpdatePose()
    {
        if(data==null)return;
        for(int i=0;i<2;i++){stageNodes[i].Visible=i>=activeStage;stageNodes[i].Position=new(0,data.Stages[i].Base+(i==1?gap:0),0);var lines=stageNodes[i].GetNodeOrNull<Node3D>("Nozzles");if(lines!=null)lines.Visible=show;}
        foreach(var p in data.Parts){
            var n=nodes[p.Id];n.Position=p.Anchor-Vector3.Up*data.Stages[p.Stage].Base+Vector3.Right*(p.Half<0||!open?0:(p.Half==0?1:-1)*(data.Radius+2.8f));
            n.Visible=p.Half<0||hood;var a=n.GetNodeOrNull<Node3D>("Mount");if(a!=null)a.Visible=show;
        }
        var s=data.Stages[activeStage];var m=data.Mass(activeStage,s.Prop*fraction,hood);com.Position=m.Com+(activeStage==1?Vector3.Up*gap:Vector3.Zero);com.Visible=show&&(activeStage==1||gap<.001f);datum.Visible=show&&activeStage==0&&gap<.001f;
        fuelLabel.Text=$"Fuel {fraction*100:F0}%";gapLabel.Text=$"Stage gap {gap:F1} m";
        status.Text=data.Name;
        numbers.Text=$"Height       {data.Height:F2} m\nCore diameter  {data.Radius*2:F2} m\nMass           {m.M/1000:F2} t\nActive fuel    {s.Prop*fraction/1000:F2} t\nDry stage      {s.Dry/1000:F2} t\nSplit at       {data.Split:F2} m";
        double thrust=activeStage==0?s.ThrustSL:s.ThrustVac,twr=thrust/(m.M*9.80665),off=Math.Sqrt(m.Com.X*m.Com.X+m.Com.Z*m.Com.Z),arm=Math.Max(0,m.Com.Y-s.Base),hold=thrust*Math.Sin(s.Swing)*arm,need=thrust*off;
        engine.Text=$"STAGE {activeStage+1} / {s.Engine}\n{s.Nozzles.Length} engines  ·  {thrust/1000:F1} kN\nIsp {s.IspSL:F0} / {s.IspVac:F0} s  ·  TWR {twr:F2}\nGimbal ±{Mathf.RadToDeg(s.Swing):F1}° · "+(s.MinThrottle.HasValue?$"min throttle {s.MinThrottle.Value*100:F0}%":"fixed thrust")+"\nSteering: "+s.Steering;
        balance.Text=$"CENTER OF MASS\nHeight {m.Com.Y:F2} m · offset {off*100:F1} cm\nGimbal estimate {hold/1000:F0} kN·m\nOffset load {need/1000:F0} kN·m"+(need>hold&&need>0?"  ·  exceeds gimbal":"")+(gap>.001f&&activeStage==0?"\nCOM hidden during exploded view":"");
        balance.AddThemeColorOverride("font_color",need>hold&&need>0?Red:Gold);
        parts.Text=$"Physical mesh: {data.Parts.Length} parts · {data.CountTriangles:N0} triangles\n{VehiclePackage.J(data.Root,"extern").GetArrayLength()} external attachments · 2 fairing halves\nGimbal estimate is static; not a flight verdict.";
        UpdateCamera();
    }
    void UpdateCamera()
    {
        if(data==null)return;float bottom=activeStage==1?data.Split+gap:0,top=data.Height+gap;Vector3 focus=new(0,(bottom+top)/2,0);float span=top-bottom;
        if(view==1){focus=new Vector3(0,data.Stages[activeStage].Base+(activeStage==1?gap:0)+1.4f,0);span=6;}
        else if(view==2){focus=new Vector3(0,data.Split+gap*.5f,0);span=9+gap;}
        float radius=Math.Max(11,span*1.70f)*zoom,cp=Mathf.Cos(pitch);Vector3 offset=new(Mathf.Sin(yaw)*cp,Mathf.Sin(pitch),Mathf.Cos(yaw)*cp);cam.Position=focus+offset*radius;
        var right=Vector3.Up.Cross(offset).Normalized();cam.LookAt(focus+right*radius*.17f);
    }
    public override void _UnhandledInput(InputEvent e)
    {
        if(!ready)return;
        if(e is InputEventMouseMotion motion&&Input.IsMouseButtonPressed(MouseButton.Right)){yaw-=motion.Relative.X*.007f;pitch=Mathf.Clamp(pitch+motion.Relative.Y*.006f,-.85f,1.15f);UpdateCamera();}
        if(e is InputEventMouseButton{Pressed:true} b){if(b.ButtonIndex==MouseButton.WheelUp){zoom=Math.Max(.45f,zoom*.9f);UpdateCamera();}else if(b.ButtonIndex==MouseButton.WheelDown){zoom=Math.Min(3,zoom*1.1f);UpdateCamera();}}
        if(e is InputEventKey{Pressed:true,Echo:false} k)switch(k.Keycode){case Key.C:view=(view+1)%3;UpdateCamera();break;case Key.F:open=!open;UpdatePose();break;case Key.R:SetVehicle(data);break;case Key.Escape:GetTree().Quit();break;}
    }
}
