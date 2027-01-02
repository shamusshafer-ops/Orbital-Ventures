using Godot;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

// Visual scene stays at a local origin; authoritative state is AscentModel, not Node3D transforms.
public partial class AscentRange : Node3D
{
    [Export] public bool OrbitalTarget { get; set; }
    static readonly Color Ink=new("edf4f7"),Muted=new("a9bcc8"),Cyan=new("74e3d8"),Gold=new("ffcc80");
    AscentModel sim=null!;
    VehiclePackage vehicle=null!;
    double[] wind=null!;
    Node3D craft=null!,ground=null!,pad=null!;
    Node3D[] stages=Array.Empty<Node3D>();
    readonly Dictionary<string,Node3D> partNodes=new(),debrisNodes=new();
    readonly List<Node3D>[] plumes={new(),new()};
    WorldEnvironment world=null!;
    Camera3D camera=null!;
    Label status=null!,telemetry=null!,engineering=null!,events=null!,controls=null!,clock=null!,flightMode=null!;
    Button engine=null!,pause=null!,stage=null!,fairing=null!,assist=null!;
    OptionButton select=null!,weather=null!,speed=null!;
    HSlider throttle=null!;
    ProgressBar fuel=null!,qbar=null!;
    CareerBridge? career;
    Button careerButton=null!,careerExit=null!;
    string careerPath="";
    bool paused=false,ready=false,changing=false;
    int selected=0,view=0;
    double factor=1,accumulator,uiElapsed;
    float yaw=.6f,zoom=1;
    internal const double Step=.02;
    public override void _Ready(){
        CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
        var args=OS.GetCmdlineUserArgs();
        if(args.Contains("--i2")||args.Contains("--i2-check")||args.Contains("--i2-ui-check")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://I2Range.tscn");return;}
        if(args.Contains("--i1")||args.Contains("--i1-check")||args.Contains("--i1-ui-check")||args.Contains("--i1b-check")||args.Contains("--i1b-ui-check")||args.Contains("--i1b-legacy-check")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://IntegrationRange.tscn");return;}
        if(args.Contains("--g7d-check")||args.Contains("--g7e-check")||args.Contains("--g7f-check")||args.Contains("--g7g-check")||args.Contains("--g7h-check")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://G7ManeuverRange.tscn");return;}
        if(args.Contains("--g7c")||args.Contains("--g7d-ui-check")||args.Contains("--g7e-ui-check")||args.Contains("--g7f-ui-check")||args.Contains("--g7g-ui-check")||args.Contains("--g7h-ui-check")||args.Contains("--g7c-ui-check")||args.Contains("--g7c-check")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://G7OrbitRange.tscn");return;}
        if(args.Contains("--g7b")||args.Contains("--g7b-ui-check")||args.Contains("--g7b-check")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://G7StagingRange.tscn");return;}
        if(args.Contains("--g7")||args.Contains("--g7-ui-check")||args.Contains("--g7-check")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://G7Range.tscn");return;}
        if(args.Contains("--g5b")||args.Contains("--g5b-ui-check")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://RendezvousRange.tscn");return;}
        if(args.Contains("--g5-orbit")||args.Contains("--g5-ui-check")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://OrbitalRange.tscn");return;}
        if(OrbitalTarget&&(args.Contains("--g4b")||args.Contains("--g4b-ui-check"))){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://AscentRange.tscn");return;}
        if(args.Contains("--g01")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://Range.tscn");return;}
        if(args.Contains("--g2")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://Replay.tscn");return;}
        if(args.Contains("--g3")||args.Contains("--benchmark")||args.Contains("--smoke-test")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://Flight.tscn");return;}
        if(args.Contains("--g4a")||args.Contains("--g4a-check")||args.Contains("--g4a-check-package")){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://VehicleInspector.tscn");return;}
        try{
            if(args.Contains("--g6-run-job")){CareerBridge.Run(args);GetTree().Quit();return;}
            if(args.Contains("--g5b-check")){RendezvousChecks.Run();GetTree().Quit();return;}
            if(args.Contains("--g5-check")){OrbitChecks.Run();GetTree().Quit();return;}
            if(args.Contains("--g4b-check")){AscentChecks.Run();GetTree().Quit();return;}
            wind=AscentChecks.Wind(AscentChecks.ReferenceData());BuildWorld();BuildUI();Reset(true);ready=true;
            if(args.Contains("--g6-ui-check")){
                int j=Array.IndexOf(args,"--g6-ui-check");careerPath=args[j+1];LoadCareer(args[j+2]);VehiclePackage.Check(career!=null&&selected==career.VehicleIndex&&select.Disabled&&weather.Disabled&&stage.Disabled&&assist.Disabled&&!throttle.Editable&&GetTree().GetNodesInGroup("career-block").OfType<Button>().All(b=>b.Disabled),"G6 loaded controls");
                sim.ToggleEngine();while(!career!.Complete)career.Tick(sim);Paint();UpdateData();VehiclePackage.Check(!careerButton.Disabled&&!careerExit.Disabled&&engine.Disabled,"G6 terminal export controls");career.Export(sim,args[j+3]);GD.Print("G6_UI PASS locked program, real assembly, terminal export");GetTree().Quit();return;
            }
            if(args.Contains("--g4b-ui-check")){CheckScene();GetTree().Quit();}
            if(args.Contains("--g5-launch-ui-check")||args.Contains("--g5b-handoff-check")){CheckOrbitScene();}
        }catch(Exception ex){GD.PushError(ex.ToString());GetTree().Quit(1);}
    }
    StandardMaterial3D Mat(Color c,bool glow=false)=>new(){AlbedoColor=c,Roughness=.9f,ShadingMode=glow?BaseMaterial3D.ShadingModeEnum.Unshaded:BaseMaterial3D.ShadingModeEnum.PerPixel,EmissionEnabled=glow,Emission=c,EmissionEnergyMultiplier=glow?1.1f:0};
    void BuildWorld(){
        world=new WorldEnvironment{Environment=new Godot.Environment{BackgroundMode=Godot.Environment.BGMode.Color,BackgroundColor=new("547d9e"),AmbientLightSource=Godot.Environment.AmbientSource.Color,AmbientLightColor=new("c1d3eb"),AmbientLightEnergy=.67f}};AddChild(world);
        AddChild(new DirectionalLight3D{LightEnergy=2,LightColor=new("fff4db"),RotationDegrees=new(-44,-36,0),ShadowEnabled=true,DirectionalShadowMaxDistance=130});
        camera=new Camera3D{Current=true,Fov=43,Near=.10f,Far=10000};AddChild(camera);
        ground=new Node3D();AddChild(ground);ground.AddChild(new MeshInstance3D{Mesh=new PlaneMesh{Size=new(18000,18000)},MaterialOverride=Mat(new("5d6d54"))});
        // Launch installation is a local visual pad, not a reproduction of an existing launch site.
        pad=new Node3D();AddChild(pad);pad.AddChild(new MeshInstance3D{Mesh=new CylinderMesh{TopRadius=8,BottomRadius=9,Height=.35f,RadialSegments=48},Position=new(0,-.18f,0),MaterialOverride=Mat(new("45535a"))});
        pad.AddChild(new MeshInstance3D{Mesh=new BoxMesh{Size=new(6,.08f,52)},Position=new(0,-.10f,22),MaterialOverride=Mat(new("778487"))});
        var towers=new[] {new Vector3(-9,8,0),new Vector3(9,8,0)};
        foreach(var pos in towers)pad.AddChild(new MeshInstance3D{Mesh=new BoxMesh{Size=new(.4f,16,.4f)},Position=pos,MaterialOverride=Mat(new("939ba1"))});
        craft=new Node3D();AddChild(craft);
    }
    void Reset(bool reload){
        if(reload)vehicle=AscentChecks.Load(selected);
        foreach(var n in craft.GetChildren()){craft.RemoveChild(n);n.QueueFree();}
        foreach(var n in debrisNodes.Values){RemoveChild(n);n.QueueFree();}debrisNodes.Clear();partNodes.Clear();foreach(var list in plumes)list.Clear();
        sim=new AscentModel(vehicle,wind,windy:weather.Selected==1,careerWeather:career?.Weather);
        if(OrbitalTarget)sim.OrbitalPilot=OrbitChecks.Pilot(selected);
        stages=vehicle.Stages.Select(s=>{var n=new Node3D{Name="Stage"+s.Index,Position=new(0,s.Base,0)};craft.AddChild(n);return n;}).ToArray();
        foreach(var p in vehicle.Parts){
            var n=new Node3D{Position=p.Anchor-Vector3.Up*vehicle.Stages[p.Stage].Base};stages[p.Stage].AddChild(n);n.AddChild(new MeshInstance3D{Mesh=p.Mesh});partNodes.Add(p.Id,n);
        }
        foreach(var s in vehicle.Stages)foreach(var nozzle in s.Nozzles){
            var root=new Node3D{Position=nozzle.At-Vector3.Up*s.Base};stages[s.Index].AddChild(root);plumes[s.Index].Add(root);
            root.AddChild(new MeshInstance3D{Mesh=new CylinderMesh{TopRadius=nozzle.Radius*.92f,BottomRadius=.015f,Height=4.4f,RadialSegments=16},Position=new(0,-2.2f,0),MaterialOverride=Mat(new("ff9d38"),true),CastShadow=GeometryInstance3D.ShadowCastingSetting.Off});
            root.AddChild(new MeshInstance3D{Mesh=new CylinderMesh{TopRadius=nozzle.Radius*.54f,BottomRadius=.015f,Height=2.3f,RadialSegments=16},Position=new(0,-1.15f,0),MaterialOverride=Mat(new("fff6cc"),true),CastShadow=GeometryInstance3D.ShadowCastingSetting.Off});
        }
        accumulator=0;paused=false;uiElapsed=0;view=0;changing=true;throttle.Value=100;changing=false;Paint();UpdateData();
    }
    PanelContainer Panel(){
        var st=new StyleBoxFlat{BgColor=new Color(.025f,.047f,.067f,.95f),BorderColor=new("486071"),CornerRadiusTopLeft=7,CornerRadiusTopRight=7,CornerRadiusBottomLeft=7,CornerRadiusBottomRight=7,ContentMarginLeft=12,ContentMarginRight=12,ContentMarginTop=8,ContentMarginBottom=8};st.SetBorderWidthAll(1);var p=new PanelContainer();p.AddThemeStyleboxOverride("panel",st);return p;
    }
    Label Label(string txt,int size,Color color,bool wrap=false){
        var l=new Label{Text=txt,AutowrapMode=wrap?TextServer.AutowrapMode.WordSmart:TextServer.AutowrapMode.Off};l.AddThemeFontSizeOverride("font_size",size);l.AddThemeColorOverride("font_color",color);return l;
    }
    Button Btn(string txt,Action cb){var b=new Button{Text=txt,FocusMode=Control.FocusModeEnum.None,CustomMinimumSize=new(76,34)};b.Pressed+=cb;return b;}
    static Control Spacer()=>new(){SizeFlagsHorizontal=Control.SizeFlags.ExpandFill};
    static OptionButton Opt(params string[] values){var b=new OptionButton{FocusMode=Control.FocusModeEnum.None,CustomMinimumSize=new(125,34)};foreach(var v in values)b.AddItem(v);return b;}
    void BuildUI(){
        var canvas=new CanvasLayer();AddChild(canvas);var root=new Control{MouseFilter=Control.MouseFilterEnum.Ignore};canvas.AddChild(root);root.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.FullRect);
        var top=Panel();root.AddChild(top);top.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopWide);top.OffsetLeft=12;top.OffsetRight=-12;top.OffsetTop=10;
        var tc=new VBoxContainer();top.AddChild(tc);var title=new HBoxContainer();tc.AddChild(title);
        title.AddChild(Label(OrbitalTarget?"ORBITAL VENTURES  /  ORBITAL LAUNCH":"ORBITAL VENTURES  /  ASCENT RANGE",22,Ink));title.AddChild(Spacer());title.AddChild(Label(OrbitalTarget?"G5 · 200 KM TARGET":"G4b · PLANAR FLIGHT STUDY",16,Cyan));if(OrbitalTarget){careerButton=Btn("Career job",CareerDialog);title.AddChild(careerButton);var g7=Btn("3D flight lab",()=>GetTree().ChangeSceneToFile("res://G7OrbitRange.tscn"));g7.AddToGroup("career-block");title.AddChild(g7);var integration=Btn("Integration",()=>GetTree().ChangeSceneToFile("res://IntegrationRange.tscn"));integration.AddToGroup("career-block");title.AddChild(integration);careerExit=Btn("Next job",NextCareer);careerExit.Visible=false;title.AddChild(careerExit);}
        var tr=new HBoxContainer();tc.AddChild(tr);
        select=Opt("First satellite","Asymmetric test");select.ItemSelected+=i=>{selected=(int)i;Reset(true);};tr.AddChild(select);
        weather=Opt("Calm","Wind along track");weather.ItemSelected+=i=>Reset(false);tr.AddChild(weather);
        tr.AddChild(Btn("Reset [R]",()=>{if(career==null)Reset(false);}));tr.AddChild(Spacer());tr.AddChild(Btn(OrbitalTarget?"G4b ascent":"G5 orbital launch",()=>GetTree().ChangeSceneToFile(OrbitalTarget?"res://AscentRange.tscn":"res://OrbitLaunch.tscn")));if(OrbitalTarget)tr.AddChild(Btn("Rendezvous lab",()=>{RendezvousRange.Source=null;GetTree().ChangeSceneToFile("res://RendezvousRange.tscn");}));if(OrbitalTarget)tr.AddChild(Btn("Practice orbit",()=>{OrbitSession.Pending=null;GetTree().ChangeSceneToFile("res://OrbitalRange.tscn");}));tr.AddChild(Btn("Camera [C]",()=>{view=(view+1)%2;Paint();}));tr.AddChild(Btn("Rocket lab",()=>GetTree().ChangeSceneToFile("res://VehicleInspector.tscn")));tr.AddChild(Btn("Lunar flight",()=>GetTree().ChangeSceneToFile("res://Flight.tscn")));
        foreach(var x in tr.GetChildren())if(x is Button b&&!b.Text.StartsWith("Camera"))b.AddToGroup("career-block");
        var left=Panel();root.AddChild(left);left.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopLeft);left.OffsetLeft=12;left.OffsetTop=110;left.CustomMinimumSize=new(288,0);
        var lc=new VBoxContainer();left.AddChild(lc);clock=Label("T+00:00",25,Cyan);lc.AddChild(clock);status=Label("",16,Gold,true);status.CustomMinimumSize=new(260,0);lc.AddChild(status);
        telemetry=Label("",17,Ink);lc.AddChild(telemetry);lc.AddChild(Label("PROPELLANT · ACTIVE STAGE",12,Muted));
        fuel=new ProgressBar{MinValue=0,MaxValue=100,Value=100,ShowPercentage=true,CustomMinimumSize=new(240,22)};lc.AddChild(fuel);
        lc.AddChild(Label("DYNAMIC PRESSURE · 0–100 kPa",12,Muted));qbar=new ProgressBar{MinValue=0,MaxValue=100,ShowPercentage=false,CustomMinimumSize=new(240,12)};lc.AddChild(qbar);
        var right=Panel();root.AddChild(right);right.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopRight);right.OffsetRight=-12;right.OffsetLeft=-328;right.OffsetTop=110;
        var rc=new VBoxContainer();right.AddChild(rc);rc.AddChild(Label("FLIGHT ENGINEERING",17,Cyan));engineering=Label("",15,Ink,true);engineering.CustomMinimumSize=new(286,0);rc.AddChild(engineering);rc.AddChild(Label("EVENT LOG",15,Cyan));events=Label("",14,Muted,true);events.CustomMinimumSize=new(286,106);rc.AddChild(events);
        var bottom=Panel();root.AddChild(bottom);bottom.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.BottomWide);bottom.OffsetLeft=12;bottom.OffsetRight=-12;bottom.OffsetBottom=-12;bottom.OffsetTop=-118;
        var bc=new VBoxContainer();bottom.AddChild(bc);var br=new HBoxContainer();bc.AddChild(br);
        engine=Btn("Ignite [E]",()=>{if(career==null||sim.Time==0&&!career.Complete)sim.ToggleEngine();UpdateData();});br.AddChild(engine);
        pause=Btn("Pause [Space]",()=>{paused=!paused;UpdateData();});br.AddChild(pause);
        assist=Btn("Program",ToggleAssist);br.AddChild(assist);
        stage=Btn("Stage [S]",()=>{sim.Separate();Paint();UpdateData();});br.AddChild(stage);
        fairing=Btn("Fairing [F]",()=>{sim.Jettison();Paint();UpdateData();});br.AddChild(fairing);
        speed=Opt("1× time","5× time","10× time","25× time");speed.ItemSelected+=i=>factor=new[]{1d,5d,10d,25d}[i];br.AddChild(speed);
        br.AddChild(Spacer());br.AddChild(Label("Throttle",14,Muted));throttle=new HSlider{MinValue=0,MaxValue=100,Value=100,Step=1,CustomMinimumSize=new(132,32),SizeFlagsHorizontal=Control.SizeFlags.ExpandFill,FocusMode=Control.FocusModeEnum.None};throttle.ValueChanged+=v=>{if(!changing&&sim!=null)sim.Throttle=v/100;};br.AddChild(throttle);
        flightMode=Label("",14,Cyan);bc.AddChild(flightMode);controls=Label("Left/right arrows: command pitch in manual mode   ·   E: engine   ·   S: separate   ·   F: release fairing   ·   Right drag/wheel: camera",14,Muted);bc.AddChild(controls);
    }
    void CareerDialog(){
        if(career!=null){if(!career.Complete)return;var save=new FileDialog{FileMode=FileDialog.FileModeEnum.SaveFile,Access=FileDialog.AccessEnum.Filesystem,Title="Export disposable career result",CurrentFile=career.V4?career.Profile+".ovresult":career.Frozen?career.Scenario+".ovresult":career.V2?career.Hull+"-"+career.Program+".ovresult":"flight.ovresult"};save.Filters=new[]{"*.ovresult ; Career result"};AddChild(save);save.FileSelected+=p=>{try{career.Export(sim,p);careerButton.Text="Export again";}catch(Exception e){var error=new AcceptDialog{Title="Result not saved",DialogText=e.Message};AddChild(error);error.PopupCentered();}};save.PopupCenteredRatio(.65f);return;}
        var dialog=new FileDialog{FileMode=FileDialog.FileModeEnum.OpenFile,Access=FileDialog.AccessEnum.Filesystem,Title="Open disposable career job"};dialog.Filters=new[]{"*.ovjob ; Career job"};AddChild(dialog);dialog.FileSelected+=p=>{careerPath=p;
            // V3 jobs select their immutable program in the browser, not in Godot.
            try{var probe=new CareerBridge(p,"nominal");if(probe.Frozen){LoadCareer("nominal");return;}}catch(Exception){}
            var choices=new ConfirmationDialog{Title="Career job flight program",DialogText="Nominal orbital insertion or intentional upper-stage cutoff?",OkButtonText="Nominal"};choices.AddButton("Upper cutoff",true,"cutoff");AddChild(choices);choices.Confirmed+=()=>LoadCareer("nominal");choices.CustomAction+=a=>{if(a=="cutoff"){choices.Hide();LoadCareer("upper-cutoff");}};choices.PopupCentered();};dialog.PopupCenteredRatio(.65f);
    }
    void LoadCareer(string program){
        try{career=new CareerBridge(careerPath,program);selected=career.VehicleIndex;select.Select(selected);weather.SetItemText(0,career.Frozen?"Frozen "+career.WeatherKind:"Calm");weather.Select(0);Reset(true);select.Disabled=weather.Disabled=true;foreach(var b in GetTree().GetNodesInGroup("career-block"))if(b is Button bn)bn.Disabled=true;careerButton.Text="Career job loaded";careerExit.Visible=true;UpdateData();}catch(Exception e){career=null;var error=new AcceptDialog{Title="Job rejected",DialogText=e.Message};AddChild(error);error.PopupCentered();}
    }
    void NextCareer(){
        if(career==null||!career.Complete)return;
        career=null;weather.SetItemText(0,"Calm");careerExit.Visible=false;careerButton.Disabled=false;careerButton.Text="Career job";
        select.Disabled=weather.Disabled=false;foreach(var b in GetTree().GetNodesInGroup("career-block"))if(b is Button bn)bn.Disabled=false;
        assist.Disabled=false;Reset(true);CareerDialog();
    }
    void ToggleAssist(){if(career!=null)return;sim.Auto=!sim.Auto;sim.AutoStage=sim.Auto;sim.ManualAngle=AscentModel.Wrap(sim.State.Angle-AscentModel.Angle(sim.State.P));UpdateData();}
    public override void _Process(double delta){
        if(!ready)return;
        if(!paused&&!sim.Ended&&!(career?.Complete??false)&&(sim.EngineOn||sim.Lifted)){
            var steer=(Input.IsKeyPressed(Key.Right)?1:0)-(Input.IsKeyPressed(Key.Left)?1:0);
            if(steer!=0&&career==null){if(sim.Auto)ToggleAssist();sim.ManualAngle=Math.Clamp(sim.ManualAngle+steer*12*AscentModel.Deg*delta*factor,-Math.PI/2,Math.PI/2);}
            accumulator+=Math.Min(delta,.1)*factor;int count=0;while(accumulator>=Step&&count++<160&&!sim.Ended&&!(career?.Complete??false)){if(career!=null){career.Tick(sim);accumulator-=Step;if(career.Complete){UpdateData();break;}continue;}sim.Step(Step);accumulator-=Step;
                if(OrbitalTarget&&sim.Auto&&sim.OrbitalPilot is OrbitPilot op){op.AfterStep(sim);if(op.Complete){OrbitSession.Pending=OrbitSession.FromAscent(sim);ready=false;GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://OrbitalRange.tscn");return;}}}
            if(count>=160)accumulator=Math.Min(accumulator,Step);
        }
        Paint();uiElapsed+=delta;if(uiElapsed>.10){uiElapsed=0;UpdateData();}
    }
    Vector3 Local(A2 p){var r=p-sim.State.P;var u=sim.State.P.Unit;return new((float)r.Dot(u.Right),(float)r.Dot(u),0);}
    void Paint(){
        var u=sim.State.P.Unit;var relative=AscentModel.Wrap(sim.State.Angle-AscentModel.Angle(u));
        craft.Position=Local(sim.Datum);craft.Rotation=new(0,0,(float)-relative);
        for(int i=0;i<2;i++){stages[i].Visible=i>=sim.Stage;foreach(var n in plumes[i]){n.Visible=i==sim.Stage&&sim.EngineOn&&!sim.Ended;n.Rotation=new(0,0,(float)-sim.Telemetry.Gimbal);n.Scale=new(1,(float)(.8+.2*Math.Sin(sim.Time*27)),1);}}
        foreach(var p in vehicle.Parts)if(p.Half>=0)partNodes[p.Id].Visible=sim.Hood;
        foreach(var p in sim.Pieces){
            if(!debrisNodes.TryGetValue(p.Kind,out var n)){
                n=new Node3D{Name=p.Kind.Replace(" ","_")};AddChild(n);debrisNodes[p.Kind]=n;
                foreach(var part in vehicle.Parts.Where(b=>p.Kind=="Lower stage"?b.Stage==0:b.Half==(p.Kind.EndsWith("0")?0:1)))
                    n.AddChild(new MeshInstance3D{Mesh=part.Mesh,Position=part.Anchor-new Vector3((float)p.CenterX,(float)p.CenterY,0)});
            }
            n.Position=Local(p.P);n.Rotation=new(0,0,(float)-AscentModel.Wrap(p.Angle-AscentModel.Angle(u)));n.Visible=n.Position.Length()<3500;
        }
        double alt=sim.Telemetry.Alt;ground.Visible=alt<4500;ground.Position=new(0,(float)-alt-.05f,0);
        double range=sim.Telemetry.Downrange;pad.Visible=ground.Visible&&Math.Abs(range)<4500;pad.Position=new((float)-range,(float)-alt,0);
        float sky=(float)Math.Clamp(alt/65000,0,1);world.Environment.BackgroundColor=new Color("547d9e").Lerp(new Color("08101c"),sky);
        var focus=Vector3.Zero;float dist=view==0?52:24;dist*=zoom;camSet(focus,dist,relative);
    }
    void camSet(Vector3 focus,float dist,double relative){
        if(view==1)focus=craft.Position+new Vector3((float)Math.Sin(relative),(float)Math.Cos(relative),0)*vehicle.Stages[sim.Stage].Base;
        camera.Position=focus+new Vector3(Mathf.Sin(yaw)*dist,view==0?dist*.23f:dist*.08f,Mathf.Cos(yaw)*dist);camera.LookAt(focus);
    }
    void UpdateData(){
        var t=sim.Telemetry;var s=vehicle.Stages[sim.Stage];var elapsed=TimeSpan.FromSeconds(sim.Time);
        clock.Text=$"T+{(int)elapsed.TotalMinutes:00}:{elapsed.Seconds:00}.{elapsed.Milliseconds/100}";
        status.Text=paused?"PAUSED":sim.StageWait>0?$"Separation · ignition in {sim.StageWait:F1} s":sim.Status;
        telemetry.Text=$"COM altitude  {Math.Max(0,t.Alt)/1000,8:F2} km\nSpeed         {t.Speed,8:F0} m/s\nVertical      {t.Vertical,8:F0} m/s\nDownrange     {t.Downrange/1000,8:F2} km\nMach          {t.Mach,8:F2}\nPeak Q        {sim.MaxQ/1000,8:F1} kPa";
        fuel.Value=100*sim.State.Fuel/s.Prop;qbar.Value=t.Q/1000;
        engineering.Text=$"Stage {sim.Stage+1} · {s.Engine}\nMass   {t.Mass/1000:F2} t · fuel {sim.State.Fuel/1000:F2} t\nThrust   {t.Thrust/1000:F1} kN · flow {t.Flow:F1} kg/s\nProper acceleration  {t.G:F2} g\nDynamic pressure  {t.Q/1000:F2} kPa\nBody pitch from vertical  {AscentModel.Wrap(sim.State.Angle-AscentModel.Angle(sim.State.P))/AscentModel.Deg:F1}°\nAoA {t.AoA/AscentModel.Deg:F1}° · gimbal {t.Gimbal/AscentModel.Deg:F1}°\nCOM offset {t.ComX*100:F1} cm · wind {t.Wind:F1} m/s\nHull load {t.TurnLoad:F0} / {VehiclePackage.N(vehicle.Body,"hold"):F0} kPa·deg";
        if(OrbitalTarget&&sim.Lifted){
            var p=sim.State.P;var v=sim.State.V;var c=new OrbitConic(new OrbitState(new(p.Y,p.X,0),new(v.Y,v.X,0),sim.State.Fuel));
            string ap=double.IsFinite(c.Apo)?((c.Apo-AscentAir.Radius)/1000).ToString("F0")+" km":"unbound";
            engineering.Text+=$"\nPredicted AP {ap}\nPredicted PE {(c.Peri-AscentAir.Radius)/1000:F0} km";
        }
        events.Text=sim.Events.Count==0?"Awaiting launch":string.Join("\n",sim.Events.TakeLast(5).Select(e=>$"{e.Time,6:F1}s  {e.Kind}"));
        engine.Text=sim.EngineOn?"Cut engine [E]":"Ignite [E]";engine.Disabled=sim.Ended||sim.StageWait>0||sim.State.Fuel<=1e-6;
        pause.Text=paused?"Resume [Space]":"Pause [Space]";assist.Text=sim.Auto?"Program [A]":"Manual [A]";stage.Disabled=sim.Stage!=0||!sim.Lifted||t.Alt<150||sim.Ended;fairing.Disabled=!sim.Hood||!sim.Lifted||t.Alt<150||sim.Ended;
        throttle.Editable=s.MinThrottle.HasValue;flightMode.Text=(sim.Auto?(OrbitalTarget?"ORBIT PROGRAM · 200 km target · automatic cutoff and handoff":"PROGRAM · automatic pitch, staging and fairing release"):"MANUAL · pitch target "+(sim.ManualAngle/AscentModel.Deg).ToString("F1")+"° · stage/fairing on command")+(s.MinThrottle.HasValue?" · throttle available":" · fixed-thrust engine (on/off)");
        if(career!=null){stage.Disabled=fairing.Disabled=assist.Disabled=true;throttle.Editable=false;engine.Disabled=sim.Time>0||career.Complete;careerButton.Disabled=!career.Complete;careerButton.Text=career.Complete?"Export result":"Job loaded";careerExit.Disabled=!career.Complete;flightMode.Text="CAREER LAB · "+career.Hull+" · "+career.Design+" · "+(career.Frozen?career.Scenario+" / "+career.WeatherKind:career.Program)+" · "+(career.Complete?"flight ended; export result":"fixed program; ignite, pause and warp only");}
    }
    void CheckOrbitScene(){
        VehiclePackage.Check(OrbitalTarget&&sim.OrbitalPilot!=null,"orbit launch mode");
        sim.ToggleEngine();var pilot=sim.OrbitalPilot!;
        while(!sim.Ended&&!pilot.Complete&&sim.Time<800){sim.Step(Step);pilot.AfterStep(sim);}
        var o=OrbitSession.FromAscent(sim);Paint();UpdateData();
        VehiclePackage.Check(o.Conic.Safe&&o.State.Fuel==sim.State.Fuel&&o.Time==sim.Time,"live scene handoff");
        GD.Print("G5_LAUNCH_UI PASS live ascent scene, physical cutoff, continuous state");
        OrbitSession.Pending=o;ready=false;GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://OrbitalRange.tscn");
    }
    void CheckScene(){
        VehiclePackage.Check(stages.Length==2&&partNodes.Count==vehicle.Parts.Length,"scene assembly");sim.ToggleEngine();for(int i=0;i<1000;i++)sim.Step(.02);
        VehiclePackage.Check(sim.Lifted&&plumes[0].Count==6,"scene launch and nozzle ownership");sim.AutoStage=false;VehiclePackage.Check(sim.Separate(),"scene manual separation");Paint();
        VehiclePackage.Check(!stages[0].Visible&&stages[1].Visible&&debrisNodes.ContainsKey("Lower stage"),"scene stage independence");
        VehiclePackage.Check(sim.Jettison(),"scene fairing");Paint();VehiclePackage.Check(debrisNodes.Count==3&&vehicle.Parts.Where(x=>x.Half>=0).All(x=>!partNodes[x.Id].Visible),"scene fairing independence");UpdateData();Reset(false);VehiclePackage.Check(debrisNodes.Count==0&&stages[0].Visible&&sim.Hood&&!sim.EngineOn,"scene reset");
        GD.Print("G4B_UI PASS assembly, launch, separate meshes, fairing, reset, telemetry");
    }
    public override void _UnhandledInput(InputEvent e){
        if(!ready)return;
        if(e is InputEventMouseMotion m&&Input.IsMouseButtonPressed(MouseButton.Right))yaw-=m.Relative.X*.007f;
        if(e is InputEventMouseButton{Pressed:true} b){if(b.ButtonIndex==MouseButton.WheelUp)zoom=Math.Max(.55f,zoom*.9f);if(b.ButtonIndex==MouseButton.WheelDown)zoom=Math.Min(3,zoom*1.1f);}
        if(e is InputEventKey{Pressed:true,Echo:false} k){if(career!=null&&k.Keycode!=Key.Space&&k.Keycode!=Key.C&&k.Keycode!=Key.Escape&&!(k.Keycode==Key.E&&sim.Time==0))return;switch(k.Keycode){case Key.E:sim.ToggleEngine();break;case Key.Space:paused=!paused;break;case Key.A:ToggleAssist();break;case Key.S:sim.Separate();break;case Key.F:sim.Jettison();break;case Key.R:Reset(false);break;case Key.C:view=(view+1)%2;break;case Key.Escape:GetTree().Quit();break;}}
    }
}
