using System;
using System.Linq;
using System.Text.Json;

// G5 uses the G4b force integrator; these are only commanded attitudes and cutoff criteria.
internal sealed class OrbitPilot
{
    internal const double Target=200000;
    internal readonly record struct Mark(double Time,double Nose,double Path);
    readonly Mark[] track;
    internal bool Complete,Failed;
    internal string Result="Target 200 km orbit";
    internal double CutTime;
    internal OrbitPilot(JsonElement fixture){
        track=VehiclePackage.J(fixture,"points").EnumerateArray().Select(q=>new Mark(VehiclePackage.N(q,"t"),Math.PI/2-VehiclePackage.N(q,"nose"),Math.Acos(Math.Clamp(VehiclePackage.N(q,"climb"),-1,1)))).ToArray();
        VehiclePackage.Check(track.Length>10&&track.Zip(track.Skip(1),(a,b)=>b.Time>a.Time).All(x=>x),"orbit plan times");
    }
    static double Wrap(double a)=>AscentModel.Wrap(a);
    internal double Pitch(AscentModel m,AscentState s,A2 up,A2 ground,A2 rel,double q,double thrust,double mass){
        double path=ground.Len>5?Wrap(AscentModel.Angle(ground)-AscentModel.Angle(up)):0;
        double alt=s.P.Len-AscentAir.Radius,rad=s.P.Len,vr=s.V.Dot(up),vh=s.V.Dot(up.Right);
        // Thin-air steering works from the live inertial state, not the recorded trajectory.
        double desired;
        if(m.Stage==1&&q<800&&alt>35000&&thrust>1){
            var e=m.Vehicle.Stages[1];double ve=e.IspVac*AscentAir.G0,flow=e.ThrustVac/ve;
            double rGoal=AscentAir.Radius+Target,vc=Math.Sqrt(AscentAir.Mu/rGoal),need=Math.Max(0,vc-vh);
            double duration=mass/flow*(1-Math.Exp(-need/(ve*.975)));
            double a=thrust/mass,eff=AscentAir.Mu/(rad*rad)-vh*vh/rad;
            double t=Math.Max(4,duration);
            double sin=duration>4?(6*(rGoal-rad)/(t*t)-4*vr/t+eff)/a:(eff-vr/Math.Max(.75,duration))/a;
            sin=Math.Clamp(sin,-.5,.95);
            desired=Math.Acos(sin);
            desired=Math.Min(desired,Math.PI/2-(Math.PI/2-path)+12*AscentModel.Deg);
            // Below the atmosphere the steering may deliberately tip further to meet the target.
            if(q<1)desired=Math.Acos(sin);
        }else{
            // Follow the pinned plan's pitch and compensate for actual path deviation.
            int i=Array.BinarySearch(track,new Mark(m.Time,0,0),Comparer.Instance);if(i<0)i=~i-1;i=Math.Clamp(i,0,track.Length-2);
            var a=track[i];var b=track[i+1];double u=Math.Clamp((m.Time-a.Time)/(b.Time-a.Time),0,1);
            double refPitch=a.Nose+(b.Nose-a.Nose)*u,refPath=a.Path+(b.Path-a.Path)*u;
            desired=refPitch+Math.Clamp((refPath-path)*.65,-4*AscentModel.Deg,4*AscentModel.Deg);
            if(alt<150)desired=0;
        }
        if(q>1500&&rel.Len>35){
            double relAngle=Wrap(AscentModel.Angle(rel)-AscentModel.Angle(up));
            double limit=Math.Min(12,VehiclePackage.N(m.Vehicle.Body,"hold")*650/Math.Max(1,q))*AscentModel.Deg;
            desired=Math.Clamp(desired,relAngle-limit,relAngle+limit);
        }
        return Math.Clamp(desired,-.15,Math.PI*.72);
    }
    sealed class Comparer:System.Collections.Generic.IComparer<Mark>{internal static readonly Comparer Instance=new();public int Compare(Mark a,Mark b)=>a.Time.CompareTo(b.Time);}
    internal void AfterStep(AscentModel m){
        if(m.Stage!=1||Complete||Failed)return;
        if(m.Ended){Failed=true;Result=m.Status;return;}
        if(!m.EngineOn)return;
        double r=m.State.P.Len,E=m.State.V.Dot(m.State.V)/2-AscentAir.Mu/r,targetE=-AscentAir.Mu/(2*(AscentAir.Radius+Target));
        if(E>=targetE&&r>AscentAir.Radius+130000){
            m.ToggleEngine();Complete=true;CutTime=m.Time;Result="Orbital-energy cutoff";m.Status=Result;
        }
    }
}
