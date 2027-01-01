using Godot;
using System;
using System.Globalization;
using System.Linq;

// Target-plane alignment instrument; coordinates and scales derive from the
// exact live port offset, rather than decorative/canned sight animation.
public partial class DockSight : Control
{
    internal RendezvousModel? Sim;
    public override void _Draw(){
        DrawRect(new Rect2(Vector2.Zero,Size),new Color("091521"));if(Sim==null)return;
        var w=Sim.Read();var c=Size*.5f;float r=Math.Min(Size.X,Size.Y)*.40f;
        var grid=new Color("3d6377");var cyan=new Color("8ee8d8");var gold=new Color("ffce83");
        DrawArc(c,r,0,Mathf.Tau,80,grid,1.5f,true);DrawLine(c-new Vector2(r,0),c+new Vector2(r,0),grid,1,true);DrawLine(c-new Vector2(0,r),c+new Vector2(0,r),grid,1,true);
        double full=Math.Max(.5,Math.Max(w.Offset*1.1,Math.Abs(w.Gap)*.07));
        DrawArc(c,(float)(r*.25/full),0,Mathf.Tau,40,cyan,2,true);
        var pos=c+new Vector2((float)(w.Port.X/full*r),(float)(-w.Port.Z/full*r));DrawCircle(pos,5,gold);
        var attitude=new Vector2((float)(Sim.Yaw*180/Math.PI/20*r),(float)(-Sim.Pitch*180/Math.PI/20*r));attitude=attitude.LimitLength(r);
        var q=c+attitude;DrawLine(q-new Vector2(8,0),q+new Vector2(8,0),Colors.White,2);DrawLine(q-new Vector2(0,8),q+new Vector2(0,8),Colors.White,2);
        var font=ThemeDB.FallbackFont;
        DrawString(font,new Vector2(8,17),"PORT ALIGNMENT",HorizontalAlignment.Left,-1,13,cyan);
        DrawString(font,new Vector2(8,Size.Y-9),$"±{full:F2} m  ·  dot: offset  cross: tilt",HorizontalAlignment.Left,-1,12,new Color("a9bcc8"));
    }
}
public partial class RendezvousRange : Control
{
    internal static OrbitSession? Source;
    static readonly Color Ink=new("edf4f7"),Muted=new("a9bcc8"),Cyan=new("74e3d8"),Gold=new("ffcc80");
    RendezvousModel sim=null!;
    OrbitSession? reference;
    Label status=null!,telemetry=null!,ledger=null!,clock=null!,viewLabel=null!,limits=null!,guide=null!;
    Button resume=null!,transfer=null!,dock=null!,brake=null!,abort=null!,manual=null!;
    OptionButton scenario=null!,rate=null!;
    CheckButton fine=null!;
    DockSight sight=null!;
    SubViewport world=null!;
    Node3D station=null!,craft=null!,jet=null!;
    Camera3D cam=null!;
    bool running,ready,portView,hasFocus=true;
    internal static OrbitSession? HandoffIdentity;
    internal static OrbitState HandoffState;
    internal static double HandoffTime;
    double accumulator,refresh,warp=1;
    D3 held,heldTurn;
    public override void _Ready(){
        CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
        try{
            reference=Source;Source=null;Build();Reset();ready=true;
            if(OS.GetCmdlineUserArgs().Contains("--g5b-ui-check")){CheckAfterLayout();return;}
            if(OS.GetCmdlineUserArgs().Contains("--g5b-handoff-check")){
                VehiclePackage.Check(reference!=null&&reference.Conic.Safe&&reference.InitialTime>400&&sim.Epoch==reference.Time,"G5b real ascent reference");
                HandoffIdentity=reference;HandoffState=reference!.State;HandoffTime=reference.Time;
                scenario.Select(1);Reset();sim.Approach();for(int i=0;i<8000&&!sim.Terminal;i++)sim.Advance(.05);VehiclePackage.Check(sim.Latched,"G5b reference scenario capture");
                ReturnOrbit();return;
            }
        }catch(Exception ex){GD.PushError(ex.ToString());GetTree().Quit(1);}
    }
    static PanelContainer Panel(){
        var st=new StyleBoxFlat{BgColor=new("0d1c28"),BorderColor=new("30495b"),CornerRadiusTopLeft=7,CornerRadiusTopRight=7,CornerRadiusBottomLeft=7,CornerRadiusBottomRight=7,ContentMarginLeft=11,ContentMarginRight=11,ContentMarginTop=8,ContentMarginBottom=8};st.SetBorderWidthAll(1);
        var p=new PanelContainer();p.AddThemeStyleboxOverride("panel",st);return p;
    }
    static Label L(string t,int size=15,Color? color=null,bool wrap=false){
        var l=new Label{Text=t,AutowrapMode=wrap?TextServer.AutowrapMode.WordSmart:TextServer.AutowrapMode.Off};l.AddThemeFontSizeOverride("font_size",size);l.AddThemeColorOverride("font_color",color??Ink);return l;
    }
    static Button B(string t,Action a){var b=new Button{Text=t,FocusMode=FocusModeEnum.None,CustomMinimumSize=new(76,34)};b.Pressed+=a;return b;}
    static OptionButton Opt(params string[] items){var o=new OptionButton{FocusMode=FocusModeEnum.None,CustomMinimumSize=new(112,34)};foreach(var i in items)o.AddItem(i);return o;}
    static Control Spacer()=>new(){SizeFlagsHorizontal=SizeFlags.ExpandFill};
    void Build(){
        SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);
        var bg=new ColorRect{Color=new("08111b"),MouseFilter=MouseFilterEnum.Ignore};AddChild(bg);bg.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);
        var main=new VBoxContainer();AddChild(main);main.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);main.OffsetLeft=10;main.OffsetRight=-10;main.OffsetTop=10;main.OffsetBottom=-10;main.AddThemeConstantOverride("separation",8);
        var hp=Panel();main.AddChild(hp);var head=new HBoxContainer();hp.AddChild(head);head.AddChild(L("ORBITAL VENTURES / RENDEZVOUS",22,Cyan));head.AddChild(Spacer());
        scenario=Opt("Far intercept · 1 km","Close approach · 35 m","Fast contact · 2.5 m");head.AddChild(scenario);scenario.ItemSelected+=i=>Reset();
        head.AddChild(B("Reset",Reset));head.AddChild(B("Orbital flight",ReturnOrbit));head.AddChild(B("New launch",()=>{GetTree().ChangeSceneToFile("res://OrbitLaunch.tscn");}));
        var mid=new HBoxContainer{SizeFlagsVertical=SizeFlags.ExpandFill};mid.AddThemeConstantOverride("separation",8);main.AddChild(mid);
        var lp=Panel();lp.CustomMinimumSize=new(276,0);mid.AddChild(lp);var lc=new VBoxContainer();lp.AddChild(lc);
        clock=L("",22,Cyan);lc.AddChild(clock);status=L("",15,Gold,true);status.CustomMinimumSize=new(252,51);lc.AddChild(status);
        lc.AddChild(L("RELATIVE NAVIGATION",16,Cyan));telemetry=L("",16);lc.AddChild(telemetry);
        sight=new DockSight{CustomMinimumSize=new(248,206),SizeFlagsVertical=SizeFlags.ExpandFill,ClipContents=true};lc.AddChild(sight);
        var cp=Panel();cp.SizeFlagsHorizontal=SizeFlags.ExpandFill;mid.AddChild(cp);var cv=new VBoxContainer();cp.AddChild(cv);
        var vh=new HBoxContainer();cv.AddChild(vh);viewLabel=L("EXTERNAL VIEW",15,Cyan);vh.AddChild(viewLabel);vh.AddChild(Spacer());vh.AddChild(B("Camera",()=>{portView=!portView;Paint();}));
        var container=new SubViewportContainer{Stretch=true,SizeFlagsVertical=SizeFlags.ExpandFill,SizeFlagsHorizontal=SizeFlags.ExpandFill,CustomMinimumSize=new(350,270),MouseFilter=MouseFilterEnum.Ignore};
        cv.AddChild(container);world=new SubViewport{Size=new(700,490),OwnWorld3D=true,RenderTargetUpdateMode=SubViewport.UpdateMode.Always,Msaa3D=Viewport.Msaa.Msaa2X};container.AddChild(world);BuildWorld();
        guide=L("Training geometry, metres to scale. R/T/N: radial / along-track / orbit-normal.",13,Muted,true);cv.AddChild(guide);
        var rp=Panel();rp.CustomMinimumSize=new(306,0);mid.AddChild(rp);var rc=new VBoxContainer();rp.AddChild(rc);
        rc.AddChild(L("FLIGHT CONTROL",17,Cyan));
        transfer=B("Plan intercept · 600 s",()=>Start(sim.Rendezvous(),"Intercept requires >40 m separation"));rc.AddChild(transfer);
        dock=B("Dock assist",()=>Start(sim.Approach(),"Approach requires safe local range and speed"));rc.AddChild(dock);
        var rr=new HBoxContainer();rc.AddChild(rr);brake=B("Brake",()=>{sim.Brake();running=true;Refresh();});abort=B("Abort",()=>{sim.Abort();running=true;Refresh();});manual=B("Manual",()=>{sim.Manual();warp=1;rate.Select(0);running=true;Refresh();});foreach(var b in new[]{brake,abort,manual}){b.SizeFlagsHorizontal=SizeFlags.ExpandFill;rr.AddChild(b);}
        rc.AddChild(new HSeparator());rc.AddChild(L("MANUAL RCS · HOLD KEYS",15,Cyan));
        var pads=new GridContainer{Columns=3};rc.AddChild(pads);
        Pad(pads,"A  Left",new(-1,0,0));Pad(pads,"W  Fwd",new(0,1,0));Pad(pads,"D  Right",new(1,0,0));
        Pad(pads,"F  Down",new(0,0,-1));Pad(pads,"S  Back",new(0,-1,0));Pad(pads,"R  Up",new(0,0,1));
        var turn=new GridContainer{Columns=2};rc.AddChild(turn);Pad(turn,"←  Yaw left",new(-1,0,0),true);Pad(turn,"Yaw right  →",new(1,0,0),true);Pad(turn,"↑  Pitch up",new(0,0,1),true);Pad(turn,"Pitch down  ↓",new(0,0,-1),true);
        fine=new CheckButton{Text="Fine jets · 25%",ButtonPressed=true,FocusMode=FocusModeEnum.None};rc.AddChild(fine);
        rc.AddChild(new HSeparator());rc.AddChild(L("CONTACT LIMITS",15,Cyan));limits=L("",14,Ink,true);limits.CustomMinimumSize=new(280,0);rc.AddChild(limits);
        rc.AddChild(new HSeparator());ledger=L("",14,Ink,true);ledger.CustomMinimumSize=new(280,0);rc.AddChild(ledger);
        var fp=Panel();main.AddChild(fp);var fc=new VBoxContainer();fp.AddChild(fc);var fr=new HBoxContainer();fc.AddChild(fr);
        resume=B("Run [Space]",Toggle);fr.AddChild(resume);rate=Opt("1×","5×","20×","50×");fr.AddChild(rate);rate.ItemSelected+=i=>warp=new[]{1d,5d,20d,50d}[i];fr.AddChild(Spacer());
        fr.AddChild(L("Separate training craft · no career mutation",15,Muted));
        fc.AddChild(L("Finite RCS, independent inertial orbits, two-axis pointing, measured contact gate. Time warp limited to 1× near contact; no post-latch assembly dynamics.",13,Muted,true));
    }
    void Pad(Container row,string label,D3 d,bool turning=false){
        var b=new Button{Text=label,FocusMode=FocusModeEnum.None,SizeFlagsHorizontal=SizeFlags.ExpandFill,CustomMinimumSize=new(85,30)};row.AddChild(b);
        b.ButtonDown+=()=>{if(!sim.Terminal){if(turning)heldTurn=d;else held=d;sim.Manual();running=true;rate.Select(0);warp=1;hasFocus=true;}};
        b.ButtonUp+=()=>{if(turning)heldTurn=default;else held=default;};
    }
    static StandardMaterial3D Mat(string color,float metallic=0,bool glow=false)=>new(){AlbedoColor=new Color(color),Metallic=metallic,Roughness=.65f,ShadingMode=glow?BaseMaterial3D.ShadingModeEnum.Unshaded:BaseMaterial3D.ShadingModeEnum.PerPixel};
    static void Mesh(Node3D p,Mesh mesh,Vector3 pos,StandardMaterial3D material,Vector3 rot=default){
        p.AddChild(new MeshInstance3D{Mesh=mesh,Position=pos,RotationDegrees=rot,MaterialOverride=material});
    }
    void BuildWorld(){
        world.AddChild(new WorldEnvironment{Environment=new Godot.Environment{BackgroundMode=Godot.Environment.BGMode.Color,BackgroundColor=new("050912"),AmbientLightSource=Godot.Environment.AmbientSource.Color,AmbientLightColor=new("c2d5e8"),AmbientLightEnergy=.65f}});
        world.AddChild(new DirectionalLight3D{RotationDegrees=new(-37,-53,0),LightColor=new("fff1d8"),LightEnergy=2.1f});
        cam=new Camera3D{Current=true,Fov=43,Near=.035f,Far=20000};world.AddChild(cam);
        station=new Node3D();craft=new Node3D();world.AddChild(station);world.AddChild(craft);
        var metal=Mat("aab9c3",.45f);var pale=Mat("e0e6e4",.15f);var dark=Mat("384452",.4f);var gold=Mat("b79357",.25f);var blue=Mat("1e426c",.5f);var lit=Mat("63e6da",0,true);
        void Cylinder(Node3D n,float r1,float r2,float len,float z,StandardMaterial3D mat)=>Mesh(n,new CylinderMesh{TopRadius=r1,BottomRadius=r2,Height=len,RadialSegments=48},new(0,0,z),mat,new(90,0,0));
        void Ring(Node3D n,float r,float z,StandardMaterial3D mat)=>Mesh(n,new TorusMesh{InnerRadius=r-.085f,OuterRadius=r+.085f,Rings=32,RingSegments=12},new(0,0,z),mat,new(90,0,0));
        Cylinder(station,1.55f,1.55f,8,0,pale);Cylinder(station,.85f,1.55f,.9f,4,metal);Cylinder(station,.72f,.72f,.20f,4.52f,dark);Ring(station,.7f,4.62f,lit);
        for(int i=0;i<5;i++)Ring(station,1.56f,-3.5f+i*1.7f,metal);
        Mesh(station,new BoxMesh{Size=new(1.7f,3.8f,2.1f)},new(0,3.0f,-.2f),pale);
        Mesh(station,new BoxMesh{Size=new(10,.32f,.32f)},new(0,0,-2.5f),dark);
        foreach(int side in new[]{-1,1}){
            Mesh(station,new BoxMesh{Size=new(9.4f,6.8f,.12f)},new(side*9.1f,0,-2.5f),blue);
            for(int i=0;i<9;i++)Mesh(station,new BoxMesh{Size=new(.035f,6.82f,.16f)},new(side*(4.55f+i*1.13f),0,-2.5f),metal);
            for(int j=-3;j<=3;j++)Mesh(station,new BoxMesh{Size=new(9.45f,.035f,.16f)},new(side*9.1f,j*1.1f,-2.5f),metal);
        }
        Cylinder(craft,1.3f,1.3f,2.3f,.9f,pale);Cylinder(craft,1.3f,.62f,2.4f,-1.45f,metal);Cylinder(craft,.62f,.62f,.15f,-2.595f,dark);Ring(craft,.62f,-2.67f,lit);
        Ring(craft,1.3f,1.8f,gold);Cylinder(craft,1.1f,1.1f,.3f,2.15f,dark);
        for(int i=0;i<4;i++){float a=i*Mathf.Pi/2;var p=new Vector3(Mathf.Cos(a)*1.32f,Mathf.Sin(a)*1.32f,.7f);Mesh(craft,new BoxMesh{Size=new(.27f,.27f,.55f)},p,dark);}
        jet=new Node3D();world.AddChild(jet);Mesh(jet,new CylinderMesh{TopRadius=.10f,BottomRadius=.015f,Height=1.4f,RadialSegments=12},new(0,-.7f,0),Mat("9dd9ff",0,true));
    }
    static Vector3 P(D3 v)=>new((float)v.X,(float)v.Z,(float)-v.Y);
    void Paint(){
        var w=sim.Read();craft.Position=P(w.Position);
        craft.Quaternion=new Quaternion(Vector3.Up,(float)-sim.Yaw)*new Quaternion(Vector3.Right,(float)sim.Pitch);
        jet.Visible=sim.Jet.Len>.4&&!sim.Terminal&&running;
        if(jet.Visible){jet.Position=craft.Position-P(sim.Jet.Unit)*1.35f;jet.Quaternion=new Quaternion(Vector3.Up,P(sim.Jet.Unit).Normalized());}
        bool port=portView&&w.Gap<100;
        if(port){cam.Position=P(w.Port)+P(w.Nose)*.08f;cam.LookAt(cam.Position+P(w.Nose)*10,Vector3.Up);}
        else{
            var center=craft.Position*.5f;
            float dist=Math.Max(26,(float)w.Position.Len*1.15f);
            cam.Position=center+new Vector3(dist*.67f,dist*.44f,dist*.60f);cam.LookAt(center,Vector3.Up);
        }
        viewLabel.Text=port?"PORT CAMERA":"EXTERNAL VIEW · target-relative";
        guide.Text=w.Position.Len>100?"True-scale vehicles appear small at range. Use telemetry for intercept; port view available inside 100 m.":"True-scale training geometry · cyan rings mark the opposing ports.";
        sight.QueueRedraw();
    }
    void Reset(){
        sim=RendezvousModel.Create(scenario.Selected,reference);sight.Sim=sim;running=false;portView=false;accumulator=0;held=heldTurn=default;warp=1;rate.Select(0);Paint();Refresh();
    }
    void ReturnOrbit(){OrbitSession.Pending=reference;GetTree().ChangeSceneToFile("res://OrbitalRange.tscn");}
    void Start(bool ok,string fail){if(ok){running=true;if(sim.Mode==RendezvousMode.Departure){rate.Select(3);warp=50;}}else sim.Status=fail;Refresh();}
    void Toggle(){if(!sim.Terminal){running=!running;held=heldTurn=default;}Refresh();}
    bool KeyDown(Key k)=>hasFocus&&Input.IsPhysicalKeyPressed(k);
    public override void _Notification(int what){
        if(what==NotificationApplicationFocusOut){hasFocus=false;running=false;held=heldTurn=default;}
        if(what==NotificationApplicationFocusIn)hasFocus=true;
    }
    public override void _Process(double delta){
        if(!ready)return;
        D3 keys=new((KeyDown(Key.D)?1:0)-(KeyDown(Key.A)?1:0),(KeyDown(Key.W)?1:0)-(KeyDown(Key.S)?1:0),(KeyDown(Key.R)?1:0)-(KeyDown(Key.F)?1:0));
        D3 turns=new((KeyDown(Key.Right)?1:0)-(KeyDown(Key.Left)?1:0),0,(KeyDown(Key.Up)?1:0)-(KeyDown(Key.Down)?1:0));
        if(running&&!sim.Terminal){
            if(keys.Len+turns.Len+held.Len+heldTurn.Len>0){warp=1;rate.Select(0);sim.Manual();}
            double actual=sim.Read().Gap<5?1:sim.Read().Gap<60?Math.Min(warp,5):warp;
            accumulator+=Math.Min(.12,delta)*actual;
            int bounces=sim.Bounces;
            int steps=0;while(accumulator>=RendezvousModel.Step&&steps++<120&&!sim.Terminal){
                var previous=sim.Mode;sim.Advance(RendezvousModel.Step,keys+held,turns+heldTurn,fine.ButtonPressed);accumulator-=RendezvousModel.Step;
                if(sim.Bounces>bounces){rate.Select(0);warp=1;accumulator=0;break;}
                if(sim.Mode==RendezvousMode.Hold&&previous!=RendezvousMode.Hold){rate.Select(0);warp=1;running=false;accumulator=0;break;}
            }
            if(sim.Terminal){running=false;accumulator=0;}
        }
        refresh+=delta;if(refresh>.075){refresh=0;Paint();Refresh();}
    }
    void Refresh(){
        var w=sim.Read();clock.Text=$"T+ {TimeSpan.FromSeconds(sim.Time):mm\\:ss}  /  {sim.Mode}";
        status.Text=sim.Status+(sim.Craft.Fuel<.00001?" · RCS EMPTY":"");telemetry.Text=$"Port gap       {w.Gap:F2} m\nClosing         {w.Closing:F3} m/s\nLateral offset  {w.Offset:F3} m\nLateral speed   {w.Slip:F3} m/s\nPort tilt        {w.Tilt:F1}°\nRadial          {w.Position.X:F2} m\nAlong-track     {w.Position.Y:F2} m\nNormal          {w.Position.Z:F2} m";
        limits.Text=$"0.03–0.35 m/s closing   ·   ≤0.10 slip\n≤0.25 m offset   ·   ≤5° tilt\n{(!sim.LatchArmed?"Latches inhibited":w.Gap<5?w.Verdict:"Acquire port from behind")}";
        ledger.Text=$"RCS fuel {sim.Craft.Fuel:F2} / 150 kg\nSpent {sim.Consumed:F3} kg  ·  Δv {sim.DeltaV:F1} m/s\nRebounds {sim.Bounces}   ·   target {((sim.Target.P.Len-OrbitConic.R)/1000):F1} km";
        resume.Text=running?"Pause [Space]":"Run [Space]";resume.Disabled=sim.Terminal;transfer.Disabled=sim.Terminal||w.Gap<40||w.Position.Len>5000;
        dock.Disabled=sim.Terminal||w.Gap<.1||w.Gap>65||w.Offset>15||w.Velocity.Len>2;brake.Disabled=abort.Disabled=manual.Disabled=sim.Terminal;
    }
    async void CheckAfterLayout(){
        try{await ToSignal(GetTree(),SceneTree.SignalName.ProcessFrame);await ToSignal(GetTree(),SceneTree.SignalName.ProcessFrame);await ToSignal(GetTree(),SceneTree.SignalName.ProcessFrame);Check();GetTree().Quit();}catch(Exception ex){GD.PushError(ex.ToString());GetTree().Quit(1);}
    }
    void Check(){
        var layout=GetChildren().OfType<VBoxContainer>().Single();
        GD.Print($"G5B_LAYOUT minimum={layout.GetCombinedMinimumSize()} viewport={GetViewportRect().Size}");
        VehiclePackage.Check(layout.GetCombinedMinimumSize().X<=1346&&layout.GetCombinedMinimumSize().Y<=748,"G5b UI minimum fits 1366x768");
        VehiclePackage.Check(world.GetCamera3D()==cam&&sight.Sim==sim&&station.GetChildCount()>20&&craft.GetChildCount()>5,"G5b scene geometry");
        scenario.Select(1);Reset();dock.EmitSignal(Button.SignalName.Pressed);
        VehiclePackage.Check(running&&sim.Mode==RendezvousMode.Approach,"G5b dock control");
        for(int i=0;i<8000&&!sim.Terminal;i++)sim.Advance(.05);
        Paint();Refresh();VehiclePackage.Check(sim.Latched&&resume.Disabled&&status.Text.Contains("CAPTURE"),"G5b scene terminal");
        Reset();VehiclePackage.Check(!sim.Terminal&&!running,"G5b reset");
        GD.Print("G5B_UI PASS 3D view, alignment instrument, assist control, capture display and reset");
    }
    public override void _UnhandledInput(InputEvent e){if(e is InputEventKey{Pressed:true,Echo:false} k){if(k.Keycode==Key.Space)Toggle();if(k.Keycode==Key.C){portView=!portView;Paint();}if(k.Keycode==Key.Escape)ReturnOrbit();}}
}
