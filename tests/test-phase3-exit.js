// Phase 3 exit check. One constrained save, played two ways: the owed delivery first, or the contested first flight first.
// Every difference must trace to a decision or a dated event, a reload must settle nothing twice, and each way must win somewhere.
let pass=0, fail=0;
function check(name,ok,why){ if(ok) pass++; else { fail++; console.log('FAIL:',name,why===undefined?'':JSON.stringify(why)); } }
rollMissionEvents=()=>null; rollWeather=()=>({id:'clear',adverse:false,pen:0}); liveCallFlag=()=>null; maybeRivalDisaster=()=>{}; checkPoaching=()=>{}; checkEvents=()=>{};
const clear=()=>{ _pendingSetback=null; _pendingRivalDisaster=null; hideModal(); }, day=()=>{ advanceDays(1); clear(); }, near=(a,b,t)=>Math.abs(a-b)<=(t||0.011);
const svc=()=>(state.contractOffers||[]).find(o=>o.service), FIRST='first_sat', C='sat_weather', load=s=>{ state=JSON.parse(s); hideModal(); };

/* One bay, cash for one rocket at a time, a weather delivery due in 100 days and a rival close to the first satellite. */
function save(rivalDays){
  newGame('engineer'); seedRNG(7); animEnabled=false; _gameStarted=true; hideModal(); state.year=1955; state.month=0; startLedger(); state.money=60; state.rep=60; state.flights=6; state.successes=5; state.specialCooldown=999;
  state.stages=[{eng:'kerolox_mk3',count:2,prop:90},{eng:'hydrolox_up',count:1,prop:12}]; for(const m of ['first_flight','sounding']) state.completed[m]=true;
  for(const r of RESEARCH) if((r.eraMin||0)<=1&&r.id!=='crew_capsule'&&r.id!=='modular_design'){ state.research[r.id]=true; for(const e of [].concat(r.effect.engine||[],r.effect.engines||[])) state.unlocked[e]=true; }
  for(const r of RIVALS) rivalStateFor(r).prevYear=9999; /* only the race being tested runs */
  state.completed[FIRST]=true; if(!signPassiveContract(C)) throw new Error('not signed'); delete state.completed[FIRST];
  let g=0; while((!svc()||promiseDueDay(svc())-absDay()>100)&&g++<900) day(); state.money=12; startLedger();
  const v=RIVALS.find(r=>r.id==='vostochny'), rs=rivalStateFor(v), f=v.firsts[rs.idx]; if(f.missionId!==FIRST) throw new Error('wrong race');
  rs.prevYear=1955; rs.momentum=1; const cost=RIVAL_PROFILES.vostochny.income*12*Math.max(RIVAL_MIN_WINDOW,f.year-1955); let lo=0, hi=cost; /* set their savings so that they arrive when wanted */
  for(let i=0;i<40;i++){ rs.capital=(lo+hi)/2; const p=rivalFullProjection(v)[0]; if(p&&absDayOf(1942+Math.floor(p.abs/12),p.abs%12,0)-absDay()>rivalDays) lo=rs.capital; else hi=rs.capital; } rs.capital=hi;
  return JSON.stringify(state);
}
/* Orders and flies `jobs` in turn, one rocket at a time, always the way the player would: through the queue and the hangar. */
function play(start,jobs,until){
  load(start); const day0=absDay(), out={at:{},events:[],rep0:state.rep,cash0:state.money}, plan=jobs.slice(), fired=fireRivalFirst; fireRivalFirst=(r,f)=>{ out.events.push({d:absDay(),what:f.name}); return fired(r,f); };
  try{ while(absDay()<day0+until){ const h=hangarList()[0];
      if(h){ const m=h.missionId; _devForceOutcome='success'; launchFromHangar(h.id,h.hullId,'f'+h.id); clear(); out.at[m]=absDay(); plan.shift(); }
      else { if(plan.length&&!buildQueueList().length){ state.activeMission=plan[0]; if(!comparePlan(missionById(plan[0])).fits||(!canQueue(curMission(),computeVehicle(),null).ok&&!applyAutoSize())) 0; queueBuild(true,'q'+plan[0]); clear(); } day(); } } }
  finally{ fireRivalFirst=fired; }
  out.left=plan; out.cash=state.money; out.rep=state.rep; out.end=JSON.stringify(state); return out;
}
const sums=s=>{ const L=JSON.parse(s).ledger, f={}; for(const m of [...L.months,L.cur]) for(const k in m.flows) f[k]=(f[k]||0)+m.flows[k]; return f; };
const term=s=>{ const keep=state; state=JSON.parse(s); const t=clientTerm(C), st=clientStanding(t), p=t.promises.filter(x=>x.status!=='open').pop(), txt=clientRenewalText(C)[0]; state=keep; return {risk:st.risk,p,txt}; };

