using Godot;
using System;

public partial class G7ManeuverMap : Control
{
    internal G7Maneuver Flight=null!;
    internal G7Planner? Plan;
    static readonly Color Sky=new("0e1c2a"),Ocean=new("23485d"),Limb=new("79b6c9"),Muted=new("78939f"),Track=new("74e3d8"),Amber=new("ffcc80"),Prediction=new("d4a5ff"),Unsafe=new("ff897f");
    public override void _Draw(){
        if(Flight==null)return;var c=Flight.Conic;var f=Flight;var s=f.State;
        var font=ThemeDB.FallbackFont;
        DrawRect(new Rect2(Vector2.Zero,Size),Sky);
        DrawString(font,new(16,26),"LIVE ORBIT PLANE",HorizontalAlignment.Left,-1,17,Track);
        DrawString(font,new(16,48),Plan==null?"Solid: current conic    Dotted: entry orbit projected":"Cyan: measured orbit    Purple: planned cutoff orbit",HorizontalAlignment.Left,-1,13,Muted);
        var center=new Vector2(Size.X/2,(Size.Y+30)/2);float canvasRadius=Math.Max(20,Math.Min(Size.X-64,Size.Y-100)/2);
        var initial=G7OrbitStudy.Elements(f.Entry);
        double extent=Math.Max(Math.Max(initial.Apo,c.Apo),Plan?.Forecast.Apo??0)*1.12;
        float scale=canvasRadius/(float)extent;
        float er=(float)AscentAir.Radius*scale;
        DrawCircle(center,er,Ocean);DrawArc(center,er,0,Mathf.Tau,128,Limb,1.5f,true);
        var axis=(G7FlightModel.Up-c.Normal*G7FlightModel.Up.Dot(c.Normal)).Unit;if(axis.Len<.5)axis=c.PeriAxis;var side=c.Normal.Cross(axis).Unit;
        Vector2 Project(D3 p)=>center+new Vector2((float)(p.Dot(side)*scale),-(float)(p.Dot(axis)*scale));
        void Plot(OrbitConic o,Color color,bool dash){
            var prev=Project(o.Point(0));for(int j=1;j<=240;j++){var pt=Project(o.Point(OrbitConic.Tau*j/240));if(!dash||j%4<2)DrawLine(prev,pt,color,dash?1:2,true);prev=pt;}
        }
        Plot(initial,Muted,true);Plot(c,Track,false);
        if(Plan is { } plan){
            var col=plan.Approved&&!plan.Cancelled?Prediction:Unsafe;
            Plot(plan.Forecast,col,true);
            var path=plan.PoweredPath;
            for(int k=1;k<path.Length;k++)DrawLine(Project(path[k-1].State.P),Project(path[k].State.P),col,3,true);
            // Three nearby events often overlap at orbital map scales.
            // The alignment point is the primary marker, with separate
            // ignition/cutoff markers provided as small rings.
            var start=Project(plan.AlignStart.State.P);var ign=Project(plan.Ignition.State.P);var cutoff=Project(plan.Cutoff.State.P);
            DrawArc(start,8,0,Mathf.Tau,32,col,2,true);if(plan.Ignited)DrawCircle(ign,3,Amber);DrawArc(cutoff,4,0,Mathf.Tau,24,col,1.5f,true);
            var pLabel=start+new Vector2(10,-12);pLabel.X=Math.Clamp(pLabel.X,6,Math.Max(6,Size.X-120));pLabel.Y=Math.Clamp(pLabel.Y,67,Math.Max(67,Size.Y-45));
            DrawString(font,pLabel,"Plan start",HorizontalAlignment.Left,-1,13,col);
        }
        void Mark(D3 p,string label,Color color){
            var pt=Project(p);DrawCircle(pt,3.5f,color);
            var labelPos=pt+new Vector2(7,-6);labelPos.X=Math.Clamp(labelPos.X,6,Math.Max(6,Size.X-35));labelPos.Y=Math.Clamp(labelPos.Y,67,Math.Max(67,Size.Y-26));
            DrawString(font,labelPos,label,HorizontalAlignment.Left,-1,12,color);
        }
        if(c.Ecc>1e-5){Mark(c.Point(0),"Pe",Track);Mark(c.Point(Math.PI),"Ap",Amber);}
        var node=f.Spin.Unit.Cross(c.Normal).Unit;
        if(node.Len>.5){
            double a=Math.Atan2(node.Dot(c.SideAxis),node.Dot(c.PeriAxis));
            Mark(c.Point(a),"AN",Limb);Mark(c.Point(a+Math.PI),"DN",Limb);
        }
        var ship=Project(s.P);DrawCircle(ship,5,Colors.White);DrawArc(ship,9,0,Mathf.Tau,24,Track,1.5f,true);
        var aim=f.Aim(s);var pt=Project(s.P+aim*(18/scale));var d=pt-ship;
        if(d.Length()>1){DrawLine(ship,pt,Amber,2,true);var u=d.Normalized();var n=new Vector2(-u.Y,u.X);DrawLine(pt,pt-u*6+n*4,Amber,2,true);DrawLine(pt,pt-u*6-n*4,Amber,2,true);}
        if(Plan!=null)DrawString(font,new(16,Size.Y-36),Plan.Cancelled?"Forecast cancelled · measured orbit retained":Plan.Approved?"Ring: alignment start · amber: ignition · small ring: cutoff":"Red: predicted safety / fuel cutoff · execution blocked",HorizontalAlignment.Left,-1,13,Plan.Approved&&!Plan.Cancelled?Prediction:Unsafe);
        DrawString(font,new(16,Size.Y-16),f.Phase==G7ManeuverPhase.Coast?"SAFE BOUND ORBIT · coast":f.Phase==G7ManeuverPhase.Align?"ATTITUDE SLEW · main engine off":"FINITE BURN · actual thrust direction follows attitude",HorizontalAlignment.Left,-1,14,f.Busy?Amber:Track);
    }
}
