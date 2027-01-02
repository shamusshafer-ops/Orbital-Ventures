using Godot;
using System;
using System.Globalization;
using System.Linq;

// Independent lab; only the legacy orbital launch scene can run career jobs.
public partial class G7OrbitRange : Node3D
{
    static readonly Color Ink=new("edf4f7"),Cyan=new("74e3d8"),Muted=new("a9bcc8"),Gold=new("ffcc80");
    G7OrbitStudy orbit=null!;
    G7StagingStudy study=>orbit.Flight;
    G7OrbitMap map=null!;
    Label orbitText=null!;
    Button coastOrbit=null!,mapBtn=null!,maneuverBtn=null!;
    bool showMap;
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
            if(OS.GetCmdlineUserArgs().Contains("--g7c-check")){G7OrbitChecks.Run();GetTree().Quit();return;}
            BuildWorld();BuildUI();Reset();ready=true;
            if(OS.GetCmdlineUserArgs().Contains("--g7d-ui-check")||OS.GetCmdlineUserArgs().Contains("--g7e-ui-check")||OS.GetCmdlineUserArgs().Contains("--g7f-ui-check")||OS.GetCmdlineUserArgs().Contains("--g7g-ui-check")||OS.GetCmdlineUserArgs().Contains("--g7h-ui-check")){
                VehiclePackage.Check(maneuverBtn.Disabled,"G7d no preorbit access");
                orbit.ToggleEngine();while(!orbit.Ended&&!orbit.Success)orbit.Step(.01);
                VehiclePackage.Check(orbit.Success,"G7d actual orbit acquired");
                EnterCoast();Paint();UpdateData();
                VehiclePackage.Check(!maneuverBtn.Disabled,"G7d opened only at orbit");
                Callable.From(OpenManeuvers).CallDeferred();return;
            }
            if(OS.GetCmdlineUserArgs().Contains("--g7c-ui-check")){
                VehiclePackage.Check(!map.Visible&&coastOrbit.Disabled&&stageBtn.Disabled,"G7c initial UI");
                orbit.ToggleEngine();
                while(!orbit.Ended&&!orbit.Success)orbit.Step(.01);
                VehiclePackage.Check(orbit.Success,"G7c stock orbit");
                EnterCoast();Paint();UpdateData();
                VehiclePackage.Check(map.Visible&&!coastOrbit.Disabled&&ignite.Disabled&&orbitText.Text.Contains("Periapsis"),"G7c coast controls and orbit map");
                double epoch=orbit.Time;OneOrbit();Paint();UpdateData();
                VehiclePackage.Check(orbit.Coast!.Revolutions==1&&orbit.Time>epoch&&map.Visible,"G7c orbit UI progress");
                showMap=false;Paint();VehiclePackage.Check(!map.Visible&&datum.Visible,"G7c coast craft camera");
                Reset();VehiclePackage.Check(!orbit.Success&&!map.Visible&&orbit.Time==0,"G7c reset");
                GD.Print("G7C_UI PASS orbit controls, map, coast craft camera and reset");GetTree().Quit();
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
        map=new G7OrbitMap{MouseFilter=Control.MouseFilterEnum.Ignore,Visible=false};
        root.AddChild(map);map.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.FullRect);
        map.OffsetLeft=318;map.OffsetRight=-335;map.OffsetTop=112;map.OffsetBottom=-122;
        var top=Panel();root.AddChild(top);top.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopWide);top.OffsetLeft=12;top.OffsetRight=-12;top.OffsetTop=8;
        var tc=new VBoxContainer();top.AddChild(tc);var title=new HBoxContainer();tc.AddChild(title);
        title.AddChild(L("ORBITAL VENTURES  /  ORBITAL INSERTION",22,Ink));title.AddChild(Spacer());title.AddChild(L("G7c · 250 KM TARGET",16,Cyan));title.AddChild(B("G7b staging lab",()=>GetTree().ChangeSceneToFile("res://G7StagingRange.tscn")));title.AddChild(B("Return to career launch",()=>GetTree().ChangeSceneToFile("res://OrbitLaunch.tscn")));
        var row=new HBoxContainer();tc.AddChild(row);
        hull=O("First satellite","Asymmetric test");weather=O("Calm","Frozen career wind","25 m/s crosswind");fault=O("All engines","Engine 1 out at 20 s");
        eventMode=O("Automatic staging","Manual staging");
        foreach(var o in new[]{hull,weather,fault,eventMode}){row.AddChild(o);o.ItemSelected+=_=>Reset();}
        pauseRelease=new CheckButton{Text="Pause at release",ButtonPressed=false,FocusMode=Control.FocusModeEnum.None};row.AddChild(pauseRelease);row.AddChild(B("Reset [R]",Reset));row.AddChild(Spacer());row.AddChild(B("Camera [C]",()=>{view=(view+1)%3;showMap=false;Paint();}));mapBtn=B("Orbit map [O]",ToggleMap);row.AddChild(mapBtn);trackBtn=B("Track [T]",Track);row.AddChild(trackBtn);
        var left=Panel();root.AddChild(left);left.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopLeft);left.OffsetLeft=12;left.OffsetTop=112;left.CustomMinimumSize=new(284,0);
        var lc=new VBoxContainer();left.AddChild(lc);clock=L("T+00:00",25,Cyan);lc.AddChild(clock);status=L("",16,Gold,true);status.CustomMinimumSize=new(260,0);lc.AddChild(status);
        flight=L("",17,Ink);lc.AddChild(flight);fuelTitle=L("",12,Muted);lc.AddChild(fuelTitle);fuel=new ProgressBar{MinValue=0,MaxValue=100,ShowPercentage=true,CustomMinimumSize=new(250,22)};lc.AddChild(fuel);lc.AddChild(L("OSCulating ORBIT".ToUpperInvariant(),13,Cyan));orbitText=L("",15,Ink);lc.AddChild(orbitText);debrisText=L("",12,Muted,true);debrisText.CustomMinimumSize=new(260,0);lc.AddChild(debrisText);
        var right=Panel();root.AddChild(right);right.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopRight);right.OffsetRight=-12;right.OffsetLeft=-320;right.OffsetTop=112;
        var rc=new VBoxContainer();right.AddChild(rc);rc.AddChild(L("ATTITUDE & LOADS",17,Cyan));eng=L("",15,Ink,true);eng.CustomMinimumSize=new(280,0);rc.AddChild(eng);
        var bottom=Panel();root.AddChild(bottom);bottom.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.BottomWide);bottom.OffsetLeft=12;bottom.OffsetRight=-12;bottom.OffsetTop=-111;bottom.OffsetBottom=-10;
        var bc=new VBoxContainer();bottom.AddChild(bc);var br=new HBoxContainer();bc.AddChild(br);
        ignite=B("Ignite [E]",Engine);br.AddChild(ignite);pause=B("Pause [Space]",()=>{paused=!paused;UpdateData();});br.AddChild(pause);
        mode=B("Programmed [A]",ToggleAssist);br.AddChild(mode);stageBtn=B("Stage [X]",()=>Release(false));br.AddChild(stageBtn);fairingBtn=B("Fairing [J]",()=>Release(true));br.AddChild(fairingBtn);warp=O("1×","5×","10×","20×","40×","100× coast","600× coast","1200× coast");warp.ItemSelected+=i=>factor=new[]{1d,5d,10d,20d,40d,100d,600d,1200d}[i];br.AddChild(warp);coastOrbit=B("+1 orbit",OneOrbit);br.AddChild(coastOrbit);maneuverBtn=B("Maneuver lab",OpenManeuvers);br.AddChild(maneuverBtn);br.AddChild(Spacer());br.AddChild(L("100 Hz ascent",14,Cyan));
        orders=L("",15,Cyan);bc.AddChild(orders);bc.AddChild(L("W/S pitch • D/F tilt • Q/Z roll • X stage • J fairing • T track • O orbit map • C camera • R reset",14,Muted));
    }
    void Reset(){
        var p=AscentChecks.Load(hull.Selected);Func<double,(double,double)>? wind=weather.Selected==1?G7Checks.Frozen(hull.Selected).At:weather.Selected==2?_ => (0,25):null;
        orbit=new G7OrbitStudy(p,hull.Selected,wind,fault.Selected==1);study.AutoEvents=eventMode.Selected==0;
        if(craft!=null){datum.RemoveChild(craft);craft.QueueFree();}
        craft=new Node3D();datum.AddChild(craft);parts.Clear();
        foreach(var part in p.Parts){var m=new MeshInstance3D{Mesh=part.Mesh,Position=part.Anchor};craft.AddChild(m);parts.Add(part,m);}
        jets=p.Stages.Select((stage,k)=>stage.Nozzles.Select(n=>{var m=new MeshInstance3D{Mesh=new CylinderMesh{TopRadius=n.Radius*.9f,BottomRadius=.02f,Height=k==0?4.4f:2.4f,RadialSegments=16},MaterialOverride=Mat(new("ffa647"),true),Position=n.At,Visible=false};craft.AddChild(m);return m;}).ToArray()).ToArray();
        for(int k=0;k<3;k++){
            if(released[k]!=null){RemoveChild(released[k]);released[k].QueueFree();}
            var n=new Node3D{Visible=false};released[k]=n;AddChild(n);
            foreach(var part in p.Parts.Where(x=>k==0?x.Stage==0:x.Half==k-1))n.AddChild(new MeshInstance3D{Mesh=part.Mesh,Position=part.Anchor});
        }
        accumulator=0;paused=false;uiTime=0;focus=0;view=0;showMap=false;warp.Select(0);factor=1;Paint();UpdateData();
    }
    void Track(){if(orbit.Success)return;focus=(focus+1)%(study.Debris.Count+1);showMap=false;Paint();UpdateData();}
    void ToggleMap(){showMap=!showMap;Paint();UpdateData();}
    void Engine(){bool before=orbit.Success;orbit.ToggleEngine();if(!before&&orbit.Success)EnterCoast();Paint();UpdateData();}
    void OpenManeuvers(){if(!orbit.Success)return;G7Maneuver.Pending=new(orbit);GetTree().ChangeSceneToFile("res://G7ManeuverRange.tscn");}
    void EnterCoast(){paused=true;focus=0;showMap=true;accumulator=0;warp.Select(4);factor=40;}
    void OneOrbit(){
        if(orbit.Coast is not { } coast)return;
        paused=true;double left=coast.Conic.Period;
        while(left>1e-8){double h=Math.Min(600,left);coast.Advance(h);left-=h;}Paint();UpdateData();
    }
    void Release(bool fairing){if(orbit.Success)return;bool ok=fairing?study.Fairing():study.Separate();if(ok&&pauseRelease.ButtonPressed){paused=true;accumulator=0;}Paint();UpdateData();}
    void ToggleAssist(){if(orbit.Success)return;sim.Auto=!sim.Auto;sim.PitchCommand=Math.Clamp(sim.T.Pitch,-75,75)*G7FlightModel.Deg;sim.YawCommand=Math.Clamp(sim.T.Yaw,-75,75)*G7FlightModel.Deg;sim.RollCommand=sim.T.Roll*G7FlightModel.Deg;UpdateData();}
    public override void _Process(double delta){
        if(!ready||paused||orbit.Ended)return;
        if(orbit.Coast is { } coast){coast.Advance(Math.Min(delta,.1)*factor);Paint();uiTime+=delta;if(uiTime>.1){UpdateData();uiTime=0;}return;}
        if(!sim.Auto){
            double key(Key a,Key b)=>(Input.IsPhysicalKeyPressed(a)?1:0)-(Input.IsPhysicalKeyPressed(b)?1:0);
            double k=12*G7FlightModel.Deg*Math.Min(delta,.1);
            sim.PitchCommand=Math.Clamp(sim.PitchCommand+k*key(Key.W,Key.S),-75*G7FlightModel.Deg,75*G7FlightModel.Deg);
            sim.YawCommand=Math.Clamp(sim.YawCommand+k*key(Key.D,Key.F),-75*G7FlightModel.Deg,75*G7FlightModel.Deg);
            sim.RollCommand=Math.IEEERemainder(sim.RollCommand+k*key(Key.Q,Key.Z),2*Math.PI);
        }
        accumulator+=Math.Min(delta,.1)*Math.Min(factor,40);
        int steps=0;while(accumulator>=G7FlightModel.StepSize&&steps++<420&&!orbit.Ended){int n=study.Debris.Count;orbit.Step(G7FlightModel.StepSize);accumulator-=G7FlightModel.StepSize;if(orbit.Success){EnterCoast();break;}if(study.Debris.Count!=n&&pauseRelease.ButtonPressed){paused=true;accumulator=0;break;}}
        Paint();uiTime+=delta;if(uiTime>.1||sim.Ended||paused){UpdateData();uiTime=0;}
    }
    void Paint(){
        var s=orbit.State;var t=sim.T;var origin=focus==0?s.P:study.Debris[focus-1].State.P;map.Visible=showMap;map.Study=orbit;if(showMap)map.QueueRedraw();
        // Rebase to the selected body in double precision before rendering.
        var offset=s.P-origin;datum.Position=V(offset);datum.Visible=offset.Len<3500&&!showMap;
        datum.Quaternion=Q(s.Q);craft.Position=-V(t.Com);
        foreach(var (part,m) in parts)m.Visible=(study.Stage==0||part.Stage==1)&&(study.Hood||part.Half<0);
        for(int k=0;k<2;k++)for(int i=0;i<jets[k].Length;i++){
            var e=jets[k][i];var f=k==sim.Stage?sim.Deflections[i]:default;e.Visible=k==sim.Stage&&sim.EngineOn&&sim.Lifted&&f.Len>.5;
            if(e.Visible){var u=V(f);e.Position=sim.Vehicle.Stages[k].Nozzles[i].At-u*(k==0?2.2f:1.2f);e.Quaternion=new Quaternion(Vector3.Up,u);}
        }
        foreach(var n in released)n.Visible=false;
        foreach(var d in study.Debris){
            if(orbit.Success||showMap)break;
            var n=released[d.Kind];var dx=d.State.P-origin;n.Visible=dx.Len<3500;n.Position=V(dx);n.Quaternion=Q(d.State.Q);
            var pp=sim.Vehicle.Parts.Where(p=>d.Kind==0?p.Stage==0:p.Half==d.Kind-1).ToArray();
            for(int i=0;i<pp.Length;i++)((MeshInstance3D)n.GetChild(i)).Position=pp[i].Anchor-V(d.Mass.Com);
        }
        var up=origin.Unit;double alt=origin.Len-AscentAir.Radius;ground.Visible=alt<7000&&!showMap;ground.Position=-V(up)*(float)alt;ground.Quaternion=new Quaternion(Vector3.Up,V(up));
        // Keep pad at real pad location relative to camera origin.
        var rot=G7Q.Axis(sim.Spin.Unit,sim.Spin.Len*orbit.Time);var padOffset=rot.Rotate(G7FlightModel.Up*AscentAir.Radius)-origin;var pad=ground.GetChild<Node3D>(1);
        pad.Visible=padOffset.Len<3000;if(pad.Visible)pad.GlobalPosition=V(padOffset)+V(up)*.175f;
        world.Environment.BackgroundColor=new Color("547d9e").Lerp(new("080e1b"),(float)Math.Clamp(alt/65000,0,1));
        float scale=focus==0&&study.Stage==0?1:focus>1?.44f:.76f;Vector3 cam=view switch{0=>new(42,13,42),1=>new(0,9,65),_=>new(115,44,115)};
        camera.Position=cam*(view==2?1:scale);camera.LookAt(Vector3.Zero,Vector3.Up);
    }
    void UpdateData(){
        var t=sim.T;var s=orbit.State;var c=orbit.Conic;bool flying=!orbit.Success;
        clock.Text=$"T+{Math.Floor(orbit.Time/60):00}:{orbit.Time%60:00.0}";
        status.Text=orbit.Success?"ORBIT ACQUIRED · coast":(study.Stage==1&&!study.UpperIgnited?$"Ignition delay {Math.Max(0,study.IgniteAt-study.Time):0.00}s · gap {study.Clearance:0.00}m":sim.Status)+$"\nStage {study.Stage+1} · Fairing {(study.Hood?"attached":"released")}";
        double alt=s.P.Len-AscentAir.Radius;
        flight.Text=$"Altitude        {alt/1000,7:0.000} km\nInertial speed  {s.V.Len,7:0.0} m/s\nRadial speed    {c.RadialSpeed,7:0.0} m/s\nTangential      {c.TangentialSpeed,7:0.0} m/s\nDynamic Q       {(flying?t.Q/1000:0),7:0.00} kPa\nPeak Q          {study.PeakQ/1000,7:0.00} kPa\nAcceleration    {(flying?t.G:0),7:0.00} g";
        var w=s.W/G7FlightModel.Deg;
        if(flying)eng.Text=$"Pitch (east)      {t.Pitch,6:0.0}°\nTilt (south)      {t.Yaw,6:0.0}°\nRoll              {t.Roll,6:0.0}°\nIncidence         {t.AoA:0.00}°\nGimbal max        {t.Gimbal:0.00}°\nWind east / south {t.Along:0.0} / {t.Across:0.0} m/s\nThrust            {t.Thrust/1000:0.0} kN\nEngines live      {t.Engines}/{sim.Assembly.Nozzles.Length}\nMass              {t.Mass/1000:0.000} t\nRates X/Y/Z       {w.X:0.0} / {w.Y:0.0} / {w.Z:0.0} °/s";
        else{
            var coast=orbit.Coast!;double r=sim.Vehicle.Stages[1].IspVac;
            eng.Text=$"VACUUM COAST\nElapsed           {coast.Elapsed/60:0.00} min\nRevolutions       {coast.Revolutions}\nMass              {coast.Mass.M/1000:0.000} t\nRemaining Δv      {coast.DeltaV(r):0.0} m/s\nThrust            0 kN\nRates X/Y/Z       {w.X:0.00} / {w.Y:0.00} / {w.Z:0.00} °/s\nQuaternion norm   {s.Q.Norm:0.000000}\nDebris tracking stopped at cutoff";
        }
        string km(double x)=>double.IsFinite(x)?$"{(x-AscentAir.Radius)/1000:0.0} km":"unbound";
        orbitText.Text=$"Periapsis   {km(c.Peri)}\nApoapsis    {km(c.Apo)}\nInclination {G7OrbitStudy.Inclination(c,orbit.Spin):0.00}°\nEccentricity {c.Ecc:0.00000}\nPeriod       {(c.Bound? $"{c.Period/60:0.00} min":"—")}";
        fuelTitle.Text=$"STAGE {study.Stage+1} PROPELLANT · {s.Fuel/1000:0.000} t";fuel.Value=s.Fuel/sim.Vehicle.Stages[study.Stage].Prop*100;
        debrisText.Text=$"{study.Debris.Count} released bodies · mass Δ {Math.Abs(study.MassLedger):0.000000} kg";
        if(flying&&study.Debris.Count>0)debrisText.Text+="\n"+string.Join(" · ",study.Debris.Select(d=>$"{d.Name} {d.Altitude/1000:0.0} km"));
        stageBtn.Disabled=!flying||!study.CanSeparate;fairingBtn.Disabled=!flying||!study.CanFairing;trackBtn.Disabled=!flying||study.Debris.Count==0;trackBtn.Text=focus==0?"Track [T]":$"{study.Debris[focus-1].Name} [T]";
        ignite.Text=sim.EngineOn?"Cutoff [E]":"Ignite [E]";ignite.Disabled=!flying||(!sim.EngineOn&&!study.CanIgnite);pause.Text=paused?"Resume [Space]":"Pause [Space]";pause.Disabled=orbit.Ended;mode.Text=sim.Auto?"Guided [A]":"Manual [A]";mode.Disabled=!flying;
        coastOrbit.Disabled=flying;maneuverBtn.Disabled=flying;mapBtn.Text=showMap?"Craft view [O]":"Orbit map [O]";
        for(int i=5;i<8;i++)warp.SetItemDisabled(i,flying);
        orders.Text=orbit.Success?"Target met · coast maintains actual cutoff state · +1 orbit or choose warp":orbit.Ended?orbit.Result:sim.Auto?"Guidance · target 250 × 250 km · must achieve both apsides":$"Manual · pitch {sim.PitchCommand/G7FlightModel.Deg:0.0}°   tilt {sim.YawCommand/G7FlightModel.Deg:0.0}°   roll {sim.RollCommand/G7FlightModel.Deg:0.0}°";
        if(flying&&study.Notice.Contains("interlock"))orders.Text=study.Notice;
    }
    public override void _UnhandledKeyInput(InputEvent e){
        if(!ready||e is not InputEventKey{Pressed:true,Echo:false} k)return;
        switch(k.Keycode){case Key.E:Engine();break;case Key.X:Release(false);break;case Key.J:Release(true);break;case Key.T:Track();break;case Key.R:Reset();break;case Key.Space:paused=!paused;break;case Key.A:ToggleAssist();break;case Key.C:view=(view+1)%3;showMap=false;Paint();break;case Key.O:ToggleMap();break;}
        UpdateData();
    }
}
