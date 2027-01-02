using Godot;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;

// Interactive G3 practice range. The G2 viewer remains accessible independently.
public partial class Flight : Replay
{
    private static readonly Color Ink=new("e9f0f5"),Muted=new("a5b8c6"),Cyan=new("72e4d3"),Amber=new("ffc67b"),Red=new("ff796e");
    private FlightData d=null!;
    private FlightModel sim=null!;
    private JoltLander jolt=null!;
    private Camera3D cam=null!;
    private Node3D overlay=null!,flame=null!;
    private MeshInstance3D[] markers=Array.Empty<MeshInstance3D>();
    private MeshInstance3D center=null!,firstPoint=null!;
    private StandardMaterial3D neutral=null!,active=null!,failed=null!,gold=null!;
    private readonly Dictionary<string,JsonElement> moving=new();
    private Label telemetry=null!,status=null!,events=null!,compare=null!,legend=null!,clock=null!;
    private Button pauseButton=null!,modeButton=null!,assistButton=null!,gearButton=null!;
    private OptionButton caseBox=null!;
    private HSlider throttleBar=null!;
    private int solverMode=0;
    private bool useJolt=>solverMode!=0;
    private bool Compliant=>solverMode==1;
    private bool paused=true,assist=true,showOverlay=true,ready3=false,batch=false,changing=false;
    private int which=0,cameraView=0,batchNumber=0;
    private float manualThrottle;
    private float lastVisualFold=-2;
    private int lastDamage=-1,paintCounter=0;

