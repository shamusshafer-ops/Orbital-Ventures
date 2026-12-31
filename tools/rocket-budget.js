// Run after node build.js from the project root. Uses the same harness as test-vehicle-mesh.
// Supply a directory of previous hangar-parts.js, rocket-kit.js and fairing-kit.js for comparison.
const fs=require('fs'), path=require('path'), read=p=>fs.readFileSync(p,'utf8');
const prev=process.argv[2], dir=prev||'assets', art=prev?read(path.join(prev,'hangar-parts.js')):read('src/hangar-parts.js');
const game=read('build/game.js').replace(read('src/hangar-parts.js').trim(),()=>art);
if(!game.includes(art.trim())) throw Error('Rebuild first');
new Function('require','process','dir',read('tests/harness.js')+'\n'+game+'\n;('+budget.toString()+')()')(require,process,dir);
function budget(){
  const fs=require('fs'), read=p=>fs.readFileSync(p,'utf8');
  globalThis.THREE=new Function(read('vendor/three.min.js')+';return __OV_THREE__;')();
  cape3dHullTexture=()=>null; cape3dCorrugationTexture=()=>null;
  for(const k of ['rocket','fairing','release','lander','craft']){
    const base=['rocket','fairing'].includes(k)?dir:'assets';
    new Function('window','atob',read(base+'/'+k+'-kit.js'))(window,globalThis.atob);
  }
  newGame('engineer'); hideModal();
  const stage=(eng,prop,count=1)=>({eng,prop,count,dia:1}), pair=[stage('kerolox_mk1',30,2),stage('hydrolox_up',8)];
  const examples={
    Scout:{stages:[stage('a4',2)]},
    Crew:{stages:pair,crewed:true,tower:true},
    Cargo:{stages:pair,boosters:{count:2,eng:'solid_castor',solid:true,prop:9}},
    Heavy:{stages:[stage('f1_class',900,5),stage('hydrolox_up',110,3),stage('hydrolox_rl10',16)],boosters:{count:4,eng:'solid_srb',solid:true,prop:100}},
    Outfitted:{stages:[stage('methalox',140,4)],outside:{parts:['fin_grid','leg','tank_drop','camera'].map((def,i)=>({def,uid:'p'+i,st:0,a:45*i,n:4,k:.6,y:[.9,.12,.48,.75][i]}))}},
    Cluster:{stages:[stage('methalox',170,8)],fairing:'none'}
  };
  function measure(name,g){
    let triangles=0, batches=0, bytes=0; const seen=new Set();
    g.updateMatrixWorld(true);
    g.traverseVisible(o=>{
      if(!o.isMesh) return;
      const v=o.geometry;
      triangles+=(v.index||v.attributes.position).count/3;
      batches+=Array.isArray(o.material)?v.groups.length:1;
      if(!seen.has(v)){
        seen.add(v);
        for(const a of [...Object.values(v.attributes),v.index]) if(a) bytes+=a.array.byteLength;
      }
      if(!o.matrixWorld.elements.every(Number.isFinite)||!v.attributes.position.array.every(Number.isFinite)) throw Error(name+' invalid geometry');
    });
    console.log(name,JSON.stringify({triangles,batches,bytes}));
    if(process.env.OV_MESH_DIR) fs.writeFileSync(process.env.OV_MESH_DIR+'/'+name+'.json',JSON.stringify(g.toJSON()));
  }
  for(const [name,spec] of Object.entries(examples)){
    const v=cape3dFlightVehicleSpec(spec),layout=vehicleLayout(v);
    measure(name,cape3dVehicleMesh(v));
    if(!spec.outside) measure(name+'Hall',hangarRocketGroup(layout,hangarRocketPaint(v.livery)));
  }
  for(const [name,t] of Object.entries({
    Engine:{kind:'engine',eng:'f1_class',count:1,r1:1.32,bell:1,h:3.58,mount:.48},
    Pod:{kind:'capsule',cr:1,neck:.32,cone:1.75,r1:1},
    Tank:{kind:'tank',style:'white',D:2,h:4.2},
    Motor:{kind:'booster',n:1,D:1.1,h:6,off:0}
  })) measure(name,hangarRocketGroup({items:[{...t,y:0}]},hangarRocketPaint(defaultLivery())));
}
