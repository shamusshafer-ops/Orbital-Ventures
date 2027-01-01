using System;

// R/T/N: radial out, along-track, orbit-normal. All authoritative positions
// and velocities are double-precision Earth-centred SI. The rendered scene
// uses the target as its floating origin, not a planet-sized physics body.
internal readonly record struct Rtn(D3 R,D3 T,D3 N,double Rate)
{
    internal static Rtn At(OrbitState s){var r=s.P.Unit;var n=s.P.Cross(s.V).Unit;return new(r,n.Cross(r),n,s.P.Cross(s.V).Len/s.P.Dot(s.P));}
    internal D3 ToWorld(D3 x)=>R*x.X+T*x.Y+N*x.Z;
    internal D3 ToLocal(D3 x)=>new(x.Dot(R),x.Dot(T),x.Dot(N));
    internal D3 Rotation(D3 x)=>N.Cross(x)*Rate;
    internal (D3 P,D3 V) Relative(OrbitState a,OrbitState b){var p=a.P-b.P;return(ToLocal(p),ToLocal(a.V-b.V-Rotation(p)));}
}
internal static class Hill
{
    // CW linear circular-reference solution. Used for targeting only;
    // the actual bodies follow independent nonlinear inverse-square gravity.
    internal static (D3 P,D3 V) At(D3 p,D3 v,double n,double t){
        double s=Math.Sin(n*t),c=Math.Cos(n*t),u=n*t;
        return(new((4-3*c)*p.X+s/n*v.X+2*(1-c)/n*v.Y,
            6*(s-u)*p.X+p.Y-2*(1-c)/n*v.X+(4*s-3*u)/n*v.Y,c*p.Z+s/n*v.Z),
            new(3*n*s*p.X+c*v.X+2*s*v.Y,6*n*(c-1)*p.X-2*s*v.X+(4*c-3)*v.Y,-n*s*p.Z+c*v.Z));
    }
    internal static D3 VelocityFor(D3 p,D3 goal,double n,double t){
        var d=goal-At(p,default,n,t).P;double s=Math.Sin(n*t),c=Math.Cos(n*t);
        double a=s/n,b=2*(1-c)/n,e=(4*s-3*n*t)/n,det=a*e+b*b;
        if(Math.Abs(det)<1e-9||Math.Abs(a)<1e-9)throw new InvalidOperationException("Singular rendezvous horizon");
        return new((e*d.X-b*d.Y)/det,(b*d.X+a*d.Y)/det,d.Z/a);
    }
}
internal enum RendezvousMode {Manual,Departure,Coast,Intercept,Hold,Approach,Brake,Abort,Captured,Damaged,Boundary}
internal readonly record struct DockRead(D3 Position,D3 Velocity,D3 Nose,D3 Port,D3 PortVelocity,double Gap,double Closing,double Offset,double Slip,double Tilt)
{
    internal string Verdict=>Closing>1?"Port damaged":Closing>.35?"Too fast":Offset>.25?"Off centre":Tilt>5?"Misaligned":Slip>.1?"Lateral speed":Closing<.03?"Too slow":"Within limits";
}
internal sealed class RendezvousModel
{
    // Geometry and capture tolerances: source orbit-dock.js at 01c229d.
    internal const double NoseLength=2.67,TargetNose=4.62,Dry=3000,InitialFuel=150,TargetMass=18000,Isp=220,Thrust=320,MaxTorque=140,Inertia=4200;
    internal const double Step=.05,StandOff=30,Restitution=.3;
    internal static readonly D3 Waypoint=new(0,-(StandOff+NoseLength+TargetNose),0);
    internal OrbitState Craft,Target;
    internal readonly OrbitState InitialCraft,InitialTarget;
    internal readonly double Epoch;
    internal double Time,Yaw,Pitch,YawRate,PitchRate,Consumed,TranslationSpent,AttitudeSpent,PlanEnd,CoastSeconds,DepartureSeconds;
    internal double LastContactSpeed,LastImpulseError,LastExitSpeed;
    internal int Bounces;
    internal RendezvousMode Mode=RendezvousMode.Manual;
    internal string Status="Ready · manual control";
    internal D3 Jet;
    internal bool Damaged,Latched,Boundary;
    internal bool LatchArmed=true;
    D3 holdPoint=Waypoint;
    internal double Mass=>Dry+Craft.Fuel;
    internal double DeltaV=>Isp*AscentAir.G0*Math.Log(Mass/Dry);
    internal bool Terminal=>Damaged||Latched||Boundary;
    internal double N=>Rtn.At(Target).Rate;
    internal static RendezvousModel Create(int scenario,OrbitSession? reference=null){
        // Synthetic training vehicles, not the ascent upper stage. When entered
        // from G5a the reference plane, radius and mission epoch are inherited.
        var s=reference?.State??OrbitSession.Training().State;var f=Rtn.At(s);
        double rad=Math.Clamp(s.P.Len,OrbitConic.R+180000,OrbitConic.R+1000000);
        var target=new OrbitState(f.R*rad,f.T*Math.Sqrt(OrbitConic.Mu/rad),0);
        return scenario switch{
            0=>new(target,new(120,-1050,35),new(0,.03,-.01),0,0,reference?.Time??0),
            1=>new(target,new(1.2,-(35+NoseLength+TargetNose),-.8),new(.02,.05,0),.12,-.08,reference?.Time??0),
            _=>new(target,new(0,-(2.5+NoseLength+TargetNose),0),new(0,.75,0),0,0,reference?.Time??0)
        };
    }
    internal RendezvousModel(OrbitState target,D3 p,D3 v,double yaw=0,double pitch=0,double epoch=0,double fuel=InitialFuel){
        Target=InitialTarget=target;var f=Rtn.At(target);var rel=f.ToWorld(p);
        Craft=InitialCraft=new(target.P+rel,target.V+f.ToWorld(v)+f.Rotation(rel),fuel);
        Yaw=yaw;Pitch=pitch;Epoch=epoch;
    }
    internal DockRead Read(){
        var (p,v)=Rtn.At(Target).Relative(Craft,Target);double a=Math.Sin(Yaw),b=Math.Cos(Yaw),c=Math.Sin(Pitch),d=Math.Cos(Pitch);
        var nose=new D3(a*d,b*d,c);
        var dn=new D3(b*d*YawRate-a*c*PitchRate,-a*d*YawRate-b*c*PitchRate,d*PitchRate);
        var port=p+nose*NoseLength;var pv=v+dn*NoseLength;
        return new(p,v,nose,port,pv,-TargetNose-port.Y,pv.Y,Math.Sqrt(port.X*port.X+port.Z*port.Z),Math.Sqrt(pv.X*pv.X+pv.Z*pv.Z),Math.Acos(Math.Clamp(nose.Y,-1,1))*180/Math.PI);
    }
    internal static D3 Limit(D3 v,double m)=>v.Len>m?v.Unit*m:v;
    internal bool Rendezvous(){
        if(Terminal||Read().Gap<StandOff+10||Read().Position.Len>5000||Craft.Fuel<.1)return false;
        holdPoint=Waypoint;PlanEnd=Time+600;Mode=RendezvousMode.Departure;Status="CW transfer · finite departure RCS";return true;
    }
    internal bool Approach(){
        var w=Read();if(Terminal||w.Gap<.1||w.Gap>65||w.Offset>15||w.Velocity.Len>2)return false;
        LatchArmed=true;Mode=RendezvousMode.Approach;Status="Docking assist · acquire port alignment";return true;
    }
    internal void Manual(){if(!Terminal){Mode=RendezvousMode.Manual;Status="Manual · RCS translation and attitude";}}
    internal void Brake(){if(!Terminal){Mode=RendezvousMode.Brake;Status="Brake · match target frame";}}
    internal void Abort(){if(!Terminal){var w=Read();holdPoint=new(w.Position.X,Math.Min(w.Position.Y,Waypoint.Y),w.Position.Z);LatchArmed=false;Mode=RendezvousMode.Abort;Status="Abort · retreat, latches inhibited";}}
    static D3 Gravity(D3 p)=>p*(-OrbitConic.Mu/Math.Pow(p.Len,3));
    // Fourth-order independent inertial integration with a constant commanded
    // force direction per substep; mass varies at the measured flow rate.
    static OrbitState Integrate(OrbitState s,double h,D3 force,double dry,double flow){
        D3 Acc(D3 p,double t)=>Gravity(p)+(force.Len==0?default:force/(dry+s.Fuel-flow*t));
        var a=Acc(s.P,0);var b=Acc(s.P+s.V*(h/2),h/2);var v2=s.V+a*(h/2);
        var c=Acc(s.P+v2*(h/2),h/2);var v3=s.V+b*(h/2);
        var d=Acc(s.P+v3*h,h);var v4=s.V+c*h;
        return new(s.P+(s.V+v2*2+v3*2+v4)*(h/6),s.V+(a+b*2+c*2+d)*(h/6),Math.Max(0,s.Fuel-flow*h));
    }
    static D3 Desired(D3 error,double k,double cap)=>Limit(error*k,cap);
    (D3 Force,double Ty,double Tp) Command(DockRead w,D3 manual,D3 turn,bool fine){
        D3 v=w.Velocity,request=default;bool align=Mode!=RendezvousMode.Manual;
        switch(Mode){
            case RendezvousMode.Manual:
                // Manual commands in local body axes. x = radial/right, y = forward, z = normal/up.
                var right=new D3(Math.Cos(Yaw),-Math.Sin(Yaw),0);
                var up=right.Cross(w.Nose);
                request=Limit(right*manual.X+w.Nose*manual.Y+up*manual.Z,1)*(fine?.25:1);
                break;
            case RendezvousMode.Departure:
                var goal=Hill.VelocityFor(w.Position,Waypoint,N,Math.Max(60,PlanEnd-Time));
                if((goal-v).Len<.012||Time>PlanEnd-520){
                    Mode=RendezvousMode.Coast;Status="Ballistic transfer · both vehicles coasting";break;
                }
                request=Limit((goal-v)*Mass/Thrust*.8,1);break;
            case RendezvousMode.Coast:
                align=false;
                if(Time>=PlanEnd-45||w.Gap<85){Mode=RendezvousMode.Intercept;Status="Intercept · brake and acquire 30 m hold";}
                break;
            case RendezvousMode.Intercept:
            case RendezvousMode.Hold:
            case RendezvousMode.Abort:
                // Brake toward a stand-off point, not the target body. Abort
                // farther than stand-off simply matches velocity at current range.
                D3 wp=holdPoint;
                if((wp-w.Position).Len<.5&&v.Len<.035){Mode=RendezvousMode.Hold;Status=LatchArmed?"Hold at stand-off · select Dock assist":"Abort hold · latches inhibited";}
                request=Limit((Desired(wp-w.Position,.085,3)-v)*Mass/Thrust*.6,1);break;
            case RendezvousMode.Approach:
                double close=w.Offset<.10+Math.Max(0,w.Gap)*.035&&w.Tilt<3
                    ?Math.Clamp(w.Gap*.055,.12,1.35):w.Gap<2?-.15:0;
                var want=new D3(Math.Clamp(-w.Port.X*.25,-.7,.7),close,Math.Clamp(-w.Port.Z*.25,-.7,.7));
                request=Limit((want-w.PortVelocity)*Mass/Thrust*.85,1);break;
            case RendezvousMode.Brake:
                request=Limit(v*(-Mass/Thrust*.9),1);break;
        }
        // Axisymmetric port model: two attitude axes, no roll. A rate/torque
        // servo in the target frame approximates controlled LVLH tracking.
        double ty=align?Math.Clamp(-Yaw*Inertia*.35-YawRate*Inertia*1.2,-MaxTorque,MaxTorque):Math.Clamp((turn.X*.05236-YawRate)*Inertia*1.2,-MaxTorque,MaxTorque);
        double tp=align?Math.Clamp(-Pitch*Inertia*.35-PitchRate*Inertia*1.2,-MaxTorque,MaxTorque):Math.Clamp((turn.Z*.05236-PitchRate)*Inertia*1.2,-MaxTorque,MaxTorque);
        if(Mode==RendezvousMode.Coast){ty=tp=0;request=default;}
        // Deadband avoids consuming fuel for floating-point noise.
        if(request.Len<.00005)request=default;if(Math.Abs(ty)<.0001)ty=0;if(Math.Abs(tp)<.0001)tp=0;
        return(request*Thrust,ty,tp);
    }
    internal void Advance(double h,D3 manual=default,D3 turn=default,bool fine=false){
        if(Terminal||h<=0||h>Step+1e-9)return;
        var old=Read();if(old.Gap<=0&&old.Closing>0){Contact(old);return;}
        if(manual.Len>0||turn.Len>0)Manual();
        var mode=Mode;var cmd=Command(old,manual,turn,fine);
        double trans=cmd.Force.Len/(Isp*AscentAir.G0),rot=(Math.Abs(cmd.Ty)+Math.Abs(cmd.Tp))/(1.5*Isp*AscentAir.G0);
        double ratio=trans+rot>0?Math.Min(1,Craft.Fuel/((trans+rot)*h)):1;
        var force=Rtn.At(Target).ToWorld(cmd.Force)*ratio;double ty=cmd.Ty*ratio,tp=cmd.Tp*ratio;
        trans*=ratio;rot*=ratio;double flow=trans+rot;
        var c0=Craft;var t0=Target;double yaw0=Yaw,pitch0=Pitch,yr0=YawRate,pr0=PitchRate;
        void At(double dt){
            Craft=Integrate(c0,dt,force,Dry,flow);Target=Integrate(t0,dt,default,TargetMass,0);
            Yaw=yaw0+yr0*dt+ty/Inertia*dt*dt/2;Pitch=pitch0+pr0*dt+tp/Inertia*dt*dt/2;
            YawRate=yr0+ty/Inertia*dt;PitchRate=pr0+tp/Inertia*dt;
            Yaw=Math.IEEERemainder(Yaw,2*Math.PI);double cap=85*Math.PI/180;
            if(Math.Abs(Pitch)>cap){Pitch=Math.CopySign(cap,Pitch);if(Math.Sign(PitchRate)==Math.Sign(Pitch))PitchRate=0;}
        }
        At(h);var w=Read();bool crossing=old.Gap>0&&w.Gap<=0;
        if(crossing){
            double lo=0,hi=h;for(int i=0;i<28;i++){double mid=(lo+hi)/2;At(mid);if(Read().Gap>0)lo=mid;else hi=mid;}
            h=hi;At(h);w=Read();
        }
        Time+=h;Consumed+=flow*h;TranslationSpent+=trans*h;AttitudeSpent+=rot*h;Jet=cmd.Force*ratio;
        if(mode==RendezvousMode.Coast)CoastSeconds+=h;if(mode==RendezvousMode.Departure)DepartureSeconds+=h;
        if(crossing)Contact(w);
        if(!Terminal&&(w.Position.Len>5000||Craft.P.Len<OrbitConic.R+150000||Target.P.Len<OrbitConic.R+150000)){
            Boundary=true;Mode=RendezvousMode.Boundary;Status="Training boundary exceeded · reset";
        }
    }
    void Contact(DockRead w){
        if(w.Offset>=.9){Boundary=true;Mode=RendezvousMode.Boundary;Status="Port plane crossed outside ring · hull collision not modeled";return;}
        LastContactSpeed=w.Closing;
        // Translational contact impulse, equal/opposite; no position teleport.
        // Ring capture is terminal. No post-latch rigid assembly is simulated.
        bool capture=LatchArmed&&w.Verdict=="Within limits";bool bend=w.Closing>1;
        var axis=Rtn.At(Target).T;
        var impulse=axis*(Math.Max(0,w.Closing)*(1+(capture?0:Restitution))/(1/Mass+1/TargetMass));
        var before=Craft.V*Mass+Target.V*TargetMass;
        Craft=Craft with{V=Craft.V-impulse/Mass};Target=Target with{V=Target.V+impulse/TargetMass};
        LastImpulseError=(Craft.V*Mass+Target.V*TargetMass-before).Len;
        LastExitSpeed=Read().Closing;
        if(capture){Latched=true;Mode=RendezvousMode.Captured;Status="SOFT CAPTURE · latch criteria met";}
        else if(bend){Damaged=true;Mode=RendezvousMode.Damaged;Status="PORT DAMAGED · excessive contact speed";}
        else{Bounces++;Mode=RendezvousMode.Manual;Status="CONTACT REJECTED · "+(!LatchArmed?"Latches inhibited":w.Verdict)+" · rebound";}
    }
}
