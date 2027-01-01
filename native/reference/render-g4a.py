"""Offline render of the actual exported SI mesh, not a runtime screenshot.
blender -b -t 4 --factory-startup -P native/reference/render-g4a.py -- <vehicle-dir> <png>
"""
import bpy, math, sys, json, gzip, base64, struct, tempfile
from pathlib import Path
from mathutils import Vector
root,out=map(Path,sys.argv[sys.argv.index('--')+1:])
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def vec(v):return (v[0],-v[2],v[1])
def unpack(data,code):
 b=base64.b64decode(data);return struct.unpack('<'+code*(len(b)//4),b)
def plain(name,col,rough=.7,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True;n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*col,1);n.inputs['Roughness'].default_value=rough;n.inputs['Metallic'].default_value=metal;return m
def linear(t):return t/12.92 if t<.04045 else ((t+.055)/1.055)**2.4
def render_case(name,xoff):
 d=json.loads(gzip.decompress((root/(name+'.ovvehicle')).read_bytes()))
 imgs=[]
 for i,q in enumerate(d['textures']):
  with tempfile.NamedTemporaryFile(suffix='.png') as tmp:
   tmp.write(base64.b64decode(q));tmp.flush();img=bpy.data.images.load(tmp.name);img.pack();imgs.append(img)
 mats=[]
 for i,q in enumerate(d['materials']):
  color=tuple(linear(int(q['color'][j:j+2],16)/255) for j in (1,3,5));m=plain(name+'_'+str(i),color,q['rough'],q['metal']);mats.append(m)
  if q['texture']>=0:
   nodes=m.node_tree.nodes;tex=nodes.new('ShaderNodeTexImage');tex.image=imgs[q['texture']];mul=nodes.new('ShaderNodeMixRGB');mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1;mul.inputs[2].default_value=(*color,1);m.node_tree.links.new(tex.outputs['Color'],mul.inputs[1]);m.node_tree.links.new(mul.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
 for p in d['parts']:
  offset=Vector(vec(p['anchor']))+Vector((xoff,0,0))
  for si in p['meshes']:
   q=d['meshes'][si];pos=unpack(q['p'],'f');ind=unpack(q['i'],'I');uv=unpack(q['uv'],'f');v=[vec(pos[i:i+3]) for i in range(0,len(pos),3)];f=[(ind[i],ind[i+2],ind[i+1]) for i in range(0,len(ind),3)]
   me=bpy.data.meshes.new(p['id']);me.from_pydata(v,[],f);me.update();ob=bpy.data.objects.new(p['id'],me);bpy.context.collection.objects.link(ob);ob.location=offset;me.materials.append(mats[q['material']]);layer=me.uv_layers.new()
   for poly in me.polygons:
    poly.use_smooth=True
    for li in poly.loop_indices:
     vi=me.loops[li].vertex_index;layer.data[li].uv=(uv[2*vi],1-uv[2*vi+1])
 base=plain('pad '+name,(.12,.15,.18))
 bpy.ops.mesh.primitive_cylinder_add(vertices=80,radius=5.6,depth=.18,location=(xoff,0,-.09));bpy.context.object.data.materials.append(base)
 return d
a=render_case('first_sat',-6.8);b=render_case('asymmetric',6.8)
bpy.ops.mesh.primitive_plane_add(size=180,location=(0,0,-.19));bpy.context.object.data.materials.append(plain('concrete',(.22,.28,.32)))
def area(name,location,energy,size,target=(0,0,14)):
 bpy.ops.object.light_add(type='AREA',location=location);ob=bpy.context.object;ob.name=name;ob.data.energy=energy;ob.data.shape='DISK';ob.data.size=size;ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
area('key',(-23,-28,40),11000,18);area('fill',(28,-10,24),7000,20);area('rim',(0,17,38),13000,22)
bpy.ops.object.camera_add(location=(21,-82,21));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,14))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=38;bpy.context.scene.camera=cam
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.use_denoising=False;sc.render.resolution_x=1200;sc.render.resolution_y=1020;sc.render.resolution_percentage=100
sc.world.color=(.24,.24,.24);sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out);bpy.ops.render.render(write_still=True)