/* ---- the rival is close: a real dilemma ---- */
const S=save(95), id=(load(S),svc().id), due=promiseDueDay(svc());
check('the start is constrained: one bay, no cash for both', buildSlots()===1&&!compareRun(comparePlan(svc()),comparePlan(missionById(FIRST))).together,[state.money]);
const said=(()=>{ const a=comparePlan(svc()), b=comparePlan(missionById(FIRST)); return {service:compareRun(a,b),race:compareRun(b,a)}; })();
check('looking at the choice changes nothing', JSON.stringify(state)===S);
const A=play(S,[id,FIRST],200), B=play(S,[FIRST,id],200);
check('both plans were carried out', !A.left.length&&!B.left.length,[A.left,B.left]);
check('delivery timing differs, as forecast', near(A.at[id],said.service.first.at,1)&&near(B.at[id],said.race.second.at,1)&&A.at[id]<=due&&B.at[id]>due,[A.at,B.at,due,said]);
const ta=term(A.end), tb=term(B.end);
check('service first keeps the renewal safe; the race puts it at risk', ta.p.status==='on-time'&&!ta.risk&&tb.p.status==='late'&&tb.risk&&/risk/i.test(tb.txt)&&!/^At risk/.test(ta.txt),[ta,tb]);
const scoop=A.events.find(e=>/satellite/i.test(e.what)), scoopB=B.events.find(e=>/satellite/i.test(e.what));
check('the rival takes the first only from the company that was busy', scoop&&scoop.d<A.at[FIRST]&&JSON.parse(A.end).scooped[FIRST]&&!JSON.parse(B.end).scooped[FIRST],[scoop,scoopB,A.at,B.at]);
{ const fa=sums(A.end), fb=sums(B.end), kinds=[...new Set([...Object.keys(fa),...Object.keys(fb)])], diff={}; for(const k of kinds){ const d=(fb[k]||0)-(fa[k]||0); if(Math.abs(d)>0.005) diff[k]=round2(d); }
  const total=Object.values(diff).reduce((a,b)=>a+b,0);
  check('the books explain the whole difference in cash', near(B.cash-A.cash,total,0.05),[B.cash-A.cash,diff]); check('nothing is left unexplained', !('other' in diff),diff);
  /* the race-first company buys its second rocket after the era has opened, and the comparison said so */
  load(S); const said2=dearerAfter(missionById(FIRST),comparePlan(svc())), era=ent0=>JSON.parse(ent0).ledger.entries.filter(e=>e.k==='build'||e.k==='flight').slice(2).reduce((t,e)=>t-e.a,0);
  check('the dearer second rocket was forecast', said2&&near(said2.cost,era(B.end),0.5)&&said2.cost>said2.was+2,[said2,era(B.end)]); _cmpPick=[id,FIRST]; check('…and is on the comparison', /Finishing the Vanguard Program opens the/.test(compareHTML())); resetCompare();
  const ent=(s,re)=>JSON.parse(s).ledger.entries.filter(e=>e.k==='payout'&&re.test(e.t)), pa=ent(A.end,/First Satellite/)[0], pb=ent(B.end,/First Satellite/)[0];
  check('the largest part is what second place costs', pa&&pb&&[1/1.05,1,1.05].some(k=>near(pa.a/pb.a,SCOOP_PAYOUT_MULT*k,0.02)) /* either flight may earn 5% for margin to spare */&&Math.abs(diff.payout-(pb.a-pa.a))<0.6,[pa,pb,diff]);
  check('each payment is dated to its own flight', near(pa.d,A.at[FIRST],1)&&near(pb.d,B.at[FIRST],1),[pa,pb,A.at,B.at]);
  console.log(`close race    service first: ${dayToDate(A.at[id])} (${ta.p.status}), cash ${fM(A.cash)}, reputation ${Math.round(A.rep)}, second to the satellite`);
  console.log(`              race first:    ${dayToDate(B.at[id])} (${tb.p.status}), cash ${fM(B.cash)}, reputation ${Math.round(B.rep)}, first to the satellite`); console.log('              cash difference by cause:',JSON.stringify(diff)); }

