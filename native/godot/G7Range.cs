using Godot;
using System;
using System.Globalization;
using System.Linq;

// Independent lab; only the legacy orbital launch scene can run career jobs.
public partial class G7Range : Node3D
{
    static readonly Color Ink=new("edf4f7"),Cyan=new("74e3d8"),Muted=new("a9bcc8"),Gold=new("ffcc80");
    G7FlightModel sim=null!;
    Node3D craft=null!,ground=null!,datum=null!;
    MeshInstance3D[] exhaust=Array.Empty<MeshInstance3D>();
    Camera3D camera=null!;
    WorldEnvironment world=null!;
    OptionButton hull=null!,weather=null!,fault=null!,warp=null!;
    Button ignite=null!,pause=null!,mode=null!;
    Label clock=null!,status=null!,flight=null!,eng=null!,orders=null!;
    ProgressBar fuel=null!;
    bool ready,paused;
    int view;
    double accumulator,factor=1,uiTime;
    static Vector3 V(D3 x)=>new((float)x.X,(float)x.Y,(float)x.Z);
    static Quaternion Q(G7Q x)=>new((float)x.X,(float)x.Y,(float)x.Z,(float)x.W);
    public override void _Ready(){
        CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
        try{
            if(OS.GetCmdlineUserArgs().Contains("--g7-check")){G7Checks.Run();GetTree().Quit();return;}
            BuildWorld();BuildUI();Reset();ready=true;
            if(OS.GetCmdlineUserArgs().Contains("--g7-ui-check")){
                VehiclePackage.Check(craft.GetChildCount()==sim.Vehicle.Parts.Length+sim.Assembly.Nozzles.Length&&hull.ItemCount==2&&weather.ItemCount==3&&fault.ItemCount==2,"G7 meshes/controls");
                weather.Select(1);fault.Select(1);Reset();sim.ToggleEngine();while(!sim.Ended)sim.Step(G7FlightModel.StepSize);Paint();UpdateData();
                VehiclePackage.Check(sim.Failed==0&&sim.Ended&&ignite.Disabled&&flight.Text.Contains("Crossrange"),"G7 UI physical fault and terminal state");
                GD.Print("G7_UI PASS assembly, wind, engine-out, controls, terminal telemetry");GetTree().Quit();
            }
        }catch(Exception ex){GD.PushError(ex.ToString());GetTree().Quit(1);}
    }
    static StandardMaterial3D Mat(Color c,bool glow=false)=>new(){AlbedoColor=c,Roughness=.85f,ShadingMode=glow?BaseMaterial3D.ShadingModeEnum.Unshaded:BaseMaterial3D.ShadingModeEnum.PerPixel,EmissionEnabled=glow,Emission=c};
    void BuildWorld(){
        world=new WorldEnvironment{Environment=new Godot.Environment{BackgroundMode=Godot.Environment.BGMode.Color,BackgroundColor=new("547d9e"),AmbientLightSource=Godot.Environment.AmbientSource.Color,AmbientLightColor=new("d4e5ef"),AmbientLightEnergy=.75f}};AddChild(world);
        var sun=new DirectionalLight3D{RotationDegrees=new(-38,-35,0),LightEnergy=1.6f,ShadowEnabled=true};AddChild(sun);
        ground=new Node3D();AddChild(ground);
        ground.AddChild(new MeshInstance3D{Mesh=new PlaneMesh{Size=new(16000,16000)},MaterialOverride=Mat(new("536b60"))});
        ground.AddChild(new MeshInstance3D{Mesh=new CylinderMesh{TopRadius=13,BottomRadius=13,Height=.35f,RadialSegments=48},Position=new(0,.175f,0),MaterialOverride=Mat(new("65747b"))});
        datum=new Node3D();AddChild(datum);
        camera=new Camera3D{Current=true,Fov=45,Near=.2f,Far=100000};AddChild(camera);
    }
    PanelContainer Panel(){var p=new PanelContainer();var st=new StyleBoxFlat{BgColor=new(.025f,.047f,.067f,.95f),BorderColor=new("486071"),ContentMarginLeft=12,ContentMarginRight=12,ContentMarginTop=8,ContentMarginBottom=8,CornerRadiusTopLeft=7,CornerRadiusTopRight=7,CornerRadiusBottomLeft=7,CornerRadiusBottomRight=7};st.SetBorderWidthAll(1);p.AddThemeStyleboxOverride("panel",st);return p;}
    Label L(string txt,int size,Color col,bool wrap=false){var l=new Label{Text=txt,AutowrapMode=wrap?TextServer.AutowrapMode.WordSmart:TextServer.AutowrapMode.Off};l.AddThemeFontSizeOverride("font_size",size);l.AddThemeColorOverride("font_color",col);return l;}
    Button B(string label,Action action){var b=new Button{Text=label,FocusMode=Control.FocusModeEnum.None,CustomMinimumSize=new(80,34)};b.Pressed+=action;return b;}
    OptionButton O(params string[] opts){var o=new OptionButton{FocusMode=Control.FocusModeEnum.None};foreach(var s in opts)o.AddItem(s);return o;}
    static Control Spacer()=>new(){SizeFlagsHorizontal=Control.SizeFlags.ExpandFill};
    void BuildUI(){
        var canvas=new CanvasLayer();AddChild(canvas);var root=new Control{MouseFilter=Control.MouseFilterEnum.Ignore};canvas.AddChild(root);root.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.FullRect);
        var top=Panel();root.AddChild(top);top.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopWide);top.OffsetLeft=12;top.OffsetRight=-12;top.OffsetTop=8;
        var tc=new VBoxContainer();top.AddChild(tc);var title=new HBoxContainer();tc.AddChild(title);
        title.AddChild(L("ORBITAL VENTURES  /  3D FLIGHT LAB",22,Ink));title.AddChild(Spacer());title.AddChild(L("G7a · FIRST STAGE · SANDBOX",16,Cyan));title.AddChild(B("G7b staging lab",()=>GetTree().ChangeSceneToFile("res://G7StagingRange.tscn")));title.AddChild(B("Return to career launch",()=>GetTree().ChangeSceneToFile("res://OrbitLaunch.tscn")));
        var row=new HBoxContainer();tc.AddChild(row);
        hull=O("First satellite","Asymmetric test");weather=O("Calm","Frozen career wind","25 m/s crosswind");fault=O("All engines","Engine 1 out at 20 s");
        foreach(var o in new[]{hull,weather,fault}){row.AddChild(o);o.ItemSelected+=_=>Reset();}
        row.AddChild(B("Reset [R]",Reset));row.AddChild(Spacer());row.AddChild(B("Camera [C]",()=>{view=(view+1)%3;Paint();}));
        var left=Panel();root.AddChild(left);left.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopLeft);left.OffsetLeft=12;left.OffsetTop=112;left.CustomMinimumSize=new(284,0);
        var lc=new VBoxContainer();left.AddChild(lc);clock=L("T+00:00",25,Cyan);lc.AddChild(clock);status=L("",16,Gold,true);status.CustomMinimumSize=new(260,0);lc.AddChild(status);
        flight=L("",17,Ink);lc.AddChild(flight);lc.AddChild(L("FIRST-STAGE PROPELLANT",12,Muted));fuel=new ProgressBar{MinValue=0,MaxValue=100,ShowPercentage=true,CustomMinimumSize=new(250,22)};lc.AddChild(fuel);
        var right=Panel();root.AddChild(right);right.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopRight);right.OffsetRight=-12;right.OffsetLeft=-320;right.OffsetTop=112;
        var rc=new VBoxContainer();right.AddChild(rc);rc.AddChild(L("ATTITUDE & LOADS",17,Cyan));eng=L("",15,Ink,true);eng.CustomMinimumSize=new(280,0);rc.AddChild(eng);
        var bottom=Panel();root.AddChild(bottom);bottom.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.BottomWide);bottom.OffsetLeft=12;bottom.OffsetRight=-12;bottom.OffsetTop=-111;bottom.OffsetBottom=-10;
        var bc=new VBoxContainer();bottom.AddChild(bc);var br=new HBoxContainer();bc.AddChild(br);
        ignite=B("Ignite [E]",()=>{sim.ToggleEngine();UpdateData();});br.AddChild(ignite);pause=B("Pause [Space]",()=>{paused=!paused;UpdateData();});br.AddChild(pause);
        mode=B("Programmed [A]",ToggleAssist);br.AddChild(mode);warp=O("1× time","5× time","10× time","20× time");warp.ItemSelected+=i=>factor=new[]{1d,5d,10d,20d}[i];br.AddChild(warp);br.AddChild(Spacer());br.AddChild(L("Fixed 100 Hz physics",14,Cyan));
        orders=L("",15,Cyan);bc.AddChild(orders);bc.AddChild(L("Manual attitude: W/S pitch, D/F cross-track tilt, Q/Z roll  •  C camera  •  R reset",14,Muted));
    }
    void Reset(){
        var p=AscentChecks.Load(hull.Selected);Func<double,(double,double)>? wind=weather.Selected==1?G7Checks.Frozen(hull.Selected).At:weather.Selected==2?_ => (0,25):null;
        sim=new G7FlightModel(p,wind){FailAt=fault.Selected==1?20:double.PositiveInfinity};
        if(craft!=null){datum.RemoveChild(craft);craft.QueueFree();}
        craft=new Node3D();datum.AddChild(craft);
        foreach(var part in p.Parts)craft.AddChild(new MeshInstance3D{Mesh=part.Mesh,Position=part.Anchor});
        exhaust=p.Stages[0].Nozzles.Select(n=>{var m=new MeshInstance3D{Mesh=new CylinderMesh{TopRadius=n.Radius*.9f,BottomRadius=.02f,Height=4.4f,RadialSegments=16},MaterialOverride=Mat(new("ffa647"),true),Position=n.At,Visible=false};craft.AddChild(m);return m;}).ToArray();
        accumulator=0;paused=false;uiTime=0;Paint();UpdateData();
    }
    void ToggleAssist(){sim.Auto=!sim.Auto;sim.PitchCommand=Math.Clamp(sim.T.Pitch,-75,75)*G7FlightModel.Deg;sim.YawCommand=Math.Clamp(sim.T.Yaw,-75,75)*G7FlightModel.Deg;sim.RollCommand=sim.T.Roll*G7FlightModel.Deg;UpdateData();}
    public override void _Process(double delta){
        if(!ready||paused||sim.Ended)return;
        if(!sim.Auto){
            double key(Key a,Key b)=>(Input.IsPhysicalKeyPressed(a)?1:0)-(Input.IsPhysicalKeyPressed(b)?1:0);
            double k=12*G7FlightModel.Deg*Math.Min(delta,.1);
            sim.PitchCommand=Math.Clamp(sim.PitchCommand+k*key(Key.W,Key.S),-75*G7FlightModel.Deg,75*G7FlightModel.Deg);
            sim.YawCommand=Math.Clamp(sim.YawCommand+k*key(Key.D,Key.F),-75*G7FlightModel.Deg,75*G7FlightModel.Deg);
            sim.RollCommand=Math.IEEERemainder(sim.RollCommand+k*key(Key.Q,Key.Z),2*Math.PI);
        }
        accumulator+=Math.Min(delta,.1)*factor;
        int steps=0;while(accumulator>=G7FlightModel.StepSize&&steps++<220&&!sim.Ended){sim.Step(G7FlightModel.StepSize);accumulator-=G7FlightModel.StepSize;}
        Paint();uiTime+=delta;if(uiTime>.1||sim.Ended){UpdateData();uiTime=0;}
    }
    void Paint(){
        var s=sim.State;var t=sim.T;var frame=sim.Frame(s.P);
        // Rendering relative to instantaneous COM: no single-precision Earth-centred positions.
        // A world camera looking along east/south axes exposes pitch and cross-track tilt.
        datum.Quaternion=Q(s.Q);craft.Position=-V(t.Com);
        for(int i=0;i<exhaust.Length;i++){
            var e=exhaust[i];var f=sim.Deflections[i];e.Visible=sim.EngineOn&&sim.Lifted&&f.Len>.5;
            if(e.Visible){var u=V(f);e.Position=sim.Vehicle.Stages[0].Nozzles[i].At-u*2.2f;e.Quaternion=new Quaternion(Vector3.Up,u);}
        }
        ground.Visible=t.Alt<7000;ground.Position=-V(frame.up)*(float)t.Alt-new Vector3((float)t.East,0,(float)t.South);
        var sky=new Color("547d9e").Lerp(new("080e1b"),(float)Math.Clamp(t.Alt/65000,0,1));world.Environment.BackgroundColor=sky;
        Vector3 cam=view switch{0=>new(42,13,42),1=>new(0,9,65),_=>new(65,9,0)};
        camera.Position=cam;camera.LookAt(Vector3.Zero,Vector3.Up);
    }
    void UpdateData(){
        var t=sim.T;clock.Text=$"T+{Math.Floor(sim.Time/60):00}:{sim.Time%60:00.0}";status.Text=sim.Status+(sim.Failed>=0?"\nEngine 1 failed at T+20 s":"");
        flight.Text=$"Altitude        {t.Alt/1000,7:0.000} km\nGround speed    {t.Speed,7:0.0} m/s\nVertical        {t.Vertical,7:0.0} m/s\nDownrange       {t.East/1000,7:0.000} km\nCrossrange      {t.South/1000,7:0.000} km\nMach            {t.Mach,7:0.00}\nDynamic Q       {t.Q/1000,7:0.00} kPa\nPeak Q          {sim.MaxQ/1000,7:0.00} kPa\nAcceleration    {t.G,7:0.00} g";
        var w=sim.State.W/G7FlightModel.Deg;
        eng.Text=$"Pitch (east)      {t.Pitch,6:0.0}°\nTilt (south)      {t.Yaw,6:0.0}°\nRoll              {t.Roll,6:0.0}°\nRates X/Y/Z       {w.X:0.0} / {w.Y:0.0} / {w.Z:0.0} °/s\nIncidence         {t.AoA:0.00}°\nGimbal max        {t.Gimbal:0.00}°\nWind east / south {t.Along:0.0} / {t.Across:0.0} m/s\nThrust            {t.Thrust/1000:0.0} kN\nEngines live      {t.Engines}/{sim.Assembly.Nozzles.Length}\nMass              {t.Mass/1000:0.000} t\nCOM X/Y/Z         {t.Com.X:0.00} / {t.Com.Y:0.00} / {t.Com.Z:0.00} m\nTorque X/Y/Z      {t.Torque.X/1000:0.0} / {t.Torque.Y/1000:0.0} / {t.Torque.Z/1000:0.0} kNm";
        fuel.Value=sim.State.Fuel/sim.Vehicle.Stages[0].Prop*100;ignite.Text=sim.EngineOn?"Cutoff [E]":"Ignite [E]";ignite.Disabled=sim.Ended;pause.Text=paused?"Resume [Space]":"Pause [Space]";mode.Text=sim.Auto?"Programmed [A]":"Manual [A]";
        orders.Text=sim.Auto?"Programmed ascent · gravity turn with 3-axis attitude control":$"Commands · pitch {sim.PitchCommand/G7FlightModel.Deg:0.0}°   tilt {sim.YawCommand/G7FlightModel.Deg:0.0}°   roll {sim.RollCommand/G7FlightModel.Deg:0.0}°";
    }
    public override void _UnhandledKeyInput(InputEvent e){
        if(!ready||e is not InputEventKey{Pressed:true,Echo:false} k)return;
        switch(k.Keycode){case Key.E:sim.ToggleEngine();break;case Key.R:Reset();break;case Key.Space:paused=!paused;break;case Key.A:ToggleAssist();break;case Key.C:view=(view+1)%3;Paint();break;}
        UpdateData();
    }
}
