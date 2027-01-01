using Godot;
using System;
using System.Linq;

// Native rigid contact solver. FlightModel owns common flight, fuel and grade rules.
// The body origin is the center of mass. 17 small spherical contact proxies
// are tangent to the nominal browser feet/hull/bell in the upright pose.
public partial class JoltLander : RigidBody3D
{
    internal FlightModel? Model;
    internal FlightControl Control;
    private readonly CollisionShape3D[] shapes=new CollisionShape3D[17];
    private readonly float[] impulseAverage=new float[4],overloadTime=new float[4];
    private Vector3 beforeV,beforeW;
    private int lastFold=-1,lastMass=-1,lastDamage=-1;
    internal bool Running,Compliant;
    internal int NativeSteps;
    internal int NativeReports,TotalReports;
    public override void _Ready()
    {
        Freeze=true;CollisionLayer=0;CollisionMask=0;CustomIntegrator=true;GravityScale=0;CanSleep=false;
        LinearDampMode=DampMode.Replace;AngularDampMode=DampMode.Replace;LinearDamp=AngularDamp=0;
        CenterOfMassMode=CenterOfMassModeEnum.Custom;CenterOfMass=Vector3.Zero;
        ContinuousCd=true;ContactMonitor=true;MaxContactsReported=64;
        PhysicsMaterialOverride=new PhysicsMaterial{Friction=.62f,Bounce=0,Rough=true};
        for(int i=0;i<17;i++)
        {
            float r=i<4?.06f:.045f;
            shapes[i]=new CollisionShape3D{Shape=new SphereShape3D{Radius=r},Disabled=false};AddChild(shapes[i]);
        }
    }
    internal void Stop()
    {
        Running=false;Freeze=true;CollisionLayer=0;CollisionMask=0;
    }
    internal void Start(FlightModel m,bool compliant)
    {
        Stop();Model=m;Compliant=compliant;lastFold=lastMass=lastDamage=-1;Array.Clear(impulseAverage);Array.Clear(overloadTime);
        UpdateProxies();GlobalTransform=new Transform3D(m.B,m.C);LinearVelocity=beforeV=m.V;AngularVelocity=beforeW=m.W;
        NativeReports=0;CollisionLayer=2;CollisionMask=1;Freeze=false;Sleeping=false;Running=true;
    }
    internal void Resume()
    {
        if(Model is not {Contact:true,Done:false} m)return;
        GlobalTransform=new Transform3D(m.B,m.C);LinearVelocity=beforeV=m.V;AngularVelocity=beforeW=m.W;
        CollisionLayer=2;CollisionMask=1;Freeze=false;Sleeping=false;Running=true;
    }
    internal void UpdateProxies()
    {
        if(Model is not {} m)return;
        int fold=m.D.FoldIndex(m.Fold),mass=(int)MathF.Floor(m.Mass/100+.5f),damage=0;
        for(int i=0;i<4;i++)if(m.Broken[i])damage|=1<<i;
        if(fold!=lastFold||mass!=lastMass||damage!=lastDamage)
        {
            for(int i=0;i<17;i++)
            {
                float r=i<4?.06f:.045f;shapes[i].Position=m.PointLocal(i)-m.Com+Vector3.Up*(r+(Compliant&&i<4?.35f:0));
            }
            lastFold=fold;lastMass=mass;lastDamage=damage;
        }
        Mass=m.Mass;Inertia=Vector3.One*(m.Mass*m.D.K2);
    }
    public override void _IntegrateForces(PhysicsDirectBodyState3D state)
    {
        if(!Running||Model is not {Contact:true,Done:false} m)return;
        NativeSteps++;m.C=state.Transform.Origin;m.B=state.Transform.Basis.Orthonormalized();m.V=state.LinearVelocity;m.W=state.AngularVelocity;Array.Clear(m.Touched);
        float[] impulses=new float[4];
        Vector3 force=Vector3.Zero,torque=Vector3.Zero;float clear=float.MaxValue;
        if(Compliant)for(int j=0;j<4;j++)m.Spring(j,m.Mass,ref force,ref torque,ref clear);
        for(int i=0;i<state.GetContactCount();i++)
        {
            int j=state.GetContactLocalShape(i);if(j<0||j>=17)continue;
            var p=state.GetContactLocalPosition(i);var n=m.D.Normal(p.X,p.Z);
            float vn=(beforeV+beforeW.Cross(p-m.C)).Dot(n);
            // The native manifold may include speculative contact. Actual reported
            // contacts/impulses count as Jolt events; legacy penetration uses depth.
            float impulse=state.GetContactImpulse(i).Length();m.MaxImpulse=Math.Max(m.MaxImpulse,impulse);
            m.Observe(j,p,vn,.001f);NativeReports++;TotalReports++;
            if(j<4)impulses[j]+=impulse;
        }
        for(int i=0;i<4;i++)
        {
            // A rigid contact can deliver a short impulse; test sustained overload
            // using a 50 ms low-pass and 80 ms persistence before crushing the leg.
            impulseAverage[i]+=(impulses[i]/FlightModel.Dt-impulseAverage[i])*.1f;
            overloadTime[i]=impulseAverage[i]>m.Mass*26/4?overloadTime[i]+FlightModel.Dt:0;
            if(overloadTime[i]>.08f)m.BreakLeg(i,"sustained native load",impulseAverage[i]);
        }
        m.Burn(Control);
        var dv=(Vector3.Down*m.D.G+(m.B.Y*(m.Throttle*m.D.Thrust)+force)/m.Mass)*FlightModel.Dt;
        var dw=(m.Rcs(Control.Nose)+torque/(m.Mass*m.D.K2))*FlightModel.Dt;
        state.LinearVelocity=m.V+dv;state.AngularVelocity=(m.W+dw)*(m.Touched.Any(x=>x)?1-.4f*FlightModel.Dt:1);
        beforeV=state.LinearVelocity;beforeW=state.AngularVelocity;
        m.FinishTick(m.MinClearance());
        if(m.Done||!m.Contact)Running=false;
    }
}
