using Godot;
using System;
using System.Linq;
using System.Globalization;

// Orbital display is a true-scale projection of the actual inertial trajectory onto
// the original launch plane. A normal-axis maneuver changes the 3D state.
public partial class OrbitMap : Control
{
    internal OrbitSession? Session;
    internal D3 X,Y;
    internal bool Zoom;
    static readonly Color Background=new("07111b"), Earth=new("23526e"), Boundary=new("6b9ab0"), OrbitColor=new("66ead6"), Ground=new("416b84"), MarkColor=new("ffce83");
    internal void Set(OrbitSession s){Session=s;X=s.State.P.Unit;Y=s.State.P.Cross(s.State.V).Unit.Cross(X);QueueRedraw();}
    public override void _Draw(){
        DrawRect(new Rect2(Vector2.Zero,Size),Background);
        if(Session==null)return;
        var s=Session;var c=s.Conic;var center=Size*.5f;float r=(Math.Min(Size.X,Size.Y)-72)*.5f;
        double scale=r/(Math.Max(OrbitConic.R,c.Bound?Math.Min(c.Apo,OrbitConic.R*5):s.State.P.Len)*1.04);
        if(Zoom){scale*=2;center-=new Vector2((float)(s.State.P.Dot(X)*scale),(float)(-s.State.P.Dot(Y)*scale));}
        Vector2 P(D3 w)=>center+new Vector2((float)(w.Dot(X)*scale),(float)(-w.Dot(Y)*scale));
        float earth=(float)(OrbitConic.R*scale);
        DrawCircle(center,earth,Earth);
        DrawArc(center,earth,0,Mathf.Tau,160,Boundary,1.5f,true);
        DrawArc(center,(float)((OrbitConic.R+150000)*scale),0,Mathf.Tau,160,new Color("355b71"),1,true);
        for(int i=-2;i<=2;i++){
            float px=earth*i/3,yy=Mathf.Sqrt(Mathf.Max(0,earth*earth-px*px));DrawLine(center+new Vector2(px,-yy),center+new Vector2(px,yy),Ground,1,true);
            DrawLine(center+new Vector2(-yy,px),center+new Vector2(yy,px),Ground,1,true);
        }
        var font=ThemeDB.FallbackFont;
        DrawString(font,center+new Vector2(-24,6),"EARTH",HorizontalAlignment.Left,-1,14,new Color("a7c6d6"));
        if(c.Bound){
            var pts=Enumerable.Range(0,361).Select(i=>P(c.Point(i*Math.PI/180))).ToArray();
            DrawPolyline(pts,c.Safe?OrbitColor:new Color("e79b75"),2,true);
            if(c.Ecc>1e-8){
                var ap=P(c.Point(Math.PI));var pe=P(c.Point(0));DrawCircle(ap,4,MarkColor);DrawCircle(pe,4,MarkColor);
                DrawString(font,LabelAt(ap,center),"AP",HorizontalAlignment.Left,-1,15,MarkColor);
                DrawString(font,LabelAt(pe,center),"PE",HorizontalAlignment.Left,-1,15,MarkColor);
            }
        }else if(c.Valid){
            // Draw only the finite visible branch of an open conic.
            double limit=c.Ecc>1?Math.Acos(-1/c.Ecc)-.01:Math.PI;
            var pts=Enumerable.Range(0,201).Select(i=>P(c.Point(-limit+2*limit*i/200))).ToArray();DrawPolyline(pts,new Color("e79b75"),1.7f,true);
        }
        var p=P(s.State.P);DrawCircle(p,5,Colors.White);var v=s.State.V.Unit;var arrow=P(s.State.P+v*(32/scale));DrawLine(p,arrow,Colors.White,2,true);
        DrawString(font,LabelAt(p,center)+new Vector2(0,15),"CRAFT",HorizontalAlignment.Left,-1,14,Colors.White);
        DrawString(font,new Vector2(16,23),"INERTIAL ORBIT  /  "+(Zoom?"Craft-centered 2×":"True scale"),HorizontalAlignment.Left,-1,14,new Color("a8bac9"));
        DrawString(font,new Vector2(16,Size.Y-14),"Cyan: predicted path  ·  amber: apsides  ·  white: craft and velocity",HorizontalAlignment.Left,-1,12,new Color("a8bac9"));
    }
    static Vector2 LabelAt(Vector2 p,Vector2 center){var d=(p-center).Normalized();return p+d*10+new Vector2(d.X<0?-28:2,d.Y<0?-3:12);}
}

