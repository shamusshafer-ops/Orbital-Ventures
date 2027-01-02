using Godot;
using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text.Json;

// G3 local-frame lunar practice range. SI metres, seconds, kilograms.
internal sealed class FlightData
{
    public const string Root="res://flight/";
    public static byte[] Bytes(string file,bool zipped=false)
    {
        byte[] b=Godot.FileAccess.GetFileAsBytes(Root+file);
        if(b.Length==0)throw new Exception("Missing "+file);
        if(!zipped)return b;
        using var src=new MemoryStream(b);using var gz=new GZipStream(src,CompressionMode.Decompress);
        using var dst=new MemoryStream();gz.CopyTo(dst);return dst.ToArray();
    }
    public static JsonElement Read(string file,bool zipped=false){using var doc=JsonDocument.Parse(Bytes(file,zipped));return doc.RootElement.Clone();}
    public static JsonElement J(JsonElement e,string p)=>e.GetProperty(p);
    public static float N(JsonElement e,string p)=>J(e,p).GetSingle();
    public static Vector3 V(JsonElement e)=>new(e[0].GetSingle(),e[1].GetSingle(),e[2].GetSingle());
    public readonly JsonElement Meta,Gear;
    public readonly float Step,Half,G,Dry,Thrust,Ve,Turn,K2;
    public readonly int Nside;
    public readonly float[] Heights;
    public readonly Vector3[][] Shapes;
    public readonly (float mass,Vector3 com,float soft,float hard)[] Masses;
    public readonly (Vector3 center,Vector3 radius,float turn)[] Rocks;
    public FlightData()
    {
        Meta=Read("range.ovdata");Gear=Read("gear.ovpart",true);
        if(J(Meta,"schema").GetInt32()!=1||J(Meta,"source").GetString()!="18016c8d0e6d2724a927f78b3f1f420989c7c5b9")throw new Exception("Unexpected reference");
        G=N(Meta,"g");Dry=N(Meta,"dry");Thrust=N(Meta,"thrust");Ve=N(Meta,"ve");Turn=N(Meta,"turn");K2=N(Meta,"k2");Step=N(Meta,"step");int radius=J(Meta,"radius").GetInt32();Half=radius*Step;Nside=2*radius+1;
        byte[] raw=Bytes("terrain.ovterrain",true);if(raw.Length!=2*Nside*Nside||Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(raw)).ToLowerInvariant()!=J(Meta,"sha256").GetString())throw new Exception("Terrain checksum");
        Heights=Enumerable.Range(0,Nside*Nside).Select(i=>BitConverter.ToInt16(raw,2*i)/1000f).ToArray();
        Shapes=J(Gear,"shapes").EnumerateArray().Select(q=>q.EnumerateArray().Select(V).ToArray()).ToArray();
        Masses=J(Gear,"masses").EnumerateArray().Select(m=>(N(m,"mass"),V(J(m,"com")),N(m,"soft"),N(m,"hard"))).ToArray();
        Rocks=J(Meta,"rocks").EnumerateArray().Select(r=>(V(J(r,"c")),V(J(r,"r")),N(r,"turn"))).ToArray();
        if(Shapes.Length!=51||Shapes.Any(s=>s.Length!=17))throw new Exception("Invalid gear lookup");
    }
    public float Height(float x,float z)
    {
        float a=Mathf.Clamp((x+Half)/Step,0,Nside-1),b=Mathf.Clamp((Half-z)/Step,0,Nside-1);
        int i=Math.Min((int)a,Nside-2),j=Math.Min((int)b,Nside-2);
        return Mathf.Lerp(Mathf.Lerp(Heights[j*Nside+i],Heights[j*Nside+i+1],a-i),Mathf.Lerp(Heights[(j+1)*Nside+i],Heights[(j+1)*Nside+i+1],a-i),b-j);
    }
    public Vector3 Normal(float x,float z)
    {
        const float e=.35f;
        return new Vector3(Height(x-e,z)-Height(x+e,z),2*e,Height(x,z-e)-Height(x,z+e)).Normalized();
    }
    public (float mass,Vector3 com,float soft,float hard) MassProps(float fuel)
    {
        int i=Math.Clamp((int)MathF.Floor((Dry+fuel)/100f+.5f)-21,0,Masses.Length-1);return Masses[i];
    }
    public int FoldIndex(float fold)=>Math.Clamp((int)MathF.Floor(fold*50+.5f),0,50);
    public FlightSetup Setup(int n)
    {
        if(n==0)return new FlightSetup("manual","100 m powered descent",100,4,0,0,false,0,0,0);
        var q=J(J(Meta,"cases")[n-1],"setup");var burn=J(q,"burn");bool b=burn.ValueKind==JsonValueKind.Object;
        return new FlightSetup(J(q,"id").GetString()!,J(q,"name").GetString()!,N(q,"height"),N(q,"down"),N(q,"east"),N(q,"fold"),J(q,"deploy").GetBoolean(),b?N(burn,"start"):0,b?N(burn,"end"):0,b?N(burn,"throttle"):0);
    }
}
internal record FlightSetup(string Id,string Name,float Height,float Down,float East,float Fold,bool Deploy,float BurnStart,float BurnEnd,float BurnThrottle);
internal record struct FlightControl(Vector3 Nose,float Throttle);
internal sealed class FlightModel
{
    public const float Dt=.005f,LegTravel=20f;
    public readonly FlightData D;
    public readonly FlightSetup Setup;
    public Vector3 C,V,W;
    public Basis B=Basis.Identity;
    public float Fuel=500,Fold,TargetFold,Throttle,Episode,Still;
    public bool Contact,Done;
    public bool[] Broken=new bool[4],Touched=new bool[17];
    public readonly bool[] EverBroken=new bool[4];
    public readonly List<object> BreakEvents=new();
    public Vector3 FirstPosition;
    public float First=-1,Last=-1,FirstPressSpeed,FirstSideSpeed,PeakTilt,MaxImpulse,EpisodeDown,EpisodeSide,HullHit;
    public int FirstIndex=-1,LastIndex=-1,Liftoffs,Contacts,Tick,LastContactTick=-1;
    public bool BellHit,HullDown;
    public Vector3 EpisodeOrigin;
    public string Grade="",Reason="";
    public double Time=>Tick/200.0;
    public float Mass=>D.Dry+Fuel;
    public Vector3 Com=>D.MassProps(Fuel).com;
    public Vector3 Origin=>C-B*Com;
    public float Altitude=>Origin.Y-D.Height(Origin.X,Origin.Z);
    public float Tilt=>Mathf.RadToDeg(Mathf.Acos(Mathf.Clamp(B.Y.Y,-1,1)));
    public float Side=>new Vector2(V.X,V.Z).Length();
    public float Slide=>new Vector2(Origin.X-EpisodeOrigin.X,Origin.Z-EpisodeOrigin.Z).Length();
    public FlightModel(FlightData d,FlightSetup s){D=d;Setup=s;Fold=s.Fold;TargetFold=s.Deploy?0:s.Fold;C=new Vector3(0,s.Height,0)+Com;V=new(s.East,-s.Down,0);}
    public Vector3 PointLocal(int i)
    {
        Vector3 p=D.Shapes[D.FoldIndex(Fold)][i];if(i<4&&Broken[i])p.Y+=.8f;return p;
    }
    public Vector3 Point(int i)=>Origin+B*PointLocal(i);
    public float MinClearance()
    {
        float h=float.MaxValue;for(int i=0;i<17;i++){var p=Point(i);h=Math.Min(h,p.Y-D.Height(p.X,p.Z));}return h;
    }
    public void ToggleGear(){if(!Contact&&!Done)TargetFold=TargetFold<.5f?1:0;}
    public FlightControl Script()
    {
        float t=Tick/200f;return new(Vector3.Up,t+1e-6>=Setup.BurnStart&&t+1e-6<Setup.BurnEnd?Setup.BurnThrottle:0);
    }
    public FlightControl Auto()
    {
        if(Contact)return new(Vector3.Up,0);
        TargetFold=0;
        float a=ThrustPerMass(),h=Math.Max(0,Altitude),target=Math.Min(8,.50f+.15f*h),wantDown=-target;
        float up=Mathf.Clamp(D.G+(wantDown-V.Y)*1.5f,0,a);
        Vector3 want=new(-V.X*.9f,Math.Max(.05f,up),-V.Z*.9f);
        float maxTilt=h<12?.06f:.3f;Vector2 side=new(want.X,want.Z);float lim=want.Y*maxTilt;
        if(side.Length()>lim){side=side.Normalized()*lim;want.X=side.X;want.Z=side.Y;}
        float throttle=up/Math.Max(.5f,B.Y.Y)/a;
        if(throttle<.1f)throttle=V.Y<wantDown?.1f:0;
        return new(want.Normalized(),Mathf.Clamp(throttle,0,1));
    }
    private float ThrustPerMass()=>D.Thrust/Mass;
    public float Burn(FlightControl u)
    {
        Throttle=Fuel>0&&u.Throttle>0?Mathf.Clamp(u.Throttle,.1f,1):0;
        float used=Throttle*D.Thrust/D.Ve*Dt;if(used>Fuel){Throttle*=Fuel/Math.Max(used,1e-9f);used=Fuel;}Fuel-=used;return used;
    }
    public Vector3 Rcs(Vector3 desired)
    {
        if(Episode>=6&&Throttle<=0)return Vector3.Zero;
        Vector3 x=B.Y.Cross(desired);
        return (x*Math.Min(1,.16f/Math.Max(.001f,x.Length()))-W*.6f)*.8f;
    }
    private void Aim(Vector3 desired)
    {
        var y=B.Y;float angle=y.AngleTo(desired),max=Mathf.DegToRad(D.Turn)*Dt;
        if(angle>max&&angle>1e-6f){var axis=y.Cross(desired);if(axis.LengthSquared()<1e-8f)axis=y.Cross(Vector3.Right);y=y.Rotated(axis.Normalized(),max);}else y=desired;
        Vector3 x=(B.X-y*B.X.Dot(y)).Normalized();if(x.LengthSquared()<.1f)x=y.Cross(Vector3.Back).Normalized();
        B=new Basis(x,y,x.Cross(y)).Orthonormalized();
    }
    public void Step(FlightControl u,bool nativeContact)
    {
        if(Done)return;
        if(!Contact)
        {
            Array.Clear(Touched);var o=Origin;Aim(u.Nose);Fold=Mathf.MoveToward(Fold,TargetFold,Dt/LegTravel);if(Math.Abs(Fold-TargetFold)<.0001f)Fold=TargetFold;
            float burn=Burn(u),mass=Mass+burn*.5f;var a=Vector3.Down*D.G+B.Y*(Throttle*D.Thrust/mass);
            o+=V*Dt+a*(.5f*Dt*Dt);V+=a*Dt;C=o+B*Com;W=Vector3.Zero;Tick++;PeakTilt=Math.Max(PeakTilt,Tilt);
            float clear=MinClearance();
            if(clear<=0)
            {
                if(-V.Y>=12||Side>=12){Finish("crash","Impact exceeded the 12 m/s contact envelope");return;}
                Contact=true;Contacts++;Episode=0;Still=0;EpisodeDown=Math.Max(0,-V.Y);EpisodeSide=Side;EpisodeOrigin=Origin;BellHit=HullDown=false;HullHit=0;Array.Clear(Broken);C+=Vector3.Up*(-clear);
            }
            CheckBounds();
            return;
        }
        if(nativeContact)return; // The alternate integrator owns the contact phase.
        Array.Clear(Touched);
        float m=Mass,inertia=m*D.K2;
        Vector3 force=Vector3.Down*(m*D.G),torque=Vector3.Zero;float clearMin=float.MaxValue;
        for(int i=0;i<17;i++)Spring(i,m,ref force,ref torque,ref clearMin);
        Burn(u);force+=B.Y*(Throttle*D.Thrust);
        torque+=Rcs(u.Nose)*inertia;V+=force*(Dt/m);C+=V*Dt;W=(W+torque*(Dt/inertia))*(Touched.Any(x=>x)?1-.4f*Dt:1);
        var rot=W*Dt;var y=(B.Y+rot.Cross(B.Y)).Normalized();var x=B.X+rot.Cross(B.X);x=(x-y*x.Dot(y)).Normalized();B=new Basis(x,y,x.Cross(y)).Orthonormalized();
        FinishTick(clearMin);
    }
    // The exact spring, damping, load cap and friction expression from touch.js.
    // Used by the direct solver and by optional compliant Jolt gear.
    public void Spring(int i,float m,ref Vector3 force,ref Vector3 torque,ref float clearMin)
    {
        Vector3 p=Point(i),r=p-C,n=D.Normal(p.X,p.Z);float depth=D.Height(p.X,p.Z)-p.Y;clearMin=Math.Min(clearMin,-depth);
        if(depth<=0)return;
        Vector3 vel=V+W.Cross(r);float vn=vel.Dot(n);
        Observe(i,p,vn,depth*n.Y);
        float push=Math.Max(0,m*170/4*depth*n.Y-m*19/4*vn)*(vn>0?Math.Max(.12f,1-3*vn):1);
        float load=i<4?Math.Min(m*26/4,push):push;Vector3 tang=vel-n*vn;float speed=tang.Length();
        float drag=speed>1e-6f?Math.Min((.62f+.06f*Math.Min(speed,6))*load,speed*m*90/4):0;
        Vector3 f=n*load-(speed>1e-6f?tang*(drag/speed):Vector3.Zero);force+=f;torque+=r.Cross(f);
        if(i>=4&&i!=16)HullDown=true;
    }
    public void Observe(int i,Vector3 p,float vn,float depth)
    {
        if(i<0||i>=17)return;
        Touched[i]=true;
        if(depth>1e-6f){if(First<0){First=(float)Time;FirstIndex=i;FirstPosition=p;FirstPressSpeed=Math.Max(0,-vn);FirstSideSpeed=Side;}Last=(float)Time;LastIndex=i;LastContactTick=Tick;}
        if(vn>=0)return;
        if(i<4)
        {
            float hard=D.MassProps(Fuel).hard;int f=D.FoldIndex(Fold);
            if(-vn>(f>1&&f<49?.3f:hard))BreakLeg(i,"normal impact",-vn);
        }
        else if(i==16)BellHit=true;
        else {HullHit=Math.Max(HullHit,-vn);HullDown=true;}
    }
    public void BreakLeg(int i,string reason,float value){if(i>=0&&i<4&&!Broken[i]){Broken[i]=true;EverBroken[i]=true;BreakEvents.Add(new{t=Time,index=i,reason,value});}}
    public void FinishTick(float clear)
    {
        Tick++;Episode+=Dt;PeakTilt=Math.Max(PeakTilt,Tilt);bool on=Touched.Any(x=>x);
        if(Throttle>0&&!on&&clear>.35f&&Episode>.3f)
        {
            Contact=false;Liftoffs++;Array.Clear(Broken);Episode=Still=0;W=Vector3.Zero;
        }
        else
        {
            Still=Throttle==0&&on&&V.Length()<.03f&&W.Length()<.012f?Still+Dt:0;
            if(Still>1||Episode>90&&Throttle==0)GradeLanding();
        }
        CheckBounds();
    }
    public void GradeLanding()
    {
        var props=D.MassProps(Fuel);float tilt=Tilt,fold=D.FoldIndex(Fold)/50f;
        if(tilt>35)Finish("crash",fold>.03f?"Legs were not out and it fell over":"Tipped over");
        else if(HullHit>2.5f)Finish("crash","Hull impact exceeded 2.5 m/s");
        else if(fold>.03f)Finish("hard",fold<.97f?"Legs were not locked and gave way":"Legs were not deployed");
        else if(Broken.Any(x=>x))Finish("hard","Leg failure");
        else if(BellHit)Finish("hard","Engine bell struck the ground");
        else if(HullDown)Finish("hard","Hull struck the ground");
        else if(EpisodeSide>3)Finish("hard","Skidded over the ground");
        else if(EpisodeDown>props.soft)Finish("hard","Leg load exceeded soft limit");
        else if(tilt>20)Finish("hard","Final tilt exceeded 20 degrees");
        else Finish("soft","Stable landing");
    }
    public void Finish(string grade,string reason){Done=true;Grade=grade;Reason=reason;Throttle=0;}
    public void CheckBounds()
    {
        if(Done)return;
        var o=Origin;if(!float.IsFinite(o.X)||!float.IsFinite(o.Y)||!float.IsFinite(o.Z)||Math.Abs(o.X)>D.Half-5||Math.Abs(o.Z)>D.Half-5||o.Y>160||o.Y<-15||Time>200)Finish("range","Left the 72 m sampled/160 m high practice volume or exceeded time limit");
        // Rocks are shown as their captured ellipsoids. This G3 comparison excludes rock contacts.
        if(Done||Altitude>8)return;
        foreach(var rock in D.Rocks)
        {
            if(new Vector2(o.X-rock.center.X,o.Z-rock.center.Z).Length()>7+Math.Max(rock.radius.X,rock.radius.Z))continue;
            for(int i=0;i<17;i++)
            {
                var p=Point(i)-rock.center;float c=Mathf.Cos(rock.turn),s=Mathf.Sin(rock.turn);
                float pad=i<4?.3f:.05f;float a=(p.X*c-p.Z*s)/(rock.radius.X+pad),b=(p.X*s+p.Z*c)/(rock.radius.Z+pad),y=p.Y/(rock.radius.Y+.03f);
                if(a*a+b*b+y*y<=1){Finish("range","Encountered a boulder; rock contact is outside this study");return;}
            }
        }
    }
    public object Report(string solver)=>new{caseId=Setup.Id,solver,grade=Grade,reason=Reason,first=First,firstIndex=FirstIndex,last=Last,lastIndex=LastIndex,contactSpeed=EpisodeDown,sideSpeed=EpisodeSide,tilt=Tilt,peakTilt=PeakTilt,slide=Slide,broken=EverBroken.Select((b,i)=>(b,i)).Where(x=>x.b).Select(x=>x.i).ToArray(),breakEvents=BreakEvents,fuel=Fuel,fuelUsed=500-Fuel,liftoffs=Liftoffs,contacts=Contacts,elapsed=Time,peakReportedImpulse=MaxImpulse};
}
