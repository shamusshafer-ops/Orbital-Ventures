"""Offline visual review of the exact Godot data using Blender Cycles.
blender -b -t 4 --factory-startup -P render-g2.py -- <replay dir> <output dir>
These images document geometry and poses. They are not Godot screenshots.
"""
import bpy, gzip, json, math, base64, struct, sys
from pathlib import Path
from mathutils import Matrix, Vector
root,out=map(Path,sys.argv[sys.argv.index('--')+1:]);out.mkdir(parents=True,exist_ok=True)
idx=json.loads((root/'index.ovdata').read_text())
def load(name):
    return json.loads(gzip.decompress((root/name).read_bytes()))
def v(p): return Vector((p[0],-p[2],p[1]))
def xf(a): return Matrix([[a[c*4+r] for c in range(4)] for r in range(4)])
C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
Ci=C.inverted()
def mat(name,c,metal=0,rough=.8,emission=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
    b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=emission
    return m
mats=[mat(m['name'],m['color'],m['metal'],m['rough']) for m in idx['mats']]
gray=mat('Lunar regolith',(.12,.115,.105))
cyan=mat('Contact proxy',(.02,.65,.73),emission=.7);red=mat('Failed proxy',(.9,.03,.025),emission=.9);yellow=mat('Center of mass',(.96,.57,.055),emission=.7)
stock={}
for inst in idx['instances']:
    name=inst['def']
    if name in stock:continue
    p=load(name+'.ovpart');verts=[v([a/2000 for a in q]) for q in struct.iter_unpack('<hhh',base64.b64decode(p['p']))]
    normals=list(struct.iter_unpack('<bbbB',base64.b64decode(p['n'])));indices=[i[0] for i in struct.iter_unpack('<H',base64.b64decode(p['i']))]
    by={}
    for start,length,material in p['g']:
        for n in range(start,start+length,3):
            face=indices[n:n+3];piece=normals[face[0]][3];assert all(normals[i][3]==piece for i in face);by.setdefault(piece,[]).append((face,material))
    stock[name]={}
    for piece,faces in by.items():
        mesh=bpy.data.meshes.new(name+'_'+str(piece))
        ids=sorted({i for f,_ in faces for i in f});remap={x:i for i,x in enumerate(ids)}
        mesh.from_pydata([verts[i] for i in ids],[],[[remap[i] for i in f] for f,_ in faces]);mesh.update()
        for m in mats:mesh.materials.append(m)
        for poly,(_,material) in zip(mesh.polygons,faces):poly.material_index=material;poly.use_smooth=True
        mesh.normals_split_custom_set_from_vertices([v([x/127 for x in normals[i][:3]]).normalized() for i in ids])
        stock[name][piece]=mesh
def obj(name,mesh):
    ob=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(ob);return ob
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False
scene.render.resolution_x=1000;scene.render.resolution_y=650;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
scene.world.color=(.13,.15,.2);scene.view_settings.view_transform='AgX'
for k in range(3):
    for o in list(bpy.data.objects):bpy.data.objects.remove(o,do_unlink=True)
    data=load('map-L%d.ovtrace'%(k+1));f=data['frames'][-1]
    axes=Matrix([f['x'],f['y'],f['z']]).transposed().to_4x4();axes.translation=Vector(f['o']);pose=C@axes@Ci
    for inst in idx['instances']:
        for piece,mesh in stock[inst['def']].items():
            transforms=inst['poses'][k];m=transforms[piece if piece<len(transforms) else 0]
            o=obj(inst['name']+'_'+str(piece),mesh);o.matrix_world=pose@C@xf(m)@Ci
    # Exact height grid, subdivided via bilinear interpolation as in native replay.
    hs=data['patch']['heights'];n=(len(hs)-1)*3+1;step=data['patch']['step']/3
    def height(i,j):
        x=i/3;y=j/3;a=min(int(x),len(hs)-2);b=min(int(y),len(hs)-2);u=x-a;w=y-b
        return (1-w)*((1-u)*hs[b][a]+u*hs[b][a+1])+w*((1-u)*hs[b+1][a]+u*hs[b+1][a+1])
    vertices=[((i-(n-1)/2)*step,(j-(n-1)/2)*step,height(i,j)) for j in range(n) for i in range(n)]
    faces=[]
    for j in range(n-1):
        for i in range(n-1):
            a=j*n+i;faces.extend([(a,a+1,a+n),(a+1,a+n+1,a+n)])
    mesh=bpy.data.meshes.new('Recorded lunar patch');mesh.from_pydata(vertices,[],faces);mesh.update();mesh.materials.append(gray);o=obj('14.4 m sampled patch',mesh)
    for poly in mesh.polygons:poly.use_smooth=True
    for i,q in enumerate(f['points']):
        if i>=4 and i!=16 and i not in f['active']:continue
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=6,radius=.12 if i<4 else .07,location=v(q['at']))
        bpy.context.object.data.materials.append(red if q['broken'] else cyan)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=.16,location=v(f['com']));bpy.context.object.data.materials.append(yellow)
    sun=bpy.data.lights.new('Sun','SUN');sun.energy=3.2;sun.angle=.012;light=obj('Sun',sun);light.rotation_euler=Vector((-.45,.54,-.7)).to_track_quat('-Z','Y').to_euler()
    cam=bpy.data.cameras.new('Chase view');cam.lens=44;camera=obj('Chase view',cam);focus=v([f['o'][0],f['o'][1]+2.1,f['o'][2]])
    camera.location=focus+v([11,7.8,13]);camera.rotation_euler=(focus-camera.location).to_track_quat('-Z','Y').to_euler();scene.camera=camera
    scene.render.filepath=str(out/('L%d_settled.png'%(k+1)));bpy.ops.render.render(write_still=True)
