using System;
using System.Collections.Generic;
using System.Linq;
using Godot;

public partial class G7CoupledRange:Control
{
    internal static G7Docking? Pending;
    internal static (G7State State,double Time,G7Contact Contact)? EntryCheck;
    static readonly Color Ink=new("edf4f7"),Cyan=new("74e3d8"),Muted=new("a9bcc8"),Gold=new("ffcc80");
    G7Coupled pair=null!;
    Label clock=null!,state=null!,mass=null!,status=null!,report=null!,warpText=null!,viewText=null!;
    Button latch=null!,plus=null!,minus=null!,cancel=null!,undock=null!,retreat=null!,coast60=null!,pause=null!,restart=null!;
    OptionButton axis=null!,warp=null!;
    SpinBox duration=null!;
    Node3D craft=null!,target=null!;
    MeshInstance3D comMarker=null!,nose=null!;
    Camera3D camera=null!;
    readonly List<(VehiclePart Part,MeshInstance3D Mesh)> meshes=new();
    bool ready,paused=true;
    double factor=40,accum,display,stopAt=double.PositiveInfinity;
    public override void _Ready(){
        try{
            if(Pending is not {} incoming){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://OrbitLaunch.tscn");return;}
            Pending=null;pair=new(incoming);BuildUI();ready=true;Refresh();
            if(OS.GetCmdlineUserArgs().Contains("--g7h-ui-check"))Callable.From(VerifyUI).CallDeferred();
        }catch(Exception ex){GD.PushError(ex.ToString());GetTree().Quit(1);}
    }
    Label L(string s,int size,Color color,bool wrap=false){var l=new Label{Text=s,AutowrapMode=wrap?TextServer.AutowrapMode.WordSmart:TextServer.AutowrapMode.Off};l.AddThemeFontSizeOverride("font_size",size);l.AddThemeColorOverride("font_color",color);return l;}
    Button B(string s,Action a){var b=new Button{Text=s,FocusMode=FocusModeEnum.None,CustomMinimumSize=new(0,32)};b.Pressed+=a;return b;}
    PanelContainer Panel(Control root,LayoutPreset pos,float l,float r,float t,float b){
        var p=new PanelContainer();var s=new StyleBoxFlat{BgColor=new("101c29"),BorderColor=new("475e6d"),ContentMarginLeft=10,ContentMarginRight=10,ContentMarginTop=8,ContentMarginBottom=8,CornerRadiusTopLeft=6,CornerRadiusTopRight=6,CornerRadiusBottomLeft=6,CornerRadiusBottomRight=6};s.SetBorderWidthAll(1);p.AddThemeStyleboxOverride("panel",s);
        root.AddChild(p);p.SetAnchorsAndOffsetsPreset(pos);p.OffsetLeft=l;p.OffsetRight=r;p.OffsetTop=t;p.OffsetBottom=b;return p;
    }
    VBoxContainer Scroll(PanelContainer p){var sc=new ScrollContainer{HorizontalScrollMode=ScrollContainer.ScrollMode.Disabled};p.AddChild(sc);var c=new VBoxContainer{SizeFlagsHorizontal=SizeFlags.ExpandFill};sc.AddChild(c);return c;}
    static MeshInstance3D Body(Mesh m,Color c,Vector3 p,bool light=false)=>new(){Mesh=m,Position=p,MaterialOverride=new StandardMaterial3D{AlbedoColor=c,Metallic=.3f,Roughness=.65f,EmissionEnabled=light,Emission=c}};
    static Vector3 V(D3 a)=>new((float)a.X,(float)a.Y,(float)a.Z);
    void BuildUI(){
        var bg=new ColorRect{Color=new("080e1b"),MouseFilter=MouseFilterEnum.Ignore};AddChild(bg);bg.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);
        var header=Panel(this,LayoutPreset.TopWide,8,-8,8,56);var hb=new HBoxContainer();header.AddChild(hb);hb.AddChild(L("ORBITAL VENTURES  /  DOCKED OPERATIONS",22,Ink));hb.AddChild(new Control{SizeFlagsHorizontal=SizeFlags.ExpandFill});hb.AddChild(L("G7h · RIGID LATCH & SEPARATION",15,Cyan));restart=B("New launch",()=>GetTree().ChangeSceneToFile("res://OrbitLaunch.tscn"));hb.AddChild(restart);
        var left=Scroll(Panel(this,LayoutPreset.LeftWide,8,318,64,-86));
        clock=L("",22,Cyan);left.AddChild(clock);left.AddChild(L("LIVE BODY STATE",15,Muted));state=L("",15,Ink);left.AddChild(state);left.AddChild(new HSeparator());left.AddChild(L("MASS & INERTIA",15,Muted));mass=L("",14,Ink);left.AddChild(mass);
        var right=Scroll(Panel(this,LayoutPreset.RightWide,-330,-8,64,-86));
        right.AddChild(L("DOCKING MECHANISM",16,Cyan));latch=B("Engage hard latch",()=>{if(pair.HardLatch()){paused=true;accum=0;stopAt=double.PositiveInfinity;}Refresh();});right.AddChild(latch);
        undock=B("Release latch / spring undock",()=>{if(pair.Undock()){paused=true;accum=0;stopAt=double.PositiveInfinity;}Refresh();});right.AddChild(undock);
        retreat=B("Retreat to 20 m",()=>Run(pair.Retreat));right.AddChild(retreat);
        right.AddChild(new HSeparator());right.AddChild(L("COMBINED BODY ATTITUDE RCS",15,Cyan));
        axis=new OptionButton{FocusMode=FocusModeEnum.None};foreach(string x in new[]{"Pitch (body X)","Roll (body Y)","Yaw (body Z)"})axis.AddItem(x);right.AddChild(axis);
        var row=new HBoxContainer();right.AddChild(row);row.AddChild(L("Pulse duration (s)",14,Muted));duration=new SpinBox{MinValue=.25,MaxValue=10,Step=.25,Value=2,SizeFlagsHorizontal=SizeFlags.ExpandFill};row.AddChild(duration);
        var pulses=new HBoxContainer();right.AddChild(pulses);minus=B("− Torque",()=>Run(()=>pair.Pulse(axis.Selected,-1,duration.Value)));plus=B("+ Torque",()=>Run(()=>pair.Pulse(axis.Selected,1,duration.Value)));minus.SizeFlagsHorizontal=plus.SizeFlagsHorizontal=SizeFlags.ExpandFill;pulses.AddChild(minus);pulses.AddChild(plus);
        cancel=B("Stop pulse / retreat [X]",()=>{pair.CancelPulse();pair.StopRetreat();paused=true;accum=0;Refresh();});right.AddChild(cancel);
        coast60=B("Advance 60 s",()=>{if(!pair.CanLatch&&!pair.Terminal){stopAt=pair.Time+60;paused=false;accum=0;}Refresh();});right.AddChild(coast60);
        right.AddChild(new HSeparator());report=L("",14,Ink,true);report.CustomMinimumSize=new(280,0);right.AddChild(report);
        var center=new VBoxContainer();AddChild(center);center.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);center.OffsetLeft=326;center.OffsetRight=-338;center.OffsetTop=64;center.OffsetBottom=-86;
        var sub=new SubViewportContainer{Stretch=true,SizeFlagsVertical=SizeFlags.ExpandFill,MouseFilter=MouseFilterEnum.Ignore,CustomMinimumSize=new(0,290)};center.AddChild(sub);
        var vp=new SubViewport{OwnWorld3D=true,RenderTargetUpdateMode=SubViewport.UpdateMode.Always,HandleInputLocally=false};sub.AddChild(vp);
        var world=new Node3D();vp.AddChild(world);
        world.AddChild(new WorldEnvironment{Environment=new Godot.Environment{BackgroundMode=Godot.Environment.BGMode.Color,BackgroundColor=new("081322"),AmbientLightSource=Godot.Environment.AmbientSource.Color,AmbientLightColor=new("bdcce5"),AmbientLightEnergy=.65f}});
        world.AddChild(new DirectionalLight3D{RotationDegrees=new(-35,-25,0),LightEnergy=1.4f});
        craft=new Node3D();world.AddChild(craft);
        foreach(var p in pair.Flight.Vehicle.Parts.Where(x=>x.Stage==1&&(pair.Flight.Hood||x.Half<0))){var mesh=new MeshInstance3D{Mesh=p.Mesh};craft.AddChild(mesh);meshes.Add((p,mesh));}
        nose=Body(new CylinderMesh{TopRadius=.54f,BottomRadius=.54f,Height=.30f},new("56c7c8"),Vector3.Zero);craft.AddChild(nose);
        target=new Node3D();world.AddChild(target);
        target.AddChild(Body(new CylinderMesh{TopRadius=2.5f,BottomRadius=2.5f,Height=8,RadialSegments=48},new("aeb7c2"),Vector3.Zero));
        target.AddChild(Body(new CylinderMesh{TopRadius=.7f,BottomRadius=.7f,Height=.62f,RadialSegments=32},new("e9bd70"),new(0,-4.31f,0)));
        foreach(float x in new[]{-5.5f,5.5f})target.AddChild(Body(new BoxMesh{Size=new(6,2.5f,.13f)},new("244f91"),new(x,0,0)));
        comMarker=Body(new SphereMesh{Radius=.3f,Height=.6f},Gold,Vector3.Zero,true);world.AddChild(comMarker);
        // Keep the centre marker visible through meshes; it is symbolic.
        ((StandardMaterial3D)comMarker.MaterialOverride).NoDepthTest=true;
        camera=new Camera3D{Near=.05f,Far=12000,Fov=48,Current=true};world.AddChild(camera);
        viewText=L("",15,Cyan,true);center.AddChild(viewText);
        var bottom=Panel(this,LayoutPreset.BottomWide,8,-8,-78,-8);var bc=new VBoxContainer();bottom.AddChild(bc);var br=new HBoxContainer();bc.AddChild(br);
        pause=B("Resume [Space]",Toggle);br.AddChild(pause);
        warp=new OptionButton{FocusMode=FocusModeEnum.None};foreach(var s in new[]{"1×","5×","10×","20×","40×","80×"})warp.AddItem(s);warp.Select(4);warp.ItemSelected+=i=>factor=new[]{1d,5d,10d,20d,40d,80d}[i];br.AddChild(warp);
        warpText=L("",14,Muted);br.AddChild(warpText);br.AddChild(new Control{SizeFlagsHorizontal=SizeFlags.ExpandFill});br.AddChild(L("20 Hz rigid body RK4 · complete state retained",14,Muted));status=L("",15,Gold);bc.AddChild(status);
    }
    double ActualWarp()=>Math.Min(factor,pair.PulseTime>0?5:pair.Mode!=G7PairMode.Latched&&pair.Read().Gap<6?5:80);
    void Run(Func<bool> f){if(f()){paused=false;accum=0;stopAt=double.PositiveInfinity;}Refresh();}
    void Toggle(){if(!pair.CanLatch&&!pair.Terminal){paused=!paused;Refresh();}}
    public override void _UnhandledKeyInput(InputEvent e){
        if(!ready||e is not InputEventKey{Pressed:true,Echo:false} k)return;
        if(k.Keycode==Key.Space)Toggle();else if(k.Keycode==Key.X){pair.CancelPulse();pair.StopRetreat();paused=true;accum=0;Refresh();}
    }
    public override void _Process(double dt){
        if(!ready||paused||pair.CanLatch||pair.Terminal||dt<=0)return;
        accum+=Math.Min(dt,.1)*ActualWarp();int steps=0;
        while(accum>=G7Coupled.StepSize&&steps++<200&&!pair.Terminal){
            var h=Math.Min(G7Coupled.StepSize,stopAt-pair.Time);
            if(h<=1e-8){paused=true;stopAt=double.PositiveInfinity;break;}
            bool pulse=pair.PulseTime>0,retreating=pair.Mode==G7PairMode.Retreat;var t=pair.Time;
            pair.Step(h);accum-=pair.Time-t;
            if(pulse&&pair.PulseTime<=0||retreating&&pair.RetreatAcquired||pair.Time>=stopAt-1e-7){paused=true;stopAt=double.PositiveInfinity;break;}
        }
        if(pair.Terminal)paused=true;if(paused)accum=0;display+=dt;if(display>.08||paused){display=0;Refresh();}
    }
    void Refresh(){
        var read=pair.Read();var m=pair.Mass;bool rigid=pair.IsRigid;bool soft=pair.CanLatch;bool runningPulse=pair.PulseTime>0;
        clock.Text=$"T+{Math.Floor(pair.Time/60):00}:{pair.Time%60:00.0}";
        var c=pair.Craft;var t=pair.Target;
        var orbit=new OrbitConic(rigid?new(pair.Pair.P,pair.Pair.V,0):new(c.P,c.V,pair.Fuel));
        var to=new OrbitConic(new(t.P,t.V,0));
        state.Text=$"{(rigid?"RIGID ASSEMBLY":soft?"SOFT CAPTURE":"INDEPENDENT BODIES")}\nRange        {read.Range,9:0.000} m\nPort gap     {read.Gap,9:0.000} m\nOpening (+)  {read.Opening,9:0.000} m/s\nOffset       {read.Offset,9:0.000} m\nRelative ω   {read.RelativeSpin,9:0.0000} rad/s\n\nPe           {(orbit.Peri-AscentAir.Radius)/1000,9:0.00} km\nAp           {(orbit.Apo-AscentAir.Radius)/1000,9:0.00} km\n"+(rigid?$"Rigid error  {read.PoseError:E2} m\nBody ω       {pair.Pair.Spin(m.I).Len,9:0.0000} rad/s":$"Target Pe    {(to.Peri-AscentAir.Radius)/1000,9:0.00} km\nTarget Ap    {(to.Apo-AscentAir.Radius)/1000,9:0.00} km");
        var i=rigid||soft?m.I:m.Craft.I;
        mass.Text=$"Chaser       {m.Craft.M,9:0.00} kg\nTarget       {G7Coupled.TargetMass,9:0.00} kg\n{(rigid||soft?"Combined":"Total")}     {m.M,9:0.00} kg\nFuel         {pair.Fuel,9:0.00} kg\nRCS pulse    {pair.AttitudeUsed,9:0.000} kg\nRetreat      {pair.TranslationUsed,9:0.000} kg\nLedger Δ     {pair.PeakLedger:E2} kg\n\n{(rigid||soft?"COMBINED":"CHASER")} INERTIA (kg m²)\nIxx {i.XX,14:0.0}\nIyy {i.YY,14:0.0}\nIzz {i.ZZ,14:0.0}\nIxy {i.XY,14:0.0}\nIxz {i.XZ,14:0.0}\nIyz {i.YZ,14:0.0}";
        latch.Disabled=!soft;undock.Disabled=!pair.CanRelease;plus.Disabled=minus.Disabled=!rigid||runningPulse||pair.Fuel<=.01;axis.Disabled=!rigid||runningPulse;duration.Editable=rigid&&!runningPulse;
        retreat.Disabled=!pair.CanRetreat;cancel.Disabled=!runningPulse&&pair.Mode!=G7PairMode.Retreat;coast60.Disabled=pause.Disabled=warp.Disabled=soft||pair.Terminal;
        pause.Text=paused?"Resume [Space]":"Pause [Space]";warpText.Text=$"Actual {ActualWarp():0}×";
        report.Text=pair.Release is {} release?$"RELEASE IMPULSE\n{release.Impulse.Len:0.00} N·s · {release.Opening:0.000} m/s opening\nLinear closure {release.LinearError:E2}\nAngular closure {release.AngularError:E2}\nSpring work {release.EnergyAdded:0.00} J\n\nTarget and chaser now propagate separately.":pair.Latch is {} lat?$"LATCH VERIFIED\nNo positional snap\nLinear closure {lat.Linear.Len:E2}\nAngular closure {lat.Angular.Len:E2}\nDissipated {lat.EnergyLoss:0.000000} J\nPulse left {pair.PulseTime:0.00} s\nTorque {pair.LastTorque.Len:0.0} N·m":$"SOFT CAPTURE\nLock the actual relative pose.\nThe latch equalizes spin and conserves total momentum.\nCombined mass includes the real upper stage and the 18 t training target.";
        status.Text=pair.Status+(paused?" · PAUSED":"");viewText.Text=rigid?"Gold point · combined centre of mass   |   RTN camera":soft?"Actual contact pose · hard latch awaits command":"Independent propagated positions and orientations · target-centred RTN camera";
        var f=Rtn.At(new(t.P,t.V,0));
        void Pose(Node3D n,G7Rigid b){n.Position=V(f.ToLocal(b.P-t.P));n.Basis=new Basis(V(f.ToLocal(b.Q.Rotate(G7FlightModel.East))),V(f.ToLocal(b.Q.Rotate(G7FlightModel.Up))),V(f.ToLocal(b.Q.Rotate(G7FlightModel.South))));}
        Pose(craft,c);Pose(target,t);var com=V(m.Craft.Com);foreach(var (p,mesh) in meshes)mesh.Position=p.Anchor-com;nose.Position=new Vector3(0,(float)pair.Source.PortY-.15f,0)-com;
        comMarker.Visible=rigid;if(rigid)comMarker.Position=V(f.ToLocal(pair.Pair.P-t.P));
        var mid=craft.Position*.5f;var dist=Math.Max(42f,craft.Position.Length()*1.35f);camera.Position=mid+new Vector3(.95f,.15f,1).Normalized()*dist;camera.LookAt(mid,Vector3.Up);
    }
    void VerifyUI(){
        try{
            VehiclePackage.Check(EntryCheck is {} e&&e.State==pair.Flight.State&&e.Time==pair.Time&&e.Contact==pair.Capture&&meshes.Count>0,"G7h actual capture scene handoff");EntryCheck=null;
            VehiclePackage.Check(!latch.Disabled&&undock.Disabled&&plus.Disabled,"G7h soft controls");
            latch.EmitSignal(Button.SignalName.Pressed);VehiclePackage.Check(pair.Mode==G7PairMode.Latched&&latch.Disabled&&!undock.Disabled&&!plus.Disabled&&comMarker.Visible,"G7h latch controls");
            coast60.EmitSignal(Button.SignalName.Pressed);for(int i=0;i<1200;i++)pair.Step();paused=true;Refresh();
            VehiclePackage.Check(pair.Read().PoseError<2e-8,"G7h coast locked");
            plus.EmitSignal(Button.SignalName.Pressed);VehiclePackage.Check(undock.Disabled&&!cancel.Disabled&&pair.PulseTime>0,"G7h pulse interlock");
            while(pair.PulseTime>0&&!pair.Terminal)pair.Step();paused=true;Refresh();
            VehiclePackage.Check(!undock.Disabled&&pair.AttitudeUsed>0,"G7h pulse complete");
            undock.EmitSignal(Button.SignalName.Pressed);VehiclePackage.Check(pair.Release.HasValue&&undock.Disabled&&!comMarker.Visible,"G7h physical release");
            for(int i=0;i<200;i++)pair.Step();Refresh();VehiclePackage.Check(!retreat.Disabled,"G7h retreat available");
            retreat.EmitSignal(Button.SignalName.Pressed);for(int i=0;i<20000&&!pair.RetreatAcquired&&!pair.Terminal;i++)pair.Step();paused=true;Refresh();
            VehiclePackage.Check(pair.RetreatAcquired&&pair.Read().Gap>=19.8&&retreat.Disabled,"G7h independent retreat acquired "+pair.Status+" "+pair.Read().Gap+" "+pair.Read().Offset+" "+pair.Read().Opening);
            GD.Print("G7H_UI PASS actual launch, rendezvous, capture, latch, combined coast and RCS, physical undock and retreat; real asset viewport");GetTree().Quit();
        }catch(Exception ex){GD.PushError(ex.ToString());GetTree().Quit(1);}
    }
}
