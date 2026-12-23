/* ---------- OV-C3.4: work or growth ----------
   Five uses for the same cash, each measured against one piece of work: keep it, hire, expand the factory, research, or go for a
   first. Each row is worked out by the game's own rules with that choice already made, then undone. Payments that depend on a
   flight succeeding are left out of the cash line, as they are everywhere else. */
let _capPick={};
function resetCapital(){ _capPick={}; }
function setCapital(k,id){ _capPick[k]=id; render(); }
function capitalJobs(){ return compareCandidates().filter(c=>{ const m=missionById(c.id); return !m.window; }); }
function capitalJob(list){ return list.find(c=>c.id===_capPick.job)||list.find(c=>c.group==='Owed to customers')||list.find(c=>c.id===state.activeMission)||list[0]||null; }

/* The cash line with the job ordered today and flown when it is ready, plus the steps the choice adds. */
function capitalCash(p,at,steps){
  const now=absDay(), job=p.hull||p.order||at===null?[]:[{day:0,amount:-p.buy,rate:0,label:`ordering ${p.m.name}`},{day:at-p.away-now,amount:-p.bill,rate:0,label:`flying ${p.m.name}`}];
  return cashForecast(job.concat(steps));
}
/* What one flight of this job is worth on average: pay times chance, less the rocket and the launch. */
function capitalWorth(p){ return p.j.payout*p.j.odds-p.j.direct; }
function capitalGains(a,b){
  const out=[], odds=Math.round(b.j.odds*100)-Math.round(a.j.odds*100), money=round2((a.buy+a.bill)-(b.buy+b.bill)), days=(a.buildDays+a.prep)-(b.buildDays+b.prep);
  if(odds) out.push(`${odds>0?'+':'−'}${Math.abs(odds)} point${Math.abs(odds)===1?'':'s'} of success`); if(Math.abs(money)>=0.01) out.push(`${fM(Math.abs(money))} ${money>0?'cheaper':'dearer'}`); if(days) out.push(`${Math.abs(days)} day${Math.abs(days)===1?'':'s'} ${days>0?'faster':'slower'}`);
  return out.length?`A flight like this: ${out.join(', ')}.`:'No change to a flight like this.';
}
/* Break-even, assuming flights like this one, one after another. */
function capitalPayback(a,b,once,monthly){
  const cycle=(b.buildDays+b.prep+b.away)/DAYS_PER_MONTH, gain=capitalWorth(b)-capitalWorth(a)-monthly*cycle;
  return gain<=0.005?'Not from jobs like this':once>0?`After ${Math.ceil(once/gain)} job${Math.ceil(once/gain)===1?'':'s'} like this`:'From the first job like this';
}
function capitalHires(m){
  const gap=new Set(CORE_DEPTS.filter(id=>!deptStaffed(id))), need=m.crew>0&&!readyAstronauts().length&&!(state.staff||[]).some(s=>roleOf(s.id)==='astro');
  const dept=p=>{ const role=roleOf(p.id), d=DEPARTMENTS.find(x=>x.kind==='eng'?role==='eng'&&p.specialty===x.specialty:role===x.kind); return d||null; };
  return availablePool().map(p=>({p,d:dept(p)})).filter(x=>x.d).sort((a,b)=>(need?(b.d.id==='astronaut')-(a.d.id==='astronaut'):0)||gap.has(b.d.id)-gap.has(a.d.id)||(a.d.id==='astronaut')-(b.d.id==='astronaut')||b.p.skill/b.p.salary-a.p.skill/a.p.salary);
}

