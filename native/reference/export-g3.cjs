// Capture four controlled flights from the pinned production solver and stock art.
// Only the in-memory copy is instrumented. No production file is changed.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),cp=require('node:child_process'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [,,checkout,destination]=process.argv;
if(!checkout||!destination)throw Error('node export-g3.cjs <built 18016c8 checkout> <output dir>');
const root=path.resolve(checkout),out=path.resolve(destination),read=p=>fs.readFileSync(path.join(root,p),'utf8'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const rev=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
assert.equal(rev,'18016c8d0e6d2724a927f78b3f1f420989c7c5b9');
assert.equal(cp.execFileSync('git',['status','--porcelain','--','src','assets','vendor','build.js','tests'],{cwd:root,encoding:'utf8'}),'');
cp.execFileSync(process.execPath,['build.js','--check'],{cwd:root,stdio:'inherit'});
const native=path.resolve(__dirname,'..'),manifest=JSON.parse(fs.readFileSync(path.join(native,'evidence','18016c8','manifest.json')));
assert.equal(hash(fs.readFileSync(path.join(root,'orbital-ventures.html'))),manifest.htmlSha256);
let game=read('build/game.js');
function inject(a,b){assert.equal(game.split(a).length,2,a);game=game.replace(a,b);}
inject('const press=(q,j,r,d,N,rock)=>{ on++;','const press=(q,j,r,d,N,rock)=>{ if(d>1e-6)__press(S.t,j,d,!!rock); on++;');
inject('S.over={grade,why,...(T.fold?','__endBody=structuredClone(B); S.over={grade,why,...(T.fold?');
const program=`
newGame();new Function('window',mapSource)(window);
const b='moon',site={lat:.7,lon:23.5},base=groundHigh(b,site),R=groundR(b),g=groundG(b),design=landerCopy(LANDER_STOCK),
 K=groundKOf({design,eng:'standard',prop:6,gear:false,up:null});
const radius=120,step=TOUCH_GRID,heights=[];
for(let j=-radius;j<=radius;j++){const row=[];for(let i=-radius;i<=radius;i++)row.push(groundHigh(b,groundPast(b,site,i*step,j*step))-base);heights.push(row);}
const rocks=boulderList(b,site,radius*step*Math.SQRT2+6);
const shapes=[],masses=[];
for(let i=0;i<=50;i++){
 const s={t:0,fuel:500,gear:false,legState:{t:0,k:i/50,to:0,stuck:true}};
 const T=touchShape(K,s);shapes.push(T.P.map(q=>q.p));
}
for(let m=21;m<=27;m++){
 const F=landerFacts(design,m/10);masses.push({mass:m/10,com:[F.com[0],F.com[1]-F.low,F.com[2]],soft:F.soft,hard:F.hard});
}
const I=landerKitArt().parts, joints=[];
for(const p of design.parts)if(I[p.def].j && /leg|ladder/.test(I[p.def].j.k))for(let i=0;i<p.n;i++){
 const a=(p.a+360*i/p.n)%360,t=a*Math.PI/180,s=landerSkin(design,p.on,a,p.y),r=p.on==='deck'?p.y:s,M=new THREE.Matrix4().makeRotationY(-t).setPosition(r*Math.cos(t),p.on==='deck'?s:p.y,r*Math.sin(t)),j=I[p.def].j;
 joints.push({name:p.def+'_'+p.uid+'_'+i,poses:Array.from({length:51},(_,k)=>(j.k==='leg'?legTurns(j,k/50):ladderTurns(j,k/50,ladderLeg(design,a))).map(q=>M.clone().multiply(q).toArray()))});
}
const conv=p=>[p[0],p[2],-p[1]], setups=[
 {id:'slope',name:'Slope',height:3,down:.5,east:0,fold:0,deploy:false,burn:null},
 {id:'skid',name:'Sideways skid',height:3,down:.5,east:2.0,fold:0,deploy:false,burn:null},
 {id:'early',name:'Early deployment',height:3,down:.5,east:0,fold:.72,deploy:true,burn:null},
 {id:'lift',name:'Throttle-up',height:3,down:.5,east:0,fold:0,deploy:false,burn:{start:1.85,end:2.65,throttle:.36}}
];
const runs=[];
for(const q of setups){
 const t0=0,[E,N,U]=groundEast(b,site,t0),p=ocTimes(U,R+base+q.height);
 const s={t:t0,p,v:ocMix(ocMix(groundWind(b,p),U,-q.down),E,q.east),nose:U,fuel:500,gear:false,chute:0,thr:0,...(q.fold?{legState:{t:0,k:q.fold,to:0,stuck:!q.deploy}}:{})};
 const snaps=[],events=[];let first=null,last=null,rockPresses=0,pressThis=new Set(),contacts=0,away=0,wasB=false,broken=[],firstBody=null,maxTilt=0,lastB=null,prevBreak=[];
 __press=(t,i,depth,rock)=>{if(rock)rockPresses++;if(!first) first={t,index:i};last={t,index:i};pressThis.add(i);};
 const h=.005, maxSteps=24000;
 for(let i=0;i<maxSteps&&!s.over;i++){
  const before=s.body,fold=legFoldAt(s,s.t),thr=q.burn&&s.t+1e-9>=q.burn.start&&s.t+1e-9<q.burn.end?q.burn.throttle:0;
  const up=groundDir(b,site,s.t);pressThis.clear();__endBody=null;
  groundMove(b,K,s,{nose:up,thr},h);
  const B=s.body||__endBody;
  if(!before&&s.body){contacts++;firstBody??=s.body.t;events.push({t:s.t,kind:'handoff',fold:legFoldAt(s,s.t)});}
  if(before&&!s.body&&!s.over){away++;events.push({t:s.t,kind:'liftoff'});}
  if(B){for(const j of B.broke)if(!prevBreak.includes(j)){events.push({t:s.t,kind:'break',index:j});if(!broken.includes(j))broken.push(j);}prevBreak=B.broke.slice();lastB=B;}else prevBreak=[];
  const [e,n,u]=groundEast(b,site,s.t),loc=v=>[ocDot(v,e),ocDot(v,n),ocDot(v,u)],unit=loc(ocUnit(s.p)),o=[unit[0]/unit[2]*R,unit[1]/unit[2]*R,ocLen(s.p)-R-base],v=loc(ocLess(s.v,groundWind(b,s.p))),tilt=Math.acos(clampA(ocDot(s.nose,ocUnit(s.p)),-1,1))*180/Math.PI;
  maxTilt=Math.max(maxTilt,tilt);
  if(i%10===0||s.over||!before&&s.body||before&&!s.body)snaps.push({t:s.t,o:conv(o),v:conv(v),nose:conv(loc(s.nose)),fuel:s.fuel,fold:legFoldAt(s,s.t),broken:B?.broke||[],pressed:[...pressThis],tilt});
 }
 if(!s.over)throw Error('unfinished '+q.id);
 runs.push({setup:q,first,last,rockPresses,contacts,away,broken,events,elapsed:s.t,fuel:s.fuel,maxTilt,outcome:s.over,snaps});
}
return {source:rev,site,base,step,radius,R,g,config:K,rocks:rocks.length,shapes,masses,joints,runs,heights,rockPositions:boulderLocal(b,{at:site,base},rocks).map(q=>({c:conv(q.c),r:[q.r[0],q.r[2],q.r[1]],turn:Math.atan2(q.sin,q.cos)}))};
`;
const run=()=>new Function('require','rev','mapSource','__press','__endBody',[read('tests/harness.js'),read('vendor/three.min.js'),'global.THREE=__OV_THREE__;',game,read('assets/lander-kit.js'),program].join('\n'))(require,rev,read('assets/ground-map-moon.js'),()=>{},null);
const d=run();fs.mkdirSync(out,{recursive:true});
const rounded=(k,v)=>typeof v==='number'?Math.round(v*1e7)/1e7:v;
const write=(name,obj)=>fs.writeFileSync(path.join(out,name),z.gzipSync(JSON.stringify(obj,rounded),{level:9}));
const terrain=Buffer.alloc(d.heights.length*d.heights.length*2);
let i=0,err=0;for(const row of d.heights)for(const h of row){const a=Math.round(h*1000);assert(a>=-32768&&a<=32767);terrain.writeInt16LE(a,i);i+=2;err=Math.max(err,Math.abs(h-a/1000));}
fs.writeFileSync(path.join(out,'terrain.ovterrain'),z.gzipSync(terrain,{level:9}));
write('gear.ovpart',{shapes:d.shapes,masses:d.masses,joints:d.joints});
const cases=d.runs.map(({snaps,...r})=>{write(r.setup.id+'.ovtrace',snaps);return r;});
const meta={schema:1,source:d.source,site:d.site,base:d.base,step:d.step,radius:d.radius,R:d.R,g:d.g,dry:d.config.dry,thrust:d.config.thrust,ve:d.config.ve,turn:d.config.turn,k2:(3*2.1*2.1+5.76**2)/12,terrainErrorMeters:err,nearbyRockCount:d.rocks,rocks:d.rockPositions,cases,sha256:hash(terrain)};
fs.writeFileSync(path.join(out,'range.ovdata'),JSON.stringify(meta,null,2)+'\n');
console.log(JSON.stringify({g:d.g,config:d.config,rocks:d.rocks,err,cases:cases.map(c=>({id:c.setup.id,first:c.first,last:c.last,away:c.away,broken:c.broken,elapsed:c.elapsed,fuel:c.fuel,outcome:c.outcome}))},null,2));
