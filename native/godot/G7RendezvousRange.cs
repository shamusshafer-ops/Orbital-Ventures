using System;
using System.Globalization;
using System.Linq;
using Godot;

public partial class G7RendezvousRange : Control
{
    internal static G7Maneuver? Pending;
    internal static G7Target? PendingTarget;
    static readonly Color Ink=new("edf4f7"),Cyan=new("74e3d8"),Muted=new("a9bcc8"),Gold=new("ffcc80");
    G7Maneuver flight=null!;
    G7Target target=null!;
    G7RendezvousPlan? plan;
    G7RendezvousMap map=null!;
    Label clock=null!,relative=null!,ledger=null!,info=null!,prediction=null!,order=null!;
    OptionButton targets=null!,warp=null!;
    SpinBox horizon=null!;
    Button transfer=null!,match=null!,execute=null!,arrive=null!,cancel=null!,coast60=null!,coast600=null!,back=null!,pause=null!,show=null!,dock=null!;
    string status="Choose a target and preview an intercept.";
    bool ready,paused=true;
    double factor=20,accumulator,refresh;
    public override void _Ready(){
        CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
        try{
            if(Pending is not {} incoming){GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://G7OrbitRange.tscn");return;}
            flight=incoming;Pending=null;VehiclePackage.Check(!flight.Busy,"G7f handoff requires coast");
            target=PendingTarget??G7Target.Create(flight,1);PendingTarget=null;
            BuildUI();ready=true;Refresh();
            if(OS.GetCmdlineUserArgs().Any(x=>x=="--g7f-ui-check"||x=="--g7g-ui-check"||x=="--g7h-ui-check"))Callable.From(VerifyUI).CallDeferred();
        }catch(Exception ex){GD.PushError(ex.ToString());GetTree().Quit(1);}
    }
    PanelContainer Panel(){
        var p=new PanelContainer();var style=new StyleBoxFlat{BgColor=new("101c29"),BorderColor=new("475e6d"),ContentMarginLeft=10,ContentMarginRight=10,ContentMarginTop=8,ContentMarginBottom=8,CornerRadiusTopLeft=6,CornerRadiusTopRight=6,CornerRadiusBottomLeft=6,CornerRadiusBottomRight=6};style.SetBorderWidthAll(1);p.AddThemeStyleboxOverride("panel",style);return p;
    }
    Label L(string text,int size,Color color,bool wrap=false){
        var l=new Label{Text=text,AutowrapMode=wrap?TextServer.AutowrapMode.WordSmart:TextServer.AutowrapMode.Off};l.AddThemeFontSizeOverride("font_size",size);l.AddThemeColorOverride("font_color",color);return l;
    }
    Button B(string text,Action action){
        var b=new Button{Text=text,FocusMode=FocusModeEnum.None,CustomMinimumSize=new(0,30)};b.Pressed+=action;return b;
    }
    OptionButton O(params string[] values){var o=new OptionButton{FocusMode=FocusModeEnum.None};foreach(var v in values)o.AddItem(v);return o;}
    Control Spacer()=>new(){SizeFlagsHorizontal=SizeFlags.ExpandFill};
    VBoxContainer ScrollPanel(PanelContainer panel){
        var scroll=new ScrollContainer{HorizontalScrollMode=ScrollContainer.ScrollMode.Disabled};panel.AddChild(scroll);
        var col=new VBoxContainer{SizeFlagsHorizontal=SizeFlags.ExpandFill};scroll.AddChild(col);return col;
    }
    void BuildUI(){
        var bg=new ColorRect{Color=new("080e1b"),MouseFilter=MouseFilterEnum.Ignore};AddChild(bg);bg.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);
        var root=new Control{MouseFilter=MouseFilterEnum.Ignore};AddChild(root);root.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);
        var header=Panel();root.AddChild(header);header.SetAnchorsAndOffsetsPreset(LayoutPreset.TopWide);header.OffsetLeft=8;header.OffsetRight=-8;header.OffsetTop=8;
        var h=new HBoxContainer();header.AddChild(h);h.AddChild(L("ORBITAL VENTURES  /  RENDEZVOUS CONTROL",22,Ink));h.AddChild(Spacer());h.AddChild(L("G7f · LIVE 3D FLIGHT",15,Cyan));back=B("Return to maneuver lab",Back);h.AddChild(back);
        var left=Panel();root.AddChild(left);left.SetAnchorsAndOffsetsPreset(LayoutPreset.LeftWide);left.OffsetTop=66;left.OffsetBottom=-84;left.OffsetLeft=8;left.OffsetRight=305;
        var lc=ScrollPanel(left);clock=L("",22,Cyan);lc.AddChild(clock);lc.AddChild(L("TARGET RELATIVE STATE",14,Muted));relative=L("",15,Ink);lc.AddChild(relative);lc.AddChild(new HSeparator());lc.AddChild(L("UPPER STAGE",14,Muted));ledger=L("",15,Ink);lc.AddChild(ledger);
        map=new G7RendezvousMap{MouseFilter=MouseFilterEnum.Ignore,ClipContents=true};root.AddChild(map);map.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);map.OffsetLeft=313;map.OffsetRight=-347;map.OffsetTop=66;map.OffsetBottom=-84;
        var right=Panel();root.AddChild(right);right.SetAnchorsAndOffsetsPreset(LayoutPreset.RightWide);right.OffsetTop=66;right.OffsetBottom=-84;right.OffsetLeft=-339;right.OffsetRight=-8;
        var rc=ScrollPanel(right);rc.AddChild(L("RENDEZVOUS PLANNER",16,Cyan));
        targets=O("Co-orbital satellite","Inclined satellite");targets.Select(target.Name.StartsWith("Co-orbital",StringComparison.OrdinalIgnoreCase)?0:1);rc.AddChild(targets);targets.ItemSelected+=i=>SelectTarget((int)i);
        var row=new HBoxContainer();rc.AddChild(row);row.AddChild(L("Intercept horizon (s)",14,Muted));horizon=new SpinBox{MinValue=600,MaxValue=3600,Step=60,Value=1800,SizeFlagsHorizontal=SizeFlags.ExpandFill};row.AddChild(horizon);horizon.ValueChanged+=_=>{if(ready&&!flight.Busy){Clear("Horizon changed · preview again");Refresh();}};
        transfer=B("Preview intercept · 2 km trailing",()=>Preview(G7RendezvousMode.Intercept));rc.AddChild(transfer);
        match=B("Preview velocity match",()=>Preview(G7RendezvousMode.MatchVelocity));rc.AddChild(match);
        dock=B("Open close-approach lab",OpenDocking);rc.AddChild(dock);
        var action=new HBoxContainer();rc.AddChild(action);execute=B("Execute burn",Execute);execute.SizeFlagsHorizontal=SizeFlags.ExpandFill;action.AddChild(execute);cancel=B("Cancel / abort",Cancel);action.AddChild(cancel);
        arrive=B("Coast to waypoint",Arrive);rc.AddChild(arrive);
        var coast=new HBoxContainer();rc.AddChild(coast);coast60=B("Coast +60 s",()=>Coast(60));coast600=B("Coast +600 s",()=>Coast(600));coast60.SizeFlagsHorizontal=coast600.SizeFlagsHorizontal=SizeFlags.ExpandFill;coast.AddChild(coast60);coast.AddChild(coast600);
        info=L("",14,Gold,true);info.CustomMinimumSize=new(275,0);rc.AddChild(info);rc.AddChild(new HSeparator());prediction=L("",14,Ink,true);prediction.CustomMinimumSize=new(275,0);rc.AddChild(prediction);
        var bottom=Panel();root.AddChild(bottom);bottom.SetAnchorsAndOffsetsPreset(LayoutPreset.BottomWide);bottom.OffsetLeft=8;bottom.OffsetRight=-8;bottom.OffsetTop=-76;bottom.OffsetBottom=-8;
        var bc=new VBoxContainer();bottom.AddChild(bc);var br=new HBoxContainer();bc.AddChild(br);
        pause=B("Resume [Space]",TogglePause);br.AddChild(pause);warp=O("1×","5×","10×","20×","40×");warp.Select(3);warp.ItemSelected+=i=>factor=new[]{1d,5d,10d,20d,40d}[i];br.AddChild(warp);
        show=B("Hide forecast",()=>{map.ShowForecast=!map.ShowForecast;Refresh();});br.AddChild(show);br.AddChild(Spacer());br.AddChild(L("100 Hz finite burn · independent analytic coast · 500 m keep-out",14,Muted));order=L("",14,Cyan);bc.AddChild(order);
    }
    void Clear(string message){plan?.Cancel();plan=null;status=message;}
    void SelectTarget(int i){if(!ready||flight.Busy)return;Clear("New passive training target · chaser unchanged");target=G7Target.Create(flight,i);Refresh();}
    void Preview(G7RendezvousMode mode){
        if(flight.Busy)return;
        Clear("Solving finite target burn");
        G7RendezvousPlan.TryCreate(flight,target,mode,mode==G7RendezvousMode.Intercept?horizon.Value:0,out plan,out status);
        map.ShowForecast=true;Refresh();
    }
    void Execute(){
        if(plan!=null&&plan.Execute(out status)){paused=false;accumulator=0;factor=20;warp.Select(3);}
        Refresh();
    }
    void Arrive(){if(plan!=null){plan.CoastToArrival(out status);paused=true;}Refresh();}
    void Cancel(){
        if(flight.Busy){flight.Abort();plan?.Cancel();status="Aborted · measured state and spent fuel retained";}
        else Clear("Cancelled · live state retained");
        paused=true;accumulator=0;Refresh();
    }
    void Coast(double dt){
        if(flight.Busy)return;
        var scan=target.Scan(flight.Conic,flight.Time,dt);
        if(scan.LowerBound<G7Target.KeepOut){status="Coast blocked · predicted keep-out crossing";Refresh();return;}
        Clear($"Guarded coast complete · nearest sample {scan.ClosestSample:0} m");flight.CoastFor(dt);paused=true;Refresh();
    }
    void OpenDocking(){
        if(!G7Docking.CanEnter(flight,target))return;
        Clear("Close approach handoff");G7DockRange.Pending=(flight,target);GetTree().ChangeSceneToFile("res://G7DockRange.tscn");
    }
    void Back(){
        if(flight.Busy)return;
        flight.FixedAim=null;flight.Direction=G7BurnDirection.Prograde;
        G7Maneuver.Pending=flight;GetTree().ChangeSceneToFile("res://G7ManeuverRange.tscn");
    }
    void TogglePause(){if(flight.Busy){paused=!paused;Refresh();}}
    public override void _Process(double delta){
        if(!ready||paused||!flight.Busy||delta<=0)return;
        accumulator+=Math.Min(delta,.1)*factor;int steps=0;
        while(accumulator>=G7Maneuver.StepSize&&steps++<420&&flight.Busy){flight.Step(G7Maneuver.StepSize);accumulator-=G7Maneuver.StepSize;}
        if(!flight.Busy){paused=true;accumulator=0;OnCutoff();}
        refresh+=delta;if(refresh>.1||paused){Refresh();refresh=0;}
    }
    void OnCutoff(){
        if(plan==null)return;
        if(!plan.CutoffMatches){status="Actual cutoff differs · coast interlocked";return;}
        if(plan.Mode==G7RendezvousMode.MatchVelocity){plan.CoastToArrival(out status);status=plan.ArrivalMatches?"Velocity match verified":"Velocity match differs";}
        else status="Cutoff matches forecast · coast to waypoint";
    }
    static string T(double t)=>$"T+{Math.Floor(t/60):00}:{t%60:00.0}";
    void Refresh(){
        var r=target.Relative(flight.State,flight.Time);var c=flight.Conic;
        clock.Text=T(flight.Time);
        relative.Text=$"{target.Name}\nRange       {r.Range/1000,8:0.000} km\nRange rate  {r.RangeRate,8:0.000} m/s\nRTN speed   {r.RtnV.Len,8:0.000} m/s\nInertial Δv {r.InertialV.Len,8:0.000} m/s\n\nRADIAL       {r.RtnP.X/1000,8:0.000} km\nAlong-track  {r.RtnP.Y/1000,8:0.000} km\nNormal       {r.RtnP.Z/1000,8:0.000} km\nRadial rate  {r.RtnV.X,8:0.000} m/s\nAlong rate   {r.RtnV.Y,8:0.000} m/s\nNormal rate  {r.RtnV.Z,8:0.000} m/s";
        ledger.Text=$"Pe         {(c.Peri-AscentAir.Radius)/1000,8:0.00} km\nAp         {(c.Apo-AscentAir.Radius)/1000,8:0.00} km\nFuel       {flight.State.Fuel,8:0.00} kg\nMain used  {flight.MainUsed,8:0.00} kg\nRCS used   {flight.RcsUsed,8:0.00} kg\nThrust     {flight.LastThrust/1000,8:0.0} kN\nNose error {flight.NoseError,8:0.00}°\nLedger Δ   {Math.Abs(flight.FuelError):0.000000} kg";
        bool busy=flight.Busy;info.Text=status;
        targets.Disabled=busy;horizon.Editable=!busy;transfer.Disabled=busy||r.Range<G7Target.KeepOut;
        dock.Disabled=!G7Docking.CanEnter(flight,target);
        match.Disabled=busy||r.Range<G7Target.KeepOut||r.Range>10000||r.RtnV.Len<.1||r.RangeRate<-60;
        execute.Disabled=plan==null||!plan.Approved||!plan.Current;arrive.Disabled=plan==null||!plan.CutoffMatches||plan.Arrived;
        cancel.Disabled=plan==null&&!busy;coast60.Disabled=coast600.Disabled=back.Disabled=busy;pause.Disabled=!busy;pause.Text=paused?"Resume [Space]":"Pause [Space]";show.Text=map.ShowForecast?"Hide forecast":"Show forecast";
        if(plan is {} p){
            var q=p.Predicted;
            prediction.Text=$"FORECAST · {(p.Mode==G7RendezvousMode.Intercept?"INTERCEPT":"VELOCITY MATCH")}\nArrival    {T(p.ArrivalTime)}\nSlew {p.Shot.Align:0.00} s · burn {p.Shot.Duration:0.00} s\nCoast {p.CoastSeconds:0.0} s\nMain {p.Shot.Main:0.00} + RCS {p.Shot.Rcs:0.00} kg\nFuel after {p.Arrival.Fuel:0.00} kg\nRange {q.Range:0.0} m\nRTN speed {q.RtnV.Len:0.000} m/s\nRange rate {q.RangeRate:0.000} m/s\nClearance bound ≥ {p.LowerBound:0} m\nNearest sample {Math.Min(p.Shot.NearestSample,p.Clearance.ClosestSample):0} m\n"+(p.Mode==G7RendezvousMode.Intercept?$"Waypoint error {p.Error:0.00} m":$"Residual drift {p.Error:0.000} m/s")+(p.Arrived?$"\nArrival state {(p.ArrivalMatches?"MATCHES":"DIFFERS")}":"");
        }else prediction.Text="The target follows an independent orbit. Intercept aims at a point 2 km behind it. Preview a separate velocity-match burn after arrival.";
        map.Relative=r;map.Plan=plan;map.QueueRedraw();
        order.Text=busy?flight.Status+" · "+(flight.Phase==G7ManeuverPhase.Align?$"{flight.AlignSeconds:0.0} s alignment":$"{flight.BurnSeconds:0.00} / {flight.RequestedSeconds:0.00} s firing"):"Coast · no docking or contact simulation · range rate + means opening";
    }
    public override void _UnhandledKeyInput(InputEvent e){
        if(!ready||e is not InputEventKey{Pressed:true,Echo:false} k)return;
        if(k.Keycode==Key.Space)TogglePause();else if(k.Keycode==Key.X)Cancel();
    }
    void VerifyUI(){
        try{
            VehiclePackage.Check(flight.Entry==flight.State&&flight.Time==flight.EntryTime&&map.Size.X>100&&execute.Disabled,"G7f scene handoff");
            var state=flight.State;double t=flight.Time;
            transfer.EmitSignal(Button.SignalName.Pressed);
            VehiclePackage.Check(plan is {Approved:true}&&!execute.Disabled&&map.Plan==plan&&flight.State==state&&flight.Time==t,"G7f scene preview");
            execute.EmitSignal(Button.SignalName.Pressed);
            VehiclePackage.Check(flight.Busy&&back.Disabled&&execute.Disabled&&arrive.Disabled,"G7f execution interlocks");
            while(flight.Busy)flight.Step(.01);paused=true;OnCutoff();Refresh();
            VehiclePackage.Check(!arrive.Disabled&&plan!.CutoffMatches,"G7f cutoff controls");
            arrive.EmitSignal(Button.SignalName.Pressed);
            VehiclePackage.Check(plan!.ArrivalMatches&&!match.Disabled&&arrive.Disabled,"G7f waypoint arrived");
            match.EmitSignal(Button.SignalName.Pressed);
            VehiclePackage.Check(plan is {Approved:true}&&!execute.Disabled,"G7f match preview");
            execute.EmitSignal(Button.SignalName.Pressed);
            while(flight.Busy)flight.Step(.01);paused=true;OnCutoff();Refresh();
            VehiclePackage.Check(plan!.ArrivalMatches&&target.Relative(flight.State,flight.Time).RtnV.Len<=G7RendezvousPlan.MatchTolerance&&!back.Disabled,"G7f match and return");
            if(OS.GetCmdlineUserArgs().Any(x=>x=="--g7g-ui-check"||x=="--g7h-ui-check")){VehiclePackage.Check(!dock.Disabled,"G7g entry enabled after match");G7DockRange.EntryCheck=(flight.State,flight.Time,target);dock.EmitSignal(Button.SignalName.Pressed);return;}
            var last=flight.State;var time=flight.Time;G7ManeuverRange.G7fReturnCheck=(flight,last,time);Back();
        }catch(Exception ex){GD.PushError(ex.ToString());GetTree().Quit(1);}
    }
}
