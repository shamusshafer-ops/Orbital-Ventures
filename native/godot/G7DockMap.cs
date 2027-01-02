using System;
using Godot;

public partial class G7DockMap:Control
{
    internal G7DockRead Readout;
    internal bool Armed;
    static readonly Color Bg=new("0b1725"),Grid=new("304354"),Cyan=new("74e3d8"),Gold=new("ffcc80"),Muted=new("a9bcc8");
    public override void _Draw(){
        DrawRect(new Rect2(Vector2.Zero,Size),Bg);var font=ThemeDB.FallbackFont;
        void T(Vector2 p,string s,Color col,int n=13)=>DrawString(font,p,s,HorizontalAlignment.Left,-1,n,col);
        T(new(12,22),"PORT ALIGNMENT · LIVE RTN",Cyan,15);
        var center=new Vector2(Size.X*.26f,Size.Y*.57f);float radius=Math.Min(Size.X*.22f,Size.Y*.31f);
        double extent=Math.Max(.35,Math.Max(Math.Abs(Readout.Port.X),Math.Abs(Readout.Port.Z))*1.22);
        float scale=radius/(float)extent;
        DrawLine(center-new Vector2(radius,0),center+new Vector2(radius,0),Grid,1);
        DrawLine(center-new Vector2(0,radius),center+new Vector2(0,radius),Grid,1);
        DrawArc(center,(float)(G7Docking.CaptureOffset*scale),0,Mathf.Tau,64,Gold,2,true);
        DrawArc(center,radius,0,Mathf.Tau,64,Grid,1,true);
        var p=center+new Vector2((float)Readout.Port.X,-(float)Readout.Port.Z)*scale;DrawCircle(p,4,Cyan);DrawArc(p,8,0,Mathf.Tau,24,Cyan,1,true);
        T(new(center.X-radius,Size.Y-12),$"±{extent:0.00} m · radial / normal",Muted,12);
        float x=Size.X*.53f;T(new(x,58),$"Gap     {Readout.Gap:0.00} m",Ink(),18);
        T(new(x,86),$"Closing  {Readout.Closing:0.000} m/s",Ink(),16);
        T(new(x,114),$"Offset   {Readout.Offset:0.000} m",Ink(),16);
        T(new(x,142),$"Tilt     {Readout.Tilt:0.00}°",Ink(),16);
        T(new(x,170),Armed?"CAPTURE ARMED":"CAPTURE INHIBITED",Armed?Cyan:Gold,13);
    }
    static Color Ink()=>new("edf4f7");
}
