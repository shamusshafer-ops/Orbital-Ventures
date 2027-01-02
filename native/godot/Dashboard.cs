using Godot;
using System;
using System.Linq;
using System.Text.Json;
using System.Globalization;

// G0 checks native startup and the Jolt backend. G1 displays recorded browser data.
public partial class Dashboard : Control
{
    private JsonElement report;
    private bool fallback, smoke, checkedPhysics;
    private int ticks;
    private RigidBody3D probe = new();
    private readonly Color ink = new("edf4f9"), muted = new("9fb5c8"), cyan = new("70e4d1"),
        panel = new("132435"), line = new("273d4f"), gold = new("ffc47b");
    private static readonly string[] Names = { "Fully extended", "Fully retracted", "Stuck halfway" };

    public override void _Ready()
    {
        try
        {
            CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;
            smoke = OS.GetCmdlineUserArgs().Contains("--smoke-test");
            if (ProjectSettings.GetSetting("physics/3d/physics_engine").AsString() != "Jolt Physics")
                throw new Exception("Expected Jolt Physics");
            using var json = JsonDocument.Parse(FileAccess.GetFileAsString("res://comparison.ovdata"));
            report = json.RootElement.Clone();
            if (report.GetProperty("schema").GetInt32()!=1 || report.GetProperty("cases").GetArrayLength()!=6)
                throw new Exception("Missing reference cases");
            foreach (bool mode in new[]{false,true})
            {
                var cases = Cases(mode);
                for(int i=0;i<3;i++)
                {
                    var row=cases[i];
                    if (row.GetProperty("id").GetString()!=$"L{i+1}" || row.GetProperty("runs").GetInt32()!=2 ||
                        row.GetProperty("grade").GetString()!=(i==0?"soft":"hard") ||
                        row.GetProperty("changes").EnumerateArray().Any(k=>k.GetString()!="initialShape"))
                        throw new Exception("Reference outcome changed. Review the comparison.");
                }
            }
            // A separate calibration body exercises the engine. No forces are applied to a lander here.
            probe.Position=new Vector3(0,1,0);
            probe.AddChild(new CollisionShape3D { Shape=new SphereShape3D {Radius=.1f} });
            AddChild(probe);
            GetWindow().MinSize=new Vector2I(810,480);
        }
        catch(Exception e) { GD.PushError(e.ToString()); GetTree().Quit(1); }
    }

    public override void _PhysicsProcess(double delta)
    {
        if (++ticks<12) return;
        checkedPhysics = probe.Position.Y<.99f && probe.LinearVelocity.Y<0;
        GD.Print($"LUNAR_REFERENCE cases=6 Jolt gravity probe={(checkedPhysics?"PASS":"FAIL")} platform={OS.GetName()}");
        probe.QueueFree();
        SetPhysicsProcess(false);
        QueueRedraw();
        if (smoke) GetTree().Quit(checkedPhysics?0:1);
    }

    private JsonElement[] Cases(bool alt) => report.GetProperty("cases").EnumerateArray()
        .Where(c=>c.GetProperty("mode").GetString()==(alt?"fallback":"map")).ToArray();

    private void LabelAt(float x,float y,string value,int size, Color color)
        => DrawString(ThemeDB.FallbackFont,new Vector2(x,y),value,HorizontalAlignment.Left,-1,size,color);

    private void Box(float x,float y,float w,float h,Color color)
        => DrawRect(new Rect2(x,y,w,h),color);

    public override void _GuiInput(InputEvent e)
    {
        if(e is InputEventMouseButton {Pressed:true,ButtonIndex:MouseButton.Left} m &&
           new Rect2(709,90,323,45).HasPoint(m.Position)) {
            fallback=m.Position.X>=871;
            QueueRedraw();
        }
    }
    public override void _UnhandledKeyInput(InputEvent e)
    {
        if(e is InputEventKey {Pressed:true,Echo:false} k) {
            if(k.Keycode==Key.Escape) GetTree().Quit();
            if(k.Keycode==Key.Space) {fallback=!fallback;QueueRedraw();}
        }
    }
    public override void _Draw()
    {
        if (report.ValueKind!=JsonValueKind.Object) return;
        var rows=Cases(fallback);
        string source=report.GetProperty("current").GetString()![..7];
        string baseline=report.GetProperty("base").GetString()![..7];
        Box(0,0,1080,640,new Color("0a121c"));
        LabelAt(48,45,"ORBITAL VENTURES     /     FLIGHT ENGINEERING",15,cyan);
        LabelAt(830,45,"REFERENCE     "+source,14,muted);
        Box(48,65,984,1,line);
        LabelAt(46,119,"Lunar touchdown tests",37,ink);
        Box(709,90,323,45,panel);
        Box(fallback?871:709,90,161,45,cyan);
        LabelAt(729,119,"Measured map",16,fallback?ink:panel);
        LabelAt(889,119,"Fallback terrain",16,fallback?panel:ink);
        LabelAt(48,162,"0.70° N   23.50° E      /      Release height  3 m      /      Descent  0.5 m/s      /      Fuel  500 kg",17,muted);
        string[] headers={"LEG POSITION","OUTCOME","CONTACT","SPEED","TILT","SLIDE"};
        int[] xs={67,320,499,657,819,935};
        for(int i=0;i<xs.Length;i++) LabelAt(xs[i],216,headers[i],14,muted);
        for(int i=0;i<3;i++) {
            int top=231+i*87;
            var r=rows[i];
            Box(48,top,984,81,panel);
            var accent=i==0?cyan:gold;
            Box(48,top,3,81,accent);
            LabelAt(67,top+34,Names[i],20,ink);
            LabelAt(320,top+34,i==0?"Soft landing":"Hard landing",19,accent);
            string Metric(string name,string format,string unit) => r.GetProperty(name).GetDouble().ToString(format)+unit;
            LabelAt(499,top+34,Metric("contact","F2"," s"),19,ink);
            LabelAt(657,top+34,Metric("speed","F2"," m/s"),19,ink);
            LabelAt(819,top+34,Metric("tilt","F1","°"),19,ink);
            LabelAt(935,top+34,Metric("slid","F1"," m"),19,ink);
            string note=i==0?"The legs held.":i==1?"The legs were folded at contact.":
                "The legs failed to lock. Breaks recorded at "+string.Join(" and ",r.GetProperty("breaks").EnumerateArray().Select(b=>b.GetDouble().ToString("F2")+" s"))+".";
            LabelAt(67,top+62,note,15,muted);
        }
        LabelAt(48,525,$"Recorded browser results    /    {baseline} and {source} agree on all three trajectories.",17,ink);
        LabelAt(48,555,"This diagnostic reads saved test data. The lander is not being simulated in Godot.",16,muted);
        Box(48,580,984,1,line);
        LabelAt(48,612,checkedPhysics?"Jolt startup check passed":"Checking Jolt startup…",15,checkedPhysics?cyan:gold);
        LabelAt(687,612,"Space   Switch terrain          Esc   Exit",15,muted);
    }
}
