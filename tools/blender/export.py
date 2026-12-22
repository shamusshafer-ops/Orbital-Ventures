"""Run: blender -b --factory-startup -P tools/blender/export.py -- [model,model] [--blend file]. Writes assets/cape-models.js."""
import sys, os, json, time, math
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here); sys.dont_write_bytecode = True
import bpy
import kit, importlib
for f in ('launch_complex', 'campus', 'props'):
    if os.path.exists(os.path.join(here, f+'.py')): importlib.import_module(f)
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []; only = args[0].split(',') if args and not args[0].startswith('--') else None
out = os.path.join(here, '..', '..', 'assets', 'cape-models.js'); data = {}
if only and os.path.exists(out): data = json.loads(open(out, encoding='utf8').read().split('=', 1)[1].rstrip(';\n'))
for ob in list(bpy.data.objects): bpy.data.objects.remove(ob)
raw = {}
for name, fn in kit.MODELS.items():
    if only and name not in only: continue
    t = time.time(); mdl = fn(); raw[name] = mdl; b, pal = kit.bake(mdl, ground=getattr(mdl, 'ground', True), rays=getattr(mdl, 'rays', 40)); data[name] = kit.pack(b, pal)
    print('MODEL', name, 'tris', sum(p['t'] for p in data[name]['parts'].values()), 'verts', sum(p['n'] for p in data[name]['parts'].values()), '%.1fs' % (time.time()-t), flush=True)
data = {k: data[k] for k in kit.MODELS if k in data}
with open(out, 'w', encoding='utf8', newline='\n') as f: f.write('window.__OV_CAPE_MODELS__='+json.dumps(data, separators=(',', ':'))+';\n')
print('WROTE', round(os.path.getsize(out)/1024), 'KB', len(data), 'models')
if '--blend' in args:  # an editable copy of the whole kit, laid out in rows (Blender axes: z up)
    mats = {}; x = 0; col = lambda h: [((c/255)/12.92 if c/255 <= .04045 else ((c/255+.055)/1.055)**2.4) for c in kit.hexrgb(h)]+[1]
    for name, mdl in raw.items():
        V, F, I, slots = [], [], [], []
        for v, f, sf, c, sm in mdl.prims:
            key = (sf, c)
            if key not in mats:
                mt = mats[key] = bpy.data.materials.new('%s_%06x' % key); mt.diffuse_color = col(c); bs = mt.node_tree.nodes.get('Principled BSDF') if mt.node_tree else None
                if bs: bs.inputs['Base Color'].default_value = col(c); bs.inputs['Metallic'].default_value = .8 if sf == 'steel' else 0; bs.inputs['Roughness'].default_value = {'matte': .9, 'steel': .45, 'paint': .4}.get(sf, .1)
            if key not in slots: slots.append(key)
            o = len(V); V += [(a, -c2, b) for a, b, c2 in v]; F += [tuple(i+o for i in q) for q in f]; I += [slots.index(key)]*len(f)
        me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); [me.materials.append(mats[k]) for k in slots]; me.polygons.foreach_set('material_index', I); me.update(); ob = bpy.data.objects.new(name, me); w = max(p[0] for p in V)-min(p[0] for p in V); ob.location.x = x+w/2; x += w+25; bpy.context.scene.collection.objects.link(ob)
    bpy.ops.wm.save_as_mainfile(filepath=args[args.index('--blend')+1], compress=True)
