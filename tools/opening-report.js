// tools/opening-report.js — OV-C5.2: how the opening treats different players, measured with tools/autoplay-bot.js.
//   node build.js && node tools/opening-report.js [--seeds 20] [--jobs 8] [--only engineer,careful] [--json out.json]
// Each run stops when First Satellite succeeds, when the company cannot go on without a reorganization, or in 1952.
// Bot results give dates, cash and odds. They do not say how long a person played or whether they enjoyed it.
const fs=require('fs'), os=require('os'), path=require('path'), {spawn}=require('child_process');
const arg=(k,d)=>{ const i=process.argv.indexOf('--'+k); return i<0?d:process.argv[i+1]; };
const ROOT=path.join(__dirname,'..'), SEEDS=+arg('seeds',20), JOBS=+arg('jobs',8);
const CASES={
  'engineer':{}, 'careful':{BOT_TEST:'1'}, 'aggressive':{BOT_CHECKLIST:'fly',BOT_POLICY:'bold'},
  'lose first 3':{OPEN_LOSE:'first:3'}, 'lose satellite 2':{OPEN_LOSE:'first_sat:2'}, 'lose satellite 3':{OPEN_LOSE:'first_sat:3'},
  'napkin':{BOT_DIFF:'napkin'}, 'napkin careful':{BOT_DIFF:'napkin',BOT_TEST:'1'}, 'napkin lose satellite 3':{BOT_DIFF:'napkin',OPEN_LOSE:'first_sat:3'},
};
// Runs inside the game, between the build and the bot. It watches, and with OPEN_LOSE it makes chosen flights fail.
const WATCH=String.raw`
const OP={low:null,lowAt:null,flights:0,losses:0,lostPrices:[],stuckRetry:0,brokeDays:0,emptyDays:0,longest:0,run:0,orders:[],satTries:0};
{ const [who,n]=(process.env.OPEN_LOSE||':0').split(':'); let left=+n;
  const q0=queueBuild; queueBuild=function(...a){ const m=curMission(), v=computeVehicle(), cash=state.money, r=q0.apply(this,a); if(r) OP.orders.push({id:m.id,price:round2(v.buildCost+v.launchCost),cash:round2(cash),odds:Math.round(100*(launchCommitmentQuote(m,v,null,false).successProbability||0))}); return r; };
  const l0=launchFromHangar; launchFromHangar=function(id,hull,rid){ const h=hangarList().find(x=>x.id===id), mid=h&&h.missionId; if(left>0&&!(state.completed||{})[mid]&&(who==='first'||who===mid)){ _devForceOutcome='loss'; left--; } return l0.apply(this,arguments); };
  const d0=recordFlightDebrief; recordFlightDebrief=function(...a){ const d=d0.apply(this,a); if(d){ OP.flights++; if(d.missionId==='first_sat') OP.satTries++; if(!d.success){ OP.losses++; const o=[...OP.orders].reverse().find(x=>x.id===d.missionId); if(o){ OP.lostPrices.push(o.price); if(state.money<o.price+0.15) OP.stuckRetry++; } } } return d; };
  const done=how=>{ const sat=OP.orders.filter(o=>o.id==='first_sat'), pre=OP.orders.filter(o=>o.id==='reentry_test');
    console.log('OPEN'+JSON.stringify(Object.assign(OP,{how,months:absMonth(),money:round2(state.money),loans:state.bailouts||0,satPrice:sat.length?sat[0].price:null,satCash:sat.length?sat[0].cash:null,satOdds:sat.length?sat[0].odds:null,prePrice:pre.length?pre[0].price:null,orders:undefined}))); process.exit(0); };
  const r0=runToNextEvent; runToNextEvent=function(){ if(state.completed.first_sat) done('orbit'); if(state.year>=1952) done('1952');
    const empty=!buildQueueList().length&&!hangarList().length, idle=empty&&!state.activeResearch, before=absDay(), x=r0.apply(this,arguments), days=absDay()-before;
    if(empty){ OP.emptyDays+=days; OP.run+=days; OP.longest=Math.max(OP.longest,OP.run); if(idle) OP.brokeDays+=days; } else OP.run=0; if(OP.low===null||state.money<OP.low){ OP.low=round2(state.money); OP.lowAt=absMonth(); } return x; };
  process.on('exit',()=>{ if(state.over) console.log('OPEN'+JSON.stringify(Object.assign(OP,{how:'reorganize',months:absMonth(),money:round2(state.money),loans:state.bailouts||0,orders:undefined}))); });
}
`;
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ov-opening-')), file=path.join(dir,'run.js'), read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
fs.writeFileSync(file,[read('tests/harness.js'),read('build/game.js'),WATCH,read('tools/autoplay-bot.js')].join('\n'));
const only=(arg('only','')||'').split(',').filter(Boolean), names=Object.keys(CASES).filter(n=>!only.length||only.includes(n)), queue=[], res={};
for(let s=1;s<=SEEDS;s++) for(const n of names) queue.push([n,s]);
const one=(n,s)=>new Promise(r=>{ let o=''; const c=spawn(process.execPath,[file],{env:Object.assign({},process.env,{BOT_SEED:String(s),BOT_YEAR:'1953'},CASES[n])}), k=setTimeout(()=>c.kill('SIGKILL'),120000);
  c.stdout.on('data',d=>o+=d); c.on('close',()=>{ clearTimeout(k); const m=o.match(/^OPEN(.*)$/m); (res[n]=res[n]||[]).push(m?Object.assign({seed:s},JSON.parse(m[1])):{seed:s,how:'no result'}); r(); }); });
const mid=(a,q)=>{ const x=a.filter(v=>v!==null&&v!==undefined).sort((p,q)=>p-q); return x.length?x[Math.min(x.length-1,Math.floor(x.length*(q===undefined?.5:q)))]:null; };
(async()=>{
  await Promise.all(Array.from({length:JOBS},async()=>{ while(queue.length) await one(...queue.shift()); }));
  fs.rmSync(dir,{recursive:true,force:true}); if(arg('json')) fs.writeFileSync(arg('json'),JSON.stringify(res));
  const date=m=>m===null?'—':`${1942+Math.floor(m/12)}-${String(m%12+1).padStart(2,'0')}`, rows=[['case','orbit','reorganize','other','loan','orbit date: median','slowest tenth','flights','losses','lowest cash','lost and could not pay to retry','nothing to fly, days','longest','of it no research','reentry → satellite price','cash when ordering','odds shown']];
  for(const n of names){ const a=res[n], ok=a.filter(x=>x.how==='orbit'), f=k=>a.map(x=>x[k]), sum=k=>f(k).reduce((p,q)=>p+(q||0),0);
    rows.push([n,`${ok.length}/${a.length}`,a.filter(x=>x.how==='reorganize').length,a.filter(x=>!['orbit','reorganize'].includes(x.how)).length,a.filter(x=>x.loans).length,date(mid(ok.map(x=>x.months))),date(mid(ok.map(x=>x.months),.9)),mid(f('flights')),mid(f('losses')),mid(f('low')),`${sum('stuckRetry')}/${sum('losses')}`,mid(f('emptyDays')),mid(f('longest')),mid(f('brokeDays')),`${mid(f('prePrice'))} → ${mid(f('satPrice'))}`,mid(f('satCash')),mid(f('satOdds'))]); }
  console.log(rows.map(r=>r.join(' | ')).join('\n'));
})();
