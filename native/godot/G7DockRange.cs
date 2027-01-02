using System;
using System.Linq;
using System.Collections.Generic;
using Godot;

public partial class G7DockRange:Control
{
    internal static (G7Maneuver Flight,G7Target Target)? Pending;
    internal static (G7State State,double Time,G7Target Target)? EntryCheck;
    static readonly Color Ink=new("edf4f7"),Cyan=new("74e3d8"),Muted=new("a9bcc8"),Gold=new("ffcc80");
    G7Docking dock=null!;
    Label clock=null!,state=null!,fuel=null!,status=null!,gates=null!,warpText=null!;
    Button a100=null!,a20=null!,capture=null!,hold=null!,manual=null!,armManual=null!,retreat=null!,back=null!,pause=null!,restart=null!,operations=null!;
    OptionButton warp=null!;
    G7DockMap map=null!;
    Node3D craft=null!;
    Camera3D camera=null!;
    readonly List<(VehiclePart Part,MeshInstance3D Mesh)> meshes=new();
    bool ready,paused=true;
    double factor=40,accum,display;
    public override void _Ready(){
        try{
            if(Pending is not {} incoming){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://OrbitLaunch.tscn");return;}
            Pending=null;dock=new(incoming.Flight,incoming.Target);BuildUI();ready=true;Refresh();
            if(OS.GetCmdlineUserArgs().Any(x=>x=="--g7g-ui-check"||x=="--g7h-ui-check"))Callable.From(VerifyUI).CallDeferred();
        }catch(Exception ex){GD.PushError(ex.ToString());GetTree().Quit(1);}
    }
    Label L(string s,int size,Color color,bool wrap=false){
        var l=new Label{Text=s,AutowrapMode=wrap?TextServer.AutowrapMode.WordSmart:TextServer.AutowrapMode.Off};
        l.AddThemeFontSizeOverride("font_size",size);l.AddThemeColorOverride("font_color",color);return l;
    }
    Button B(string s,Action a){var b=new Button{Text=s,FocusMode=FocusModeEnum.None,CustomMinimumSize=new(0,32)};b.Pressed+=a;return b;}
    PanelContainer Panel(Control root,LayoutPreset pos,float l,float r,float t,float b){
        var p=new PanelContainer();var style=new StyleBoxFlat{BgColor=new("101c29"),BorderColor=new("475e6d"),ContentMarginLeft=10,ContentMarginRight=10,ContentMarginTop=8,ContentMarginBottom=8,CornerRadiusTopLeft=6,CornerRadiusTopRight=6,CornerRadiusBottomLeft=6,CornerRadiusBottomRight=6};style.SetBorderWidthAll(1);p.AddThemeStyleboxOverride("panel",style);
        root.AddChild(p);p.SetAnchorsAndOffsetsPreset(pos);p.OffsetLeft=l;p.OffsetRight=r;p.OffsetTop=t;p.OffsetBottom=b;return p;
    }
    VBoxContainer Scroll(PanelContainer panel){var sc=new ScrollContainer{HorizontalScrollMode=ScrollContainer.ScrollMode.Disabled};panel.AddChild(sc);var c=new VBoxContainer{SizeFlagsHorizontal=SizeFlags.ExpandFill};sc.AddChild(c);return c;}
    void BuildUI(){
        var bg=new ColorRect{Color=new("080e1b"),MouseFilter=MouseFilterEnum.Ignore};AddChild(bg);bg.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);
        var header=Panel(this,LayoutPreset.TopWide,8,-8,8,56);var hb=new HBoxContainer();header.AddChild(hb);
        hb.AddChild(L("ORBITAL VENTURES  /  PROXIMITY FLIGHT",22,Ink));hb.AddChild(new Control{SizeFlagsHorizontal=SizeFlags.ExpandFill});hb.AddChild(L("G7g · LIVE RCS & CONTACT",15,Cyan));
        back=B("Return to rendezvous",Return);hb.AddChild(back);
        var left=Scroll(Panel(this,LayoutPreset.LeftWide,8,307,64,-86));
        clock=L("",22,Cyan);left.AddChild(clock);left.AddChild(L("MEASURED PORT STATE",15,Muted));state=L("",15,Ink);left.AddChild(state);left.AddChild(new HSeparator());
        left.AddChild(L("RCS & MASS LEDGER",15,Muted));fuel=L("",15,Ink);left.AddChild(fuel);
        var right=Scroll(Panel(this,LayoutPreset.RightWide,-331,-8,64,-86));
        right.AddChild(L("CLOSE-APPROACH CONTROL",16,Cyan));
        a100=B("Approach · 100 m",()=>Run(()=>dock.Approach(100)));right.AddChild(a100);
        a20=B("Approach · 20 m",()=>Run(()=>dock.Approach(20)));right.AddChild(a20);
        capture=B("Arm soft capture / dock assist",()=>Run(dock.Dock));right.AddChild(capture);
        hold=B("Hold current position",()=>Run(dock.HoldHere));right.AddChild(hold);
        manual=B("Manual translation",()=>Run(dock.Manual));right.AddChild(manual);
        armManual=B("Arm manual capture",()=>Run(dock.ArmManual));right.AddChild(armManual);
        retreat=B("Abort / retreat [X]",()=>Run(dock.Retreat));right.AddChild(retreat);
        restart=B("New launch",()=>GetTree().ChangeSceneToFile("res://OrbitLaunch.tscn"));right.AddChild(restart);restart.Visible=false;
        operations=B("Open docked operations",OpenOperations);right.AddChild(operations);operations.Visible=false;
        right.AddChild(L("W/S along-track · A/D radial\nQ/E normal · attitude auto-tracks",14,Muted,true));
        right.AddChild(new HSeparator());gates=L("",14,Ink,true);gates.CustomMinimumSize=new(278,0);right.AddChild(gates);
        var center=new VBoxContainer();AddChild(center);center.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);center.OffsetLeft=315;center.OffsetRight=-339;center.OffsetTop=64;center.OffsetBottom=-86;
        var sub=new SubViewportContainer{Stretch=true,SizeFlagsVertical=SizeFlags.ExpandFill,MouseFilter=MouseFilterEnum.Ignore,CustomMinimumSize=new(0,235)};center.AddChild(sub);
        var vp=new SubViewport{OwnWorld3D=true,RenderTargetUpdateMode=SubViewport.UpdateMode.Always,HandleInputLocally=false};sub.AddChild(vp);
        var world=new Node3D();vp.AddChild(world);
        world.AddChild(new WorldEnvironment{Environment=new Godot.Environment{BackgroundMode=Godot.Environment.BGMode.Color,BackgroundColor=new("081322"),AmbientLightSource=Godot.Environment.AmbientSource.Color,AmbientLightColor=new("bdcce5"),AmbientLightEnergy=.65f}});
        var sun=new DirectionalLight3D{RotationDegrees=new(-35,-25,0),LightEnergy=1.4f};world.AddChild(sun);
        craft=new Node3D();world.AddChild(craft);
        foreach(var p in dock.Flight.Vehicle.Parts.Where(x=>x.Stage==1&&(dock.Flight.Hood||x.Half<0))){var m=new MeshInstance3D{Mesh=p.Mesh};craft.AddChild(m);meshes.Add((p,m));}
        var marker=Body(new CylinderMesh{TopRadius=.54f,BottomRadius=.54f,Height=.30f},new("56c7c8"),new(0,(float)dock.PortY-.15f,0));craft.AddChild(marker);
        var target=new Node3D();world.AddChild(target);
        target.AddChild(Body(new CylinderMesh{TopRadius=2.5f,BottomRadius=2.5f,Height=8,RadialSegments=48},new("aeb7c2"),Vector3.Zero));
        target.AddChild(Body(new CylinderMesh{TopRadius=.7f,BottomRadius=.7f,Height=.62f,RadialSegments=32},new("e9bd70"),new(0,-4.31f,0)));
        foreach(float x in new[]{-5.5f,5.5f})target.AddChild(Body(new BoxMesh{Size=new(6,2.5f,.13f)},new("244f91"),new(x,0,0)));
        camera=new Camera3D{Near=.05f,Far=12000,Fov=48,Current=true};world.AddChild(camera);
        map=new G7DockMap{CustomMinimumSize=new(0,216),MouseFilter=MouseFilterEnum.Ignore,ClipContents=true};center.AddChild(map);
        var bottom=Panel(this,LayoutPreset.BottomWide,8,-8,-78,-8);var bc=new VBoxContainer();bottom.AddChild(bc);var row=new HBoxContainer();bc.AddChild(row);
        pause=B("Resume [Space]",Toggle);row.AddChild(pause);
        warp=new OptionButton{FocusMode=FocusModeEnum.None};foreach(var x in new[]{"1×","5×","10×","20×","40×","80×"})warp.AddItem(x);warp.Select(4);warp.ItemSelected+=i=>factor=new[]{1d,5d,10d,20d,40d,80d}[i];row.AddChild(warp);
        warpText=L("",14,Muted);row.AddChild(warpText);row.AddChild(new Control{SizeFlagsHorizontal=SizeFlags.ExpandFill});row.AddChild(L("20 Hz RCS · finite propellant · contact impulse",14,Muted));
        status=L("",15,Gold);bc.AddChild(status);
    }
    static MeshInstance3D Body(Mesh m,Color c,Vector3 p)=>new(){Mesh=m,Position=p,MaterialOverride=new StandardMaterial3D{AlbedoColor=c,Metallic=.3f,Roughness=.65f}};
    static Vector3 V(D3 a)=>new((float)a.X,(float)a.Y,(float)a.Z);
    double ActualWarp()=>Math.Min(factor,dock.Mode==G7DockMode.Manual?1:dock.Read().Gap<6?2:dock.Read().Gap<35?10:80);
    void Run(Func<bool> a){if(a()){paused=false;accum=0;}Refresh();}
    void Toggle(){if(!dock.Terminal){paused=!paused;Refresh();}}
    void OpenOperations(){
        if(dock.Contact is not {Captured:true})return;
        G7CoupledRange.Pending=dock;GetTree().ChangeSceneToFile("res://G7CoupledRange.tscn");
    }
    void Return(){
        if(!dock.CanReturn)return;
        dock.Sync();G7RendezvousRange.Pending=dock.Flight;G7RendezvousRange.PendingTarget=dock.Target;GetTree().ChangeSceneToFile("res://G7RendezvousRange.tscn");
    }
    public override void _Process(double dt){
        if(!ready||paused||dock.Terminal||dt<=0)return;
        double K(Key p,Key n)=>(Input.IsPhysicalKeyPressed(p)?1:0)-(Input.IsPhysicalKeyPressed(n)?1:0);
        var cmd=new D3(K(Key.D,Key.A),K(Key.W,Key.S),K(Key.E,Key.Q));
        accum+=Math.Min(dt,.1)*ActualWarp();int steps=0;
        while(accum>=G7Docking.StepSize&&steps++<200&&!dock.Terminal){
            var before=dock.HoldAcquired;dock.Step(G7Docking.StepSize,cmd);accum-=G7Docking.StepSize;
            if(!before&&dock.HoldAcquired){paused=true;break;}
        }
        if(dock.Terminal)paused=true;
        if(paused)accum=0;display+=dt;if(display>.08||paused){display=0;Refresh();}
    }
    public override void _UnhandledKeyInput(InputEvent e){
        if(!ready||e is not InputEventKey{Pressed:true,Echo:false} k)return;
        if(k.Keycode==Key.Space)Toggle();else if(k.Keycode==Key.X)Run(dock.Retreat);
    }
    void Refresh(){
        var r=dock.Contact?.Before??dock.Read();var s=dock.State;var c=dock.Contact;
        clock.Text=$"T+{Math.Floor(dock.Time/60):00}:{dock.Time%60:00.0}";
        state.Text=$"{dock.Target.Name}\nCentre range  {r.Center.Len,9:0.00} m\nPort gap      {r.Gap,9:0.00} m\nClosing (+)   {r.Closing,9:0.000} m/s\nOffset        {r.Offset,9:0.000} m\nTilt          {r.Tilt,9:0.00}°\nRoll          {r.Roll,9:0.00}°\nSpin error    {r.AngularError,9:0.000} rad/s\n\nRadial port   {r.Port.X,9:0.00} m\nNormal port   {r.Port.Z,9:0.00} m\nRadial speed  {r.PortVelocity.X,9:0.000} m/s\nNormal speed  {r.PortVelocity.Z,9:0.000} m/s";
        fuel.Text=$"Remaining     {s.Fuel,9:0.00} kg\nTranslation   {dock.TranslationUsed,9:0.00} kg\nAttitude      {dock.AttitudeUsed,9:0.00} kg\nForce         {dock.LastForce.Len,9:0.0} N\nTorque        {dock.LastTorque.Len,9:0.0} Nm\nLedger Δ      {Math.Abs(dock.Flight.FuelError):0.000000} kg";
        a100.Disabled=!dock.CanApproach(100);a20.Disabled=!dock.CanApproach(20);capture.Disabled=!dock.CanDock()||dock.Armed;armManual.Disabled=dock.Mode!=G7DockMode.Manual||dock.Armed||!dock.CanDock();hold.Disabled=manual.Disabled=retreat.Disabled=dock.Terminal;back.Disabled=!dock.CanReturn;restart.Visible=dock.Terminal;operations.Visible=dock.Contact is {Captured:true};
        pause.Disabled=warp.Disabled=dock.Terminal;pause.Text=paused?"Resume [Space]":"Pause [Space]";warpText.Text=$"Actual {ActualWarp():0}×";
        gates.Text=c is {} hit?$"CONTACT RESULT\n{hit.Verdict}\nImpulse {hit.Impulse.Len:0.00} N·s\nPoint residual {hit.RelativeAfter:0.000000} m/s\nLinear Δ {hit.LinearError:E2}\nAngular Δ {hit.AngularError:E2}\n{(hit.Captured?"Continue in docked operations.":"Simulation stops at first contact.")}":$"CAPTURE LIMITS\nOffset ≤ 0.25 m\nTilt / roll ≤ 5°\nClosing 0.02–0.25 m/s\nLateral speed ≤ 0.08 m/s\nRelative spin ≤ 0.02 rad/s\n\n{(dock.Armed?"CAPTURE ARMED":dock.CanDock()?"Capture assist available":"Capture inhibited")}\nTraining target · 18 t\n6-axis translation / attitude RCS";
        status.Text=dock.Status+(dock.Terminal?"":paused?" · PAUSED":"");
        var f=Rtn.At(dock.Target.At(dock.Time));var q=s.Q;
        craft.Position=V(r.Center);craft.Basis=new Basis(V(f.ToLocal(q.Rotate(G7FlightModel.East))),V(f.ToLocal(q.Rotate(G7FlightModel.Up))),V(f.ToLocal(q.Rotate(G7FlightModel.South))));
        var com=V(dock.Mass.Com);foreach(var (p,m) in meshes)m.Position=p.Anchor-com;
        var nose=(MeshInstance3D)craft.GetChild(craft.GetChildCount()-1);nose.Position=new Vector3(0,(float)dock.PortY-.15f,0)-com;
        var middle=craft.Position*.5f;var dist=Math.Max(41f,craft.Position.Length()*1.28f);
        camera.Position=middle+new Vector3(.95f,.15f,1).Normalized()*dist;camera.LookAt(middle,Vector3.Up);
        map.Readout=r;map.Armed=dock.Armed;map.QueueRedraw();
    }
    void VerifyUI(){
        try{
            VehiclePackage.Check(EntryCheck is {} e&&e.State==dock.State&&e.Time==dock.Time&&e.Target==dock.Target&&map.Size.X>100&&meshes.Count>0,"G7g scene exact entry");EntryCheck=null;
            VehiclePackage.Check(!a100.Disabled&&a20.Disabled&&capture.Disabled,"G7g entry interlocks");
            a100.EmitSignal(Button.SignalName.Pressed);
            void UntilHold(){for(int i=0;i<50000&&!dock.HoldAcquired&&!dock.Terminal;i++)dock.Step();paused=true;Refresh();VehiclePackage.Check(dock.HoldAcquired&&!dock.Terminal,"G7g scene reached hold");}
            UntilHold();VehiclePackage.Check(!a20.Disabled&&capture.Disabled&&back.Disabled,"G7g 100m controls");
            a20.EmitSignal(Button.SignalName.Pressed);UntilHold();VehiclePackage.Check(!capture.Disabled,"G7g 20m controls");
            capture.EmitSignal(Button.SignalName.Pressed);VehiclePackage.Check(dock.Armed,"G7g armed");
            for(int i=0;i<10000&&!dock.Terminal;i++)dock.Step();paused=true;Refresh();
            VehiclePackage.Check(dock.Contact is {Captured:true}&&capture.Disabled&&manual.Disabled&&armManual.Disabled&&back.Disabled&&restart.Visible,"G7g terminal controls");
            if(OS.GetCmdlineUserArgs().Contains("--g7h-ui-check")){VehiclePackage.Check(operations.Visible,"G7h operations available");G7CoupledRange.EntryCheck=(dock.State,dock.Time,dock.Contact!.Value);operations.EmitSignal(Button.SignalName.Pressed);return;}
            GD.Print("G7G_UI PASS actual ascent to rendezvous to close approach; 100 m and 20 m holds, live capture, terminal interlocks and actual asset viewport");GetTree().Quit();
        }catch(Exception ex){GD.PushError(ex.ToString());GetTree().Quit(1);}
    }
}
