using Godot;
using System;
using System.Globalization;
using System.Linq;

public partial class G7ManeuverRange : Node3D
{
    static readonly Color Ink=new("edf4f7"),Cyan=new("74e3d8"),Muted=new("a9bcc8"),Amber=new("ffcc80");
    G7Maneuver flight=null!;
    G7ManeuverMap map=null!;
    Node3D body=null!,craft=null!;
    Camera3D camera=null!;
    MeshInstance3D[] jets=Array.Empty<MeshInstance3D>();
    Label clock=null!,status=null!,orbitText=null!,engineText=null!,summary=null!,order=null!;
    ProgressBar fuel=null!;
    OptionButton direction=null!,warp=null!;
    SpinBox duration=null!;
    Button start=null!,abort=null!,raise=null!,circularize=null!,incPlus=null!,incMinus=null!,ape=null!,per=null!,asc=null!,desc=null!,one=null!,pause=null!,view=null!;
    bool ready,paused=true,showMap=true;
    double accumulator,factor=20,uiClock;
    public override void _Ready(){
        CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
        try{
            var args=OS.GetCmdlineUserArgs();
            if(args.Contains("--g7d-check")){G7ManeuverChecks.Run();GetTree().Quit();return;}
            if(G7Maneuver.Pending is not { } incoming){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://G7OrbitRange.tscn");return;}
            flight=incoming;G7Maneuver.Pending=null;
            BuildWorld();BuildUI();ready=true;Paint();Refresh();
            if(args.Contains("--g7d-ui-check"))Callable.From(VerifyUI).CallDeferred();
        }catch(Exception ex){GD.PushError(ex.ToString());GetTree().Quit(1);}
    }
    void VerifyUI(){
        try{
            VehiclePackage.Check(flight.Entry==flight.State&&flight.EntryTime==flight.Time&&flight.Restarts==0,"G7d handoff state exact");
            VehiclePackage.Check(map.Visible&&!start.Disabled&&abort.Disabled&&map.Size.X>100,"G7d initial maneuver controls/map");
            direction.Select((int)G7BurnDirection.Retrograde);duration.Value=.25;Begin(()=>flight.Timed((G7BurnDirection)direction.Selected,duration.Value));
            VehiclePackage.Check(flight.Busy&&start.Disabled&&!abort.Disabled,"G7d active controls");
            while(flight.Busy)flight.Step(.01);
            Refresh();VehiclePackage.Check(flight.GoalMet&&flight.Restarts==1&&flight.MainUsed>0&&flight.RcsUsed>0&&!start.Disabled&&abort.Disabled,"G7d completed controls and ledger");
            showMap=false;Paint();VehiclePackage.Check(!map.Visible&&body.Visible&&jets.All(j=>!j.Visible),"G7d 3D coast view");
            showMap=true;Paint();var t=flight.Time;DoCoast(()=>flight.CoastFor(flight.Conic.Period));VehiclePackage.Check(flight.Time>t&&map.Visible,"G7d coast map");
            GD.Print("G7D_UI PASS actual G7c handoff, command alignment and burn, control interlocks, 3D view and coast");
            GetTree().Quit();
        }catch(Exception ex){GD.PushError(ex.ToString());GetTree().Quit(1);}
    }
    static Vector3 V(D3 x)=>new((float)x.X,(float)x.Y,(float)x.Z);
    static Quaternion Q(G7Q x)=>new((float)x.X,(float)x.Y,(float)x.Z,(float)x.W);
    void BuildWorld(){
        AddChild(new WorldEnvironment{Environment=new Godot.Environment{BackgroundMode=Godot.Environment.BGMode.Color,BackgroundColor=new("080e1b"),AmbientLightSource=Godot.Environment.AmbientSource.Color,AmbientLightColor=new("bacbd5"),AmbientLightEnergy=.7f}});
        AddChild(new DirectionalLight3D{RotationDegrees=new(-35,-40,0),LightEnergy=1.7f});
        body=new Node3D();AddChild(body);craft=new Node3D();body.AddChild(craft);
        foreach(var part in flight.Vehicle.Parts.Where(p=>p.Stage==1&&(flight.Hood||p.Half<0)))
            craft.AddChild(new MeshInstance3D{Mesh=part.Mesh,Position=part.Anchor});
        var mat=new StandardMaterial3D{AlbedoColor=new("ffa647"),EmissionEnabled=true,Emission=new("ff9c4e"),ShadingMode=BaseMaterial3D.ShadingModeEnum.Unshaded};
        jets=flight.Vehicle.Stages[1].Nozzles.Select(n=>{var j=new MeshInstance3D{Mesh=new CylinderMesh{TopRadius=n.Radius*.9f,BottomRadius=.02f,Height=2.4f,RadialSegments=16},MaterialOverride=mat,Visible=false};craft.AddChild(j);return j;}).ToArray();
        camera=new Camera3D{Current=true,Fov=40,Near=.1f,Far=10000,Position=new(24,10,24)};AddChild(camera);camera.LookAt(Vector3.Zero,Vector3.Up);
    }
    PanelContainer Panel(){var p=new PanelContainer();var s=new StyleBoxFlat{BgColor=new(.025f,.047f,.067f,.97f),BorderColor=new("486071"),ContentMarginLeft=12,ContentMarginRight=12,ContentMarginTop=8,ContentMarginBottom=8,CornerRadiusTopLeft=6,CornerRadiusTopRight=6,CornerRadiusBottomLeft=6,CornerRadiusBottomRight=6};s.SetBorderWidthAll(1);p.AddThemeStyleboxOverride("panel",s);return p;}
    Label L(string text,int size,Color color,bool wrap=false){var l=new Label{Text=text,AutowrapMode=wrap?TextServer.AutowrapMode.WordSmart:TextServer.AutowrapMode.Off};l.AddThemeFontSizeOverride("font_size",size);l.AddThemeColorOverride("font_color",color);return l;}
    Button B(string text,Action action){var b=new Button{Text=text,FocusMode=Control.FocusModeEnum.None,CustomMinimumSize=new(64,32)};b.Pressed+=action;return b;}
    OptionButton O(params string[] options){var o=new OptionButton{FocusMode=Control.FocusModeEnum.None};foreach(var x in options)o.AddItem(x);return o;}
    static Control Spacer()=>new(){SizeFlagsHorizontal=Control.SizeFlags.ExpandFill};
    void BuildUI(){
        var canvas=new CanvasLayer();AddChild(canvas);
        var root=new Control{MouseFilter=Control.MouseFilterEnum.Ignore};canvas.AddChild(root);root.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.FullRect);
        map=new G7ManeuverMap{Flight=flight,MouseFilter=Control.MouseFilterEnum.Ignore};root.AddChild(map);map.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.FullRect);map.OffsetLeft=316;map.OffsetRight=-344;map.OffsetTop=70;map.OffsetBottom=-101;
        var top=Panel();root.AddChild(top);top.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopWide);top.OffsetLeft=8;top.OffsetRight=-8;top.OffsetTop=8;
        var header=new HBoxContainer();top.AddChild(header);header.AddChild(L("ORBITAL VENTURES  /  MANEUVER CONTROL",23,Ink));header.AddChild(Spacer());header.AddChild(L("G7d · LIVE ORBIT",15,Cyan));
        view=B("Craft view [O]",ToggleView);header.AddChild(view);header.AddChild(B("New launch · G7c",()=>GetTree().ChangeSceneToFile("res://G7OrbitRange.tscn")));header.AddChild(B("Career launch",()=>GetTree().ChangeSceneToFile("res://OrbitLaunch.tscn")));
        var left=Panel();root.AddChild(left);left.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopLeft);left.OffsetLeft=8;left.OffsetTop=70;left.CustomMinimumSize=new(300,0);
        var lc=new VBoxContainer();left.AddChild(lc);clock=L("",22,Cyan);lc.AddChild(clock);status=L("",15,Amber,true);status.CustomMinimumSize=new(270,0);lc.AddChild(status);lc.AddChild(L("LIVE OSCULATING ELEMENTS",13,Muted));orbitText=L("",16,Ink);lc.AddChild(orbitText);lc.AddChild(L("UPPER-STAGE PROPELLANT",13,Muted));fuel=new ProgressBar{MinValue=0,MaxValue=100,ShowPercentage=true,CustomMinimumSize=new(270,22)};lc.AddChild(fuel);engineText=L("",15,Ink);lc.AddChild(engineText);
        var right=Panel();root.AddChild(right);right.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopRight);right.OffsetRight=-8;right.OffsetLeft=-335;right.OffsetTop=70;
        var rc=new VBoxContainer();right.AddChild(rc);rc.AddChild(L("FINITE BURN",16,Cyan));
        direction=O("Prograde","Retrograde","Radial out","Radial in","Normal","Anti-normal","Tangential","Anti-tangential");rc.AddChild(direction);direction.ItemSelected+=i=>{if(!flight.Busy){flight.Direction=(G7BurnDirection)i;Refresh();map.QueueRedraw();}};
        var dr=new HBoxContainer();rc.AddChild(dr);dr.AddChild(L("Burn duration (s)",14,Muted));duration=new SpinBox{MinValue=.1,MaxValue=120,Step=.1,Value=2,CustomMinimumSize=new(110,0),SizeFlagsHorizontal=Control.SizeFlags.ExpandFill};dr.AddChild(duration);
        var commands=new HBoxContainer();rc.AddChild(commands);start=B("Align & burn",()=>Begin(()=>flight.Timed((G7BurnDirection)direction.Selected,duration.Value)));start.SizeFlagsHorizontal=Control.SizeFlags.ExpandFill;commands.AddChild(start);abort=B("Abort [X]",()=>{flight.Abort();paused=true;Refresh();});commands.AddChild(abort);
        rc.AddChild(new HSeparator());rc.AddChild(L("GUIDED MANEUVERS",16,Cyan));raise=B("Raise apoapsis +100 km",()=>Begin(()=>flight.RaiseApo(100000)));rc.AddChild(raise);circularize=B("Circularize at apsis",()=>Begin(flight.Circularize));rc.AddChild(circularize);
        var ir=new HBoxContainer();rc.AddChild(ir);incPlus=B("Inclination +1°",()=>Begin(()=>flight.ChangeInclination(1)));incMinus=B("Inclination −1°",()=>Begin(()=>flight.ChangeInclination(-1)));ir.AddChild(incPlus);ir.AddChild(incMinus);
        rc.AddChild(new HSeparator());rc.AddChild(L("COAST TO",16,Cyan));var ar=new HBoxContainer();rc.AddChild(ar);ape=B("Apoapsis",()=>DoCoast(()=>flight.CoastToApsis(true)));per=B("Periapsis",()=>DoCoast(()=>flight.CoastToApsis(false)));ape.SizeFlagsHorizontal=per.SizeFlagsHorizontal=Control.SizeFlags.ExpandFill;ar.AddChild(per);ar.AddChild(ape);
        var nr=new HBoxContainer();rc.AddChild(nr);asc=B("Ascending node",()=>DoCoast(()=>flight.CoastToNode(true)));desc=B("Descending node",()=>DoCoast(()=>flight.CoastToNode(false)));nr.AddChild(asc);nr.AddChild(desc);
        one=B("+1 orbit",()=>DoCoast(()=>flight.CoastFor(flight.Conic.Period)));rc.AddChild(one);
        summary=L("",13,Muted,true);summary.CustomMinimumSize=new(286,0);rc.AddChild(summary);
        var bottom=Panel();root.AddChild(bottom);bottom.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.BottomWide);bottom.OffsetLeft=8;bottom.OffsetRight=-8;bottom.OffsetTop=-92;bottom.OffsetBottom=-8;
        var bc=new VBoxContainer();bottom.AddChild(bc);var row=new HBoxContainer();bc.AddChild(row);
        pause=B("Resume [Space]",()=>{paused=!paused;Refresh();});row.AddChild(pause);warp=O("1×","5×","10×","20×","40×","100× coast","600× coast","1200× coast");warp.Select(3);warp.ItemSelected+=i=>factor=new[]{1d,5d,10d,20d,40d,100d,600d,1200d}[i];row.AddChild(warp);row.AddChild(Spacer());row.AddChild(L("100 Hz powered / analytic vacuum coast",14,Muted));order=L("",15,Cyan);bc.AddChild(order);
    }
    void Begin(Func<bool> action){if(action()){paused=false;accumulator=0;warp.Select(3);factor=20;}Refresh();Paint();}
    void DoCoast(Func<bool> action){if(action()){paused=true;accumulator=0;}Refresh();Paint();}
    void ToggleView(){showMap=!showMap;Paint();Refresh();}
    public override void _Process(double delta){
        if(!ready||paused||delta<=0)return;
        if(flight.Busy){
            accumulator+=Math.Min(delta,.1)*Math.Min(40,factor);int steps=0;
            while(accumulator>=G7Maneuver.StepSize&&steps++<420&&flight.Busy){flight.Step(G7Maneuver.StepSize);accumulator-=G7Maneuver.StepSize;}
            if(!flight.Busy){paused=true;accumulator=0;}
        }else flight.CoastFor(Math.Min(delta,.1)*factor);
        Paint();uiClock+=delta;if(uiClock>.1||paused){Refresh();uiClock=0;}
    }
    void Paint(){
        map.Visible=showMap;body.Visible=!showMap;if(showMap)map.QueueRedraw();
        body.Quaternion=Q(flight.State.Q);craft.Position=-V(flight.Mass.Com);
        for(int i=0;i<jets.Length;i++){
            var j=jets[i];var d=flight.Engine.Deflections[i];
            j.Visible=!showMap&&flight.Phase==G7ManeuverPhase.Burn&&flight.LastThrust>0&&d.Len>.5;
            if(j.Visible){var u=V(d);j.Position=flight.Vehicle.Stages[1].Nozzles[i].At-1.2f*u;j.Quaternion=new Quaternion(Vector3.Up,u);}
        }
    }
    void Refresh(){
        var c=flight.Conic;var s=flight.State;double t=flight.Time;
        clock.Text=$"T+{Math.Floor(t/60):00}:{t%60:00.0}";
        status.Text=flight.Status;
        orbitText.Text=$"Altitude        {(s.P.Len-AscentAir.Radius)/1000,8:0.000} km\nPeriapsis       {(c.Peri-AscentAir.Radius)/1000,8:0.000} km\nApoapsis        {(c.Apo-AscentAir.Radius)/1000,8:0.000} km\nInclination      {flight.Inclination,7:0.000}°\nEccentricity     {c.Ecc,8:0.00000}\nPeriod           {c.Period/60,7:0.00} min\nInertial speed   {s.V.Len,7:0.0} m/s\nRadial speed     {c.RadialSpeed,7:0.0} m/s";
        fuel.Value=s.Fuel/Math.Max(1e-6,flight.EntryFuel)*100;
        engineText.Text=$"Fuel                 {s.Fuel,7:0.00} kg\nMass                 {flight.Mass.M,7:0.00} kg\nRemaining Δv        {flight.DeltaV,7:0.0} m/s\nMain used            {flight.MainUsed,7:0.00} kg\nRCS used             {flight.RcsUsed,7:0.00} kg\nThrust               {flight.LastThrust/1000,7:0.0} kN\nNose error           {flight.NoseError,7:0.00}°\nRestarts             {flight.Restarts}\nMass ledger Δ        {Math.Abs(flight.MassError):0.000000} kg";
        bool busy=flight.Busy;
        foreach(var b in new[]{start,raise,circularize,incPlus,incMinus,ape,per,asc,desc,one})b.Disabled=busy;
        abort.Disabled=!busy;direction.Disabled=busy;duration.Editable=!busy;
        for(int i=5;i<8;i++)warp.SetItemDisabled(i,busy);
        direction.Select((int)flight.Direction);
        pause.Text=paused?"Resume [Space]":"Pause [Space]";view.Text=showMap?"Craft view [O]":"Orbit map [O]";
        string time(double d)=>double.IsFinite(d)?$"{d/60:0.0} min":"—";
        summary.Text=$"Next Pe {time(c.ToPeri)} · Ap {time(c.ToApo)}\nAN {time(flight.NodeTime(true))} · DN {time(flight.NodeTime(false))}";
        order.Text=flight.Phase switch{G7ManeuverPhase.Align=>$"RCS aligning {flight.Direction} · {flight.NoseError:0.00}° · {flight.AlignSeconds:0.0} s",G7ManeuverPhase.Burn=>$"Main engine firing · {flight.Direction} · {flight.BurnSeconds:0.00} / {flight.RequestedSeconds:0.0} s",_=>"Coast · all engines off · maneuver targets are measured from the live orbit"};
    }
    public override void _UnhandledKeyInput(InputEvent e){
        if(!ready||e is not InputEventKey{Pressed:true,Echo:false} k)return;
        switch(k.Keycode){case Key.Space:paused=!paused;break;case Key.O:ToggleView();break;case Key.X:flight.Abort();paused=true;break;default:return;}Refresh();Paint();
    }
}