/* Labels in the lists below are HTML: research and factory names are written that way in data.js, people's and missions' names are escaped. */
function capitalOptions(job){
  const now=absDay(), m=missionById(job.id), base=comparePlan(m); if(!base||!base.fits) return {m,base,rows:[]};
  const run=compareRun(base).first, rows=[], put=o=>{ const f=o.at===null?null:capitalCash(base,o.at,o.steps||[]); rows.push(Object.assign({now:0,monthly:0,payback:'',gets:'',why:'',pick:''},o,{f,late:o.at!==null?compareState(base,{ordered:now,at:o.at}):null})); };
  const steady=liveRecurringEconomy().net, opts=(k,list,cur)=>`<select id="cap_${k}" aria-label="${esc(k)}" onchange="setCapital('${k}',this.value)">${list.map(([id,label])=>`<option value="${esc(id)}"${id===cur?' selected':''}>${label}</option>`).join('')}</select>`;
  const each=round2(base.buy+base.bill), tries=each>0?Math.floor((state.money+1e-6)/each):0;
  put({id:'keep',name:'Keep the cash',at:run.at,gets:tries>1?`Enough for ${tries} tries at this job if some fail.`:tries===1?'Enough for one try. If it fails there is no money for another.':'Not enough to order this job.'});

  const hires=capitalHires(m), h=hires.find(x=>x.p.id===_capPick.hire)||hires[0];
  if(h){ const rec=newHireRecord(h.p.id), hired={staff:(state.staff||[]).concat([rec])}, ready=rec.trainedAbs?rec.trainedAbs-now:0, after=whatIf({staff:(state.staff||[]).concat([Object.assign({},rec,{trainedAbs:undefined})])},()=>comparePlan(m)), monthly=round2(steady-whatIf(hired,()=>liveRecurringEconomy().net)), sci=h.d.kind==='sci';
    put({id:'hire',name:'Hire',pick:opts('hire',hires.slice(0,40).map(x=>[x.p.id,`${esc(x.p.name)}, ${esc(x.d.name)}`]),h.p.id),monthly,at:run.at,steps:[{day:0,amount:0,rate:-monthly/DAYS_PER_MONTH,label:`hiring ${h.p.name}`}],
      gets:`${ready?`Trained by ${dayToDate(rec.trainedAbs)}. `:''}${capitalGains(base,after)}${sci?` About ${(h.p.skill*SCI_STAFF_PER_MONTH).toFixed(1)} science a month.`:''}`,payback:capitalPayback(base,after,0,monthly),go:"setTab('personnel')",goText:'Open Personnel'}); }

  const lines=PRODUCTION_DEFS.filter(d=>prodLevel(d.key)<PROD_MAX_LEVEL), l=lines.find(d=>d.key===_capPick.line)||lines.find(d=>d.key===(bottleneckLine(m)||'bays'))||lines[0];
  if(l){ const cost=prodUpgradeCost(l.key), hold=daysFor(l.months), up={production:Object.assign({bays:1,foundry:1,pads:1},state.production,{[l.key]:prodLevel(l.key)+1})}, after=whatIf(up,()=>comparePlan(m)), monthly=round2(steady-whatIf(up,()=>liveRecurringEconomy().net));
    const slots=whatIf(up,buildSlots)-buildSlots(), can=state.money+1e-6>=cost+base.buy, ready=base.hull?now:base.order?bayTimeline().ready[base.order.id]:run.at-base.away-base.prep;
    put({id:'line',name:'Expand the factory',pick:opts('line',lines.map(d=>[d.key,`${d.name}, level ${prodLevel(d.key)+1}`]),l.key),now:cost,monthly,at:can?Math.max(ready,now+hold)+base.prep+base.away:null,why:can?'':state.money<cost?`You are ${fM(cost-state.money)} short.`:'You can’t pay for this and the job.',
      steps:[{day:0,amount:-cost,rate:0,label:`expanding ${l.name}`},{day:hold,amount:0,rate:-monthly/DAYS_PER_MONTH,label:`${l.name} upkeep`}],
      gets:`Nothing can launch for ${l.months} months while it is built. ${slots>0?`Then one more rocket can be built at once. `:''}${capitalGains(base,after)}`,payback:capitalPayback(base,after,cost,monthly),go:"setTab('production')",goText:'Open Production'}); }

  const open=RESEARCH.filter(r=>researchNodeState(r)==='available').sort((a,b)=>rdCostOf(a)-rdCostOf(b)), adv=researchChoices(), r=open.find(x=>x.id===_capPick.research)||[adv.now&&adv.now.r,adv.grow&&adv.grow.r,...open].find(x=>x&&sciGateMet(x))||open[0];
  if(r&&open.length){ const cost=rdCostOf(r), a=state.activeResearch, start=a?Math.ceil(researchDays([r])-r.months/researchRate(r)*DAYS_PER_MONTH):0, done=researchDays([r]), sci=sciGateCost(r)-(state.science||0), after=whatIf(withResearch([r.id]),()=>comparePlan(m)), opens=MISSIONS.filter(x=>x.reqResearch===r.id&&!state.completed[x.id]).map(x=>x.name).slice(0,3);
    const can=sci<=0&&state.money+1e-6>=cost+(start?0:base.buy);
    put({id:'research',name:'Research',pick:opts('research',open.map(x=>[x.id,`${x.name}, ${fM(rdCostOf(x))}`]),r.id),now:cost,at:can||sci>0?run.at:null,steps:sci>0?[]:[{day:start,amount:-cost,rate:0,label:`researching ${r.name}`}],blocked:sci>0,why:sci>0?`It needs ${Math.ceil(sci)} more science.`:can?'':state.money<cost?`You are ${fM(cost-state.money)} short.`:'You can’t pay for this and the job.',
      gets:`${start?`Starts after ${RESEARCH.find(x=>x.id===a.id).name}, done`:'Done'} about ${dayToDate(now+done)}. ${opens.length?`Opens ${esc(opens.join(', '))}. `:''}${capitalGains(base,after)}`,payback:capitalPayback(base,after,cost,0),go:`setTab('rnd');selectResearch('${r.id}')`,goText:'Open Research'}); }

  const races=racesFor().filter(x=>!x.lost&&x.known&&x.m.id!==m.id), x=races.find(y=>y.m.id===_capPick.race)||races[0];
  if(x){ const e=raceEntry(x.m), pay=racePay(e), them=esc(x.r.name), pick=opts('race',races.map(y=>[y.m.id,`${esc(y.m.name)}, ${esc(y.r.name)}`]),x.m.id);
    if(e.at!==null&&!e.chain.length){ const ab=compareRun(e.p,base), cost=e.p.buy, dear=ab.together?null:dearerAfter(x.m,base);
      put({id:'race',name:'Go for a first',pick,now:cost,at:compareHurt(ab.second)&&ab.second.status==='gone'?null:ab.second.at,why:ab.second.status==='gone'?'The job is gone before you can order it.':'',steps:e.p.hull||e.p.order?[]:[{day:0,amount:-cost,rate:0,label:`ordering ${x.m.name}`},{day:e.at-e.p.away-now,amount:-e.p.bill,rate:0,label:`flying ${x.m.name}`}],
        gets:`Fly it before the job. Arrives about ${dayToDate(e.at)}; ${them} about ${monthText(x.day)}. ${Math.round(e.p.j.odds*100)}% chance. Pays ${fM(pay.first)} first, ${fM(pay.second)} second.${dear?` ${dearerText(dear,esc(compareName(m)))}`:''}`,go:"setTab('rivals')",goText:'Open Rivals'}); }
    else { const first=e.chain.find(c=>researchNodeState(c)==='available'), ok=first&&sciGateMet(first)&&!state.activeResearch, cost=ok?rdCostOf(first):0, can=state.money+1e-6>=cost+base.buy;
      put({id:'race',name:'Go for a first',pick,now:cost,at:can?run.at:null,why:can?'':'You can’t pay for this and the job.',steps:cost?[{day:0,amount:-cost,rate:0,label:`researching ${first.name}`}]:[],
        gets:`${cost?`The first step is ${first.name}. `:''}${raceVerdict(x,e)[0]} ${e.soonest!==null&&!e.undated?`Not before ${monthText(e.soonest)}; ${them} about ${monthText(x.day)}. `:''}It pays ${fM(pay.first)} first, ${fM(pay.second)} second.`,go:"setTab('rivals')",goText:'Open Rivals'}); } }
  return {m,base,rows,run};
}
/* A choice hurts the job if it is late, cannot be paid for, or empties the cash before the year is out. */
function capitalHurt(o,keep){ return o.blocked?'it can’t start yet':o.at===null?'no cash left for the job':compareHurt(o.late)&&!compareHurt(keep.late)?`the job arrives ${o.late.late} day${o.late.late===1?'':'s'} late`:o.f&&o.f.low.cash<0&&!(keep.f&&keep.f.low.cash<0)?'cash runs out':''; }
function capitalVerdict(c){
  const job=`<b>${esc(compareName(c.m))}</b>`, keep=c.rows[0], bad=c.rows.slice(1).map(o=>[o,capitalHurt(o,keep)]).filter(([,t])=>t), good=c.rows.slice(1).filter(o=>!capitalHurt(o,keep)), list=a=>a.length<2?a.join(''):`${a.slice(0,-1).join(', ')} and ${a[a.length-1]}`, low=o=>o.name.toLowerCase();
  if(state.money+1e-6<c.base.buy+(c.base.order?0:c.base.bill)) return [`You can’t pay for ${job} today. Growth has to wait, or the job does.`,'--bad'];
  if(keep.f&&keep.f.low.cash<0) return [`Even without growing, cash runs out about ${shortDate(keep.f.broke===null?keep.f.low.day:keep.f.broke)} unless flights pay. ${job} comes first.`,'--bad'];
  if(!bad.length) return [`You can do ${job} and any one of these.`,'--ok'];
  const why=list(bad.map(([o,t])=>`${low(o)} (${t})`));
  return [good.length?`${job} fits with these: ${list(good.map(low))}. Not with these: ${why}.`:`${job} doesn’t fit with any of these: ${why}.`,'--warn'];
}
function capitalHTML(){
  if(!state.flights) return ''; const list=capitalJobs(), job=capitalJob(list); if(!job) return '';
  const c=capitalOptions(job), pick=`<label class="cmp-pick"><span class="dim">Measured against</span><select id="cap_job" onchange="setCapital('job',this.value)">${list.map(x=>`<option value="${esc(x.id)}"${x.id===job.id?' selected':''}>${esc(x.name)}</option>`).join('')}</select></label>${c.base&&c.base.resize?`<p class="muted cap-resize">Uses your bench rocket, resized: ${esc(c.base.resize)}.</p>`:''}`;
  const head=pageHeadHTML('Work or growth','Five uses for the same cash, and what each does to a job you could take. Looking costs nothing.','--dom-economy');
  if(!c.rows.length) return `${head}<div class="card cmp-card">${pick}<p class="muted cmp-note">Your bench rocket can’t do this job, so there is nothing to measure against. Choose another job, or change the rocket in Engineering.</p></div>`;
  const [verdict,col]=capitalVerdict(c), td=(v,cc)=>`<td${cc?` style="color:var(${cc})"`:''}>${v}</td>`;
  const rows=c.rows.map(o=>{ const hurt=o.late&&compareHurt(o.late), low=o.f?o.f.low:null;
    return `<tr class="cap-row"><th scope="row"><b>${o.name}</b>${o.pick?`<span class="cmp-pick">${o.pick}</span>`:''}</th>${td(o.now?fM(o.now):'—')}${td(Math.abs(o.monthly)>=0.005?signedM(-o.monthly):'—')}${o.at===null?td(o.why||'—','--bad'):td(`${dayToDate(o.at)}${o.late&&o.late.late?`<br>${o.late.late} days late`:''}`,hurt?'--bad':'')}${low?td(`${low.cash<0?`runs out ${shortDate(o.f.broke===null?low.day:o.f.broke)}`:fM(low.cash)}`,low.cash<0?'--bad':''):td('—')}${td(o.payback||'—')}</tr>
      <tr class="cap-note"><td colspan="6">${o.at!==null&&o.why?`${o.why} `:''}${o.gets}${o.go?` <button class="link-btn" type="button" onclick="${o.go}">${o.goText}</button>`:''}</td></tr>`; }).join('');
  return `${head}<div class="card cmp-card cap-card">${pick}<p class="cmp-verdict" style="border-color:var(${col})" role="status">${verdict}</p>
    <table class="cmp-table cap-table"><thead><tr><th scope="col">Use of the cash</th><th scope="col">Cost</th><th scope="col">Each month</th><th scope="col">Job arrives</th><th scope="col">Lowest cash in a year</th><th scope="col">Pays for itself</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="muted cmp-note">Every row orders the job today, then spends. Lowest cash counts no flight payments, because they depend on success. “Pays for itself” assumes flights like this one, back to back, at today’s prices.</p></div>`;
}
