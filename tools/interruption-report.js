// tools/interruption-report.js — OV-C5.5: every time the clock stops, why, and whether it was worth stopping for.
//   node build.js && node tools/interruption-report.js [--seeds 3] [--jobs 11] [--to 1966] [--only exploration,infrastructure,service] [--json out.json] [--game build/game.js]
// Played by tools/autoplay-bot.js with the "next event" button. A stop is EMPTY when the player then does nothing and nothing new is waiting.
const fs=require('fs'), os=require('os'), path=require('path'), {spawn}=require('child_process');
const arg=(k,d)=>{ const i=process.argv.indexOf('--'+k); return i<0?d:process.argv[i+1]; };
const ROOT=path.join(__dirname,'..'), SEEDS=+arg('seeds',3), JOBS=+arg('jobs',11), TO=+arg('to',1966);
const CASES={ exploration:{BOT_HIRE:'1',BOT_SCIENCE:'1'}, infrastructure:{BOT_HIRE:'1',BOT_STATION:'lean',BOT_BASE:'1'}, service:{BOT_HIRE:'1',BOT_KEEP:'1'} };
const ONLY=arg('only',''); if(ONLY) for(const k in CASES) if(!ONLY.split(',').includes(k)) delete CASES[k];
const WATCH=String.raw`
const IR=[];
{ const kindOf=(why,next)=>{ why=String(why||'');
    if(/^Reached: /.test(why)){ const l=why.slice(9), i=next&&next.icon; if(/^Time to /.test(l)) return 'last call: '+(i==='★'?'special contract':/^Time to fly/.test(l)?'fly it':'order a rocket'); return 'reached: '+({'⚗':'research','🏭':'rollout','🎓':'astronaut trained','🔍':'investigation','📜':'mandate deadline','★':'special contract deadline','🎯':'objective year end','🛰':'service deadline','☄':'launch window','🚀':'flight home','📄':'contract expiry','🔭':'observatory','🏁':'rival first','🛟':'rescue stage'}[i]||l.slice(0,30)); }
    if(/^a decision needs you/.test(why)) return 'dialog: '+titleOf().replace(/[0-9$.,]+/g,'#').slice(0,36); return why.replace(/[:(].*/,'').replace(/[0-9$.,]+/g,'#').trim().slice(0,44)||'no reason given'; };
  const keys=()=>new Set(inboxItems().map(attentionKey)); let seen=new Set(), why='', run=null;
  const titleOf=()=>{ const h=String($('modalBody')&&$('modalBody').innerHTML||'').match(/<h[123][^>]*>([^<]{0,60})/); return h?h[1].trim():'untitled'; }, buttons=()=>(String($('modalBody')&&$('modalBody').innerHTML||'').match(/<button/g)||[]).length;
  const owed=o=>o&&(hangarList().some(h=>h.missionId===o.id)?'finished rocket':buildQueueList().some(h=>h.missionId===o.id)?'being built':'no rocket');
  const e0=endTimeRun; endTimeRun=function(r){ const o=e0.apply(this,arguments); if(run) run.why=(_timeNoteDay===absDay()?_timeNote:'').replace(/^Stopped [^.]*[.] /,''); return o; };
  let missed=0; const m0=serviceFlightMissed; serviceFlightMissed=function(){ missed++; return m0.apply(this,arguments); };
  const r0=runToNextEvent; runToNextEvent=function(){ const left=modalOpen()?titleOf():''; if(left) hideModal(); /* a person closes the results window before moving on */ const next=(typeof stopItems==='function'?stopItems():datedItems())[0], d0=absDay(), svc=next&&next.icon==='🛰'?(state.contractOffers||[]).filter(o=>o.service).sort((a,b)=>promiseDueDay(a)-promiseDueDay(b))[0]:null, svcState=owed(svc), away=(state.activeFlights||[]).some(f=>f&&f.deferred), log0=(state.log||[]).length; seen=keys(); run={why:''}; const out=r0.apply(this,arguments); const era=modalOpen()&&eraIndex(currentEra())>(state.eraSeen||0)&&/Era|continueEra|dismissEra/i.test($('modalBody').innerHTML||'')?titleOf():''; if(era){ run.why=run.why||'new era'; state.eraSeen=eraIndex(currentEra()); hideModal(); } /* a person presses Continue */ const now=keys(), fresh=[...now].filter(k=>!seen.has(k));
    IR.push({y:+(1942+d0/365.25).toFixed(1),days:absDay()-d0,kind:kindOf(run.why,next),why:run.why.slice(0,80),modal:modalOpen()?titleOf():'',buttons:modalOpen()?buttons():0,left,svc:/service|Service flight/.test(run.why)?svcState:'',fresh:fresh.length,away,turn:timeline.length,aim:next?next.label.slice(0,60)+' @'+Math.ceil(next.etaDays):''}); run=null; return out; };
  process.on('exit',()=>{ for(const s of IR){ const t=timeline[s.turn+1]; s.acts=t&&t.acts?t.acts.split('; ').length:0; s.did=t?String(t.acts||'').slice(0,60):''; } require('fs').writeSync(1,'\nINTR'+JSON.stringify(Object.assign([],IR))+'\nDONE'+JSON.stringify([state.serviceDelivered||0,missed,Math.round(state.money),state.over?1:0])+'\n'); });
}
`;
const read=f=>fs.readFileSync(path.resolve(ROOT,f),'utf8'), dir=fs.mkdtempSync(path.join(os.tmpdir(),'ov-intr-')), file=path.join(dir,'run.js');
fs.writeFileSync(file,[read('tests/harness.js'),read(arg('game','build/game.js')),WATCH,read('tools/autoplay-bot.js')].join('\n'));
const queue=[], res={}, ends={}; for(let s=1;s<=SEEDS;s++) for(const n in CASES) queue.push([n,s]);
const one=(n,s)=>new Promise(r=>{ let o=''; const c=spawn(process.execPath,[file],{env:Object.assign({},process.env,{BOT_SEED:String(s),BOT_YEAR:String(TO)},CASES[n])}); c.stdout.on('data',d=>o+=d); c.on('close',()=>{ const m=o.match(/^INTR(.*)$/m); (res[n]=res[n]||[]).push(m?JSON.parse(m[1]):null); const e=o.match(/^DONE(.*)$/m); if(e) (ends[n]=ends[n]||[]).push(JSON.parse(e[1])); r(); }); });
const pct=(a,b)=>b?Math.round(100*a/b)+'%':'-', empty=s=>!s.acts&&!s.fresh&&!s.modal;
(async()=>{
  const t0=Date.now(); await Promise.all(Array.from({length:JOBS},async()=>{ while(queue.length) await one(...queue.shift()); })); fs.rmSync(dir,{recursive:true,force:true}); if(arg('json')) fs.writeFileSync(arg('json'),JSON.stringify(res));
  for(const n in res){ const runs=res[n].filter(Boolean), all=runs.flat(); console.log(`\n== ${n}: ${runs.length} runs${runs.length<res[n].length?`, ${res[n].length-runs.length} FAILED`:''}, ${Math.round(all.length/runs.length)} stops each; promised flights delivered ${ends[n].reduce((a,e)=>a+e[0],0)}, missed ${ends[n].reduce((a,e)=>a+e[1],0)}; ${ends[n].filter(e=>e[3]).length} closed; final cash ${ends[n].map(e=>e[2]).join(', ')}`);
    const bands=[...new Set(all.map(s=>Math.floor(s.y/5)*5))].sort(); for(const b of bands){ const l=all.filter(s=>Math.floor(s.y/5)*5===b), yrs=l.reduce((a,s)=>a+s.days,0)/365.25; console.log(`  ${b}: ${(l.length/yrs).toFixed(1)} stops a year, ${pct(l.filter(empty).length,l.length)} empty, ${pct(l.filter(s=>s.days<=3).length,l.length)} within 3 days`); }
    const aw=all.filter(s=>s.away), hm=all.filter(s=>!s.away), rate=l=>(l.length/(l.reduce((a,s)=>a+s.days,0)/365.25)).toFixed(1); console.log(`  long flight away: ${aw.length?rate(aw):'-'} a year, ${pct(aw.filter(empty).length,aw.length)} empty; none away: ${rate(hm)} a year, ${pct(hm.filter(empty).length,hm.length)} empty`);
    const K={}; for(const s of all){ const k=K[s.kind]=K[s.kind]||{n:0,e:0,d:0}; k.n++; k.d+=s.days; if(empty(s)) k.e++; }
    for(const [k,v] of Object.entries(K).sort((a,b)=>b[1].n-a[1].n).slice(0,22)) console.log(`    ${k.padEnd(46)} ${(v.n/runs.length).toFixed(1).padStart(6)} a run, ${pct(v.e,v.n).padStart(4)} empty, ran ${Math.round(v.d/v.n)} days`); }
  console.log(`\n${Math.round((Date.now()-t0)/1000)} s`);
})();
