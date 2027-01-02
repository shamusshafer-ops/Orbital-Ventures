using System;
using Godot;

// Orthogonal true-scale projections of the *same* target-centred 3D RTN
// data. No rendering coordinate is fed back to physics.
public partial class G7RendezvousMap : Control
{
    internal G7Relative Relative;
    internal G7RendezvousPlan? Plan;
    internal bool ShowForecast=true;
    static readonly Color Bg=new("0b1725"),Grid=new("283a49"),Muted=new("91a8b7"),Cyan=new("74e3d8"),Gold=new("ffcc80"),Purple=new("d4a5ff"),Red=new("ff897f");
    public override void _Draw(){
        DrawRect(new Rect2(Vector2.Zero,Size),Bg);
        var font=ThemeDB.FallbackFont;
        void Txt(Vector2 p,string s,Color color,int size=13)=>DrawString(font,p,s,HorizontalAlignment.Left,-1,size,color);
        Txt(new(15,25),"TARGET-CENTRED RELATIVE TRAJECTORY",Cyan,17);
        Txt(new(15,45),"Cyan craft · gold target · violet forecast · red keep-out",Muted);
        var plan=ShowForecast?Plan:null;
        double extent=Math.Max(2400,Math.Max(Math.Abs(Relative.RtnP.Y),Math.Max(Math.Abs(Relative.RtnP.X),Math.Abs(Relative.RtnP.Z)))*1.22);
        if(plan!=null){foreach(var p in plan.Clearance.Trail)extent=Math.Max(extent,Math.Max(Math.Abs(p.Y),Math.Max(Math.Abs(p.X),Math.Abs(p.Z)))*1.18);foreach(var p in plan.Shot.Trail)extent=Math.Max(extent,Math.Max(Math.Abs(p.Y),Math.Max(Math.Abs(p.X),Math.Abs(p.Z)))*1.18);}
        float height=(Size.Y-78)/2;
        for(int k=0;k<2;k++){
            float top=58+k*height;
            var rect=new Rect2(14,top,Size.X-28,height-12);DrawRect(rect,Grid,false,1);
            var center=new Vector2(Size.X/2,top+height/2);
            float scale=(Math.Min(rect.Size.X-55,rect.Size.Y-48)/2)/(float)extent;
            Vector2 Project(D3 p)=>center+new Vector2((float)(p.Y*scale),-(float)((k==0?p.X:p.Z)*scale));
            Txt(new(23,top+20),k==0?"RADIAL / ALONG-TRACK":"NORMAL / ALONG-TRACK",Muted,13);
            DrawLine(new(rect.Position.X+6,center.Y),new(rect.End.X-6,center.Y),Grid,1,true);
            DrawLine(new(center.X,top+28),new(center.X,rect.End.Y-8),Grid,1,true);
            Txt(new(rect.End.X-76,center.Y-5),"+Along",Muted);
            Txt(new(center.X+6,top+35),k==0?"+Radial":"+Normal",Muted);
            var keep=(float)(G7Target.KeepOut*scale);
            DrawCircle(center,keep,new Color(Red.R,Red.G,Red.B,.17f));DrawArc(center,keep,0,Mathf.Tau,48,Red,1,true);
            var wp=Project(G7Target.Waypoint);DrawArc(wp,5,0,Mathf.Tau,24,Gold,1.5f,true);
            if(plan!=null){
                var trail=plan.Clearance.Trail;var col=plan.Approved&&!plan.Cancelled?Purple:Red;
                if(trail.Length>0){
                    var power=plan.Shot.Trail;for(int j=1;j<power.Length;j++)DrawLine(Project(power[j-1]),Project(power[j]),col,2,true);
                    if(power.Length>0)DrawLine(Project(power[^1]),Project(trail[0]),col,1,true);
                    for(int j=1;j<trail.Length;j++)DrawLine(Project(trail[j-1]),Project(trail[j]),col,2,true);
                }
                DrawArc(Project(plan.Predicted.RtnP),7,0,Mathf.Tau,24,col,2,true);
            }
            DrawCircle(center,4,Gold);var craft=Project(Relative.RtnP);DrawCircle(craft,5,Cyan);DrawArc(craft,9,0,Mathf.Tau,32,Cyan,1,true);
            var velocity=Relative.RtnV;
            var tip=Project(Relative.RtnP+velocity*60);
            var arrow=tip-craft;if(arrow.Length()>3){if(arrow.Length()>36)tip=craft+arrow.Normalized()*36;DrawLine(craft,tip,Cyan,2,true);}
            Txt(new(23,rect.End.Y-10),$"Scale ±{extent/1000:0.00} km · waypoint 2 km trailing",Muted,12);
        }
        Txt(new(15,Size.Y-9),"Positions to scale; markers symbolic. Velocity arrow is direction, capped for readability.",Muted,12);
    }
}