/* ---- the same save with the rival years away ---- */
const S2=save(1500), id2=(load(S2),svc().id), A2=play(S2,[id2,FIRST],200), B2=play(S2,[FIRST,id2],200);
check('with no rival near, service first gives nothing up', !A2.events.length&&A2.cash>=B2.cash-0.6&&!term(A2.end).risk&&term(B2.end).risk,[A2.cash,B2.cash]);
check('so each way is right somewhere', A2.cash>B2.cash+1&&B.cash>A.cash+1&&!ta.risk&&tb.risk);
{ /* and in the close race on the contract's last delivery, being late cannot be won back */ load(S); const t=clientTerm(C); state.passiveContracts[0].monthsLeft=state.passiveContracts[0].dueIn; const S3=JSON.stringify(state), a=play(S3,[id,FIRST],200), b=play(S3,[FIRST,id],200), fee=s=>{ state=JSON.parse(s); const ks=clientRenewal(C).kept, f=serviceFee({income:passiveIncomeNow(C)},passiveDef(C)); return {ks,f}; }, x=fee(a.end), y=fee(b.end), n=Math.floor(passiveDef(C).term/passiveDef(C).service.every);
  check('on a last delivery the race costs a lower fee for the whole next contract', x.ks&&!y.ks&&y.f<x.f-0.5,[x,y]); console.log(`last delivery the race earns ${fM(b.cash-a.cash)} now and lowers the next contract by ${fM((x.f-y.f)*n)} over ${n} deliveries`); check('which gives back most of what the race won: a close call, not an easy answer', (x.f-y.f)*n>(b.cash-a.cash)*.6,[(x.f-y.f)*n,b.cash-a.cash]); }

/* ---- reload before and after settlement ---- */
for(const [name,jobs] of [['service first',[id,FIRST]],['race first',[FIRST,id]]]){
  load(S); let g=0; state.activeMission=jobs[0]; if(!canQueue(curMission(),computeVehicle(),null).ok) applyAutoSize(); queueBuild(true,'r0'); while(!hangarList().length&&g++<200) day();
  const before=JSON.stringify(state), rec=()=>{ const h=hangarList()[0]; _devForceOutcome='success'; launchFromHangar(h.id,h.hullId,'rf'); clear(); return JSON.stringify([state.money,state.rep,state.clients,state.ledger.entries.length,absDay()]); }, one=rec();
  load(before); const two=rec(); check(`${name}: reloading before settlement gives the same single result`, one===two);
  const paid=()=>state.ledger.entries.filter(e=>e.k==='payout').length, n=paid(), tries=()=>state.clients[C].terms.flatMap(t=>t.promises).reduce((a,p)=>a+p.tries.length,0), t0=tries(), cash=state.money; load(JSON.stringify(state)); launchFromHangar('ord1','hull_1','rf'); clear();
  check(`${name}: reloading after it pays and records nothing more`, paid()===n&&tries()===t0&&state.money===cash&&n===1,[n,paid(),t0,tries()]);
}
console.log(`${pass}/${pass+fail} checks passed`); process.exitCode=fail?1:0;
