// 3D stalls (2026-12-21): shader programs must be built in the background, never by surprise in the middle of play.
// The pure parts are run; the wiring is checked through source. Appended after harness.js + build/game.js.
let pass=0, fail=0; const fs=require('fs'), path=require('path');
function check(name,cond){ if(cond) pass++; else{ fail++; console.log('FAIL:',name); } }
const root=process.cwd(), src=f=>fs.readFileSync(path.join(root,'src',f),'utf8'), rsrc=src('render.js'), site=src('cape-site.js'), flight=src('flight.js');

{ // point lights: one loop, same maths, only touched when the expected text is there
  const chunk='A\nPointLight pointLight;\n#pragma unroll_loop_start\nfor ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) { ORIGINAL }\n#pragma unroll_loop_end\nMID\n#pragma unroll_loop_start\nSPOT\n#pragma unroll_loop_end', T={ShaderChunk:{lights_fragment_begin:chunk}};
  check('the point-light loop is replaced once',tuneThreeShaders(T)===true&&tuneThreeShaders(T)===false);
  const out=T.ShaderChunk.lights_fragment_begin; check('shadow-casting point lights still use the original code',out.includes('#if NUM_POINT_LIGHT_SHADOWS == 0')&&out.includes('ORIGINAL')&&out.indexOf('#else')<out.indexOf('ORIGINAL'));
  check('other light types are untouched',out.endsWith('MID\n#pragma unroll_loop_start\nSPOT\n#pragma unroll_loop_end'));
  check('an unfamiliar three.js version is left alone',tuneThreeShaders({ShaderChunk:{lights_fragment_begin:'something else'}})===false&&tuneThreeShaders(null)===false);
  check('it runs before THREE is handed to the game',(h=>h.indexOf('tuneThreeShaders(m)')>0&&h.indexOf('tuneThreeShaders(m)')<h.indexOf('window.THREE = m'))(src('shell.html')));
}
{ // effect lights: a constant number of real lights, given to the brightest visible markers
  const scene={visible:true,parent:null}, hidden={visible:false,parent:scene}, loose={visible:true,parent:null}, m=(i,p,v)=>({intensity:i,visible:v!==false,parent:p});
  const a=m(2,scene), b=m(9,scene), c=m(50,hidden), d=m(0,scene), e=m(7,loose), f=m(5,scene,false), g=m(4,scene), k=m(1,scene);
  const r=cape3dPickFxLights([a,b,c,d,e,f,g,k],scene,CAPE3D_FX_LIGHTS); check('brightest visible effects win; hidden, unlit and detached ones never count',r.length===3&&r[0]===b&&r[1]===g&&r[2]===a);
  const body=rsrc.replace(/\/\*[\s\S]*?\*\//g,''), from=body.indexOf('function cape3dLaunchEffects'), to=body.indexOf('function startCape3D');
  check('no flight effect adds a real light (it would rebuild every lit shader)',from>0&&!/new THREE\.(Point|Spot)Light/.test(body.slice(from,to)));
  check('the bank is filled before every drawn frame',/cape3dTick\(\); cape3dSyncFxLights\(cape3d\); cape3d\.renderer\.render/.test(rsrc));
}
{ // solid and fading states share a program
  const was=typeof THREE==='undefined'?undefined:THREE; globalThis.THREE=Object.assign({},was,{NormalBlending:1,NoBlending:0,AdditiveBlending:2});
  const solid={transparent:false,blending:1,opacity:1,depthWrite:true}, glass={transparent:true,blending:1,opacity:.5}, add={transparent:false,blending:2}, objs=[solid,glass,add].map(material=>({material,visible:true}));
  const scene={traverse:f=>objs.forEach(f)}; check('only solid, normally blended materials change',cape3dShareSolid(scene)===1&&solid.blending===0&&glass.blending===1&&add.blending===2);
  check('running it again changes nothing',cape3dShareSolid(scene)===0);
  cape3dApplySiteOpacity([objs[0]],.5); check('a fading solid blends',solid.transparent&&solid.blending===1&&solid.opacity===.5); cape3dApplySiteOpacity([objs[0]],1); check('…and goes back to solid afterwards',!solid.transparent&&solid.blending===0&&solid.opacity===1);
  if(was===undefined) delete globalThis.THREE; else globalThis.THREE=was;
}
check('all kit surfaces share one program: strength is a uniform',site.includes("customProgramCacheKey=()=>'ov-kit'")&&site.includes('uKitWear')&&!site.includes('amount.toFixed'));
check('a resize or resume cannot force a draw while programs build',rsrc.includes('cape3d.paused&&!cape3d.opening) renderCape3DFrame')&&rsrc.includes('cape3d.paused&&!cape3d.opening){ cape3dOpeningNote'));
check('starting a flight does not wait for the opening',/cape3d\.opening=false; resumeCape3D\(\)/.test(flight));
check('warming a rocket can never stop a launch',cape3dWarmVehicle(null)===false&&cape3dWarmVehicle({})===false&&cape3dWarmVehicle({scene:{},renderer:{}})===false);
check('map and outposts build before their first frame',(rsrc.match(/gpuOpenThen\(/g)||[]).length===2);
check('Firefox waits on a fence rather than asking about unfinished programs',gpuCompile.toString().includes('fenceSync')&&gpuCompile.toString().includes('getSyncParameter'));
check('row caches return the uncached answer',[-9500,0,11000,30000].every(z=>cape3dCliff(z)===cape3dCliffAt(z)&&cape3dCliff(z)===cape3dCliffAt(z)&&cape3dLagoon(z,1000).x===cape3dLagoonAt(z,1000).x&&cape3dLagoon(z,1100).x===cape3dLagoonAt(z,1100).x));
gpuCompile(null).then(r=>{ check('no renderer: resolves, never throws',r===false); let calls=0; return gpuCompile({compile(){ calls++; },getContext:()=>({getExtension:()=>({})}),info:{programs:[{isReady:()=>calls++>2}]}},{},{},2000).then(ok=>{ check('waits until every program reports ready',ok===true&&calls>=3); console.log(pass+'/'+(pass+fail)+' checks passed'); process.exit(fail?1:0); }); });
