using System;

// G7h: independent rigid-body states and an explicitly locked transform.
// SI ECI coordinates. H is spin angular momentum in inertial axes.
internal readonly record struct G7Rigid(D3 P,D3 V,G7Q Q,D3 H)
{
    internal D3 Spin(G7Tensor i)=>Q.Rotate(i.Solve(Q.Conj.Rotate(H)));
    internal G7Rigid Impulse(D3 j,D3 at,double m)=>this with{V=V+j/m,H=H+(at-P).Cross(j)};
}
internal readonly record struct G7RigidRate(D3 P,D3 V,G7Q Q,D3 H);
internal readonly record struct G7PairMass(double M,D3 Com,G7Tensor I,G7Mass Craft,D3 Target);
internal readonly record struct G7DockJoint(D3 Linear,D3 Angular,double EnergyLoss,double PoseError);
internal readonly record struct G7Release(D3 Impulse,double Opening,double LinearError,double AngularError,double PoseError,double EnergyAdded);
internal readonly record struct G7PairRead(double Range,double Gap,double Offset,double Opening,double RelativeSpin,double PoseError);
internal enum G7PairMode {SoftCapture,Latched,Separated,Retreat,Boundary}

internal sealed class G7Coupled
{
    internal const double StepSize=.05,ReleaseSpeed=.18;
    internal static readonly double TargetMass=G7Docking.TargetMass;
    internal static readonly double It=TargetMass*(8d*8/12+G7Docking.CoreRadius*G7Docking.CoreRadius/4),Ir=TargetMass*G7Docking.CoreRadius*G7Docking.CoreRadius/2;
    internal static readonly G7Tensor TargetI=new(It,Ir,It,0,0,0);
    internal readonly G7Docking Source;
    internal G7Maneuver Flight=>Source.Flight;
    internal readonly G7Contact Capture;
    internal readonly G7Q TargetRelativeQ;
    internal readonly D3 TargetLocal,JointLocal;
    internal readonly double EntryTime,EntryFuel,EntryRcs;
    internal G7Rigid Craft,Target,Pair;
    internal double Time,Fuel,AttitudeUsed,TranslationUsed,PulseTime,PeakLedger,PeakGeometry,PeakTorque;
    internal D3 PulseBody,LastTorque,LastForce;
    internal G7PairMode Mode=G7PairMode.SoftCapture;
    internal string Status="Soft capture · confirm rigid latch";
    internal G7DockJoint? Latch;
    internal G7Release? Release;
    internal bool RetreatAcquired;
    internal bool Terminal=>Mode==G7PairMode.Boundary;
    internal bool IsRigid=>Latch.HasValue&&!Release.HasValue;
    internal bool CanRetreat=>Mode==G7PairMode.Separated&&Read().Gap>=.5&&Read().Gap<19.8&&Fuel>.01;
    internal bool CanLatch=>Mode==G7PairMode.SoftCapture;
    internal bool CanRelease=>Mode==G7PairMode.Latched&&PulseTime<=0;
    internal G7Mass CraftMass=>Flight.Engine.Assembly.Mass(Fuel);
    internal G7PairMass Mass=>Calculate(Fuel);
    internal G7Coupled(G7Docking source){
        VehiclePackage.Check(source.Mode==G7DockMode.Captured&&source.Contact is {Captured:true},"G7h requires actual soft capture");
        Source=source;Capture=source.Contact!.Value;EntryTime=Time=source.Time;EntryFuel=Fuel=source.State.Fuel;EntryRcs=Flight.RcsUsed;
        var c=Capture.CraftAfter;var t=Capture.TargetAfter;var tq=G7Docking.Desired(Rtn.At(Capture.TargetBefore));
        Craft=new(c.P,c.V,c.Q,c.Q.Rotate(CraftMass.I.Mul(c.W)));
        Target=new(t.P,t.V,tq,tq.Rotate(TargetI.Mul(tq.Conj.Rotate(Capture.TargetOmegaAfter))));
        // Target COM and joint in the existing mesh-origin body coordinates.
        // The measured port offset and relative orientation are retained.
        TargetRelativeQ=(c.Q.Conj*tq).Unit;
        TargetLocal=CraftMass.Com+c.Q.Conj.Rotate(t.P-c.P);
        var cp=c.P+c.Q.Rotate(source.PortArm(c));var tp=t.P-tq.Rotate(G7FlightModel.Up)*G7Docking.TargetNose;
        JointLocal=CraftMass.Com+c.Q.Conj.Rotate((cp+tp)*.5-c.P);
    }
    internal static G7Tensor Rotate(G7Tensor i,G7Q q){
        D3 C(D3 e)=>q.Rotate(i.Mul(q.Conj.Rotate(e)));
        var a=C(G7FlightModel.East);var b=C(G7FlightModel.Up);var c=C(G7FlightModel.South);
        return new(a.X,b.Y,c.Z,(a.Y+b.X)/2,(a.Z+c.X)/2,(b.Z+c.Y)/2);
    }
    internal G7PairMass Calculate(double fuel){
        var c=Flight.Engine.Assembly.Mass(fuel);double m=c.M+TargetMass;
        var com=(c.Com*c.M+TargetLocal*TargetMass)/m;
        var i=c.I+Rotate(TargetI,TargetRelativeQ)+G7Tensor.Shift(c.M,c.Com-com)+G7Tensor.Shift(TargetMass,TargetLocal-com);
        VehiclePackage.Check(i.Positive,"G7h positive combined inertia");
        return new(m,com,i,c,TargetLocal);
    }
    static D3 Gravity(D3 p)=>p*(-AscentAir.Mu/Math.Pow(p.Len,3));
    static double Kinetic(G7Rigid s,double m,G7Tensor i,D3 frame)=>.5*m*(s.V-frame).Dot(s.V-frame)+.5*s.H.Dot(s.Spin(i));
    internal D3 Momentum()=>Craft.V*CraftMass.M+Target.V*TargetMass;
    internal D3 Angular(D3 origin)=>Craft.H+Target.H+(Craft.P-origin).Cross(Craft.V*CraftMass.M)+(Target.P-origin).Cross(Target.V*TargetMass);
    internal bool HardLatch(){
        if(!CanLatch)return false;
        var m=Mass;var c=Craft;var t=Target;
        var p=c.P+(t.P-c.P)*(TargetMass/m.M);var v=Momentum()/m.M;
        // Evaluate angular momentum relative to the moving combined COM;
        // subtract bulk velocity to avoid numerical cancellation in ECI.
        var h=c.H+t.H+(c.P-p).Cross((c.V-v)*m.Craft.M)+(t.P-p).Cross((t.V-v)*TargetMass);
        double pre=Kinetic(c,m.Craft.M,m.Craft.I,v)+Kinetic(t,TargetMass,TargetI,v);
        Pair=new(p,v,c.Q,h);Mode=G7PairMode.Latched;ResolvePair(m);
        var lin=(Craft.V-c.V)*m.Craft.M+(Target.V-t.V)*TargetMass;
        var ang=Craft.H-c.H+Target.H-t.H+(c.P-p).Cross((Craft.V-c.V)*m.Craft.M)+(t.P-p).Cross((Target.V-t.V)*TargetMass);
        double pose=Math.Max((Craft.P-c.P).Len,(Target.P-t.P).Len);
        Latch=new(lin,ang,pre-Kinetic(Pair,m.M,m.I,v),pose);Status="Hard latched · one rigid body";
        Sync("G7h hard latch");return true;
    }
    void ResolvePair(G7PairMass m){
        var rc=Pair.Q.Rotate(m.Craft.Com-m.Com);var rt=Pair.Q.Rotate(m.Target-m.Com);var w=Pair.Spin(m.I);
        var tq=(Pair.Q*TargetRelativeQ).Unit;
        Craft=new(Pair.P+rc,Pair.V+w.Cross(rc),Pair.Q,Pair.Q.Rotate(m.Craft.I.Mul(Pair.Q.Conj.Rotate(w))));
        Target=new(Pair.P+rt,Pair.V+w.Cross(rt),tq,tq.Rotate(TargetI.Mul(tq.Conj.Rotate(w))));
    }
    (D3 Port,D3 Drift,D3 Delta,D3 WorldDrift) RelativePort(){
        var m=CraftMass;var n=Target.Q.Rotate(G7FlightModel.Up);
        var ca=Craft.Q.Rotate(new D3(0,Source.PortY,0)-m.Com);var ta=n*(-G7Docking.TargetNose);
        var delta=Craft.P+ca-(Target.P+ta);var tw=Target.Spin(TargetI);
        var velocity=Craft.V+Craft.Spin(m.I).Cross(ca)-Target.V-tw.Cross(ta)-tw.Cross(delta);
        return(Target.Q.Conj.Rotate(delta),Target.Q.Conj.Rotate(velocity),delta,velocity);
    }
    internal G7PairRead Read(){
        var m=CraftMass;var n=Target.Q.Rotate(G7FlightModel.Up);
        var ca=Craft.Q.Rotate(new D3(0,Source.PortY,0)-m.Com);var ta=n*(-G7Docking.TargetNose);
        var delta=Craft.P+ca-(Target.P+ta);
        var cw=Craft.Spin(m.I);var tw=Target.Spin(TargetI);
        var relative=Craft.V+cw.Cross(ca)-Target.V-tw.Cross(ta)-tw.Cross(delta);
        var expected=Craft.Q.Rotate(TargetLocal-m.Com);
        var actual=Target.P-Craft.P;
        return new(actual.Len,-delta.Dot(n),(delta-n*delta.Dot(n)).Len,-relative.Dot(n),(cw-tw).Len,(actual-expected).Len);
    }
    static G7Rigid Advance(G7Rigid s,G7RigidRate r,double h)=>new(s.P+r.P*h,s.V+r.V*h,(s.Q+r.Q*h).Unit,s.H+r.H*h);
    static G7RigidRate RigidRate(G7Rigid s,G7Tensor i,D3 force,D3 torque,double mass){
        var w=i.Solve(s.Q.Conj.Rotate(s.H));
        return new(s.V,force/mass,G7FlightModel.QRate(s.Q,w),torque);
    }
    static G7Rigid Integrate(G7Rigid s,double h,Func<G7Rigid,G7RigidRate> f){
        var a=f(s);var b=f(Advance(s,a,h*.5));var c=f(Advance(s,b,h*.5));var d=f(Advance(s,c,h));
        return new(s.P+(a.P+b.P*2+c.P*2+d.P)*(h/6),s.V+(a.V+b.V*2+c.V*2+d.V)*(h/6),(s.Q+(a.Q+b.Q*2+c.Q*2+d.Q)*(h/6)).Unit,s.H+(a.H+b.H*2+c.H*2+d.H)*(h/6));
    }
    static G7RigidRate PairRate(G7Rigid s,G7PairMass m,D3 torque){
        // Distributed central gravity on the two component centres; the
        // differential force produces a real gravity-gradient couple.
        var rc=s.Q.Rotate(m.Craft.Com-m.Com);var rt=s.Q.Rotate(m.Target-m.Com);
        var fc=Gravity(s.P+rc)*m.Craft.M;var ft=Gravity(s.P+rt)*TargetMass;
        return RigidRate(s,m.I,fc+ft,rc.Cross(fc)+rt.Cross(ft)+s.Q.Rotate(torque),m.M);
    }
    static G7RigidRate FreeRate(G7Rigid s,G7Tensor i,double m,D3 bodyForce)=>RigidRate(s,i,Gravity(s.P)*m+s.Q.Rotate(bodyForce),default,m);
    void DrainPair(double use){
        if(use<=0)return;
        var old=Mass;var w=Pair.Spin(old.I);Fuel=Math.Max(0,Fuel-use);var now=Mass;
        // Co-moving mass withdrawal. The mounting frame never moves
        // relative to either vehicle. Relocate the aggregate COM, with
        // its rigid point velocity; retain angular velocity under drain.
        var shift=Pair.Q.Rotate(now.Com-old.Com);
        Pair=Pair with{P=Pair.P+shift,V=Pair.V+w.Cross(shift),H=Pair.Q.Rotate(now.I.Mul(Pair.Q.Conj.Rotate(w)))};
    }
    void DrainCraft(double use){
        if(use<=0)return;
        var old=CraftMass;var w=Craft.Spin(old.I);Fuel=Math.Max(0,Fuel-use);var now=CraftMass;
        var shift=Craft.Q.Rotate(now.Com-old.Com);
        Craft=Craft with{P=Craft.P+shift,V=Craft.V+w.Cross(shift),H=Craft.Q.Rotate(now.I.Mul(Craft.Q.Conj.Rotate(w)))};
    }
    internal bool Pulse(int axis,int sign,double seconds){
        if(Mode!=G7PairMode.Latched||PulseTime>0||Fuel<=.01||axis<0||axis>2||Math.Abs(sign)!=1||seconds<=0||seconds>10||!double.IsFinite(seconds))return false;
        var max=2*G7Docking.Jet*(axis==1?Flight.RollArm:Flight.PitchArm);
        PulseBody=(axis==0?G7FlightModel.East:axis==1?G7FlightModel.Up:G7FlightModel.South)*(sign*max);
        PulseTime=seconds;Status="Balanced attitude RCS pulse · combined inertia";return true;
    }
    internal bool CancelPulse(){if(PulseTime<=0)return false;PulseTime=0;PulseBody=default;LastTorque=default;Status="Pulse stopped · combined coast";return true;}
    internal bool Undock(){
        if(!CanRelease)return false;
        var m=CraftMass;var c=Craft;var t=Target;
        var joint=Pair.P+Pair.Q.Rotate(JointLocal-Mass.Com);var n=Target.Q.Rotate(G7FlightModel.Up)*(-1);
        var ac=joint-c.P;var at=joint-t.P;
        D3 I(G7Rigid s,G7Tensor i,D3 v)=>s.Q.Rotate(i.Solve(s.Q.Conj.Rotate(v)));
        var rel=c.V+c.Spin(m.I).Cross(ac)-t.V-t.Spin(TargetI).Cross(at);
        var k=n*(1/m.M+1/TargetMass)+I(c,m.I,ac.Cross(n)).Cross(ac)+I(t,TargetI,at.Cross(n)).Cross(at);
        var j=n*((ReleaseSpeed-rel.Dot(n))/n.Dot(k));
        var frame=Momentum()/(m.M+TargetMass);
        double pre=Kinetic(c,m.M,m.I,frame)+Kinetic(t,TargetMass,TargetI,frame);
        Craft=c.Impulse(j,joint,m.M);Target=t.Impulse(j*(-1),joint,TargetMass);
        var next=Craft.V+Craft.Spin(m.I).Cross(ac)-Target.V-Target.Spin(TargetI).Cross(at);
        var lin=(Craft.V-c.V)*m.M+(Target.V-t.V)*TargetMass;
        var ang=Craft.H-c.H+Target.H-t.H+ac.Cross((Craft.V-c.V)*(-m.M))+at.Cross((Target.V-t.V)*(-TargetMass));
        Release=new(j,next.Dot(n),lin.Len,ang.Len,Math.Max((Craft.P-c.P).Len,(Target.P-t.P).Len),Kinetic(Craft,m.M,m.I,frame)+Kinetic(Target,TargetMass,TargetI,frame)-pre);
        Mode=G7PairMode.Separated;Status="Released · two independent rigid bodies";Sync("G7h physical undock");return true;
    }
    internal bool Retreat(){
        if(!CanRetreat)return false;
        Mode=G7PairMode.Retreat;RetreatAcquired=false;Status="Active retreat to 20 m · finite RCS";return true;
    }
    internal bool StopRetreat(){if(Mode!=G7PairMode.Retreat)return false;Mode=G7PairMode.Separated;LastForce=default;Status="Retreat stopped · independent coast";return true;}
    bool CoreOverlap(){
        var m=CraftMass;
        var a=Craft.P+Craft.Q.Rotate(new D3(0,Flight.Vehicle.Split,0)-m.Com);
        var z=Craft.P+Craft.Q.Rotate(new D3(0,Source.PortY-.30,0)-m.Com);
        var d=z-a;double u=Math.Clamp((Target.P-a).Dot(d)/d.Dot(d),0,1);
        return (a+d*u-Target.P).Len<G7Docking.CoreRadius+Math.Min(Source.BodyRadius,G7Docking.TargetNose-G7Docking.CoreRadius-.10);
    }
    void Sync(string? evt=null){
        var c=Craft;var mass=CraftMass;
        Flight.State=new(c.P,c.V,c.Q,c.Q.Conj.Rotate(c.Spin(mass.I)),Fuel);
        Flight.Time=Time;Flight.RcsUsed=EntryRcs+(EntryFuel-Fuel);Flight.Engine.EngineOn=false;Flight.LastThrust=0;
        PeakLedger=Math.Max(PeakLedger,Math.Max(Math.Abs(Flight.FuelError),Math.Abs(Flight.MassError)));Flight.PeakLedger=Math.Max(Flight.PeakLedger,PeakLedger);
        Flight.Status=Status;
        if(evt!=null){var orbit=Flight.Conic;Flight.Events.Add(new(evt,Time,Fuel,orbit.Peri-AscentAir.Radius,orbit.Apo-AscentAir.Radius,Flight.Inclination));}
    }
    internal void Step(double dt=StepSize){
        if(CanLatch||Terminal||dt<=0||!double.IsFinite(dt))return;
        double h=Math.Min(dt,StepSize);LastForce=LastTorque=default;double flow=0;
        if(Mode==G7PairMode.Latched){
            var torque=PulseTime>0?PulseBody:default;if(PulseTime>0)h=Math.Min(h,PulseTime);
            flow=(Math.Abs(torque.X)/Flight.PitchArm+Math.Abs(torque.Y)/Flight.RollArm+Math.Abs(torque.Z)/Flight.PitchArm)/(G7Docking.Isp*AscentAir.G0);
            if(flow*h>Fuel){double scale=Fuel/(flow*h);torque*=scale;flow*=scale;}
            var use=flow*h;double prior=Fuel;
            DrainPair(use/2);var m=Mass;Pair=Integrate(Pair,h,s=>PairRate(s,m,torque));DrainPair(use/2);ResolvePair(Mass);
            AttitudeUsed+=prior-Fuel;LastTorque=torque;PeakTorque=Math.Max(PeakTorque,torque.Len);
            if(PulseTime>0){PulseTime=Math.Max(0,PulseTime-h);if(PulseTime<1e-9||Fuel<=1e-9){PulseTime=0;PulseBody=default;Status="Pulse complete · combined coast";}}
            PeakGeometry=Math.Max(PeakGeometry,Read().PoseError);
        }else{
            var before=Read();var force=default(D3);
            if(Mode==G7PairMode.Retreat){
                var rel=RelativePort();var err=new D3(0,-20,0)-rel.Port;
                double Cap(double x,double max)=>Math.Clamp(x*.14,-max,max);
                var desired=new D3(Cap(err.X,.45),Cap(err.Y,.6),Cap(err.Z,.45));
                var omega=Target.Spin(TargetI);
                var offset=Craft.P-Target.P;
                var ff=Gravity(Target.P)-Gravity(Craft.P)+omega.Cross(rel.WorldDrift)*2+omega.Cross(omega.Cross(offset));
                var acceleration=Target.Q.Rotate((desired-rel.Drift)*.65)+ff;
                var d=Craft.Q.Conj.Rotate(acceleration*CraftMass.M);
                force=new(Math.Clamp(d.X,-500,500),Math.Clamp(d.Y,-500,500),Math.Clamp(d.Z,-500,500));
                flow=(Math.Abs(force.X)+Math.Abs(force.Y)+Math.Abs(force.Z))/(G7Docking.Isp*AscentAir.G0);
                if(flow*h>Fuel){double k=Fuel/(flow*h);force*=k;flow*=k;}
            }
            var use=flow*h;double prior=Fuel;
            DrainCraft(use/2);var m=CraftMass;Craft=Integrate(Craft,h,s=>FreeRate(s,m.I,m.M,force));DrainCraft(use/2);
            Target=Integrate(Target,h,s=>FreeRate(s,TargetI,TargetMass,default));TranslationUsed+=prior-Fuel;LastForce=force;
            var r=Read();
            // This release lab does not pretend to support subsequent
            // mesh-to-mesh collisions; stop on recontact/corridor exit.
            if(r.Gap<-.01&&before.Gap>=-.01||r.Range>G7Docking.MaxRange||r.Offset>20&&r.Gap<5||CoreOverlap()||Mode==G7PairMode.Retreat&&Fuel<=1e-9){Mode=G7PairMode.Boundary;Status="Separation safety envelope reached · paused";}
            else if(Mode==G7PairMode.Retreat&&Math.Abs(r.Gap-20)<.2&&r.Offset<.25&&RelativePort().Drift.Len<.04){Mode=G7PairMode.Separated;RetreatAcquired=true;Status="20 m stand-off acquired · independent coast";}
        }
        Time+=h;Flight.LastRcsFlow=flow;Sync();
        if(!double.IsFinite(Craft.P.Len+Target.P.Len+Craft.H.Len+Target.H.Len+Fuel)||!G7Maneuver.Safe(new OrbitConic(new(Craft.P,Craft.V,Fuel)))||!G7Maneuver.Safe(new OrbitConic(new(Target.P,Target.V,0)))){Mode=G7PairMode.Boundary;Status="Safe bound-orbit envelope reached · paused";}
    }
    internal double Energy(){
        var m=CraftMass;
        return Kinetic(Craft,m.M,m.I,default)+Kinetic(Target,TargetMass,TargetI,default)-AscentAir.Mu*(m.M/Craft.P.Len+TargetMass/Target.P.Len);
    }
}
