// Read only the owner's pinned browser source. Reuse the actual docking judge
// in an isolated VM; no browser gameplay, saves or source files are modified.
const fs=require('node:fs'),vm=require('node:vm'),cp=require('node:child_process'),path=require('node:path');
const root=process.argv[2],out=process.argv[3];
if(!root||!out)throw Error('usage: node export-g5b.cjs PINNED_BROWSER OUTPUT_JSON');
const revision=cp.execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(revision!=='01c229da6d460ff7797189dfcfc7f46462d09f23')throw Error('wrong source revision');
const s=fs.readFileSync(path.join(root,'src/orbit-dock.js'),'utf8');
const constants=s.match(/^const DOCK_FAST=.*?;/m)[0];
const sizes=s.slice(s.indexOf('const DOCK_SIZE='),s.indexOf('/* Of a kind'));
const judge=s.slice(s.indexOf('function orbDockJudge'),s.indexOf('/* What to do next'));
const cases=[
 ['nominal',.15,0,0,0],['fast',.65,0,0,0],['damaged',1.25,0,0,0],
 ['offset',.15,.4,0,0],['tilted',.15,0,.20*180/Math.PI,0],
 ['slip',.15,0,0,.2],['slow',.015,0,0,0],
 ['boundary_min',.03,.25,5,.1],['boundary_max',.35,.25,5,.1]
].map(([name,close,wide,tilt,slip])=>({name,close,wide,tilt,slip}));
const ctx={cases};vm.createContext(ctx);
vm.runInContext(constants+'\n'+sizes+'\n'+judge+'\n'+
 'result={tolerances:{fast:DOCK_FAST,slow:DOCK_SLOW,offset:DOCK_OFF,slip:DOCK_SLIP,tilt:DOCK_TILT,bend:DOCK_BEND,ring:DOCK_RING},geometry:{capsule:DOCK_SIZE.capsule,station:DOCK_SIZE.station},cases:cases.map(w=>({...w,...orbDockJudge(w)}))}',ctx);
fs.writeFileSync(out,JSON.stringify({revision,...ctx.result},null,2)+'\n');
console.log('G5B_BROWSER_JUDGE '+ctx.result.cases.map(x=>x.name+':'+(x.ok?'capture':x.bend?'damage':'reject')).join(' '));