    private readonly List<(string solver,string id,string grade)> results=new();
    public override void _Ready()
    {
        CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
        var args=OS.GetCmdlineUserArgs();
        if(args.Contains("--g01")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://Range.tscn");return;}
        if(args.Contains("--g2")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://Replay.tscn");return;}
        try
        {
            d=new FlightData();index=Read("index.ovdata");
            if(ProjectSettings.GetSetting("physics/3d/physics_engine").AsString()!="Jolt Physics")throw new Exception("Jolt backend inactive");
            if(Engine.PhysicsTicksPerSecond!=200)throw new Exception("Expected 200 Hz physics clock");
            BuildRange();craft=new Node3D();AddChild(craft);BuildCraft();BuildPlume();
            foreach(var m in FlightData.J(d.Gear,"joints").EnumerateArray())moving[FlightData.J(m,"name").GetString()!]=FlightData.J(m,"poses");
            jolt=new JoltLander();AddChild(jolt);
            BuildInterface();
            batch=args.Contains("--smoke-test")||args.Contains("--benchmark");
            if(batch){ModelChecks.Run(d);which=1;solverMode=0;assist=false;}
            ResetFlight(!batch);ready3=true;
        }
        catch(Exception e){GD.PushError(e.ToString());GetTree().Quit(1);}
    }
    private void BuildPlume()
    {
        flame=new Node3D{Position=new Vector3(0,.48f,0)};craft.AddChild(flame);
        foreach(var layer in new[]{(rad:.36f,len:2.4f,color:new Color(.38f,.66f,1,.20f)),(rad:.15f,len:1.25f,color:new Color(.96f,.78f,.48f,.52f))})
        {
            var mat=Material(layer.color,true);mat.Transparency=BaseMaterial3D.TransparencyEnum.Alpha;
            var plume=new MeshInstance3D{Mesh=new CylinderMesh{TopRadius=layer.rad*.52f,BottomRadius=layer.rad,Height=layer.len,RadialSegments=18},MaterialOverride=mat,Position=new Vector3(0,-layer.len*.5f,0),CastShadow=GeometryInstance3D.ShadowCastingSetting.Off};flame.AddChild(plume);
        }
    }
    private StandardMaterial3D Material(Color c,bool unlit=false)
    {
        var m=new StandardMaterial3D{AlbedoColor=c,Roughness=.85f};if(unlit)m.ShadingMode=BaseMaterial3D.ShadingModeEnum.Unshaded;return m;
    }
    private MeshInstance3D Marker(float r,Material m)
    {
        var o=new MeshInstance3D{Mesh=new SphereMesh{Radius=r,Height=r*2,RadialSegments=12,Rings=6},MaterialOverride=m,CastShadow=GeometryInstance3D.ShadowCastingSetting.Off};
        overlay.AddChild(o);return o;
    }
    private void BuildRange()
    {
        var env=new Godot.Environment{BackgroundMode=Godot.Environment.BGMode.Color,BackgroundColor=new Color(.018f,.025f,.037f),AmbientLightSource=Godot.Environment.AmbientSource.Color,AmbientLightColor=new Color(.73f,.8f,.89f),AmbientLightEnergy=.37f,ReflectedLightSource=Godot.Environment.ReflectionSource.Disabled};
        AddChild(new WorldEnvironment{Environment=env});
        AddChild(new DirectionalLight3D{LightEnergy=2.05f,LightColor=new Color(1,.93f,.81f),ShadowEnabled=true,DirectionalShadowMaxDistance=185,RotationDegrees=new Vector3(-38,-43,0)});
        AddChild(new DirectionalLight3D{LightEnergy=.23f,LightColor=new Color(.73f,.83f,1),RotationDegrees=new Vector3(-24,135,0)});
        cam=new Camera3D{Current=true,Fov=52,Near=.08f,Far=520};AddChild(cam);
        int n=d.Nside;var verts=new Vector3[n*n];var normals=new Vector3[n*n];var colors=new Color[n*n];var ii=new int[(n-1)*(n-1)*6];int k=0;
        for(int j=0;j<n;j++)for(int i=0;i<n;i++)
        {
            float x=i*d.Step-d.Half,z=j*d.Step-d.Half;verts[j*n+i]=new Vector3(x,d.Height(x,z),z);normals[j*n+i]=d.Normal(x,z);
            float a=.30f+.035f*Mathf.Sin(x*11.3f+z*8.2f)*Mathf.Sin(z*15.7f-x*3.3f);colors[j*n+i]=new Color(a*1.05f,a,a*.94f);
            if(i<n-1&&j<n-1){int v=j*n+i;ii[k++]=v;ii[k++]=v+1;ii[k++]=v+n;ii[k++]=v+1;ii[k++]=v+n+1;ii[k++]=v+n;}
        }
        var arrays=new Godot.Collections.Array();arrays.Resize((int)Mesh.ArrayType.Max);
        arrays[(int)Mesh.ArrayType.Vertex]=verts;arrays[(int)Mesh.ArrayType.Normal]=normals;arrays[(int)Mesh.ArrayType.Color]=colors;arrays[(int)Mesh.ArrayType.Index]=ii;
        var mesh=new ArrayMesh();mesh.AddSurfaceFromArrays(Mesh.PrimitiveType.Triangles,arrays);
        var mat=Material(Colors.White);mat.VertexColorUseAsAlbedo=true;mesh.SurfaceSetMaterial(0,mat);
        AddChild(new MeshInstance3D{Mesh=mesh});
        var ground=new StaticBody3D{CollisionLayer=1,CollisionMask=2,PhysicsMaterialOverride=new PhysicsMaterial{Friction=.62f,Bounce=0,Rough=true}};ground.AddChild(new CollisionShape3D{Shape=mesh.CreateTrimeshShape()});AddChild(ground);
        var stone=Material(new Color(.33f,.30f,.27f));
        foreach(var r in d.Rocks)
        {
            var o=new MeshInstance3D{Mesh=new SphereMesh{Radius=1,Height=2,RadialSegments=12,Rings=6},MaterialOverride=stone,Position=r.center,Scale=r.radius,Rotation=new Vector3(0,r.turn,0)};AddChild(o);
        }
        overlay=new Node3D();AddChild(overlay);neutral=Material(new Color(.22f,.64f,.74f),true);active=Material(Cyan,true);failed=Material(Red,true);gold=Material(Amber,true);
        markers=Enumerable.Range(0,17).Select(i=>Marker(i<4?.12f:.07f,neutral)).ToArray();center=Marker(.15f,gold);firstPoint=Marker(.15f,Material(new Color(1,.87f,.22f),true));
        // Landing target is a thin ring over the sampled ground, not a collider.
        var lines=new ImmediateMesh();lines.SurfaceBegin(Mesh.PrimitiveType.Lines,Material(new Color(.45f,.8f,.76f),true));
        for(int i=0;i<64;i++){foreach(int j in new[]{i,i+1}){float a=j*Mathf.Tau/64,x=Mathf.Cos(a)*5.2f,z=Mathf.Sin(a)*5.2f;lines.SurfaceAddVertex(new Vector3(x,d.Height(x,z)+.035f,z));}}
        lines.SurfaceEnd();AddChild(new MeshInstance3D{Mesh=lines,CastShadow=GeometryInstance3D.ShadowCastingSetting.Off});
    }
    private PanelContainer Panel()
    {
        var st=new StyleBoxFlat{BgColor=new Color(.035f,.067f,.1f,.95f),BorderColor=new Color(.19f,.29f,.37f),CornerRadiusTopLeft=9,CornerRadiusTopRight=9,CornerRadiusBottomLeft=9,CornerRadiusBottomRight=9,ContentMarginLeft=12,ContentMarginRight=12,ContentMarginTop=8,ContentMarginBottom=8};st.SetBorderWidthAll(1);
        var p=new PanelContainer();p.AddThemeStyleboxOverride("panel",st);return p;
    }
    private Label Label(string text,int size,Color c)
    {
        var l=new Label{Text=text};l.AddThemeFontSizeOverride("font_size",size);l.AddThemeColorOverride("font_color",c);return l;
    }
    private Button Button(string text,Action action)
    {
        var b=new Button{Text=text,FocusMode=Control.FocusModeEnum.None,CustomMinimumSize=new Vector2(88,34)};b.Pressed+=action;return b;
    }
    private Control Spacer()=>new(){SizeFlagsHorizontal=Control.SizeFlags.ExpandFill};
    private void BuildInterface()
    {
        var layer=new CanvasLayer();AddChild(layer);var root=new Control{MouseFilter=Control.MouseFilterEnum.Ignore};layer.AddChild(root);root.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.FullRect);
        var top=Panel();root.AddChild(top);top.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopWide);top.OffsetLeft=14;top.OffsetRight=-14;top.OffsetTop=10;
        var stack=new VBoxContainer();top.AddChild(stack);var heading=new HBoxContainer();stack.AddChild(heading);heading.AddChild(Label("ORBITAL VENTURES   /   LUNAR FLIGHT RANGE",21,Ink));heading.AddChild(Spacer());heading.AddChild(Label("G3   •   LIVE PHYSICS",16,Cyan));
        var row=new HBoxContainer();stack.AddChild(row);
        caseBox=new OptionButton{FocusMode=Control.FocusModeEnum.None,CustomMinimumSize=new Vector2(228,34)};
        for(int i=0;i<5;i++)caseBox.AddItem(d.Setup(i).Name);caseBox.ItemSelected+=i=>{if(changing)return;which=(int)i;assist=true;ResetFlight(true);};row.AddChild(caseBox);
        modeButton=Button("Contact: browser",()=>{solverMode=(solverMode+1)%3;ResetFlight(true);});row.AddChild(modeButton);
        assistButton=Button("Assist",()=>ToggleAssist());row.AddChild(assistButton);row.AddChild(Spacer());
        row.AddChild(Button("Camera [C]",()=>{cameraView=(cameraView+1)%3;Paint();}));row.AddChild(Button("Overlay [O]",()=>{showOverlay=!showOverlay;Paint();}));
        row.AddChild(Button("G2 Replay",()=>{jolt.Stop();GetTree().ChangeSceneToFile("res://Replay.tscn");}));
        row.AddChild(Button("Rocket lab",()=>{jolt.Stop();GetTree().ChangeSceneToFile("res://VehicleInspector.tscn");}));
        var side=Panel();root.AddChild(side);side.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopRight);side.OffsetTop=108;side.OffsetLeft=-324;side.OffsetRight=-14;
        var sideCol=new VBoxContainer();side.AddChild(sideCol);status=Label("",19,Cyan);status.AutowrapMode=TextServer.AutowrapMode.WordSmart;status.CustomMinimumSize=new Vector2(282,0);sideCol.AddChild(status);telemetry=Label("",18,Ink);sideCol.AddChild(telemetry);events=Label("",15,Muted);events.AutowrapMode=TextServer.AutowrapMode.WordSmart;sideCol.AddChild(events);
        compare=Label("",15,Amber);compare.AutowrapMode=TextServer.AutowrapMode.WordSmart;sideCol.AddChild(compare);
        var bottom=Panel();root.AddChild(bottom);bottom.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.BottomWide);bottom.OffsetLeft=14;bottom.OffsetRight=-14;bottom.OffsetBottom=-12;bottom.OffsetTop=-118;
        var bstack=new VBoxContainer();bottom.AddChild(bstack);var bar=new HBoxContainer();bstack.AddChild(bar);
        pauseButton=Button("Start",TogglePause);bar.AddChild(pauseButton);bar.AddChild(Button("Reset [R]",()=>ResetFlight(true)));gearButton=Button("Gear [G]",()=>{sim.ToggleGear();Paint();});bar.AddChild(gearButton);
        bar.AddChild(Label("Throttle",15,Muted));throttleBar=new HSlider{MinValue=0,MaxValue=1,Step=.001,CustomMinimumSize=new Vector2(245,28),SizeFlagsHorizontal=Control.SizeFlags.ExpandFill,FocusMode=Control.FocusModeEnum.None};throttleBar.ValueChanged+=v=>{if(!changing){assist=false;manualThrottle=(float)v;}};bar.AddChild(throttleBar);
        bar.AddChild(Button("Cut [X]",()=>{assist=false;manualThrottle=0;}));clock=Label("",17,Cyan);bar.AddChild(clock);
        legend=Label("WASD tilt   Shift/Ctrl throttle   X cut engine   G legs   T assist   Space pause   R reset   C camera   O overlay",15,Muted);bstack.AddChild(legend);
        bstack.AddChild(Label("Cyan contact  •  Red failed leg  •  Amber center of mass  •  Yellow first contact. Terrain is sampled; rocks are exclusion obstacles.",13,Muted));
    }
    private void ResetFlight(bool startPaused)
    {
        jolt.Stop();jolt.TotalReports=0;jolt.NativeSteps=0;sim=new FlightModel(d,d.Setup(which));paused=startPaused;manualThrottle=0;lastVisualFold=-2;lastDamage=-1;
        changing=true;caseBox.Select(which);throttleBar.Value=0;changing=false;Paint();
    }
    private void ToggleAssist(){if(sim.Done)return;assist=!assist;if(!assist)manualThrottle=sim.Throttle;Paint();}
    private void TogglePause()
    {
        if(sim.Done){ResetFlight(false);return;}
        paused=!paused;if(paused&&useJolt&&sim.Contact&&jolt.Running){jolt.Stop();}
        else if(!paused&&useJolt&&sim.Contact&&!jolt.Running){jolt.Resume();}
        Paint();
    }
    public override void _UnhandledKeyInput(InputEvent e)
    {
        if(!ready3||batch||e is not InputEventKey{Pressed:true,Echo:false} k)return;
        switch(k.Keycode){case Key.Space:TogglePause();break;case Key.R:ResetFlight(true);break;case Key.G:sim.ToggleGear();Paint();break;case Key.T:ToggleAssist();break;case Key.X:assist=false;manualThrottle=0;break;case Key.C:cameraView=(cameraView+1)%3;Paint();break;case Key.O:showOverlay=!showOverlay;Paint();break;case Key.Escape:GetTree().Quit();break;}
    }
    private FlightControl Order()
    {
        if(batch)return which==0?sim.Auto():sim.Script();
        if(assist&&(Input.IsPhysicalKeyPressed(Key.W)||Input.IsPhysicalKeyPressed(Key.A)||Input.IsPhysicalKeyPressed(Key.S)||Input.IsPhysicalKeyPressed(Key.D)||Input.IsPhysicalKeyPressed(Key.Shift)||Input.IsPhysicalKeyPressed(Key.Ctrl))){assist=false;manualThrottle=sim.Throttle;}
        if(assist)return which==0?sim.Auto():sim.Script();
        float x=0,z=0;
        if(Input.IsPhysicalKeyPressed(Key.A))x-=1;if(Input.IsPhysicalKeyPressed(Key.D))x+=1;
        if(Input.IsPhysicalKeyPressed(Key.W))z-=1;if(Input.IsPhysicalKeyPressed(Key.S))z+=1;
        if(Input.IsPhysicalKeyPressed(Key.Shift))manualThrottle=Math.Min(1,manualThrottle+FlightModel.Dt*.38f);
        if(Input.IsPhysicalKeyPressed(Key.Ctrl))manualThrottle=Math.Max(0,manualThrottle-FlightModel.Dt*.38f);
        return new FlightControl(new Vector3(x*.30f,1,z*.30f).Normalized(),manualThrottle);
    }
    public override void _PhysicsProcess(double delta)
    {
        if(!ready3)return;
        if(sim.Done)
        {
            if(jolt.CollisionLayer!=0){jolt.Stop();}
            if(batch){AdvanceBench();}return;
        }
        if(paused)return;
        var order=Order();
        if(useJolt&&sim.Contact)
        {
            if(!jolt.Running){jolt.Start(sim,Compliant);}
            jolt.Control=order;jolt.UpdateProxies();
        }
        else
        {
            if(jolt.Running||(!sim.Contact&&jolt.CollisionLayer!=0)){jolt.Stop();}
            sim.Step(order,useJolt);
            if(useJolt&&sim.Contact&&!sim.Done){jolt.Start(sim,Compliant);jolt.Control=order;}
        }
        // Batch suppresses frame updates; the actual scene and all collision shapes are instantiated.
        if(!batch&&++paintCounter%4==0)Paint();
    }
    public override void _Process(double delta)
    {
        if(!ready3||batch)return;
        PaintScene();
        if(sim.Done)Paint();
    }
    private void AdvanceBench()
    {
        int reports=jolt.TotalReports;
        if(useJolt&&(jolt.NativeSteps==0||!Compliant&&reports==0)){GD.PushError("Jolt case reached result without native integration");GetTree().Quit(1);return;}
        string solver=solverMode==0?"browser":Compliant?"jolt-suspension":"jolt-rigid";
        GD.Print("G3_RESULT "+JsonSerializer.Serialize(new{result=sim.Report(solver),nativeContactReports=useJolt?reports:0,nativeSteps=useJolt?jolt.NativeSteps:0}));
        results.Add((solver,sim.Setup.Id,sim.Grade));batchNumber++;
        // Four browser references then manual auto; repeat exactly with Jolt.
        if(batchNumber==15)
        {
            if(results.Any(x=>x.grade=="range")||results.Count(x=>x.id=="manual"&&x.grade=="soft"&&x.solver!="jolt-rigid")!=2){GD.PushError("G3 range or auto regression");GetTree().Quit(1);return;}
            GD.Print("G3_BENCH PASS 15 runs; native Jolt integration and rigid contacts verified");GetTree().Quit();return;
        }
        solverMode=batchNumber/5;int n=batchNumber%5;which=n==4?0:n+1;ResetFlight(false);
    }
    private void PaintScene()
    {
        craft.Transform=new Transform3D(sim.B,sim.Origin);flame.Visible=sim.Throttle>0&&!sim.Done;flame.Scale=new Vector3(.6f+.4f*sim.Throttle,.2f+sim.Throttle,.6f+.4f*sim.Throttle);
        float f=sim.Fold*50;int low=Math.Min(49,(int)f),bits=0;float mix=f-low;for(int i=0;i<4;i++)if(sim.Broken[i])bits|=1<<i;
        if(Math.Abs(sim.Fold-lastVisualFold)>.0005f||bits!=lastDamage)
        {
            foreach(var p in pieces)
            {
                string name=p.mesh.Name.ToString();int pos=name.LastIndexOf('_'),piece=int.Parse(name[(pos+1)..]);string key=name[..pos];var t=Matrix(p.matrices[0]);
                if(moving.TryGetValue(key,out var m)){var a=m[low];var b=m[low+1];var ta=Matrix(a[piece<a.GetArrayLength()?piece:0]);var tb=Matrix(b[piece<b.GetArrayLength()?piece:0]);t=new Transform3D(ta.Basis.Orthonormalized().Slerp(tb.Basis.Orthonormalized(),mix),ta.Origin.Lerp(tb.Origin,mix));}
                if(key.StartsWith("leg_std_s1_")&&int.TryParse(key[^1..],out int leg)&&sim.Broken[leg]&&(piece==2||piece==3))t.Origin+=Vector3.Up*.8f;
                p.mesh.Transform=t;
            }
            lastVisualFold=sim.Fold;lastDamage=bits;
        }
        overlay.Visible=showOverlay;for(int i=0;i<17;i++){markers[i].Position=sim.Point(i);markers[i].MaterialOverride=i<4&&sim.Broken[i]?failed:sim.Touched[i]?active:neutral;markers[i].Visible=i<4||i==16||sim.Touched[i];}
        center.Position=sim.C;firstPoint.Visible=sim.First>=0;firstPoint.Position=sim.FirstPosition;
        Vector3 focus=sim.Origin+Vector3.Up*2.2f;
        if(cameraView==0){cam.Position=focus+new Vector3(11,8.7f,14);cam.LookAt(focus+new Vector3(3,0,0));}
        else if(cameraView==1){var p=sim.First>=0?sim.FirstPosition:sim.Origin+new Vector3(0,-Math.Max(0,sim.Altitude),3);cam.Position=p+new Vector3(6,2.1f,7);cam.LookAt(p+new Vector3(-.2f,1.2f,0));}
        else {cam.Position=new Vector3(75,Math.Max(38,sim.Origin.Y+30),85);cam.LookAt(new Vector3(0,sim.Origin.Y*.33f,0));}
    }
    private void Paint()
    {
        if(sim is null)return;PaintScene();
        modeButton.Text=solverMode==0?"Browser springs":Compliant?"Jolt suspension":"Jolt rigid";
        assistButton.Text=assist?(which==0?"Assist: on":"Script: on"):"Manual";
        pauseButton.Text=sim.Done?"Fly again":paused?"Start / resume":"Pause";
        bool locked=d.FoldIndex(sim.Fold)<=1;
        gearButton.Text=sim.Contact?"Gear: fixed":sim.TargetFold<.5f?"Retract [G]":"Deploy [G]";
        gearButton.Disabled=sim.Contact||sim.Done;
        string leg=locked?"LOCKED":sim.Contact?"UNLOCKED • fixed":Math.Abs(sim.Fold-sim.TargetFold)<.001?"STOWED":"MOVING";
        status.Text=sim.Done?sim.Grade.ToUpper()+" — "+sim.Reason:paused?"READY / PAUSED":sim.Contact?"TOUCHDOWN — "+(solverMode==0?"browser springs":Compliant?"Jolt suspension":"Jolt rigid"):"POWERED DESCENT";
        status.AddThemeColorOverride("font_color",sim.Done&&sim.Grade!="soft"?Amber:Cyan);
        telemetry.Text=$"Height      {sim.Altitude,7:F2} m\nVertical    {sim.V.Y,7:F2} m/s\nHorizontal {sim.Side,7:F2} m/s\nTilt            {sim.Tilt,7:F1}°\nFuel           {sim.Fuel,7:F1} kg\nThrust        {sim.Throttle*100,6:F1}%\nGear          {(1-sim.Fold)*100,6:F1}%  {leg}";
        string name(int i)=>i<4&&i>=0?"Foot "+(i+1):i==16?"Bell":i<0?"—":"Hull";
        events.Text=$"First contact: {name(sim.FirstIndex)} {(sim.First<0?"":sim.First.ToString("F3")+" s")}\nLast contact: {name(sim.LastIndex)} {(sim.Last<0?"":sim.Last.ToString("F3")+" s")}\nBroken legs: {string.Join(", ",sim.EverBroken.Select((b,i)=>(b,i)).Where(x=>x.b).Select(x=>(x.i+1).ToString()).DefaultIfEmpty("none"))}\nLift-offs: {sim.Liftoffs}   Slide: {sim.Slide:F2} m";
        if(which>0){var c=FlightData.J(d.Meta,"cases")[which-1];var o=FlightData.J(c,"outcome");compare.Text=$"HTML REFERENCE  •  {FlightData.J(o,"grade").GetString()!.ToUpper()}\nTilt {FlightData.N(o,"tilt"):F1}°   Slide {FlightData.N(o,"slid"):F1} m\nFirst {FlightData.N(FlightData.J(c,"first"),"t"):F3} s";}
        else compare.Text="LANDING TARGET\nAim for the center ring. Deploy early. Keep sideways speed low and cut thrust after contact.";
        clock.Text=$"{sim.Time,6:F2} s  |  {sim.Throttle*100,5:F1}%";
        changing=true;throttleBar.Value=assist?sim.Throttle:manualThrottle;changing=false;
    }
}
