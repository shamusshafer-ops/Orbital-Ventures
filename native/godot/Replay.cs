using Godot;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text.Json;

// G2: recorded pose playback. No lander dynamics, forces, or save access.
public partial class Replay : Node3D
{
    private const string Root = "res://replay/";
    private static readonly string[] Cases = {"L1  Extended", "L2  Retracted", "L3  Jammed"};
    private static readonly Color Cyan=new("74e5d4"), Amber=new("ffca7b"), Red=new("ff746b"), Ink=new("f0f5fa"), Muted=new("aabcc9");
    protected JsonElement index;
    private JsonElement data, frames, first, patch, outcome;
    private readonly Dictionary<string,Dictionary<int,ArrayMesh>> meshes=new();
    protected readonly List<(MeshInstance3D mesh,JsonElement matrices)> pieces=new();
    private Camera3D camera=null!;
    protected Node3D craft=null!;
    private Node3D terrain=null!, marks=null!;
    private MeshInstance3D[] points=Array.Empty<MeshInstance3D>();
    private MeshInstance3D center=null!, contactMark=null!;
    private StandardMaterial3D neutral=null!, touching=null!, broken=null!, mass=null!;
    private Label caption=null!, metrics=null!, result=null!, detail=null!, clock=null!;
    private Button play=null!, terrainButton=null!;
    private HSlider scrub=null!;
    private bool fallback=false, playing=false, overlay=true, updating=false, ready=false;
    private int which=0, view=0, frame=0;
    private double time=0, rate=1;
    protected static JsonElement Read(string name,bool compressed=false)
    {
        byte[] bytes=Godot.FileAccess.GetFileAsBytes(Root+name);
        if(bytes.Length==0) throw new Exception("Missing replay asset "+name);
        if(compressed){using var src=new MemoryStream(bytes);using var gz=new GZipStream(src,CompressionMode.Decompress);using var dest=new MemoryStream();gz.CopyTo(dest);bytes=dest.ToArray();}
        using var doc=JsonDocument.Parse(bytes);return doc.RootElement.Clone();
    }
    private static JsonElement J(JsonElement v,string key)=>v.GetProperty(key);
    private static float F(JsonElement v)=>v.GetSingle();
    private static float N(JsonElement v,string key)=>F(J(v,key));
    private static Vector3 V(JsonElement v)=>new(F(v[0]),F(v[1]),F(v[2]));
    private static Vector3 V(JsonElement v,string key)=>V(J(v,key));
    private static double T(JsonElement f)=>J(f,"t").GetDouble();
    private static Basis Axes(JsonElement f)=>new(V(f,"x"),V(f,"y"),V(f,"z"));
    protected static Transform3D Matrix(JsonElement m)=>new(new Basis(new(F(m[0]),F(m[1]),F(m[2])),new(F(m[4]),F(m[5]),F(m[6])),new(F(m[8]),F(m[9]),F(m[10]))),new(F(m[12]),F(m[13]),F(m[14])));
    private static StandardMaterial3D Mat(Color color,bool unlit=false)
    {
        var m=new StandardMaterial3D{AlbedoColor=color,Roughness=.83f};
        if(unlit)m.ShadingMode=BaseMaterial3D.ShadingModeEnum.Unshaded;
        return m;
    }
    public override void _Ready()
    {
        CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
        try
        {
            if(OS.GetCmdlineUserArgs().Contains("--g01")) {GetTree().CallDeferred(SceneTree.MethodName.ChangeSceneToFile,"res://Range.tscn");return;}
            index=Read("index.ovdata");
            if(J(index,"schema").GetInt32()!=1||J(index,"source").GetString()!="18016c8d0e6d2724a927f78b3f1f420989c7c5b9") throw new Exception("Unexpected reference provenance");
            BuildWorld(); BuildCraft(); BuildHud(); LoadCase();
            ready=true;
            if(OS.GetCmdlineUserArgs().Contains("--smoke-test")) {Smoke();GetTree().Quit();}
        }
        catch(Exception e){ GD.PushError(e.ToString());GetTree().Quit(1);}
    }
    private void BuildWorld()
    {
        var env=new Godot.Environment{BackgroundMode=Godot.Environment.BGMode.Color,BackgroundColor=new Color(.025f,.035f,.05f),AmbientLightSource=Godot.Environment.AmbientSource.Color,AmbientLightColor=new Color(.72f,.79f,.87f),AmbientLightEnergy=.36f,ReflectedLightSource=Godot.Environment.ReflectionSource.Disabled};
        AddChild(new WorldEnvironment{Environment=env});
        var sun=new DirectionalLight3D{LightEnergy=2.0f,LightColor=new Color(1,.93f,.81f),ShadowEnabled=true,DirectionalShadowMaxDistance=45,RotationDegrees=new Vector3(-34,-43,0)};
        AddChild(sun);
        AddChild(new DirectionalLight3D{LightEnergy=.24f,LightColor=new Color(.73f,.83f,1),RotationDegrees=new Vector3(-26,135,0)});
        terrain=new Node3D();AddChild(terrain);craft=new Node3D();AddChild(craft);marks=new Node3D();AddChild(marks);
        camera=new Camera3D{Current=true,Fov=45,Near=.075f,Far=1000};AddChild(camera);
        neutral=Mat(new Color(.25f,.72f,.83f),true);touching=Mat(Cyan,true);broken=Mat(Red,true);mass=Mat(Amber,true);
        points=Enumerable.Range(0,17).Select(i=>Marker(i<4?.095f:.055f,neutral)).ToArray();
        center=Marker(.14f,mass);contactMark=Marker(.14f,Mat(new Color(.98f,.86f,.22f),true));
    }
    private MeshInstance3D Marker(float r,Material m)
    {
        var node=new MeshInstance3D{Mesh=new SphereMesh{Radius=r,Height=2*r,RadialSegments=12,Rings=6},MaterialOverride=m,CastShadow=GeometryInstance3D.ShadowCastingSetting.Off};
        marks.AddChild(node);return node;
    }
    protected void BuildCraft()
    {
        var mats=J(index,"mats").EnumerateArray().Select(m=>new StandardMaterial3D{AlbedoColor=new Color(F(J(m,"color")[0]),F(J(m,"color")[1]),F(J(m,"color")[2])).LinearToSrgb(),Roughness=N(m,"rough"),Metallic=N(m,"metal")}).ToArray();
        foreach(var inst in J(index,"instances").EnumerateArray())
        {
            string name=J(inst,"def").GetString()!;
            if(!meshes.TryGetValue(name,out var group))
            {
                var p=Read(name+".ovpart",true); byte[] pos=Convert.FromBase64String(J(p,"p").GetString()!),nor=Convert.FromBase64String(J(p,"n").GetString()!),ind=Convert.FromBase64String(J(p,"i").GetString()!);
                int count=pos.Length/6;var vertices=new Vector3[count];var normals=new Vector3[count];
                for(int i=0;i<count;i++)
                {
                    vertices[i]=new Vector3(BitConverter.ToInt16(pos,6*i),BitConverter.ToInt16(pos,6*i+2),BitConverter.ToInt16(pos,6*i+4))/2000f;
                    normals[i]=new Vector3((sbyte)nor[4*i],(sbyte)nor[4*i+1],(sbyte)nor[4*i+2]).Normalized();
                }
                group=new Dictionary<int,ArrayMesh>();
                foreach(var g in J(p,"g").EnumerateArray())
                {
                    int start=g[0].GetInt32(),end=start+g[1].GetInt32(),material=g[2].GetInt32();
                    var tris=new Dictionary<int,List<int>>();
                    for(int i=start;i<end;i+=3)
                    {
                        int a=BitConverter.ToUInt16(ind,2*i),b=BitConverter.ToUInt16(ind,2*i+2),c=BitConverter.ToUInt16(ind,2*i+4),piece=nor[a*4+3];
                        if(piece!=nor[b*4+3]||piece!=nor[c*4+3])throw new Exception("Triangle crosses joint pieces");
                        if(!tris.TryGetValue(piece,out var list))tris[piece]=list=new();
                        list.Add(a);list.Add(c);list.Add(b); // Three CCW -> Godot CW
                    }
                    foreach(var pair in tris)
                    {
                        if(!group.TryGetValue(pair.Key,out var mesh))group[pair.Key]=mesh=new ArrayMesh();
                        var remap=new Dictionary<int,int>();var vv=new List<Vector3>();var nn=new List<Vector3>();var ii=new List<int>();
                        foreach(int original in pair.Value)
                        {
                            if(!remap.TryGetValue(original,out int local)){local=vv.Count;remap[original]=local;vv.Add(vertices[original]);nn.Add(normals[original]);}
                            ii.Add(local);
                        }
                        var arr=new Godot.Collections.Array();arr.Resize((int)Mesh.ArrayType.Max);
                        arr[(int)Mesh.ArrayType.Vertex]=vv.ToArray();arr[(int)Mesh.ArrayType.Normal]=nn.ToArray();arr[(int)Mesh.ArrayType.Index]=ii.ToArray();
                        mesh.AddSurfaceFromArrays(Mesh.PrimitiveType.Triangles,arr);mesh.SurfaceSetMaterial(mesh.GetSurfaceCount()-1,mats[material]);
                    }
                }
                meshes.Add(name,group);
            }
            foreach(var p in group)
            {
                var node=new MeshInstance3D{Name=J(inst,"name").GetString()+"_"+p.Key,Mesh=p.Value};craft.AddChild(node);
                var poses=J(inst,"poses").EnumerateArray().Select(a=>a[p.Key<a.GetArrayLength()?p.Key:0]).ToArray();
                pieces.Add((node,JsonSerializer.SerializeToElement(poses)));
            }
        }
    }
    private void LoadCase()
    {
        string mode=fallback?"fallback":"map";
        data=Read(mode+"-L"+(which+1)+".ovtrace",true);
        frames=J(data,"frames");first=J(data,"first");patch=J(data,"patch");outcome=J(data,"outcome");
        if(J(data,"id").GetString()!="L"+(which+1)||J(data,"mode").GetString()!=mode||frames.GetArrayLength()<2||first.GetArrayLength()==0)throw new Exception("Bad case");
        foreach(var p in pieces)p.mesh.Transform=Matrix(p.matrices[which]);
        foreach(Node child in terrain.GetChildren()){terrain.RemoveChild(child);child.QueueFree();}
        BuildTerrain();
        playing=false;time=0;frame=0;play.Text="Play";terrainButton.Text=fallback?"Terrain: fallback":"Terrain: Moon map";
        updating=true;scrub.MaxValue=T(frames[frames.GetArrayLength()-1]);scrub.Value=0;updating=false;
        Paint();
    }
    private float Height(float x,float z)
    {
        var h=J(patch,"heights");float step=N(patch,"step");int origin=J(patch,"originIndex").GetInt32();
        float e=Mathf.Clamp(x/step+origin,0,h[0].GetArrayLength()-1),n=Mathf.Clamp(-z/step+origin,0,h.GetArrayLength()-1);
        int i=Math.Min((int)e,h[0].GetArrayLength()-2),j=Math.Min((int)n,h.GetArrayLength()-2);
        return Mathf.Lerp(Mathf.Lerp(F(h[j][i]),F(h[j][i+1]),e-i),Mathf.Lerp(F(h[j+1][i]),F(h[j+1][i+1]),e-i),n-j);
    }
    private void BuildTerrain()
    {
        const int subdivisions=3;
        int samples=J(patch,"heights").GetArrayLength(),n=(samples-1)*subdivisions+1;float step=N(patch,"step")/subdivisions,half=(n-1)*step/2;
        var verts=new Vector3[n*n];var norms=new Vector3[n*n];var colors=new Color[n*n];var indices=new List<int>((n-1)*(n-1)*6);
        for(int j=0;j<n;j++)for(int i=0;i<n;i++)
        {
            float x=i*step-half,z=j*step-half,h=Height(x,z);
            verts[j*n+i]=new Vector3(x,h,z);norms[j*n+i]=new Vector3((Height(x-step,z)-Height(x+step,z))/(2*step),1,(Height(x,z-step)-Height(x,z+step))/(2*step)).Normalized();
            float shade=.33f+.035f*Mathf.Sin(x*11.3f+z*8.2f)*Mathf.Sin(z*15.7f-x*3.3f);
            colors[j*n+i]=new Color(shade*1.04f,shade,shade*.94f);
            if(i<n-1&&j<n-1){int a=j*n+i,b=a+1,c=a+n,d=c+1;indices.AddRange(new[]{a,b,c,b,d,c});}
        }
        var a0=new Godot.Collections.Array();a0.Resize((int)Mesh.ArrayType.Max);a0[(int)Mesh.ArrayType.Vertex]=verts;a0[(int)Mesh.ArrayType.Normal]=norms;a0[(int)Mesh.ArrayType.Color]=colors;a0[(int)Mesh.ArrayType.Index]=indices.ToArray();
        var mesh=new ArrayMesh();mesh.AddSurfaceFromArrays(Mesh.PrimitiveType.Triangles,a0);
        // Clockwise grid faces above the surface. A disabled static collider is available for G3 inspection.
        var m=Mat(Colors.White);m.VertexColorUseAsAlbedo=true;mesh.SurfaceSetMaterial(0,m);
        terrain.AddChild(new MeshInstance3D{Mesh=mesh});
        var body=new StaticBody3D{CollisionLayer=0,CollisionMask=0};body.AddChild(new CollisionShape3D{Shape=mesh.CreateTrimeshShape(),Disabled=true});terrain.AddChild(body);
    }
    private PanelContainer Panel()
    {
        var style=new StyleBoxFlat{BgColor=new Color(.045f,.082f,.12f,.95f),BorderColor=new Color(.19f,.29f,.36f),CornerRadiusTopLeft=9,CornerRadiusTopRight=9,CornerRadiusBottomLeft=9,CornerRadiusBottomRight=9,ContentMarginLeft=14,ContentMarginRight=14,ContentMarginTop=9,ContentMarginBottom=9};
        style.SetBorderWidthAll(1);var p=new PanelContainer();p.AddThemeStyleboxOverride("panel",style);return p;
    }
    private Label Label(string txt,int size,Color color)
    {
        var l=new Label{Text=txt};l.AddThemeFontSizeOverride("font_size",size);l.AddThemeColorOverride("font_color",color);return l;
    }
    private Button Btn(string title,Action action)
    {
        var b=new Button{Text=title,CustomMinimumSize=new Vector2(84,34),FocusMode=Control.FocusModeEnum.None};b.Pressed+=action;return b;
    }
    private void BuildHud()
    {
        var layer=new CanvasLayer();AddChild(layer);var root=new Control{MouseFilter=Control.MouseFilterEnum.Ignore};layer.AddChild(root);root.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.FullRect);
        var top=Panel();root.AddChild(top);top.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopWide);top.OffsetLeft=16;top.OffsetRight=-16;top.OffsetTop=12;
        var topRows=new VBoxContainer();top.AddChild(topRows);var title=new HBoxContainer();topRows.AddChild(title);
        title.AddChild(Label("ORBITAL VENTURES    /    LUNAR RANGE",20,Ink));var spacer=new Control{SizeFlagsHorizontal=Control.SizeFlags.ExpandFill};title.AddChild(spacer);title.AddChild(Label("G2  •  RECORDED PLAYBACK",16,Cyan));
        var row=new HBoxContainer();topRows.AddChild(row);for(int i=0;i<3;i++){int k=i;row.AddChild(Btn(Cases[i],()=>{which=k;LoadCase();}));}row.AddChild(new Control{SizeFlagsHorizontal=Control.SizeFlags.ExpandFill});
        terrainButton=Btn("Terrain: Moon map",()=>{fallback=!fallback;LoadCase();});row.AddChild(terrainButton);
        row.AddChild(Btn("Chase [C]",()=>{view=0;Paint();}));row.AddChild(Btn("Foot [V]",()=>{view=1;Paint();}));row.AddChild(Btn("Overlay [O]",()=>{overlay=!overlay;Paint();}));row.AddChild(Btn("Fly G3",()=>GetTree().ChangeSceneToFile("res://Flight.tscn")));
        var info=Panel();root.AddChild(info);info.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.TopRight);info.OffsetTop=110;info.OffsetRight=-16;info.OffsetLeft=-332;
        var col=new VBoxContainer();info.AddChild(col);caption=Label("",20,Cyan);col.AddChild(caption);metrics=Label("",19,Ink);col.AddChild(metrics);detail=Label("",15,Muted);detail.AutowrapMode=TextServer.AutowrapMode.WordSmart;detail.CustomMinimumSize=new Vector2(280,0);col.AddChild(detail);result=Label("",18,Amber);result.AutowrapMode=TextServer.AutowrapMode.WordSmart;col.AddChild(result);
        var bottom=Panel();root.AddChild(bottom);bottom.SetAnchorsAndOffsetsPreset(Control.LayoutPreset.BottomWide);bottom.OffsetLeft=16;bottom.OffsetRight=-16;bottom.OffsetBottom=-12;bottom.OffsetTop=-112;
        var stack=new VBoxContainer();bottom.AddChild(stack);var controls=new HBoxContainer();stack.AddChild(controls);
        play=Btn("Play",Toggle);controls.AddChild(play);controls.AddChild(Btn("Reset",()=>Seek(0)));controls.AddChild(Btn("◀ Step",()=>Step(-1)));controls.AddChild(Btn("Step ▶",()=>Step(1)));controls.AddChild(Btn("First contact",()=>Seek(T(FirstFrame()))));var speed=Btn("1×",()=>{});speed.Pressed+=()=>{rate=rate==1?.25:rate==.25?.5:1;speed.Text=rate.ToString("0.##")+"×";};controls.AddChild(speed);controls.AddChild(new Control{SizeFlagsHorizontal=Control.SizeFlags.ExpandFill});clock=Label("",16,Cyan);controls.AddChild(clock);
        scrub=new HSlider{MinValue=0,Step=.001,SizeFlagsHorizontal=Control.SizeFlags.ExpandFill};scrub.ValueChanged+=v=>{if(!updating)Seek(v);};stack.AddChild(scrub);
        stack.AddChild(Label("Space play/pause   ← → exact sample   R reset   F first contact   C chase   V foot camera   O overlay   Esc exit",13,Muted));
    }
    private JsonElement FirstFrame(){double t=T(first[0]);return frames.EnumerateArray().First(f=>T(f)+1e-6>=t);}
    private void Toggle(){ if(time>=T(frames[frames.GetArrayLength()-1]))Seek(0); playing=!playing;play.Text=playing?"Pause":"Play"; }
    private void Seek(double t){playing=false;play.Text="Play";time=Math.Clamp(t,0,T(frames[frames.GetArrayLength()-1]));Paint();}
    private void Step(int dir){Seek(T(frames[Math.Clamp(frame+dir,0,frames.GetArrayLength()-1)]));}
    public override void _Process(double delta)
    {
        if(!ready||!playing)return;
        time=Math.Min(time+delta*rate,T(frames[frames.GetArrayLength()-1]));
        if(time>=T(frames[frames.GetArrayLength()-1])){playing=false;play.Text="Replay";}
        Paint();
    }
    public override void _UnhandledKeyInput(InputEvent e)
    {
        if(!ready||e is not InputEventKey{Pressed:true,Echo:false} k)return;
        switch(k.Keycode){case Key.Space:Toggle();break;case Key.Left:Step(-1);break;case Key.Right:Step(1);break;case Key.R:Seek(0);break;case Key.F:Seek(T(FirstFrame()));break;case Key.C:view=0;Paint();break;case Key.V:view=1;Paint();break;case Key.O:overlay=!overlay;Paint();break;case Key.Escape:GetTree().Quit();break;}
    }
    private void Paint()
    {
        int lo=0,hi=frames.GetArrayLength()-1;while(lo<hi){int mid=(lo+hi+1)/2;if(T(frames[mid])<=time+1e-8)lo=mid;else hi=mid-1;}frame=lo;
        var a=frames[frame];var b=frames[Math.Min(frame+1,frames.GetArrayLength()-1)];
        float u=T(b)>T(a)?(float)Math.Clamp((time-T(a))/(T(b)-T(a)),0,1):0;
        Vector3 L(string prop)=>V(a,prop).Lerp(V(b,prop),u);
        craft.Transform=new Transform3D(Axes(a).Orthonormalized().Slerp(Axes(b).Orthonormalized(),u),L("o"));
        var active=J(a,"active").EnumerateArray().Select(x=>x.GetInt32()).ToHashSet();var pp=J(a,"points");
        for(int i=0;i<points.Length;i++)
        {
            bool damage=J(pp[i],"broken").GetBoolean();points[i].Position=V(pp[i],"at").Lerp(V(J(b,"points")[i],"at"),u);
            points[i].MaterialOverride=damage?broken:active.Contains(i)?touching:neutral;points[i].Visible=i<4||active.Contains(i)||i==16;
        }
        center.Position=L("com");contactMark.Position=V(first[0],"at");contactMark.Visible=time+1e-6>=T(first[0]);marks.Visible=overlay;
        Vector3 focus=craft.Position+new Vector3(0,2.0f,0);
        if(view==0){camera.Position=focus+new Vector3(11,7.8f,13);camera.LookAt(focus+new Vector3(1.8f,.3f,0));}
        else {var p=V(first[0],"at");camera.Position=p+new Vector3(3.5f,1.8f,4.7f);camera.LookAt(p+new Vector3(-.1f,.85f,0));}
        string kind(int i)=>i<4?"Foot "+(i+1):i==16?"Engine bell":"Hull";
        var v=L("v");caption.Text=Cases[which];metrics.Text=$"Down speed    {-v.Y,6:F2} m/s\nSide speed     {new Vector2(v.X,v.Z).Length(),6:F2} m/s\nTilt                 {N(a,"tilt"),6:F1}°\nFuel                {N(a,"fuel"),6:F0} kg\nRecorded t      {T(a),6:F3} s";
        detail.Text=$"First penetrating point: {kind(J(first[0],"index").GetInt32())} at {T(first[0]):F3} s\nCyan: contact this call  •  Red: failed proxy\nAmber: center of mass  •  Yellow: first penetration\nPatch 14.4 × 14.4 m  •  0.30 m samples\nGear geometry uses original browser poses.";
        int failures=pp.EnumerateArray().Count(p=>J(p,"broken").GetBoolean());
        // Event timestamps are named elapsed in G1; use that field for phase.
        result.Text=frame==frames.GetArrayLength()-1?$"RESULT   {J(outcome,"grade").GetString()!.ToUpper()}\n{J(outcome,"why").GetString()}":$"{(time<J(J(data,"events")[1],"elapsed").GetDouble()?"Approach":"Contact solver")}\nFailed legs: {failures}";
        clock.Text=$"{time:F2} / {T(frames[frames.GetArrayLength()-1]):F2} s    |    Sample {frame+1}/{frames.GetArrayLength()}";
        updating=true;scrub.Value=time;updating=false;
    }
    private void Smoke()
    {
        int samples=0;float maxError=0;
        for(int mode=0;mode<2;mode++)for(which=0;which<3;which++)
        {
            fallback=mode==1;LoadCase();float previous=-1;var shape=J(J(data,"shape"),"P");
            foreach(var f in frames.EnumerateArray())
            {
                if(T(f)<=previous||Math.Abs(Axes(f).Determinant()-1)>1e-4||J(f,"points").GetArrayLength()!=17)throw new Exception("Bad pose sequence");
                previous=(float)T(f);var m=new Transform3D(Axes(f),V(f,"o"));var pp=J(f,"points");
                for(int i=0;i<17;i++){var p=V(shape[i],"p");if(J(pp[i],"broken").GetBoolean())p.Y+=.8f;maxError=Math.Max(maxError,(m*p).DistanceTo(V(pp[i],"at")));}
                samples++;
            }
            Seek(T(FirstFrame()));view=1;Paint();Step(1);Step(-1);Seek(T(frames[frames.GetArrayLength()-1]));if(frame!=frames.GetArrayLength()-1||J(outcome,"grade").GetString()!=(which==0?"soft":"hard")||Math.Abs(N(frames[frame],"tilt")-N(outcome,"tilt"))>.051)throw new Exception("Bad settled frame");
            GD.Print($"G2 {J(data,"mode").GetString()} L{which+1} samples={frames.GetArrayLength()} first={J(first[0],"index").GetInt32()} at={T(first[0]):F3} {J(outcome,"grade").GetString()}");
        }
        if(maxError>.00003f)throw new Exception("Collision proxy transform discrepancy "+maxError);
        GD.Print($"G2_REPLAY PASS six cases; samples={samples}; pieces={pieces.Count}; max point error={maxError:F8} m; no flight dynamics");
    }
}
