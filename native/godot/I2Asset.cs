using Godot;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Security.Cryptography;
using static VehiclePackage;

// Current mesh snapshot deliberately stays separate from the older flight fixtures.
// This loader builds only inspection meshes and validates source-linked SI data.
internal sealed class I2Asset
{
    internal const string Directory="res://integration/i2/";
    internal readonly string Id,Name,Type;
    internal readonly JsonElement Root;
    internal readonly VehiclePart[] Parts;
    internal readonly Vector3 Min,Max;
    internal readonly int Vertices,Triangles,Surfaces,Textures,JointSurfaces;
    internal readonly double MassError,ComError,InertiaError;
    internal static JsonElement Manifest(EngineeringCatalog c){
        using var doc=JsonDocument.Parse(Godot.FileAccess.GetFileAsBytes(Directory+"manifest.ovdata"));
        var m=doc.RootElement;
        Check(I(m,"schema")==2&&S(m,"source")==c.Commit&&I(m,"sourceSaveVersion")==c.SaveVersion,"I2 owner/catalog pin mismatch");
        Check(J(m,"cases").GetArrayLength()==6&&J(m,"cases").EnumerateArray().Select(q=>S(q,"id")).SequenceEqual(new[]{"basic","advanced","exterior","capsule","pod","station"}),"I2 case inventory");
        foreach(var a in J(m,"assetHashes").EnumerateObject())Check(a.Value.GetString()==S(J(J(c.Data,"assetFiles"),"assets/"+a.Name+".js"),"sha256"),"I2 asset fingerprint mismatch "+a.Name);
        return m.Clone();
    }
    static string Sha(byte[] b)=>Convert.ToHexString(SHA256.HashData(b)).ToLowerInvariant();
    static float[] Floats(JsonElement e,string key,int count){
        byte[] b=Convert.FromBase64String(S(e,key));Check(b.Length==count*4,"I2 float array size");
        var a=new float[count];System.Buffer.BlockCopy(b,0,a,0,b.Length);Check(a.All(float.IsFinite),"I2 nonfinite vertex data");return a;
    }
    static int[] Indices(JsonElement e,int n,int triangles){
        byte[] b=Convert.FromBase64String(S(e,"i"));Check(b.Length==triangles*12,"I2 index count");
        var a=new int[triangles*3];System.Buffer.BlockCopy(b,0,a,0,b.Length);Check(a.All(x=>x>=0&&x<n),"I2 index out of range");return a;
    }
    static bool Near(double a,double b,double tol=1e-5)=>Math.Abs(a-b)<=tol;
    internal I2Asset(EngineeringCatalog catalog,JsonElement entry, byte[]? testRaw=null){
        Id=S(entry,"id");Name=S(entry,"name");Type=S(entry,"type");
        string path=Directory+Id+".ovvehicle";
        if(testRaw==null){byte[] packed=Godot.FileAccess.GetFileAsBytes(path);Check(packed.Length==I(entry,"bytes")&&Sha(packed)==S(entry,"compressedSha256"),"I2 packed checksum");}
        byte[] raw=testRaw??ReadPack(path);
        Check(Sha(raw)==S(entry,"sha256"),"I2 payload checksum");
        using(var doc=JsonDocument.Parse(raw))Root=doc.RootElement.Clone();
        Check(I(Root,"schema")==2&&S(Root,"source")==catalog.Commit&&S(Root,"id")==Id&&S(Root,"name")==Name&&S(Root,"type")==Type,"I2 source or identity mismatch");
        Check(I(Root,"visualScale")==(Type=="rocket"?3:1),"I2 physical scale");
        var tex=J(Root,"textures");Textures=tex.GetArrayLength();Check(Textures==I(entry,"textureCount")&&Textures<=24,"I2 textures");
        var textures=tex.EnumerateArray().Select(q=>{
            byte[] b=Convert.FromBase64String(q.GetString()!);
            Check(b.Length>=24&&b.Length<=2*1024*1024&&b[0]==137&&b[1]==80,"I2 PNG size");
            uint w=System.Buffers.Binary.BinaryPrimitives.ReadUInt32BigEndian(b.AsSpan(16,4)),h=System.Buffers.Binary.BinaryPrimitives.ReadUInt32BigEndian(b.AsSpan(20,4));
            Check(w>0&&w<=2048&&h>0&&h<=2048,"I2 PNG bounds");var image=new Image();Check(image.LoadPngFromBuffer(b)==Error.Ok,"I2 decode PNG");image.GenerateMipmaps();return ImageTexture.CreateFromImage(image);
        }).ToArray();
        var materials=J(Root,"materials").EnumerateArray().Select(q=>{
            Check(S(q,"sourceType")=="MeshStandardMaterial"&&J(q,"extraMaps").GetArrayLength()==0,"I2 unsupported material channels");
            int t=I(q,"texture");Check(t>=-1&&t<Textures,"I2 texture index");
            var color=new Color(S(q,"color"));color.A=F(q,"opacity");var em=new Color(S(q,"emissive"));
            return new StandardMaterial3D{AlbedoColor=color,Roughness=F(q,"rough"),Metallic=F(q,"metal"),
                CullMode=J(q,"double").GetBoolean()?BaseMaterial3D.CullModeEnum.Disabled:BaseMaterial3D.CullModeEnum.Back,
                AlbedoTexture=t<0?null:textures[t],TextureRepeat=true,TextureFilter=BaseMaterial3D.TextureFilterEnum.LinearWithMipmaps,
                Transparency=J(q,"transparent").GetBoolean()?BaseMaterial3D.TransparencyEnum.Alpha:BaseMaterial3D.TransparencyEnum.Disabled,
                EmissionEnabled=em.R+em.G+em.B>0,Emission=em};
        }).ToArray();
        var partJson=J(Root,"parts");var meshJson=J(Root,"meshes");
        Surfaces=meshJson.GetArrayLength();Check(Surfaces==I(entry,"meshCount")&&Surfaces is >0 and <=450&&partJson.GetArrayLength()==I(entry,"partCount")&&partJson.GetArrayLength()<=80,"I2 geometry inventory");
        int verts=0,tris=0,joints=0;var ids=new HashSet<string>();var used=new HashSet<int>();
        Vector3 min=new(float.MaxValue,float.MaxValue,float.MaxValue),max=-min;
        var list=new List<VehiclePart>();
        foreach(var q in partJson.EnumerateArray()){
            string id=S(q,"id");int st=I(q,"stage"),half=I(q,"half");var anchor=V(J(q,"anchor"));
            Check(ids.Add(id)&&anchor.IsFinite()&&st==(Type=="rocket"?Math.Clamp(st,0,1):-1),"I2 invalid part identity");
            var matrix=J(q,"matrix");Check(matrix.GetArrayLength()==16&&matrix.EnumerateArray().All(x=>double.IsFinite(x.GetDouble()))&&Near(matrix[15].GetDouble(),1),"I2 transform");
            var mesh=new ArrayMesh();
            foreach(var item in J(q,"meshes").EnumerateArray()){
                int k=item.GetInt32();Check(k>=0&&k<Surfaces&&used.Add(k),"I2 duplicate surface");
                var p=meshJson[k];int n=I(p,"vertices"),tri=I(p,"triangles"),mi=I(p,"material");
                Check(S(p,"part")==id&&n>0&&n<=500000&&tri>0&&tri<=500000&&mi>=0&&mi<materials.Length,"I2 surface ownership/budget");
                verts+=n;tris+=tri;Check(verts<=500000&&tris<=500000,"I2 total geometry budget");
                var pos=Floats(p,"p",n*3);var nor=Floats(p,"n",n*3);var uv=Floats(p,"uv",n*2);var ix=Indices(p,n,tri);
                if(p.TryGetProperty("jointIds",out var j)){Check(Convert.FromBase64String(j.GetString()!).Length==n&&J(p,"jointPlace").GetArrayLength()==16&&J(p,"sourceWorld").GetArrayLength()==16,"I2 packed joint metadata");joints++;}
                var vertices=new Vector3[n];var normals=new Vector3[n];var uvs=new Vector2[n];
                for(int i=0;i<n;i++){
                    var point=new Vector3(pos[i*3],pos[i*3+1],pos[i*3+2]);var normal=new Vector3(nor[i*3],nor[i*3+1],nor[i*3+2]);var wp=point+anchor;
                    Check(wp.IsFinite()&&wp.Abs().Length()<350&&normal.IsFinite()&&Near(normal.Length(),1,.003),"I2 world coordinates/normal");
                    min=min.Min(wp);max=max.Max(wp);vertices[i]=point;normals[i]=normal;uvs[i]=new(uv[i*2],uv[i*2+1]);
                }
                var a=new Godot.Collections.Array();a.Resize((int)Mesh.ArrayType.Max);
                a[(int)Mesh.ArrayType.Vertex]=vertices;a[(int)Mesh.ArrayType.Normal]=normals;a[(int)Mesh.ArrayType.TexUV]=uvs;a[(int)Mesh.ArrayType.Index]=ix;
                mesh.AddSurfaceFromArrays(Mesh.PrimitiveType.Triangles,a);mesh.SurfaceSetMaterial(mesh.GetSurfaceCount()-1,materials[mi]);
            }
            Check(mesh.GetSurfaceCount()>0,"I2 empty part");list.Add(new(id,S(q,"kind"),S(q,"def"),S(q,"label"),st,half,anchor,mesh));
        }
        Parts=list.ToArray();Min=min;Max=max;Vertices=verts;Triangles=tris;JointSurfaces=joints;
        Check(used.Count==Surfaces&&Vertices==I(entry,"vertexCount")&&Triangles==I(entry,"triangleCount"),"I2 mesh totals");
        foreach(var b in new[]{J(Root,"baseBounds"),J(entry,"baseBounds")})Check(Min.DistanceTo(V(J(b,"min")))<.0001&&Max.DistanceTo(V(J(b,"max")))<.0001,"I2 imported mesh bounds");
        if(Type=="rocket")(MassError,ComError,InertiaError)=ValidateRocket(catalog);else ValidateOrbital();
    }
    (double,double,double) ValidateRocket(EngineeringCatalog c){
        var stages=J(Root,"stages");var fm=J(Root,"fm");var body=J(Root,"body");var design=J(J(Root,"design"),"stages");var refs=J(c.Data,"resolvedReferences");var reference=refs[Id=="basic"?0:1];
        Check(J(Root,"tankChoice").GetRawText()==J(reference,"tankChoice").GetRawText(),"I2 catalog tank selection");
        Check(stages.GetArrayLength()==2&&J(body,"hulls").GetArrayLength()==2&&J(fm,"stages").GetArrayLength()==2,"I2 stage graph");
        double launch=N(Root,"launchMass"),payload=N(Root,"payload"),hood=N(Root,"hood"),sum=payload+hood;
        var engineCatalog=J(c.Data,"engines");
        for(int i=0;i<2;i++){
            var s=stages[i];var f=J(fm,"stages")[i];var r=J(reference,"stages")[i];string engine=S(s,"engine");int count=I(design[i],"count");
            Check(S(design[i],"eng")==engine&&S(r,"engineId")==engine&&I(r,"engineCount")==count,"I2 engine design ID");
            foreach(string field in new[]{"dry","prop","thrustVac","thrustSL","ispVac","ispSL"})Check(Near(N(s,field),N(f,field)),"I2 resolved stage mismatch");
            Check(Near(N(s,"thrustVac"),N(r,"resolvedThrustVacuumN"))&&Near(N(s,"ispVac"),N(r,"resolvedIspVacuumS")),"I2 whole-engine thrust/Isp");
            if(Id!="exterior")Check(Near(N(s,"dry"),N(r,"dryKg"))&&Near(N(s,"prop"),N(r,"propellantKg")),"I2 I1b stage mass");
            int chambers=I(J(engineCatalog,engine),"chambers");
            var nozzles=J(s,"nozzles");Check(nozzles.GetArrayLength()==count*chambers,"I2 chamber count (not engine multiplicity)");
            var at=new HashSet<Vector3>();foreach(var q in nozzles.EnumerateArray()){
                Vector3 p=V(J(q,"at"));Check(at.Add(p)&&Parts.Any(x=>x.Id==S(q,"uid")&&x.Stage==i&&x.Kind=="engine")&&S(q,"engine")==engine&&V(J(q,"direction")).DistanceTo(Vector3.Down)<1e-6&&Near(p.Y,N(s,"base"),1e-5)&&N(q,"radius")>0&&new Vector2(p.X,p.Z).Length()+N(q,"radius")<=N(s,"diameter")*.51,"I2 chamber pose");
            }
            sum+=N(s,"dry")+N(s,"prop");
        }
        Check(Near(sum,launch)&&Near(N(fm,"payload"),payload)&&Near(N(J(fm,"fairing"),"mass"),hood),"I2 SI mass ledger");
        if(Id!="exterior")Check(Near(launch,N(reference,"liftoffKg")),"I2 catalog liftoff");
        var layout=J(Root,"layout");Check(layout.EnumerateArray().All(q=>Parts.Any(p=>p.Id==S(q,"uid")&&p.Stage==I(q,"stage"))),"I2 graph-part mapping");
        var ring=layout.EnumerateArray().Single(q=>S(q,"kind")=="ring");
        Check(I(ring,"stage")==0&&Near(N(ring,"y")+N(ring,"h"),N(Root,"split"))&&Parts.Count(p=>p.Half>=0)==2,"I2 separation ownership");
        Check(Near(Min.Y,0,.03)&&Near(Max.Y,N(Root,"height"),.1),"I2 physical vehicle height");
        var ext=J(Root,"extern");Check(ext.GetArrayLength()==(Id=="exterior"?4:0),"I2 exterior placement inventory");
        foreach(var e in ext.EnumerateArray()){
            var part=Parts.Single(p=>p.Id==S(e,"uid")+"_"+I(e,"index"));
            var p=J(Root,"parts").EnumerateArray().Single(p=>S(p,"id")==part.Id);
            var a=J(p,"attachmentMatrix");var anchor=V(J(e,"anchor"));
            Check(J(c.Data,"outsideParts").TryGetProperty(S(e,"def"),out _)&&part.Stage==I(e,"stage")&&part.Anchor.DistanceTo(anchor)<1e-5&&a.GetArrayLength()==16&&new Vector3(a[12].GetSingle(),a[13].GetSingle(),a[14].GetSingle()).DistanceTo(anchor)<1e-5&&N(e,"dry")>=0&&N(e,"fuel")>=0,"I2 exterior part attachment");
        }
        if(Id=="exterior"){
            for(int i=0;i<2;i++){var r=J(reference,"stages")[i];var q=ext.EnumerateArray().Where(e=>I(e,"stage")==i);
                Check(Near(N(stages[i],"dry")-N(r,"dryKg"),q.Sum(e=>N(e,"dry")),1e-4)&&Near(N(stages[i],"prop")-N(r,"propellantKg"),q.Sum(e=>N(e,"fuel")),1e-4),"I2 exterior mass ledger");}
        }
        double dm=0,dc=0,di=0;
        foreach(var e in J(Root,"masses").EnumerateArray()){
            int i=I(e,"stage");var actual=Mass(i,N(e,"left"),J(e,"hood").GetBoolean());
            dm=Math.Max(dm,Math.Abs(actual.M-N(e,"mass")));dc=Math.Max(dc,actual.Com.DistanceTo(V(J(e,"com"))));di=Math.Max(di,Math.Max(Math.Abs(actual.Pitch-N(e,"pitchInertia")),Math.Abs(actual.Roll-N(e,"rollInertia"))));
        }
        Check(J(Root,"masses").GetArrayLength()==12&&dm<.0001&&dc<.00001&&di<.01,"I2 independent mass, COM and inertia replay");
        return(dm,dc,di);
    }
    internal MassSample Mass(int i,double left,bool hood){
        var stages=J(Root,"stages");var Body=J(Root,"body");double Payload=N(Root,"payload"),Hood=N(Root,"hood");
        Check(i is 0 or 1&&left>=0&&left<=N(stages[i],"prop")+1e-5,"I2 fuel fraction");
        double M=0,My=0,Mz=0,Mh=0,Ip=0,R=0;
        void Put(double m,double h,double len,double r){if(m<=0)return;M+=m;Mh+=m*h;Ip+=m*(h*h+len*len/12+r*r/4);R+=m*r*r/2;}
        var hulls=J(Body,"hulls");var load=J(Body,"load");double ly=N(load,"y"),ll=N(load,"len");
        for(int k=i;k<2;k++){
            var s=stages[k];var h=hulls[k];double prop=N(s,"prop"),p=k==i?Math.Max(0,left):prop,r=N(h,"D")/2,dry=N(s,"dry"),eng=Math.Min(dry*.7,N(h,"eng")),f=prop>0?p/prop:0,H=N(h,"H"),y0=N(h,"y0"),foot=N(h,"foot");
            Put(eng,(foot+y0)/2,y0-foot,r*.5);double c=k==1?ll*.5/(ll*.5+H):0;Put((dry-eng)*(1-c),y0+H/2,H,r*1.41);Put((dry-eng)*c,ly-ll*.12,ll*.8,r);
            Put(p/2,y0+H*f/4,H*f/2,r);Put(p/2,y0+H*(.5+f/4),H*f/2,r);
        }
        Put(Payload+(hood?Hood:0),ly,ll,N(Body,"noseD")/2);
        foreach(var p in J(Body,"parts").EnumerateArray())if(I(p,"st")>=i){double m=N(p,"kg")+N(p,"fuel")*(I(p,"st")==i&&N(stages[i],"prop")>0?left/N(stages[i],"prop"):1),r=N(p,"r"),a=N(p,"a");My+=m*r*Math.Cos(a);Mz+=m*r*Math.Sin(a);R+=m*r*r;}
        double h1=Mh/M;return new(M,new Vector3((float)(-My/M),(float)h1,(float)(Mz/M)),Math.Max(1,Ip-M*h1*h1),Math.Max(1,R));
    }
    void ValidateOrbital(){
        var plan=J(Root,"plan");var port=J(Root,"port");var at=V(J(port,"at"));string kind=S(Root,"kind");
        Check(at.IsFinite()&&V(J(port,"axis")).DistanceTo(Vector3.Up)<1e-6&&Near(at.Y,N(plan,kind=="station"?"nose":"top"),1e-5)&&Near(at.Y,N(J(Root,"dock"),"nose"),1e-5),"I2 orbital port pose");
        Check(S(Root,"massStatus").StartsWith("not resolved")&&!Root.TryGetProperty("launchMass",out _),"I2 orbital mass must not be invented");
        if(kind=="station"){
            var nodes=J(J(plan,"spec"),"nodes");Check(nodes.EnumerateArray().Count(x=>!J(x,"hidden").GetBoolean())==4&&Parts.Count(p=>p.Kind=="module")==4&&Parts.Count(p=>p.Kind=="docking")==2,"I2 station module and port inventory");
            var front=J(plan,"front");foreach(var n in nodes.EnumerateArray().Where(q=>!J(q,"hidden").GetBoolean())){
                var p=Parts.Single(q=>q.Id=="module"+I(n,"index"));
                Vector3 expected=new((float)(2*(N(n,"x")-N(front,"x"))),(float)(2*(N(front,"z")-N(n,"z"))),(float)(2*(N(n,"y")-N(front,"y"))));
                Check(p.Def==S(n,"id")&&p.Anchor.DistanceTo(expected)<1e-5,"I2 station assembly scale and axes");
            }
            Check(J(plan,"boxes").GetRawText()==J(J(Root,"dock"),"boxes").GetRawText()&&Parts.Single(p=>p.Id=="dock2").Anchor.DistanceTo(at)<1e-5,"I2 station port and owner docking boxes");
        }else{
            var rows=J(plan,"parts");Check(rows.GetArrayLength()==Parts.Length,"I2 ship plan ownership");
            for(int i=0;i<Parts.Length;i++){var p=Parts.Single(p=>p.Id=="plan"+i);Check(p.Def==rows[i][0].GetString()&&Near(p.Anchor.Y,rows[i][1].GetDouble(),1e-5),"I2 ship plan anchor");}
            var jets=J(J(Root,"rcs"),"list");Check(jets.GetArrayLength()==16,"I2 RCS visual nozzle inventory");foreach(var q in jets.EnumerateArray())Check(V(J(q,"p")).IsFinite()&&Near(V(J(q,"n")).Length(),1,.00001)&&N(q,"r")>0,"I2 RCS direction");
        }
    }
}
