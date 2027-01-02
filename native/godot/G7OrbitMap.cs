using Godot;
using System;

// Orbit-plane projection in metres; no conversion of physics state to floats
// until after centring and scaling for the screen.
public partial class G7OrbitMap : Control
{
    internal G7OrbitStudy Study=null!;
    static readonly Color Sky=new("0e1c2a"),Ocean=new("23485d"),Limb=new("79b6c9"),Target=new("78939f"),Track=new("74e3d8"),Unsafe=new("ffcc80");
    public override void _Draw(){
        if(Study==null)return;var c=Study.Conic;var s=Study.State;
        var font=ThemeDB.FallbackFont;
        DrawRect(new Rect2(Vector2.Zero,Size),Sky);
        DrawString(font,new(16,26),"LIVE ORBIT PLANE",HorizontalAlignment.Left,-1,17,Track);
        DrawString(font,new(16,48),"Osculating path · not a predicted powered trajectory",HorizontalAlignment.Left,-1,13,Target);
        var center=new Vector2(Size.X/2,(Size.Y+35)/2);float radius=Math.Max(20,Math.Min(Size.X-58,Size.Y-105)/2);
        double rGoal=AscentAir.Radius+G7OrbitStudy.Target;
        double extent=Math.Max(rGoal*1.13,Math.Min(AscentAir.Radius*2,Math.Max(s.P.Len,c.Bound?c.Apo:rGoal)));
        float scale=radius/(float)extent;float earth=(float)AscentAir.Radius*scale;
        DrawCircle(center,earth,Ocean);DrawArc(center,earth,0,Mathf.Tau,144,Limb,1.5f,true);
        DrawArc(center,(float)rGoal*scale,0,Mathf.Tau,144,Target,1,true);
        // Fixed direction in the *current* orbit plane from launch radial;
        // do not rotate with periapsis as eccentricity approaches zero.
        var axis=(G7FlightModel.Up-c.Normal*G7FlightModel.Up.Dot(c.Normal)).Unit;
        if(axis.Len<.5)axis=c.PeriAxis;
        var side=c.Normal.Cross(axis).Unit;
        Vector2 Project(D3 p)=>center+new Vector2((float)(p.Dot(side)*scale),-(float)(p.Dot(axis)*scale));
        bool safe=c.Bound&&c.Peri>=AscentAir.Radius+G7OrbitStudy.VacuumFloor;
        if(c.Valid&&c.Bound){
            Vector2? previous=null;
            for(int i=0;i<=240;i++){
                var p=c.Point(OrbitConic.Tau*i/240);var pt=Project(p);
                if(p.Len>=AscentAir.Radius&&new Rect2(new(6,58),Size-new Vector2(12,86)).HasPoint(pt)){
                    if(previous.HasValue)DrawLine(previous.Value,pt,safe?Track:Unsafe,2,true);
                    previous=pt;
                }else previous=null;
            }
            void Mark(D3 p,string text,Color color){
                var pt=Project(p);if(p.Len<AscentAir.Radius||!new Rect2(new(25,70),Size-new Vector2(50,110)).HasPoint(pt))return;
                DrawCircle(pt,3,color);DrawString(font,pt+new Vector2(7,-5),text,HorizontalAlignment.Left,-1,12,color);
            }
            if(c.Ecc>1e-5){Mark(c.Point(0),"Pe",Track);Mark(c.Point(Math.PI),"Ap",Unsafe);}
        }
        var ship=Project(s.P);DrawCircle(ship,6,Colors.White);DrawArc(ship,10,0,Mathf.Tau,24,Track,1.5f,true);
        DrawString(font,new(16,Size.Y-14),Study.Success?"VACUUM COAST · 1:1 actual orbit plane":safe?"BOUND · periapsis above vacuum floor":"NOT YET A SAFE ORBIT",HorizontalAlignment.Left,-1,14,safe?Track:Unsafe);
    }
}
