// tools/strategy-report.js — OV-C5.3: three kinds of company compared over a long career, played by tools/autoplay-bot.js.
//   node build.js && node tools/strategy-report.js [--seeds 4] [--jobs 12] [--to 1990] [--json out.json] [--keep] [--program] [--only infrastructure]
// Money comes from the company ledger, so every change of cash is counted. One run to 1990 takes a few minutes of processor time.
// The bot shows what each strategy can earn and where cash piles up. It cannot say which one is more fun.
const fs=require('fs'), os=require('os'), path=require('path'), {spawn}=require('child_process');
const arg=(k,d)=>{ const i=process.argv.indexOf('--'+k); return i<0?d:process.argv[i+1]; };
const ROOT=path.join(__dirname,'..'), SEEDS=+arg('seeds',4), JOBS=+arg('jobs',12), TO=+arg('to',1990);
const KEEP=process.argv.includes('--keep')?{BOT_KEEP:'1'}:{}; // --keep: the same companies, but customers come first
const PROG=process.argv.includes('--program')?{BOT_PROGRAM:'1'}:{}; // --program: they also pay for the Rescue Service
const CASES={ career:{BOT_KEEP:'1',BOT_CAREER:'1'}, service:{}, exploration:{BOT_HIRE:'1',BOT_SCIENCE:'1'}, infrastructure:{BOT_HIRE:'1',BOT_STATION:'lean',BOT_BASE:'1'} };
{ const k=process.argv.indexOf('--only'); if(k>0) for(const n of Object.keys(CASES)) if(n!==process.argv[k+1]) delete CASES[n]; }
const WATCH=String.raw`
const SR={dec:{},prices:{},next:[],end:null};
{ const D=()=>SR.dec[Math.floor(state.year/10)*10]=SR.dec[Math.floor(state.year/10)*10]||{months:0,flows:{},lines:0,busy:0,cash:0};
  const c0=closeLedgerMonth; closeLedgerMonth=function(){ const cur=state.ledger&&state.ledger.cur; if(cur){ const d=SR.dec[Math.floor((1942+Math.floor(cur.m/12))/10)*10]||D(); d.months++; for(const k in cur.flows) d.flows[k]=(d.flows[k]||0)+cur.flows[k];
      const n=buildSlots(); d.lines+=n; d.busy+=Math.min(n,buildQueueList().length); d.cash+=state.money; if(state.month===0){ const o=nextObjective(); SR.next.push([state.year,round2(state.money),o&&o.mission?o.mission.id:null]); } }
    return c0.apply(this,arguments); };
  const q0=queueBuild; queueBuild=function(){ const m=curMission(), v=computeVehicle(), r=q0.apply(this,arguments); if(r&&m&&!SR.prices[m.id]) SR.prices[m.id]=round2(v.buildCost+v.launchCost); return r; };
  process.on('exit',()=>{ const pr={}; for(const c of Object.values(state.clients||{})) for(const t of c.terms){ pr['term '+t.outcome]=(pr['term '+t.outcome]||0)+1; for(const p of t.promises) pr[p.status]=(pr[p.status]||0)+1; }
    SR.end={net:Object.fromEntries(PASSIVE_CONTRACT_DEFS.filter(d=>d.frameOf).map(d=>[d.id,(clientRecord(d.id)||{terms:[]}).terms.map(t=>t.outcome||'open')])),kept:carrierKept().length,rescue:state.rescue?{done:state.rescue.done,saves:state.rescue.count||0,spent:Math.round(state.rescue.spent),held:!!(state.rescue.work&&state.rescue.work.held)}:null,year:state.year,over:!!state.over,money:round2(state.money),rep:Math.round(state.rep),flights:state.flights,won:state.successes,research:Object.keys(state.research).length,loans:state.bailouts||0,promises:pr,sites:Object.keys(state.facilities||{}).filter(facilityBuilt),modules:Object.keys(state.facilities||{}).reduce((n,f)=>n+(facilityBuilt(f)?facilityModuleList(facilityState(f)).length:0),0),
      firsts:Object.assign({},state.firstDates),missedWindows:Object.entries(stats.stuck).filter(([k])=>k.startsWith('missed-window')).reduce((n,[,v])=>n+v,0),mothballs:stats.mothballs||0,lines:buildSlots(),served:Object.values(state.siteClients||{}).reduce((n,c)=>n+c.done,0)};
    /* what each kind of job took in and cost: the rocket that flew it, its flight bill and its tests */
    SR.jobs={}; for(const x of flightLog()){ const h=hullById(x.hull), b=h&&(h.builds||[]).find(y=>y.flight===x.id), k=Math.floor((1942+Math.floor(x.up/365.25))/10)*10+'|'+x.name.replace(/ — .*/,''), j=SR.jobs[k]=SR.jobs[k]||{n:0,won:0,paid:0,cost:0}; j.n++; j.won+=x.kind==='success'?1:0; j.paid+=x.paid||0; j.cost+=(b?b.cost:0)+(x.bill||0)+(x.tests||0); }
    console.log('STRAT'+JSON.stringify(SR)); });
}
`;
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8'), dir=fs.mkdtempSync(path.join(os.tmpdir(),'ov-strategy-')), file=path.join(dir,'run.js');
fs.writeFileSync(file,[read('tests/harness.js'),read('build/game.js'),WATCH,read('tools/autoplay-bot.js')].join('\n'));
const names=Object.keys(CASES), queue=[], res={}; for(let s=1;s<=SEEDS;s++) for(const n of names) queue.push([n,s]);
const one=(n,s)=>new Promise(r=>{ let o=''; const c=spawn(process.execPath,[file],{env:Object.assign({},process.env,{BOT_SEED:String(s),BOT_YEAR:String(TO)},CASES[n],KEEP,PROG)}); c.stdout.on('data',d=>o+=d);
  c.on('close',()=>{ const m=o.match(/^STRAT(.*)$/m); (res[n]=res[n]||[]).push(Object.assign({seed:s},m?JSON.parse(m[1]):{error:o.slice(-300)})); r(); }); });
