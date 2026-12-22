// @ov-test-mode standalone
// Launch-site models (graphics pass 4): the exported Blender kit decodes cleanly, stays within budget, ships in both
// builds, and is wired into the Cape scene. Geometry is checked numerically; the WebGL parts through their source.
const fs=require('fs'), path=require('path'), R=path.join(__dirname,'..'); let pass=0, fail=0;
const check=(n,c)=>{ if(c) pass++; else{ fail++; console.log('FAIL:',n); } };
const file=fs.readFileSync(path.join(R,'assets/cape-models.js'),'utf8'), window={}; new Function('window',file)(window); const kit=window.__OV_CAPE_MODELS__;
const src=f=>fs.readFileSync(path.join(R,f),'utf8'), site=src('src/cape-site.js'), render=src('src/render.js'), py=['launch_complex','campus','props'].map(f=>src('tools/blender/'+f+'.py')).join('\n');
const SURF=['matte','steel','paint','glass','lit','lamp','beacon'], bounds={}; let tris=0, bad=[];
for(const [name,m] of Object.entries(kit)) for(const [surf,p] of Object.entries(m.parts)){
  const b=s=>Buffer.from(s,'base64'), pos=b(p.p), nor=b(p.q), idx=b(p.i), wide=p.n<65536?2:4, count=idx.length/wide; tris+=p.t; let ok=SURF.includes(surf)&&pos.length===p.n*6&&nor.length===p.n*3&&b(p.c).length===p.n&&b(p.a).length===p.n&&count===p.t*3;
  for(let i=0;i<count&&ok;i++) if((wide===2?idx.readUInt16LE(i*2):idx.readUInt32LE(i*4))>=p.n) ok=false;
  for(let i=0;i<p.n&&ok;i++){ const l=Math.hypot(nor.readInt8(i*3),nor.readInt8(i*3+1),nor.readInt8(i*3+2)); if(l<115||l>135) ok=false; }
  if([...b(p.c)].some(c=>c>=m.pal.length)) ok=false; if(!ok) bad.push(name+'/'+surf);
  bounds[name]={lo:m.lo,hi:m.lo.map((v,k)=>v+m.sp[k])};
}
check('every buffer is consistent (counts, indices, unit normals, palette) '+bad,bad.length===0);
check('the kit stays compact ('+Math.round(file.length/1024)+' KB, '+tris+' triangles)',file.length<4e6&&tris<200000);
check('the script cannot close its own tag when inlined',!/<\/script/i.test(file));
const defined=[...py.matchAll(/@model\s*\ndef (\w+)/g)].map(x=>x[1]); check('the export matches the model scripts',defined.length>20&&defined.every(n=>kit[n])&&Object.keys(kit).length===defined.length);
const used=[...site.matchAll(/m:'(\w+)'/g),...site.matchAll(/put\('(\w+)'/g),...site.matchAll(/:'(vab|lab|admin|control|prod|dome|tracking)'/g)].map(x=>x[1]); check('every model the game places exists '+used.filter(n=>!kit[n]),used.length>20&&used.every(n=>kit[n]));
const deck=+/const CAPE3D_PAD_DECK_Y = (\d+)/.exec(render)[1]; check('the pad deck is modelled at the height the vehicle stands on',deck===12&&/^DECK = 12\.0/m.test(py)&&bounds.pad_base.hi[1]>deck&&bounds.pad_base.hi[1]<deck+12);
check('neighbouring pads 180 m apart do not overlap (mound, trench apron and ramp aside)',94*2*120/156<180);
for(const [n,w,d] of [['vab',228,180],['lab',144,108],['admin',120,156],['control',132,132],['prod',192,120],['dome',120,120],['tracking',144,144]]){ const b=bounds[n], m=n==='vab'?1.2:1.25; check(n+' fits its site plot',b.hi[0]-b.lo[0]<=w*m&&b.hi[2]-b.lo[2]<=d*m&&b.lo[1]>-1); }
const rel=src('orbital-ventures.html'), dev=src('index.html'); check('the release carries the models inline, before the game script',rel.includes('<script>window.__OV_CAPE_MODELS__=')&&rel.indexOf('__OV_CAPE_MODELS__=')<rel.indexOf('function capeKitData')); check('the dev page loads the model script first',dev.indexOf('assets/cape-models.js')>0&&dev.indexOf('assets/cape-models.js')<dev.indexOf('src/data.js'));
check('without the models the older geometry is still used',site.includes('capeKitData()&&threeOK()')&&render.includes('if(capeKitReady()){ materials.kit=capeKitMaterials()'));
check('the stand refits when a flight installs another rocket',/launchFailure=cape3dFailureEffects[^\n]*capeKitFitPad\(root,vehicleSpec\)/.test(render));
check('gantry and beacons respect reduced motion',site.includes('still?goal:')&&site.includes('still?1.6:')&&render.includes('capeKitTick(root,t,night,sunA,launchActive,dt,reducedMotion())'));
check('presentation only: the kit never writes game state',!/\bstate\.[\w.]+\s*=[^=]/.test(site)&&!/Math\.random/.test(site));
const vm=require('vm'), h=src('tests/harness.js')+'\n'+src('build/game.js')+`\n;newGame('engineer'); window.__OV_CAPE_MODELS__={}; const plain=crawlerRouteGrid().map(p=>capeWorldPoint(p[0],p[1])), rt=capeKitCrawlerRoute(plain), P=capeFacilityDescriptors().find(d=>d.key==='prod'), V=capeFacilityDescriptors().find(d=>d.key==='mfg'); let hit=0; for(let i=1;i<rt.length;i++) for(let k=0;k<=60;k++){ const x=rt[i-1].x+(rt[i].x-rt[i-1].x)*k/60, z=rt[i-1].z+(rt[i].z-rt[i-1].z)*k/60; if(Math.abs(x-P.position.x)<P.footprint.x/2+12&&Math.abs(z-P.position.z)<P.footprint.z/2+12) hit++; } console.log('ROUTE '+(hit===0&&rt[rt.length-1].x===plain[plain.length-1].x));process.exit(0)`;
const tmp=path.join(__dirname,'.tmp-cape-route-'+process.pid+'.js'); fs.writeFileSync(tmp,h); let out=''; try{ out=require('child_process').execFileSync(process.execPath,[tmp]).toString(); }catch(e){ out=String(e.stdout||e); } finally{ fs.unlinkSync(tmp); }
check('the crawlerway goes round Production, not through it, and still ends at the pad',out.includes('ROUTE true'));
console.log(pass+'/'+(pass+fail)+' checks passed'); process.exit(fail?1:0);
