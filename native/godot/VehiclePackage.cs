using Godot;
using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text.Json;

// The inspection package is data only, not a career save. The same SI assembly
// can be handed to a later independent flight integrator.
internal sealed class VehiclePackage
{
    internal const string Revision="01c229da6d460ff7797189dfcfc7f46462d09f23";
    internal readonly JsonElement Root,Fm,Body;
    internal readonly VehicleStage[] Stages;
    internal readonly VehiclePart[] Parts;
    internal readonly Material[] Materials;
    internal readonly float Height,Radius,Split;
    internal readonly double LaunchMass,Payload,Hood;
    internal readonly string Name,Id;
    internal readonly Vector3 Min,Max;
    internal int CountVertices,CountTriangles;
    internal double MaxMassError,MaxComError,MaxInertiaError,MaxBoundsError;
    internal static JsonElement J(JsonElement e,string key)=>e.GetProperty(key);
    internal static string S(JsonElement e,string key)=>J(e,key).GetString()??throw new Exception("Missing text "+key);
    internal static double N(JsonElement e,string key){double v=J(e,key).GetDouble();if(!double.IsFinite(v))throw new Exception("Non-finite "+key);return v;}
    internal static float F(JsonElement e,string key)=>(float)N(e,key);
    internal static int I(JsonElement e,string key)=>J(e,key).GetInt32();
    internal static Vector3 V(JsonElement e)=>new(e[0].GetSingle(),e[1].GetSingle(),e[2].GetSingle());
    internal static void Check(bool ok,string what){if(!ok)throw new InvalidDataException(what);}
    internal static byte[] ReadPack(string path)
    {
        var bytes=Godot.FileAccess.GetFileAsBytes(path);Check(bytes.Length>0&&bytes.Length<8*1024*1024,"Vehicle package missing or too large");
        using var zip=new GZipStream(new MemoryStream(bytes),CompressionMode.Decompress);
        using var dst=new MemoryStream();byte[] buf=new byte[65536];int n;
        while((n=zip.Read(buf))>0){Check(dst.Length+n<=24*1024*1024,"Expanded vehicle exceeds 24 MiB");dst.Write(buf,0,n);}
        return dst.ToArray();
    }
    internal VehiclePackage(string path,string? expectedSha=null)
    {
        byte[] raw=ReadPack(path);
        if(expectedSha!=null)Check(Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(raw)).ToLowerInvariant()==expectedSha,"Vehicle checksum mismatch");
        using(var doc=JsonDocument.Parse(raw))Root=doc.RootElement.Clone();
        Check(I(Root,"schema")==1&&S(Root,"source")==Revision&&S(Root,"mission")=="first_sat"&&I(Root,"visualScale")==3,"Unsupported reference or schema");
        Id=S(Root,"id");Name=S(Root,"name");Check(Name.Length is >0 and <=80,"Invalid name");
        Height=F(Root,"height");Radius=F(Root,"radius");Split=F(Root,"split");LaunchMass=N(Root,"launchMass");Payload=N(Root,"payload");Hood=N(Root,"hood");
        Check(Height>0&&Height<250&&Radius>0&&Radius<40&&Split>0&&Split<Height&&LaunchMass>0&&Payload>0&&Hood>=0,"Vehicle dimensions or masses");
        Fm=J(Root,"fm");Body=J(Root,"body");Check(J(Fm,"boosters").ValueKind==JsonValueKind.Null,"Boosters not supported in G4a");
        var stageJson=J(Root,"stages");Check(stageJson.GetArrayLength()==2&&J(Body,"hulls").GetArrayLength()==2&&J(Fm,"stages").GetArrayLength()==2,"Only two core stages supported");
        Stages=stageJson.EnumerateArray().Select((q,i)=>new VehicleStage(q,i)).ToArray();
        Check(Stages[0].Base==0&&Math.Abs(Stages[1].Base-Split)<1e-4&&Math.Abs(Stages.Sum(s=>s.Dry+s.Prop)+Payload+Hood-LaunchMass)<1e-5,"Mass ledger or stage split");
        for(int i=0;i<2;i++){
            var f=J(Fm,"stages")[i];var s=Stages[i];Check(!J(f,"solid").GetBoolean()&&J(f,"drop").ValueKind==JsonValueKind.Null,"Unsupported propellant type");
            Check(Math.Abs(N(f,"prop")-s.Prop)<1e-6&&Math.Abs(N(f,"dry")-s.Dry)<1e-6&&Math.Abs(N(f,"thrustSL")-s.ThrustSL)<1e-6&&Math.Abs(N(f,"thrustVac")-s.ThrustVac)<1e-6,"Inconsistent resolved engine/propellant ledger");
        }
        Check(Math.Abs(N(Fm,"payload")-Payload)<1e-5&&Math.Abs(N(J(Fm,"fairing"),"mass")-Hood)<1e-5,"Payload or fairing ledger");
        var mat=J(Root,"materials");var tex=J(Root,"textures");Check(mat.GetArrayLength()<=128&&tex.GetArrayLength()<=24,"Too many materials/textures");
        var textures=tex.EnumerateArray().Select(q=>{var b=Convert.FromBase64String(q.GetString()!);Check(b.Length<2*1024*1024,"Texture too large");
            Check(b.Length>=24&&b[0]==137&&b[1]==80&&b[2]==78&&b[3]==71,"Invalid PNG");uint w=System.Buffers.Binary.BinaryPrimitives.ReadUInt32BigEndian(b.AsSpan(16,4)),h=System.Buffers.Binary.BinaryPrimitives.ReadUInt32BigEndian(b.AsSpan(20,4));Check(w>0&&w<=2048&&h>0&&h<=2048,"PNG dimensions");var image=new Image();Check(image.LoadPngFromBuffer(b)==Error.Ok,"Invalid texture");image.GenerateMipmaps();return ImageTexture.CreateFromImage(image);}).ToArray();
        Materials=mat.EnumerateArray().Select(q=>{int k=I(q,"texture");Check(k>=-1&&k<textures.Length,"Texture index");return (Material)new StandardMaterial3D{AlbedoColor=new Color(S(q,"color")),Roughness=F(q,"rough"),Metallic=F(q,"metal"),CullMode=J(q,"double").GetBoolean()?BaseMaterial3D.CullModeEnum.Disabled:BaseMaterial3D.CullModeEnum.Back,AlbedoTexture=k<0?null:textures[k],TextureRepeat=true,TextureFilter=BaseMaterial3D.TextureFilterEnum.LinearWithMipmaps};}).ToArray();
        var partJson=J(Root,"parts");var meshJson=J(Root,"meshes");Check(partJson.GetArrayLength() is >=8 and <=64&&meshJson.GetArrayLength() is >0 and <=360,"Part or surface limit");
        var allSurfaces=new HashSet<int>();var ids=new HashSet<string>();Vector3 min=new(float.MaxValue,float.MaxValue,float.MaxValue),max=-min;
        Parts=partJson.EnumerateArray().Select(q=>{
            string id=S(q,"id"),kind=S(q,"kind");int st=I(q,"stage"),half=I(q,"half");var anchor=V(J(q,"anchor"));
            Check(ids.Add(id)&&st is 0 or 1&&half>=-1&&half<=1&&anchor.IsFinite(),"Part identity or transform");
            var mesh=new ArrayMesh();
            foreach(var elem in J(q,"meshes").EnumerateArray()){
                int i=elem.GetInt32();Check(i>=0&&i<meshJson.GetArrayLength()&&allSurfaces.Add(i),"Duplicate/missing surface");
                var p=meshJson[i];Check(S(p,"part")==id,"Wrong part ownership");
                int n=I(p,"vertices"),tri=I(p,"triangles"),mi=I(p,"material");
                Check(n>0&&n<=500000&&tri>0&&tri<=500000&&mi>=0&&mi<Materials.Length,"Surface dimensions");
                CountVertices+=n;CountTriangles+=tri;Check(CountVertices<=500000&&CountTriangles<=500000,"Geometry budget");
                var pos=FloatArray(p,"p",n*3);var normals=FloatArray(p,"n",n*3);var uv=FloatArray(p,"uv",n*2);var ix=IntArray(p,"i",tri*3);
                var vertices=new Vector3[n];var norm=new Vector3[n];var uvs=new Vector2[n];
                for(int k=0;k<n;k++){
                    var point=new Vector3(pos[3*k],pos[3*k+1],pos[3*k+2]);var normal=new Vector3(normals[3*k],normals[3*k+1],normals[3*k+2]);var wp=point+anchor;
                    Check(point.IsFinite()&&wp.IsFinite()&&normal.IsFinite()&&Math.Abs(wp.X)<100&&wp.Y>=-.2f&&wp.Y<250&&Math.Abs(wp.Z)<100,"Vertex coordinate");
                    min=min.Min(wp);max=max.Max(wp);vertices[k]=point;norm[k]=normal.LengthSquared()<.1f?Vector3.Up:normal.Normalized();uvs[k]=new(uv[k*2],uv[k*2+1]);
                }
                Check(ix.All(x=>x>=0&&x<n),"Invalid mesh index");
                var a=new Godot.Collections.Array();a.Resize((int)Mesh.ArrayType.Max);a[(int)Mesh.ArrayType.Vertex]=vertices;a[(int)Mesh.ArrayType.Normal]=norm;a[(int)Mesh.ArrayType.TexUV]=uvs;a[(int)Mesh.ArrayType.Index]=ix;
                mesh.AddSurfaceFromArrays(Mesh.PrimitiveType.Triangles,a);mesh.SurfaceSetMaterial(mesh.GetSurfaceCount()-1,Materials[mi]);
            }
            Check(mesh.GetSurfaceCount()>0,"Empty part");
            return new VehiclePart(id,kind,S(q,"def"),S(q,"label"),st,half,anchor,mesh);
        }).ToArray();
        Check(allSurfaces.Count==meshJson.GetArrayLength(),"Unowned surface");
        Min=min;Max=max;var b=J(Root,"baseBounds");MaxBoundsError=Math.Max(Min.DistanceTo(V(J(b,"min"))),Max.DistanceTo(V(J(b,"max"))));
        Check(MaxBoundsError<.0001&&Math.Abs(Max.Y-Height)<.1f&&Math.Abs(Min.Y)<.03f,"Physical scale/bounds mismatch");
        var layout=J(Root,"layout");Check(layout.EnumerateArray().All(q=>Parts.Any(p=>p.Id==S(q,"uid")&&p.Stage==I(q,"stage"))),"Missing hangar part");
        var ring=layout.EnumerateArray().Single(q=>S(q,"kind")=="ring");Check(I(ring,"stage")==0&&Math.Abs(N(ring,"y")+N(ring,"h")-Split)<1e-5,"Decoupler ownership");
        Check(Parts.Count(p=>p.Half>=0)==2,"Fairing half ownership");
        foreach(var p in J(Root,"extern").EnumerateArray()){
            string id=S(p,"uid")+"_"+I(p,"index");var part=Parts.Single(q=>q.Id==id);
            Check(part.Stage==I(p,"stage")&&part.Anchor.DistanceTo(V(J(p,"anchor")))<1e-5,"External attachment");
        }
        foreach(var e in J(Root,"masses").EnumerateArray()){
            int stage=I(e,"stage");double left=N(e,"left");bool hood=J(e,"hood").GetBoolean();var x=Mass(stage,left,hood);
            MaxMassError=Math.Max(MaxMassError,Math.Abs(x.M-N(e,"mass")));MaxComError=Math.Max(MaxComError,x.Com.DistanceTo(V(J(e,"com"))));MaxInertiaError=Math.Max(MaxInertiaError,Math.Max(Math.Abs(x.Pitch-N(e,"pitchInertia")),Math.Abs(x.Roll-N(e,"rollInertia"))));
        }
        Check(J(Root,"masses").GetArrayLength()==12&&MaxMassError<.0001&&MaxComError<.00001&&MaxInertiaError<.01,"Mass properties failed browser cross-check");
    }
    static float[] FloatArray(JsonElement e,string key,int count){byte[] b=Convert.FromBase64String(S(e,key));Check(b.Length==count*4,"Float array length");var a=new float[count];System.Buffer.BlockCopy(b,0,a,0,b.Length);Check(a.All(float.IsFinite),"Nonfinite float");return a;}
    static int[] IntArray(JsonElement e,string key,int count){byte[] b=Convert.FromBase64String(S(e,key));Check(b.Length==count*4,"Index array length");var a=new int[count];System.Buffer.BlockCopy(b,0,a,0,b.Length);return a;}
    // Independent C# port of fbMass (same simplifying assumptions as the browser).
    // Body X (nose) => Godot Y, body lateral Y => -Godot X, body Z => Godot Z.
    internal MassSample Mass(int i,double left,bool hood)
    {
        Check(i is 0 or 1&&left>=0&&left<=Stages[i].Prop+1e-5,"Invalid fuel inspection");
        double M=0,My=0,Mz=0,Mh=0,Ip=0,R=0;
        void Put(double m,double h,double len,double r){if(m<=0)return;M+=m;Mh+=m*h;Ip+=m*(h*h+len*len/12+r*r/4);R+=m*r*r/2;}
        var hulls=J(Body,"hulls");var load=J(Body,"load");double ly=N(load,"y"),ll=N(load,"len");
        for(int k=i;k<2;k++){
            var s=Stages[k];var h=hulls[k];double p=k==i?Math.Max(0,left):s.Prop,r=N(h,"D")/2,dry=s.Dry,eng=Math.Min(dry*.7,N(h,"eng")),f=s.Prop>0?p/s.Prop:0,H=N(h,"H"),y0=N(h,"y0"),foot=N(h,"foot");
            Put(eng,(foot+y0)/2,y0-foot,r*.5);double c=k==1?ll*.5/(ll*.5+H):0;Put((dry-eng)*(1-c),y0+H/2,H,r*1.41);Put((dry-eng)*c,ly-ll*.12,ll*.8,r);
            Put(p/2,y0+H*f/4,H*f/2,r);Put(p/2,y0+H*(.5+f/4),H*f/2,r);
        }
        Put(Payload+(hood?Hood:0),ly,ll,N(Body,"noseD")/2);
        foreach(var p in J(Body,"parts").EnumerateArray())if(I(p,"st")>=i){double m=N(p,"kg")+N(p,"fuel")*(I(p,"st")==i&&Stages[i].Prop>0?left/Stages[i].Prop:1),r=N(p,"r"),a=N(p,"a");My+=m*r*Math.Cos(a);Mz+=m*r*Math.Sin(a);R+=m*r*r;}
        double h1=Mh/M;return new MassSample(M,new Vector3((float)(-My/M),(float)h1,(float)(Mz/M)),Math.Max(1,Ip-M*h1*h1),Math.Max(1,R));
    }
}
internal sealed record VehiclePart(string Id,string Kind,string Def,string Label,int Stage,int Half,Vector3 Anchor,ArrayMesh Mesh);
internal readonly record struct MassSample(double M,Vector3 Com,double Pitch,double Roll);
internal sealed class VehicleStage
{
    internal readonly int Index;
    internal readonly float Base,Swing,Diameter;
    internal readonly double Dry,Prop,ThrustSL,ThrustVac,IspSL,IspVac;
    internal readonly string Engine,Steering;
    internal readonly float? MinThrottle;
    internal readonly (Vector3 At,Vector3 Direction,float Radius)[] Nozzles;
    internal VehicleStage(JsonElement e,int i)
    {
        Index=i;Base=VehiclePackage.F(e,"base");Swing=VehiclePackage.F(e,"swing");Diameter=VehiclePackage.F(e,"diameter");Engine=VehiclePackage.S(e,"engine");Steering=VehiclePackage.S(e,"steeringText");
        Dry=VehiclePackage.N(e,"dry");Prop=VehiclePackage.N(e,"prop");ThrustSL=VehiclePackage.N(e,"thrustSL");ThrustVac=VehiclePackage.N(e,"thrustVac");IspSL=VehiclePackage.N(e,"ispSL");IspVac=VehiclePackage.N(e,"ispVac");
        var th=VehiclePackage.J(e,"throttleMin");MinThrottle=th.ValueKind==JsonValueKind.Null?null:th.GetSingle();
        Nozzles=VehiclePackage.J(e,"nozzles").EnumerateArray().Select(q=>(VehiclePackage.V(VehiclePackage.J(q,"at")),VehiclePackage.V(VehiclePackage.J(q,"direction")),VehiclePackage.F(q,"radius"))).ToArray();
        VehiclePackage.Check(VehiclePackage.I(e,"index")==i&&Dry>0&&Prop>0&&ThrustSL>0&&ThrustVac>0&&IspSL>0&&IspVac>0&&Nozzles.Length is >=1 and <=8&&Diameter>0&&Swing>=0&&Swing<1,"Invalid stage");
        foreach(var q in Nozzles)VehiclePackage.Check(q.At.IsFinite()&&Math.Abs(q.At.Y-Base)<1e-4&&q.Direction.DistanceTo(Vector3.Down)<.0001&&q.Radius>0&&new Vector2(q.At.X,q.At.Z).Length()+q.Radius<=Diameter*.51f,"Nozzle location, direction or radius");
    }
}