const mid=a=>{ const x=a.filter(v=>Number.isFinite(v)).sort((p,q)=>p-q); return x.length?x[Math.floor((x.length-1)/2)]:null; }, sum=(f,ks)=>ks.reduce((n,k)=>n+(f[k]||0),0);
const IN={flights:['payout'],contracts:['contract'],sites:['sites'],government:['grant','relief'],other:['royalty','bonus','sale','event']}, OUT={rockets:['build','flight','tests'],running:['overhead','payroll','lines','siteops','debt','partner','tracking'],research:['research'],sites:['sitebuild','supply'],factory:['factory','stock'],promises:['broken'],program:['program','rescue'],other:['people','deal','plan','rival']};
(async()=>{
  await Promise.all(Array.from({length:JOBS},async()=>{ while(queue.length) await one(...queue.shift()); })); fs.rmSync(dir,{recursive:true,force:true}); if(arg('json')) fs.writeFileSync(arg('json'),JSON.stringify(res));
  const price={}; for(const n of names) for(const r of res[n]) for(const k in (r.prices||{})) (price[k]=price[k]||[]).push(r.prices[k]);
  for(const n of names){ const ok=res[n].filter(r=>r.end); console.log(`\n== ${n}: ${ok.length} runs, ${ok.filter(r=>r.end.over).length} ended insolvent${res[n].length>ok.length?`, ${res[n].length-ok.length} FAILED TO RUN`:''}`);
    const e=k=>mid(ok.map(r=>r.end[k])), date=id=>{ const a=ok.map(r=>r.end.firsts[id]).filter(v=>v!==undefined); return `${a.length?1942+Math.floor(mid(a)/12):'never'} (${a.length}/${ok.length})`; };
    console.log(`end: cash ${ok.map(r=>r.end.money).join(', ')}; reputation ${e('rep')}; flights ${e('flights')}; research ${e('research')}; build lines ${e('lines')}; sites ${ok.map(r=>r.end.sites.length+'/'+r.end.modules).join(', ')} (sites/modules); site customers served ${e('served')}`);
    console.log(`firsts: crew orbit ${date('crew_orbit')}, Moon ${date('luna_landing')}, Mars orbit ${date('mars_orbit')}, Mars landing ${date('mars_landing')}, Jupiter ${date('jupiter_flyby')}`);
    const P={}; for(const r of ok) for(const k in r.end.promises) P[k]=(P[k]||0)+r.end.promises[k]; console.log(`commitments: ${JSON.stringify(P)}; missed windows ${ok.map(r=>r.end.missedWindows).join(', ')}; sites mothballed ${ok.map(r=>r.end.mothballs).join(', ')}`);
    for(const d of [...new Set(ok.flatMap(r=>Object.keys(r.dec)))].sort().filter(d=>+d<TO)){ const rows=ok.map(r=>r.dec[d]).filter(Boolean), pct=(set,sign)=>{ const tot=rows.reduce((a,x)=>a+Object.keys(set).reduce((m,g)=>m+Math.max(0,sign*sum(x.flows,set[g])),0),0)||1; return Object.keys(set).map(g=>[g,Math.round(100*rows.reduce((a,x)=>a+Math.max(0,sign*sum(x.flows,set[g])),0)/tot)]).filter(x=>x[1]).map(x=>x.join(' ')).join(', '); };
      const per=(set,sign)=>mid(rows.map(x=>Object.keys(set).reduce((m,g)=>m+Math.max(0,sign*sum(x.flows,set[g])),0)/x.months*12)), i=per(IN,1), o=per(OUT,-1), cash=mid(rows.map(x=>x.cash/x.months));
      const goal=mid(ok.flatMap(r=>r.next.filter(x=>x[0]>=+d&&x[0]<+d+10&&price[x[2]]).map(x=>x[1]/mid(price[x[2]])))), fr=ok.flatMap(r=>r.next.filter(x=>x[0]>=+d&&x[0]<+d+10)), none=fr.filter(x=>!price[x[2]]).length;
      console.log(`${d}s | a year: in $${Math.round(i)}M, out $${Math.round(o)}M | average cash $${Math.round(cash)}M = ${(cash/o).toFixed(1)} years of all spending${goal===null?'':`, ${goal.toFixed(1)}× the next goal`}${none?` (${none}/${fr.length} years: next goal never priced)`:''} | lines busy ${Math.round(100*rows.reduce((a,x)=>a+x.busy,0)/rows.reduce((a,x)=>a+x.lines,0))}% | income: ${pct(IN,1)} | spending: ${pct(OUT,-1)}`);
      const J={}; for(const r of ok) for(const k in (r.jobs||{})) if(k.startsWith(d)){ const t=J[k.slice(5)]=J[k.slice(5)]||{n:0,paid:0,cost:0}; for(const q in t) t[q]+=r.jobs[k][q]; }
      console.log('       best jobs per run: '+Object.entries(J).sort((a,b)=>(b[1].paid-b[1].cost)-(a[1].paid-a[1].cost)).slice(0,5).map(([k,t])=>`${k} ×${(t.n/ok.length).toFixed(1)}, paid $${Math.round(t.paid/ok.length)}M for $${Math.round(t.cost/ok.length)}M`).join('; ')); } }
})();
