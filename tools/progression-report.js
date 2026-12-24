// tools/progression-report.js — OV-C5.4: what holds a company up on the way to each first, and how its races with rivals go.
//   node build.js && node tools/progression-report.js [--seeds 5] [--jobs 11] [--to 1958] [--only exploration,infrastructure,racing] [--json out.json]
// Played by tools/autoplay-bot.js. Every month the next first on the Program ladder is asked what it is waiting for.
const fs=require('fs'), os=require('os'), path=require('path'), {spawn}=require('child_process');
const arg=(k,d)=>{ const i=process.argv.indexOf('--'+k); return i<0?d:process.argv[i+1]; };
const ROOT=path.join(__dirname,'..'), SEEDS=+arg('seeds',5), JOBS=+arg('jobs',11), TO=+arg('to',1958);
const CASES={ exploration:{BOT_HIRE:'1',BOT_SCIENCE:'1'}, infrastructure:{BOT_HIRE:'1',BOT_STATION:'lean',BOT_BASE:'1'}, racing:{BOT_HIRE:'1',BOT_SCIENCE:'1',BOT_RACE:'luna_landing'} };
const ONLY=arg('only',''); if(ONLY) for(const k in CASES) if(!ONLY.split(',').includes(k)) delete CASES[k];
const WATCH=String.raw`
const PR={wait:{},eras:[],firsts:{},races:{},sci:{},parts:{},ceil:{},end:null};
{ const now=()=>+(1942+absDay()/365.25).toFixed(1), inc=(o,k,n=1)=>o[k]=(o[k]||0)+n;
  function waiting(m){
    if([...(state.activeFlights||[])].some(f=>f&&(f.mission===m.id||f.missionId===m.id))) return 'flying';
    const chain=missionChain(m), a=state.activeResearch;
    if(chain.length){ const next=chain.find(r=>reqsMet(r))||chain[0]; if(chain.some(r=>a&&a.id===r.id)) return 'research running'; if(chain.every(r=>!researchEraMet(r)||!reqsMet(r))) return 'era not open'; if(!researchEraMet(next)) return 'era not open'; if(!sciGateMet(next)) return 'science'; if(state.money<rdCostOf(next)) return 'cash'; return a?'other research running':'research not started'; }
    if(state.rep<m.minRep) return 'reputation'; if(!missionTechMet(m)) return 'other requirement';
    if(hangarList().some(h=>h.missionId===m.id)) return m.window?'transfer window':'rocket ready'; if(buildQueueList().some(o=>o.missionId===m.id)) return 'rocket being built';
    if(m.crew>0&&!readyAstronauts().length) return 'crew'; if(needsTrackingNetwork(m)&&trackingStationCount()<1) return 'tracking'; if(m.window) return 'transfer window'; return 'no rocket ordered'; }
  const c0=closeLedgerMonth; closeLedgerMonth=function(){ try{
      const n=nextObjective(), e=eraIndex(currentEra()), last=PR.eras[PR.eras.length-1]; if(!last||last.i!==e) PR.eras.push({i:e,at:now(),by:eraSource().kind==='program'?eraSource().program.missions.every(x=>state.completed[x])?'you':'a rival':'calendar'});
      if(n) inc(PR.wait[n.missionId]=PR.wait[n.missionId]||{},waiting(n.mission));
      const y=Math.floor(state.year/5)*5, s=PR.sci[y]=PR.sci[y]||{n:0,stock:0,short:0}; s.n++; s.stock+=state.science||0; if(scienceShortNode()&&!state.activeResearch) s.short++;
      const c=PR.ceil[y]=PR.ceil[y]||{n:0,cut:0}; c.n++; c.cut+=deptStaffingRelPenalty();
      if(state.month%6===0) for(const x of racesFor()) if(!x.lost&&x.known){ const k=PR.races[x.m.id]=PR.races[x.m.id]||[]; if(k.length<60){ const r=raceEntry(x.m); k.push([now(),r.at===null?null:+(1942+r.at/365.25).toFixed(1),+(1942+x.day/365.25).toFixed(1),r.soonest!==null&&r.soonest>x.day?1:0]); } }
    }catch(err){ PR.error=String(err.stack).slice(0,300); } return c0.apply(this,arguments); };
  const f0=fireRivalFirst; fireRivalFirst=function(r,f){ if(f.missionId&&!state.rivalFired[r.id+'|'+f.name]) PR.firsts[f.missionId]=Object.assign(PR.firsts[f.missionId]||{},{rival:now(),first:!state.completed[f.missionId]}); return f0.apply(this,arguments); };
  process.on('exit',()=>{ for(const k in state.firstDates) PR.firsts[k]=Object.assign(PR.firsts[k]||{},{you:+(1942+state.firstDates[k]/12).toFixed(1)});
    PR.end={year:state.year,over:!!state.over,research:Object.keys(state.research).length,composite:!!state.research.composite_isogrid_structures}; console.log('PROG'+JSON.stringify(PR)); });
}
`;
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8'), dir=fs.mkdtempSync(path.join(os.tmpdir(),'ov-progress-')), file=path.join(dir,'run.js');
fs.writeFileSync(file,[read('tests/harness.js'),read('build/game.js'),WATCH,read('tools/autoplay-bot.js')].join('\n'));
const names=Object.keys(CASES), queue=[], res={}; for(let s=1;s<=SEEDS;s++) for(const n of names) queue.push([n,s]);
const one=(n,s)=>new Promise(r=>{ let o=''; const c=spawn(process.execPath,[file],{env:Object.assign({},process.env,{BOT_SEED:String(s),BOT_YEAR:String(TO)},CASES[n])}); c.stdout.on('data',d=>o+=d); c.on('close',()=>{ const m=o.match(/^PROG(.*)$/m); (res[n]=res[n]||[]).push(Object.assign({seed:s},m?JSON.parse(m[1]):{error:o.slice(-300)})); r(); }); });
const mid=a=>{ const x=a.filter(Number.isFinite).sort((p,q)=>p-q); return x.length?x[Math.floor((x.length-1)/2)]:null; }, span=a=>{ const x=a.filter(Number.isFinite); return x.length?`${mid(x)} (${Math.min(...x)}–${Math.max(...x)})`:'never'; };
(async()=>{
  await Promise.all(Array.from({length:JOBS},async()=>{ while(queue.length) await one(...queue.shift()); })); fs.rmSync(dir,{recursive:true,force:true}); if(arg('json')) fs.writeFileSync(arg('json'),JSON.stringify(res));
  for(const n of names){ const ok=res[n].filter(r=>r.end); console.log(`\n== ${n}: ${ok.length} runs, ${ok.filter(r=>r.end.over).length} ended insolvent${res[n].length>ok.length?`, ${res[n].length-ok.length} FAILED TO RUN`:''}${ok.some(r=>r.error)?`, MEASURING ERROR ${ok.find(r=>r.error).error}`:''}`);
    for(const i of [...new Set(ok.flatMap(r=>r.eras.map(e=>e.i)))].sort()){ const e=ok.map(r=>r.eras.find(x=>x.i===i)).filter(Boolean), by={}; e.forEach(x=>by[x.by]=(by[x.by]||0)+1); console.log(`era ${i+1}: ${span(e.map(x=>x.at))}, opened by ${Object.entries(by).map(x=>x.join(' ')).join(', ')}`); }
    const W={}; for(const r of ok) for(const m in r.wait) for(const k in r.wait[m]){ W[m]=W[m]||{}; W[m][k]=(W[m][k]||0)+r.wait[m][k]; }
    for(const m in W) console.log(`  ${m.padEnd(14)} you ${span(ok.map(r=>(r.firsts[m]||{}).you)).padEnd(24)} waited, months a run: ${Object.entries(W[m]).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k} ${(v/ok.length).toFixed(1)}`).filter(x=>!/ 0\.[0-4]$/.test(x)).join(', ')}`);
    for(const m of [...new Set(ok.flatMap(r=>Object.keys(r.races)))]){ const you=ok.map(r=>(r.firsts[m]||{}).you), them=ok.map(r=>(r.firsts[m]||{}).rival), won=ok.filter(r=>{ const f=r.firsts[m]||{}; return f.you&&!f.first; }).length, lost=ok.filter(r=>(r.firsts[m]||{}).first).length;
      const dated=ok.map(r=>(r.races[m]||[]).find(x=>x[1]!==null)).filter(Boolean); console.log(`  race ${m.padEnd(14)} won ${won}, lost ${lost}; you ${span(you)}, rival ${span(them)}; first defensible date shown ${span(dated.map(x=>x[0]))}, then rival minus you ${span(dated.map(x=>+(x[2]-x[1]).toFixed(1)))} years`); }
    const Y=[...new Set(ok.flatMap(r=>Object.keys(r.sci)))].sort(); console.log('  science in stock, and share of months the lab idles for science: '+Y.map(y=>{ const s=ok.map(r=>r.sci[y]).filter(Boolean); return `${y} ${Math.round(mid(s.map(x=>x.stock/x.n)))}, ${Math.round(100*s.reduce((a,x)=>a+x.short,0)/s.reduce((a,x)=>a+x.n,0))}%`; }).join(' | '));
    console.log('  reliability lost to unstaffed departments: '+Y.map(y=>{ const s=ok.map(r=>r.ceil[y]).filter(Boolean); return `${y} ${(100*s.reduce((a,x)=>a+x.cut,0)/s.reduce((a,x)=>a+x.n,0)).toFixed(1)}`; }).join(' | ')+` points; composites researched ${ok.filter(r=>r.end.composite).length}/${ok.length}`); }
})();
