using Godot;
using System;
using System.Linq;
internal static class ModelChecks
{
    static void Check(bool ok,string label){if(!ok)throw new Exception("G3 model check failed: "+label);}
    public static void Run(FlightData d)
    {
        // Flight at a high altitude makes the leg travel test independent of terrain.
        foreach(bool deploy in new[]{false,true})
        {
            var s=new FlightModel(d,new FlightSetup("check","check",65,0,0,deploy?1:0,false,0,0,0));s.ToggleGear();
            for(int i=0;i<2000;i++)s.Step(new FlightControl(Vector3.Up,.1f),false);
            Check(Math.Abs(s.Fold-.5f)<.0002f,"gear halfway after 10 s");
            for(int i=0;i<2000;i++)s.Step(new FlightControl(Vector3.Up,.1f),false);
            Check(Math.Abs(s.Fold-(deploy?0:1))<.0002f,"gear endpoint after 20 s");
            Check(!s.Contact&&!s.Done&&Math.Abs((500-s.Fuel)-.1f*d.Thrust/d.Ve*20)<.2f,"fuel accounting");
        }
        var q=new FlightModel(d,d.Setup(0));var origin=q.Origin;q.Step(new FlightControl(Vector3.Right,0),false);
        Check(q.Tilt>0&&q.Tilt<=d.Turn*FlightModel.Dt+.02f,"attitude rate");
        var r=new FlightModel(d,d.Setup(0));Check(r.Origin==origin&&r.Fuel==500&&r.Time==0,"exact reset");
        r.Fuel=.001f;r.Burn(new FlightControl(Vector3.Up,1));Check(r.Fuel==0&&r.Throttle<.1f,"last fuel-limited impulse");r.Burn(new FlightControl(Vector3.Up,1));Check(r.Throttle==0,"empty tank cuts thrust");
        var e=new FlightModel(d,d.Setup(3));while(!e.Contact&&!e.Done)e.Step(e.Script(),false);float fold=e.Fold;e.ToggleGear();for(int i=0;i<100;i++)e.Step(e.Script(),false);Check(e.Fold==fold&&e.EverBroken.Any(b=>b),"gear frozen during contact and unlocked leg fails");
        GD.Print("G3_MODEL PASS gear travel, fuel, attitude, reset and unlocked gear failure");
    }
}
