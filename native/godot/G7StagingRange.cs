using Godot;
using System;
using System.Globalization;
using System.Linq;

// Independent lab; only the legacy orbital launch scene can run career jobs.
public partial class G7StagingRange : Node3D
{
    static readonly Color Ink=new("edf4f7"),Cyan=new("74e3d8"),Muted=new("a9bcc8"),Gold=new("ffcc80");
    G7StagingStudy study=null!;
    G7FlightModel sim=>study.Active;
    readonly System.Collections.Generic.Dictionary<VehiclePart,MeshInstance3D> parts=new();
    readonly Node3D[] released=new Node3D[3];
    MeshInstance3D[][] jets=Array.Empty<MeshInstance3D[]>();
    Button stageBtn=null!,fairingBtn=null!,trackBtn=null!;
    OptionButton eventMode=null!;
    CheckButton pauseRelease=null!;
    Label debrisText=null!,fuelTitle=null!;
    int focus;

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
            if(OS.GetCmdlineUserArgs().Contains("--g7b-check")){G7StagingChecks.Run();GetTree().Quit();return;}
            BuildWorld();BuildUI();Reset();ready=true;
            if(OS.GetCmdlineUserArgs().Contains("--g7b-ui-check")){
                VehiclePackage.Check(parts.Count==sim.Vehicle.Parts.Length&&jets[0].Length==6&&jets[1].Length==1&&stageBtn.Disabled&&fairingBtn.Disabled,"G7b initial meshes/interlocks");
                study.ToggleEngine();while(study.Stage==0&&!study.Ended)study.Step(.01);Paint();UpdateData();
                VehiclePackage.Check(study.Stage==1&&study.Debris.Count==1&&released[0].Visible&&ignite.Disabled&&parts.Where(x=>x.Key.Stage==0).All(x=>!x.Value.Visible),"G7b lower stage mesh ownership and cold ignition");
                while(study.Hood&&!study.Ended)study.Step(.01);Paint();UpdateData();
                VehiclePackage.Check(study.Debris.Count==3&&parts.Where(x=>x.Key.Half>=0).All(x=>!x.Value.Visible),"G7b fairing mesh ownership");
                for(int i=1;i<=3;i++){focus=i;Paint();VehiclePackage.Check(released[i-1].Visible&&released[i-1].Position.Length()<.001f,"G7b body camera");}
                focus=0;while(!study.Ended)study.Step(.01);Paint();UpdateData();
                VehiclePackage.Check(sim.State.Fuel==0&&ignite.Disabled&&debrisText.Text.Contains("Fairing"),"G7b terminal scene");
                GD.Print("G7B_UI PASS separate part ownership, delayed upper nozzle, fairing release, body camera, terminal");
                GetTree().Quit();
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
        title.AddChild(L("ORBITAL VENTURES  /  3D STAGING LAB",22,Ink));title.AddChild(Spacer());title.AddChild(L("G7b · SANDBOX",16,Cyan));title.AddChild(B("G7c orbit lab",()=>GetTree().ChangeSceneToFile("res://G7OrbitRange.tscn")));title.AddChild(B("G7a first-stage lab",()=>GetTree().ChangeSceneToFile("res://G7Range.tscn")));title.AddChild(B("Return to career launch",()=>GetTree().ChangeSceneToFile("res://OrbitLaunch.tscn")));
        var row=new HBoxContainer();tc.AddChild(row);
        hull=O("First satellite","Asymmetric test");weather=O("Calm","Frozen career wind","25 m/s crosswind");fault=O("All engines","Engine 1 out at 20 s");
        eventMode=O("Automatic staging","Manual staging");
        foreach(var o in new[]{hull,weather,fault,eventMode}){row.AddChild(o);o.ItemSelected+=_=>Reset();}
        pauseRelease=new CheckButton{Text="Pause at release",ButtonPressed=true,FocusMode=Control.FocusModeEnum.None};row.AddChild(pauseRelease);row.AddChild(B("Reset [R]",Reset));row.AddChild(Spacer());row.AddChild(B("Camera [C]",()=>{view=(view+1)%3;Paint();}));trackBtn=B("Track rocket [T]",Track);row.AddChild(trackBtn);
        var left=Panel();root.AddChild(left);left.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopLeft);left.OffsetLeft=12;left.OffsetTop=112;left.CustomMinimumSize=new(284,0);
        var lc=new VBoxContainer();left.AddChild(lc);clock=L("T+00:00",25,Cyan);lc.AddChild(clock);status=L("",16,Gold,true);status.CustomMinimumSize=new(260,0);lc.AddChild(status);
        flight=L("",17,Ink);lc.AddChild(flight);fuelTitle=L("",12,Muted);lc.AddChild(fuelTitle);fuel=new ProgressBar{MinValue=0,MaxValue=100,ShowPercentage=true,CustomMinimumSize=new(250,22)};lc.AddChild(fuel);lc.AddChild(L("RELEASED BODIES",13,Cyan));debrisText=L("",13,Ink,true);debrisText.CustomMinimumSize=new(260,0);lc.AddChild(debrisText);
        var right=Panel();root.AddChild(right);right.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopRight);right.OffsetRight=-12;right.OffsetLeft=-320;right.OffsetTop=112;
        var rc=new VBoxContainer();right.AddChild(rc);rc.AddChild(L("ATTITUDE & LOADS",17,Cyan));eng=L("",15,Ink,true);eng.CustomMinimumSize=new(280,0);rc.AddChild(eng);
        var bottom=Panel();root.AddChild(bottom);bottom.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.BottomWide);bottom.OffsetLeft=12;bottom.OffsetRight=-12;bottom.OffsetTop=-111;bottom.OffsetBottom=-10;
        var bc=new VBoxContainer();bottom.AddChild(bc);var br=new HBoxContainer();bc.AddChild(br);
        ignite=B("Ignite [E]",()=>{study.ToggleEngine();UpdateData();});br.AddChild(ignite);pause=B("Pause [Space]",()=>{paused=!paused;UpdateData();});br.AddChild(pause);
        mode=B("Programmed [A]",ToggleAssist);br.AddChild(mode);stageBtn=B("Stage [X]",()=>Release(false));br.AddChild(stageBtn);fairingBtn=B("Fairing [J]",()=>Release(true));br.AddChild(fairingBtn);warp=O("1× time","5× time","10× time","20× time","40× time");warp.ItemSelected+=i=>factor=new[]{1d,5d,10d,20d,40d}[i];br.AddChild(warp);br.AddChild(Spacer());br.AddChild(L("Fixed 100 Hz physics",14,Cyan));
        orders=L("",15,Cyan);bc.AddChild(orders);bc.AddChild(L("W/S pitch • D/F tilt • Q/Z roll • X stage • J fairing • T track debris • C camera • R reset",14,Muted));
    }
    void Reset(){
        var p=AscentChecks.Load(hull.Selected);Func<double,(double,double)>? wind=weather.Selected==1?G7Checks.Frozen(hull.Selected).At:weather.Selected==2?_ => (0,25):null;
        study=new G7StagingStudy(p,wind){AutoEvents=eventMode.Selected==0};sim.FailAt=fault.Selected==1?20:double.PositiveInfinity;
        if(craft!=null){datum.RemoveChild(craft);craft.QueueFree();}
        craft=new Node3D();datum.AddChild(craft);parts.Clear();
        foreach(var part in p.Parts){var m=new MeshInstance3D{Mesh=part.Mesh,Position=part.Anchor};craft.AddChild(m);parts.Add(part,m);}
        jets=p.Stages.Select((stage,k)=>stage.Nozzles.Select(n=>{var m=new MeshInstance3D{Mesh=new CylinderMesh{TopRadius=n.Radius*.9f,BottomRadius=.02f,Height=k==0?4.4f:2.4f,RadialSegments=16},MaterialOverride=Mat(new("ffa647"),true),Position=n.At,Visible=false};craft.AddChild(m);return m;}).ToArray()).ToArray();
        for(int k=0;k<3;k++){
            if(released[k]!=null){RemoveChild(released[k]);released[k].QueueFree();}
            var n=new Node3D{Visible=false};released[k]=n;AddChild(n);
            foreach(var part in p.Parts.Where(x=>k==0?x.Stage==0:x.Half==k-1))n.AddChild(new MeshInstance3D{Mesh=part.Mesh,Position=part.Anchor});
        }
        accumulator=0;paused=false;uiTime=0;focus=0;view=0;Paint();UpdateData();
    }
    void Track(){focus=(focus+1)%(study.Debris.Count+1);Paint();UpdateData();}
    void Release(bool fairing){bool ok=fairing?study.Fairing():study.Separate();if(ok&&pauseRelease.ButtonPressed){paused=true;accumulator=0;}Paint();UpdateData();}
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
        int steps=0;while(accumulator>=G7FlightModel.StepSize&&steps++<420&&!sim.Ended){int n=study.Debris.Count;study.Step(G7FlightModel.StepSize);accumulator-=G7FlightModel.StepSize;if(study.Debris.Count!=n&&pauseRelease.ButtonPressed){paused=true;accumulator=0;break;}}
        Paint();uiTime+=delta;if(uiTime>.1||sim.Ended||paused){UpdateData();uiTime=0;}
    }
    void Paint(){
        var s=sim.State;var t=sim.T;var origin=focus==0?s.P:study.Debris[focus-1].State.P;
        // Rebase to the selected body in double precision before rendering.
        var offset=s.P-origin;datum.Position=V(offset);datum.Visible=offset.Len<3500;
        datum.Quaternion=Q(s.Q);craft.Position=-V(t.Com);
        foreach(var (part,m) in parts)m.Visible=(study.Stage==0||part.Stage==1)&&(study.Hood||part.Half<0);
        for(int k=0;k<2;k++)for(int i=0;i<jets[k].Length;i++){
            var e=jets[k][i];var f=k==sim.Stage?sim.Deflections[i]:default;e.Visible=k==sim.Stage&&sim.EngineOn&&sim.Lifted&&f.Len>.5;
            if(e.Visible){var u=V(f);e.Position=sim.Vehicle.Stages[k].Nozzles[i].At-u*(k==0?2.2f:1.2f);e.Quaternion=new Quaternion(Vector3.Up,u);}
        }
        foreach(var n in released)n.Visible=false;
        foreach(var d in study.Debris){
            var n=released[d.Kind];var dx=d.State.P-origin;n.Visible=dx.Len<3500;n.Position=V(dx);n.Quaternion=Q(d.State.Q);
            var pp=sim.Vehicle.Parts.Where(p=>d.Kind==0?p.Stage==0:p.Half==d.Kind-1).ToArray();
            for(int i=0;i<pp.Length;i++)((MeshInstance3D)n.GetChild(i)).Position=pp[i].Anchor-V(d.Mass.Com);
        }
        var up=origin.Unit;double alt=origin.Len-AscentAir.Radius;ground.Visible=alt<7000;ground.Position=-V(up)*(float)alt;ground.Quaternion=new Quaternion(Vector3.Up,V(up));
        // Keep pad at real pad location relative to camera origin.
        var rot=G7Q.Axis(sim.Spin.Unit,sim.Spin.Len*study.Time);var padOffset=rot.Rotate(G7FlightModel.Up*AscentAir.Radius)-origin;var pad=ground.GetChild<Node3D>(1);
        pad.Visible=padOffset.Len<3000;if(pad.Visible)pad.GlobalPosition=V(padOffset)+V(up)*.175f;
        world.Environment.BackgroundColor=new Color("547d9e").Lerp(new("080e1b"),(float)Math.Clamp(alt/65000,0,1));
        float scale=focus==0&&study.Stage==0?1:focus>1?.44f:.76f;Vector3 cam=view switch{0=>new(42,13,42),1=>new(0,9,65),_=>new(115,44,115)};
        camera.Position=cam*(view==2?1:scale);camera.LookAt(Vector3.Zero,Vector3.Up);
    }
    void UpdateData(){
        var t=sim.T;clock.Text=$"T+{Math.Floor(sim.Time/60):00}:{sim.Time%60:00.0}";status.Text=(study.Stage==1&&!study.UpperIgnited?$"Ignition delay {Math.Max(0,study.IgniteAt-study.Time):0.00}s · gap {study.Clearance:0.00}m":sim.Status)+$"\nStage {study.Stage+1} · Fairing {(study.Hood?"attached":"released")}"+(sim.Failed>=0||study.FirstFailed>=0?" · engine out":"");
        flight.Text=$"Altitude        {t.Alt/1000,7:0.000} km\nGround speed    {t.Speed,7:0.0} m/s\nVertical        {t.Vertical,7:0.0} m/s\nDownrange       {t.East/1000,7:0.000} km\nCrossrange      {t.South/1000,7:0.000} km\nMach            {t.Mach,7:0.00}\nDynamic Q       {t.Q/1000,7:0.00} kPa\nPeak Q          {study.PeakQ/1000,7:0.00} kPa\nAcceleration    {t.G,7:0.00} g";
        var w=sim.State.W/G7FlightModel.Deg;
        eng.Text=$"Pitch (east)      {t.Pitch,6:0.0}°\nTilt (south)      {t.Yaw,6:0.0}°\nRoll              {t.Roll,6:0.0}°\nRates X/Y/Z       {w.X:0.0} / {w.Y:0.0} / {w.Z:0.0} °/s\nIncidence         {t.AoA:0.00}°\nGimbal max        {t.Gimbal:0.00}°\nWind east / south {t.Along:0.0} / {t.Across:0.0} m/s\nThrust            {t.Thrust/1000:0.0} kN\nEngines live      {t.Engines}/{sim.Assembly.Nozzles.Length}\nMass              {t.Mass/1000:0.000} t\nCOM X/Y/Z         {t.Com.X:0.00} / {t.Com.Y:0.00} / {t.Com.Z:0.00} m\nTorque X/Y/Z      {t.Torque.X/1000:0.0} / {t.Torque.Y/1000:0.0} / {t.Torque.Z/1000:0.0} kNm";
        fuelTitle.Text=$"STAGE {study.Stage+1} PROPELLANT · {sim.State.Fuel/1000:0.000} t";fuel.Value=sim.State.Fuel/sim.Vehicle.Stages[study.Stage].Prop*100;
        debrisText.Text=study.Debris.Count==0?"No released bodies":string.Join("\n",study.Debris.Select(d=>$"{d.Name} · {d.Altitude/1000:0.0} km · {(d.State.P-sim.State.P).Len/1000:0.00} km away"))+$"\nMass ledger Δ {Math.Abs(study.MassLedger):0.000000} kg";
        stageBtn.Disabled=!study.CanSeparate;fairingBtn.Disabled=!study.CanFairing;trackBtn.Disabled=study.Debris.Count==0;trackBtn.Text=focus==0?"Track rocket [T]":$"Track {study.Debris[focus-1].Name} [T]";ignite.Text=sim.EngineOn?"Cutoff [E]":"Ignite [E]";ignite.Disabled=!sim.EngineOn&&!study.CanIgnite;pause.Text=paused?"Resume [Space]":"Pause [Space]";mode.Text=sim.Auto?"Programmed [A]":"Manual [A]";
        orders.Text=sim.Auto?"Programmed gravity turn · upper stage study, not orbit guidance":$"Commands · pitch {sim.PitchCommand/G7FlightModel.Deg:0.0}°   tilt {sim.YawCommand/G7FlightModel.Deg:0.0}°   roll {sim.RollCommand/G7FlightModel.Deg:0.0}°";
        if(study.Notice.Contains("interlock"))orders.Text=study.Notice;
        else if(study.Proofs.Count>0){var p=study.Proofs.Last();orders.Text+=$"   |   Last release Δp {p.LinearErrorNs:0.000000} N·s · ΔL {p.AngularErrorNms:0.000000} N·m·s";}
    }
    public override void _UnhandledKeyInput(InputEvent e){
        if(!ready||e is not InputEventKey{Pressed:true,Echo:false} k)return;
        switch(k.Keycode){case Key.E:study.ToggleEngine();break;case Key.X:Release(false);break;case Key.J:Release(true);break;case Key.T:Track();break;case Key.R:Reset();break;case Key.Space:paused=!paused;break;case Key.A:ToggleAssist();break;case Key.C:view=(view+1)%3;Paint();break;}
        UpdateData();
    }
}