public partial class OrbitalRange : Control
{
    static readonly Color Ink=new("edf4f7"),Muted=new("a9bcc8"),Cyan=new("74e3d8"),Gold=new("ffcc80");
    OrbitSession session=null!;
    OrbitMap map=null!;
    Label clock=null!,status=null!,elements=null!,vehicle=null!,events=null!,maneuver=null!;
    Button play=null!,ap=null!,pe=null!,raise=null!,circ=null!,burn=null!,lap=null!;
    OptionButton rate=null!,direction=null!,duration=null!;
    bool running,ready;
    double uiTime,warp=100;
    public override void _Ready(){
        CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
        try{
            session=OrbitSession.Pending??OrbitSession.Training();OrbitSession.Pending=null;
            Build();Refresh();ready=true;
            if(OS.GetCmdlineUserArgs().Contains("--g5b-handoff-check")){
                if(RendezvousRange.HandoffIdentity==null){RendezvousRange.Source=session;GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://RendezvousRange.tscn");return;}
                VehiclePackage.Check(session==RendezvousRange.HandoffIdentity&&session.State==RendezvousRange.HandoffState&&session.Time==RendezvousRange.HandoffTime,"G5b unchanged actual orbit on return");
                GD.Print("G5B_HANDOFF PASS actual ascent orbit -> independent rendezvous -> unchanged original orbit");GetTree().Quit();return;
            }
            if(OS.GetCmdlineUserArgs().Contains("--g5-launch-ui-check")){
                VehiclePackage.Check(session.InitialTime>400&&session.Conic.Safe&&session.VehicleName!="Orbital practice upper stage"&&map.Session==session,"continuous scene handoff");
                GD.Print("G5_HANDOFF_UI PASS actual ascent-to-orbit scene transition");GetTree().Quit();
            }
            if(OS.GetCmdlineUserArgs().Contains("--g5-ui-check")){Check();GetTree().Quit();}
        }catch(Exception ex){GD.PushError(ex.ToString());GetTree().Quit(1);}
    }
    PanelContainer Panel(){
        var st=new StyleBoxFlat{BgColor=new Color("0d1c28"),BorderColor=new Color("30495b"),CornerRadiusTopLeft=8,CornerRadiusTopRight=8,CornerRadiusBottomLeft=8,CornerRadiusBottomRight=8,ContentMarginLeft=13,ContentMarginRight=13,ContentMarginTop=12,ContentMarginBottom=12};st.SetBorderWidthAll(1);var p=new PanelContainer();p.AddThemeStyleboxOverride("panel",st);return p;
    }
    Label L(string txt,int size=15,Color? color=null,bool wrap=false){var l=new Label{Text=txt,AutowrapMode=wrap?TextServer.AutowrapMode.WordSmart:TextServer.AutowrapMode.Off};l.AddThemeFontSizeOverride("font_size",size);l.AddThemeColorOverride("font_color",color??Ink);return l;}
    Button B(string txt,Action cb){var b=new Button{Text=txt,FocusMode=FocusModeEnum.None,CustomMinimumSize=new(90,36)};b.Pressed+=cb;return b;}
    OptionButton Opt(params string[] labels){var o=new OptionButton{CustomMinimumSize=new(110,32),FocusMode=FocusModeEnum.None};foreach(var l in labels)o.AddItem(l);return o;}
    static Control Spacer()=>new(){SizeFlagsHorizontal=SizeFlags.ExpandFill};
    void Build(){
        SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);
        var bg=new ColorRect{Color=new("08111b"),MouseFilter=MouseFilterEnum.Ignore};AddChild(bg);bg.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);
        var main=new VBoxContainer();AddChild(main);main.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);main.OffsetLeft=12;main.OffsetRight=-12;main.OffsetTop=10;main.OffsetBottom=-10;main.AddThemeConstantOverride("separation",10);
        var header=Panel();main.AddChild(header);var hc=new HBoxContainer();header.AddChild(hc);hc.AddChild(L("ORBITAL VENTURES  /  ORBITAL FLIGHT",23,Cyan));hc.AddChild(Spacer());
        hc.AddChild(B("Rendezvous",()=>{running=false;RendezvousRange.Source=session;GetTree().ChangeSceneToFile("res://RendezvousRange.tscn");}));hc.AddChild(B("New launch",()=>GetTree().ChangeSceneToFile("res://OrbitLaunch.tscn")));hc.AddChild(B("G4b ascent",()=>GetTree().ChangeSceneToFile("res://AscentRange.tscn")));hc.AddChild(B("Rocket lab",()=>GetTree().ChangeSceneToFile("res://VehicleInspector.tscn")));hc.AddChild(B("Lunar flight",()=>GetTree().ChangeSceneToFile("res://Flight.tscn")));
        var middle=new HBoxContainer{SizeFlagsVertical=SizeFlags.ExpandFill};middle.AddThemeConstantOverride("separation",10);main.AddChild(middle);
        var left=Panel();left.CustomMinimumSize=new(300,0);middle.AddChild(left);var lc=new VBoxContainer();left.AddChild(lc);clock=L("",23,Cyan);lc.AddChild(clock);status=L("",15,Gold,true);status.CustomMinimumSize=new(258,0);lc.AddChild(status);
        lc.AddChild(L("OSCULATING ORBIT",16,Cyan));elements=L("",16,Ink);lc.AddChild(elements);
        lc.AddChild(new HSeparator());lc.AddChild(L("VEHICLE",16,Cyan));vehicle=L("",15,Ink,true);vehicle.CustomMinimumSize=new(250,0);lc.AddChild(vehicle);
        var cp=Panel();cp.SizeFlagsHorizontal=SizeFlags.ExpandFill;middle.AddChild(cp);
        map=new OrbitMap{ClipContents=true,SizeFlagsVertical=SizeFlags.ExpandFill,SizeFlagsHorizontal=SizeFlags.ExpandFill,CustomMinimumSize=new(360,300)};cp.AddChild(map);map.Set(session);
        var right=Panel();right.CustomMinimumSize=new(307,0);middle.AddChild(right);var rc=new VBoxContainer();right.AddChild(rc);
        rc.AddChild(L("MANEUVERS",17,Cyan));raise=B("Raise apoapsis +100 km",()=>Action(()=>session.RaiseApo(100000),"Raise unavailable"));rc.AddChild(raise);
        circ=B("Circularize at apoapsis",()=>Action(session.Circularize,"Coast to apoapsis first"));rc.AddChild(circ);
        rc.AddChild(L("Manual finite burn",14,Muted));var row=new HBoxContainer();rc.AddChild(row);direction=Opt("Prograde","Retrograde","Radial out","Radial in","Normal","Anti-normal");row.AddChild(direction);duration=Opt("1 s","5 s","15 s");row.AddChild(duration);duration.Select(1);
        burn=B("Execute burn",()=>Action(()=>session.Burn((BurnDirection)direction.Selected,new[]{1d,5d,15d}[duration.Selected]),"Burn unavailable"));rc.AddChild(burn);
        maneuver=L("Burns advance time and consume propellant. Vacuum pointing is idealized.",13,Muted,true);maneuver.CustomMinimumSize=new(250,0);rc.AddChild(maneuver);
        rc.AddChild(new HSeparator());rc.AddChild(L("EVENT LOG",16,Cyan));events=L("",13,Muted,true);events.CustomMinimumSize=new(255,115);rc.AddChild(events);
        var footer=Panel();main.AddChild(footer);var fc=new VBoxContainer();footer.AddChild(fc);var fr=new HBoxContainer();fc.AddChild(fr);
        play=B("Coast [Space]",Toggle);fr.AddChild(play);rate=Opt("1×","10×","100×","1000×");rate.Select(2);rate.ItemSelected+=i=>warp=new[]{1d,10d,100d,1000d}[i];fr.AddChild(rate);
        ap=B("To apoapsis",()=>Action(session.ToApo,"Unsafe or undefined apoapsis coast"));fr.AddChild(ap);
        pe=B("To periapsis",()=>Action(session.ToPeri,"Unsafe or undefined periapsis coast"));fr.AddChild(pe);
        lap=B("One period",()=>Action(()=>{var c=session.Conic;if(!c.Safe||!session.Coast(c.Period))return false;session.Add("One complete orbit");return true;},"Orbit not safe for complete coast"));fr.AddChild(lap);
        fr.AddChild(Spacer());fr.AddChild(B("Map zoom",()=>{map.Zoom=!map.Zoom;map.QueueRedraw();}));
        fc.AddChild(L("Analytic coast: central gravity, no drag above the 150 km study floor.   |   Maneuvers: full 3D inertial position/velocity, no physical attitude actuator model yet.",13,Muted,true));
    }
    void Action(Func<bool> f,string error){running=false;if(!f())session.Add(error);Refresh();}
    void Toggle(){if(!session.Conic.Safe){session.Add("Continuous coast requires periapsis ≥150 km");running=false;}else running=!running;Refresh();}
    public override void _Process(double delta){
        if(!ready)return;if(running&&!session.Coast(Math.Min(.2,delta)*warp)){running=false;session.Add("Coast stopped at study boundary");}
        uiTime+=delta;if(uiTime>.12){uiTime=0;Refresh();}
    }
    static string Km(double r)=>double.IsFinite(r)?((r-AscentAir.Radius)/1000).ToString("F2")+" km":"Unbound";
    static string T(double t)=>double.IsFinite(t)?TimeSpan.FromSeconds(Math.Min(360000000,t)).ToString(t>86400?@"d\d\ hh\:mm\:ss":@"hh\:mm\:ss"):"—";
    void Refresh(){
        var c=session.Conic;var s=session.State;clock.Text="T+"+T(session.Time);
        status.Text=(running?"COASTING · ":string.Empty)+session.Status;
        elements.Text=$"Altitude     {Km(s.P.Len)}\nApoapsis     {Km(c.Apo)}\nPeriapsis    {Km(c.Peri)}\nEccentricity {c.Ecc:F6}\nInclination  {c.Inclination*180/Math.PI:F3}°\nPeriod       {T(c.Period)}\nTo apoapsis  {T(c.ToApo)}\nTo periapsis {T(c.ToPeri)}\nInertial v   {s.V.Len:F1} m/s\nRadial v     {c.RadialSpeed:F1} m/s";
        vehicle.Text=$"{session.VehicleName}\nMass {session.Mass:F1} kg\nPropellant {s.Fuel:F1} kg\nVacuum Δv {session.DeltaV:F0} m/s\nMission burn time {session.BurnSeconds:F2} s";
        events.Text=string.Join("\n",session.Log.TakeLast(6));play.Text=running?"Pause [Space]":"Coast [Space]";play.Disabled=!c.Safe;pe.Disabled=!c.Safe;lap.Disabled=!c.Safe;ap.Disabled=!c.Bound;raise.Disabled=!c.Safe||s.Fuel<=0;
        circ.Disabled=!c.Bound||s.Fuel<=0||Math.Abs(c.RadialSpeed)>35||Math.Abs(s.P.Len-c.Apo)>1000;burn.Disabled=s.Fuel<=0||s.P.Len<AscentAir.Radius+150000;
        map.QueueRedraw();
    }
    void Check(){
        VehiclePackage.Check(map.Session==session&&session.Conic.Safe,"map state");
        VehiclePackage.Check(session.RaiseApo(100000)&&session.ToApo()&&session.Circularize(),"map maneuver controls");Refresh();
        VehiclePackage.Check(session.Conic.Safe&&session.Conic.Ecc<.001,"orbital scene circularization");
        GD.Print("G5_UI PASS orbital scene, map state, maneuver controls, circularization");
    }
    public override void _UnhandledInput(InputEvent e){if(e is InputEventKey{Pressed:true,Echo:false} k){if(k.Keycode==Key.Space)Toggle();if(k.Keycode==Key.Escape)GetTree().Quit();}}
}
