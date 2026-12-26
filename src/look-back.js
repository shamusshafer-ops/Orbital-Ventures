/* ---------- OV-C7.4: looking back ----------
   A look back is one plain record of a whole career: what it earned, flew, lost and did first, who did it, and what is left.
   It holds only words and numbers, so a kept one never changes and can be drawn, or written to a page, without its campaign.
   One is offered when an ambition is met and when the company has stood on its own as a business; it can be opened at any time.
   Nothing ends unless the player steps down, and then the campaign itself is kept and can be taken up again.
   state.look is {met:{aim id: day}, due:[what to show], kept:[records]}. Reading never changes cash, dates or odds. */
const LOOK_KEEP=24, STAND_YEARS=5, STAND_DELIVERIES=20, STAND_ON_TIME=.75, LOOK_ROWS=8;
function lookState(){ return state.look||(state.look={met:{},due:[],kept:[]}); }

/* --- the business, a year at a time --- */
/* own: what was left from flying, contracts and running the company, before government funding, new investment and loans. */
function businessYears(){
  const L=state.ledger, by=new Map(), at=y=>by.get(y)||by.set(y,{y,own:0,grant:0,invest:0,loan:0,months:0}).get(y); if(!L) return [];
  const add=(r,g,n)=>{ if(g==='finance') r.loan+=n; else if(g==='growth') r.invest+=n; else r.own+=n; };
  for(const o of L.years||[]){ const r=at(o.y); for(const g in o.groups) add(r,g,o.groups[g]); r.grant+=o.grant||0; r.own-=o.grant||0; r.months+=o.months||0; }
  for(const m of [...(L.months||[]),L.cur].filter(Boolean)){ const r=at(1942+Math.floor(m.m/12)); for(const k in m.flows){ if(k==='grant') r.grant+=m.flows[k]; else add(r,(CASH_KINDS[k]||CASH_KINDS.other)[0],m.flows[k]); } if(m!==L.cur) r.months+=(m.to||m.m)-m.m+1; }
  return [...by.values()].sort((a,b)=>a.y-b.y).map(r=>({y:r.y,own:round2(r.own),grant:round2(r.grant),invest:round2(r.invest),loan:round2(r.loan),whole:r.y<state.year}));
}
function customerDeliveries(){
  const out=[]; for(const id in state.clients||{}) for(const t of state.clients[id].terms) for(const p of t.promises) if(p.status!=='released'&&p.status!=='open') out.push({id,how:p.status,y:yearOf(p.settled==null?p.due:p.settled)}); return out;
}
/* A company that stands on its own: five whole years in a row paid for by its own work, with its customers served on time. */
function standing(){
  const yrs=businessYears().filter(r=>r.whole), all=customerDeliveries(), site=Object.values(state.siteClients||{}).reduce((n,c)=>n+(c.done||0),0); let run=0;
  for(let i=yrs.length-1;i>=0&&yrs[i].own>=0&&yrs[i].loan<=0&&(i===yrs.length-1||yrs[i+1].y===yrs[i].y+1);i--) run++;
  const late=all.filter(d=>d.y>=state.year-STAND_YEARS), onTime=late.filter(d=>d.how==='on-time').length, served=all.filter(d=>d.how==='on-time').length+site, rate=late.length?onTime/late.length:site?1:0;
  return {run,served,rate,met:run>=STAND_YEARS&&served>=STAND_DELIVERIES&&rate>=STAND_ON_TIME};
}
/* Out of 110: 35 for years that paid their way, 45 for keeping promises (each one broken cancels one kept), 30 for how much business there is. */
function businessScore(){
  const yrs=businessYears().filter(r=>r.whole), paid=yrs.filter(r=>r.own>=0).length, all=customerDeliveries(), onTime=all.filter(d=>d.how==='on-time').length, broken=all.filter(d=>d.how==='missed').length, terms=Object.values(state.clients||{}).flatMap(c=>c.terms).filter(t=>t.outcome==='completed').length;
  const site=Object.values(state.siteClients||{}).filter(c=>c.done>0), sites=FACILITY_DEFS.filter(d=>facilityBuilt(d.id)&&!facilityMothballed(d.id)).length, customers=new Set(all.filter(d=>d.how!=='missed').map(d=>clientName(d.id))).size+site.length, extra=site.reduce((n,c)=>n+c.done,0), n=all.length+extra;
  const score=Math.max(0,Math.round((yrs.length?35*paid/yrs.length*Math.min(1,yrs.length/10):0)+(n?45*Math.max(0,onTime+extra-broken)/n*Math.min(1,n/STAND_DELIVERIES):0)+Math.min(30,3*customers+2*terms+4*sites+2*Object.keys(state.leases||{}).length)-10*(state.bailouts||0)-20*(state.reorganizationAttempts||0)));
  return {score,grade:score>=95?'S':score>=80?'A':score>=65?'B':score>=45?'C':'D',paid,years:yrs.length,onTime:onTime+extra,deliveries:n,customers};
}

/* --- aims --- */
function aimDay(a){ const kept=lookState().met[a.id], m=a.capstone&&(state.firstDates||{})[a.capstone]; return m!==undefined&&m!==null&&a.capstone?absDayOf(1942+Math.floor(m/12),m%12,0):kept===undefined?null:kept; }
/* An aim that was already met when it was chosen is not news. */
function aimChosen(a){ if(ambitionDone(a)&&lookState().met[a.id]===undefined) lookState().met[a.id]=absDay(); }
function lookDue(k,id){ lookState().due.push({k,id}); }
/* The last thing in a month, after the books are closed. */
function lookMonth(){
  checkAmbition(); const s=lookState();
  if(state.month===0&&s.met.standing===undefined&&standing().met){ s.met.standing=absDay(); recordEvent('review','ok',`${state.company} stands on its own: ${STAND_YEARS} years paid for by its own work.`,[]); log('ok',`✦ ${STAND_YEARS} years in a row paid for by your own work, with your customers served on time.`); timeInterrupt('The company stands on its own'); lookDue('standing'); }
  if(s.due.length) resumeCampaignNotice();
}

/* --- writing one --- */
function firstsView(){
  const mine=[], theirs=[], goal=(r,g)=>(state.rivalFired||{})[r.id+'|'+g.name];
  for(const [id,abs] of Object.entries(state.firstDates||{})){
    const m=MISSIONS.find(x=>x.id===id); if(!m||(m.rep||0)<15) continue; const race=RIVALS.flatMap(r=>(r.firsts||[]).filter(g=>g.missionId===id).map(g=>({r,g,done:!!goal(r,g)}))), done=race.filter(x=>x.done).sort((a,b)=>rivalClaimAbs(a.r,a.g)-rivalClaimAbs(b.r,b.g))[0], lost=!!(state.scooped||{})[id]&&done;
    mine.push({id,name:m.name,y:1942+Math.floor(abs/12),abs,rep:m.rep,won:race.length?!lost:null,rival:done?done.r.name:race.length?race[0].r.name:'',ry:done?rivalClaimYear(done.r,done.g):null});
  }
  for(const r of RIVALS) for(const g of r.firsts||[]) if(goal(r,g)&&!(g.missionId&&state.completed[g.missionId])) theirs.push({name:g.name,rival:r.name,y:rivalClaimYear(r,g)});
  return {mine:mine.sort((a,b)=>a.abs-b.abs),theirs:theirs.sort((a,b)=>a.y-b.y)};
}
const raceText=f=>f.won===null?'':f.won?f.ry?`Before ${f.rival}, who followed in ${f.ry}.`:`${f.rival} never got there.`:`${f.rival} had done it in ${f.ry}.`;
function lookFleet(){
  const types=[...vehicleFamilies(),...retiredFamilies(),null].map(fleetView).filter(v=>v.flights||v.hulls.length), row=v=>{ const d=v.log.map(f=>yearOf(f.up)); return {id:v.fam?v.fam.id:null,name:v.fam?v.fam.name:'One-off rockets',role:v.role,from:d.length?Math.min(...d):null,to:d.length?Math.max(...d):null,built:v.hulls.length,flights:v.flights,wins:v.wins,losses:v.losses,paid:v.paid,cost:round2(v.flown+v.bills+v.develop),net:v.net}; };
  return types.map(row).sort((a,b)=>b.flights-a.flights||b.net-a.net);
}
function lookPeople(){
  const ev=state.annals||[], years=id=>{ const e=ev.filter(x=>x.type==='person'&&(x.about||[]).some(a=>a[0]==='person'&&a[1]===id)), a=e.find(x=>x.joined), b=e.filter(x=>!x.joined).pop(); return a?`${a.y} to ${isHired(id)?'today':b?b.y:state.year}`:''; };
  return yearPeople(ev,LOOK_ROWS).map(p=>({...p,years:years(p.id)}));
}
function lookFailures(){
  const done=flightLog().filter(f=>f.kind), bad=done.filter(f=>f.kind!=='success'), lost=bad.filter(f=>FLIGHT_LOST.test(f.kind)), parts={}; for(const f of bad) if(f.sub) (parts[f.sub]=parts[f.sub]||[]).push(f);
  const rows=Object.keys(parts).sort((a,b)=>parts[b].length-parts[a].length).slice(0,5).map(k=>({part:partWord(k),n:parts[k].length,known:lessonText(lessonOf(parts[k][parts[k].length-1]),k)}));
  const crews=(state.annals||[]).filter(isCrewLoss).map(e=>({id:e.key,when:e.when,text:e.msg,note:e.note||''})), again=done.filter(f=>f.back&&f.back.held!==null&&f.back.held!==undefined);
  return {bad:bad.length,lost:lost.length,rows,crews,again:again.length,held:again.filter(f=>f.back.held===true).length};
}
function lookSites(){
  return FACILITY_DEFS.filter(d=>facilityState(d.id)&&(facilityBuilt(d.id)||facilityState(d.id).since)).map(d=>{ const fs=facilityState(d.id), on=facilityBuilt(d.id); return {id:d.id,name:d.name,since:fs.since||null,modules:on?facilityModuleList(fs).length:0,now:!on?'Lost':facilityMothballed(d.id)?'Mothballed':fs.empty?'Nobody aboard':'Open'}; });
}
function lookCustomers(){
  const by=new Map(); for(const d of customerDeliveries()){ const n=clientName(d.id), c=by.get(n)||by.set(n,{name:n,'on-time':0,late:0,missed:0}).get(n); c[d.how]++; }
  for(const k in state.siteClients||{}){ const c=state.siteClients[k]; if(c.done) by.set('site:'+k,{name:archetypeClient(k),'on-time':c.done,late:0,missed:0}); } return [...by.values()].sort((a,b)=>b['on-time']-a['on-time']);
}
/* What the campaign still holds. An offer, never a list of duties. */
function lookLeft(){
  const out=[], open=nextObjective(), worlds=BODIES.filter(b=>b.id!=='earth'&&(b.missions||[]).length), unseen=worlds.filter(b=>!b.missions.some(id=>state.completed[id])), site=FACILITY_DEFS.filter(d=>!facilityBuilt(d.id)), able=site.find(d=>canFound(d.id).ok), st=standing(), ideas=RESEARCH.filter(r=>!state.research[r.id]).length;
  const ready=PROGRAMS.flatMap(p=>p.missions).filter(id=>!state.completed[id]).map(id=>MISSIONS.find(m=>m.id===id)).filter(m=>m&&state.rep>=m.minRep&&missionTechMet(m));
  if(ready.length) out.push({k:'fly',id:ready[0].id,name:`${nameList(ready.slice(0,3).map(m=>m.name))} could be flown today`,text:ready.length>3?`So could ${ready.length-3} more.`:'You have the reputation and the research.'});
  else if(open) out.push({k:'fly',id:'',name:`${open.mission.name} is the next objective`,text:`It belongs to the ${open.program.name}.`});
  if(unseen.length) out.push({k:'map',id:'',name:`${unseen.length} of ${worlds.length} worlds have not been visited`,text:`${nameList(unseen.slice(0,6).map(b=>b.name))}${unseen.length>6?' among them':''}.`});
  if(site.length) out.push({k:'site',id:able?able.id:'',name:able?`${able.name} could be founded today`:`${plural(site.length,'site')} could still be founded`,text:able?`It would cost ${fM(foundTotal(able.id))}.`:`${nameList(site.map(d=>d.name))}.`});
  if(lookState().met.standing===undefined) out.push({k:'work',id:'',name:'A company that stands on its own',text:`${STAND_YEARS} years in a row paid for by its own work, ${STAND_DELIVERIES} customer deliveries on time, and three in four of the latest ones on time. So far: ${plural(Math.min(st.run,STAND_YEARS),'year')} and ${plural(st.served,'delivery').replace('deliverys','deliveries')}${st.served?`, ${Math.round(st.rate*100)}% of the latest on time`:''}.`});
  if(ideas) out.push({k:'research',id:'',name:`${ideas} of ${RESEARCH.length} research projects have not been done`,text:''}); return out;
}
function lookLead(v){
  const out=[], p0=absDayToParts(v.since), p1=absDayToParts(v.day), n=Math.max(0,p1.y-p0.y-(p1.m<p0.m||p1.m===p0.m&&p1.d<p0.d?1:0)), top=v.firsts.mine.slice().sort((a,b)=>b.rep-a.rep||a.abs-b.abs)[0], b=v.business, crews=flightLog().filter(f=>f.crew&&f.kind).length;
  out.push(v.flights?`In ${n<1?'its first year':plural(n,'year')}, ${v.company} flew ${v.flights===1?`once, and the flight ${v.wins?'worked':'failed'}`:`${v.flights} times, and ${v.wins===v.flights?'every flight':`${v.wins||'none'} of those flights`} worked`}.`:`${v.company} has not flown yet.`);
  if(top) out.push(`Its greatest achievement was ${top.name}, in ${top.y}${top.won&&top.ry?`, before ${top.rival}, who followed in ${top.ry}.`:`.${raceText(top)?` ${raceText(top)}`:''}`}`);
  if(b.deliveries) out.push(`The company made ${b.onTime} of ${b.deliveries} customer deliveries on time${b.years?`, and its work paid the bills in ${b.paid} of ${b.years} whole years`:''}.`); else if(b.years) out.push(`The company’s own work paid the bills in ${b.paid} of ${b.years} whole years.`);
  if(crews||v.crewLost) out.push(`${plural(crews,'crew')} flew${v.crewLost?`, and ${headcount(v.crewLost)} did not come home`:crews?', and everyone came home':''}.`);
  if(v.loans||v.reorganized) out.push(`It needed ${[v.loans?plural(v.loans,'rescue loan'):'',v.reorganized?`${v.reorganized===1?'one reorganization':`${v.reorganized} reorganizations`}`:''].filter(Boolean).join(' and ')} to get here.`);
  return out;
}
/* `why` is {k:'now'|'aim'|'standing'|'era'|'end', id}. */
function lookBack(why){
  const c=state.career||{}, L=legacyScore(), done=flightLog().filter(f=>f.kind), by={}; for(const f of done){ const y=yearOf(f.down), r=by[y]=by[y]||{won:0,fell:0}; if(f.kind==='success') r.won++; else r.fell++; }
  const money=businessYears(), from=yearOf(c.since||0), have=new Map(money.map(r=>[r.y,r])), years=[]; for(let y=from;y<=state.year;y++) years.push({y,own:null,grant:0,invest:0,loan:0,...(have.get(y)||{}),won:0,fell:0,...(by[y]||{})});
  const v={v:1,why:why||{k:'now'},company:state.company,since:c.since||0,day:absDay(),year:state.year,flights:state.flights||0,wins:state.successes||0,unlogged:Math.max(0,(state.flights||0)-flightLog().length),crewLost:state.crewLost||0,loans:state.bailouts||0,reorganized:state.reorganizationAttempts||0,cash:round2(state.money),note:c.note||'',
    explorer:{grade:L.grade,score:L.score,firsts:L.firsts,worlds:L.worlds,scooped:L.scooped},business:businessScore(),years,
    aims:AMBITIONS.map(a=>({id:a.id,name:a.name,met:!!ambitionDone(a),y:ambitionDone(a)&&aimDay(a)!==null?yearOf(aimDay(a)):null,chosen:a.id===state.ambition})),
    fleet:lookFleet(),people:lookPeople(),lost:memorialRoll().map(f=>({name:f.name,when:f.when,mission:f.mission,story:f.story||''})),failures:lookFailures(),firsts:firstsView(),
    records:careerRecords(absDay()).map(r=>({label:r.label,text:r.text,when:r.when||''})),sites:lookSites(),customers:lookCustomers(),left:lookLeft()};
  v.id=`${c.id||'career'}@${v.day}-${v.why.k}${v.why.id?`-${v.why.id}`:''}`; v.lead=lookLead(v); return JSON.parse(JSON.stringify(v));
}
function keepLook(why){
  const v=lookBack(why), s=lookState(); s.kept=[v,...s.kept.filter(x=>x.id!==v.id)]; while(s.kept.length>LOOK_KEEP){ const i=s.kept.map(x=>x.why.k).lastIndexOf('now'); s.kept.splice(i<0?s.kept.length-1:i,1); } return v;
}
function lookTitle(v){
  const a=v.why.k==='aim'&&AMBITIONS.find(x=>x.id===v.why.id); return a?a.name:{standing:'It stands on its own',era:'An era closes',end:'The last page',now:'So far'}[v.why.k]||'So far';
}

/* --- drawing one --- */
/* Used in the game and on a saved page, so it cannot lean on either's styles. Blue and red were checked for color blindness on both. */
const LOOK_CSS=`.lb{--lb-ink:var(--ink);--lb-soft:var(--muted);--lb-line:var(--line);--lb-good:#338ced;--lb-bad:#eb6263;color:var(--lb-ink);line-height:1.5}
.lb h2{margin:0;font-size:26px;line-height:1.2}.lb h3{margin:26px 0 6px;font-size:17px}.lb p{margin:4px 0;max-width:68ch;color:inherit}.page-actions+style+.lb{border-top:1px solid var(--lb-line);margin-top:18px;padding-top:18px}.lb .soft,.lb p.soft{font-weight:400;color:var(--lb-soft)}
.lb-lead{font-size:16px;margin:10px 0 0}.lb-grades{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 28px;margin:16px 0 0}.lb-grade{display:flex;gap:14px;align-items:center;border-top:1px solid var(--lb-line);padding:10px 0}.lb-grade>b{font-size:40px;line-height:1;min-width:34px}
.lb-row{display:flex;justify-content:space-between;gap:16px;border-top:1px solid var(--lb-line);padding:6px 0}.lb-row>span:last-child{text-align:right;flex:0 1 auto}.lb-row>span:first-child{flex:1 1 60%}
.lb-scroll{overflow-x:auto}.lb table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}.lb th,.lb td{border-top:1px solid var(--lb-line);padding:6px 0 6px 14px;text-align:right;vertical-align:top}.lb thead th{color:var(--lb-soft);font-weight:600;border-top:0}.lb th:first-child{text-align:left;padding-left:0}.lb tbody th{font-weight:600}
.lb-chart{position:relative;margin:4px 0 26px;padding:0 0 0 58px}.lb-bars{position:relative;display:flex;gap:2px;height:120px}.lb-col{position:relative;flex:1 1 0;min-width:3px;outline-offset:1px}.lb-col i{position:absolute;left:0;right:0;margin:auto;max-width:24px;min-height:1px}.lb-col i.up{background:var(--lb-good);border-radius:4px 4px 0 0}.lb-col i.down{background:var(--lb-bad);border-radius:0 0 4px 4px}
.lb-zero{position:absolute;left:58px;right:0;border-top:1px solid var(--lb-soft)}.lb-chart>em{position:absolute;left:0;width:50px;text-align:right;font-style:normal;font-size:12px;color:var(--lb-soft);transform:translateY(-50%);font-variant-numeric:tabular-nums}.lb-col>s{position:absolute;top:124px;left:50%;transform:translateX(-50%);text-decoration:none;font-size:12px;color:var(--lb-soft)}
.lb-col:hover::before,.lb-col:focus::before{content:attr(data-tip);position:absolute;z-index:2;top:0;left:50%;transform:translateX(-50%);background:#101418;color:#f2f4f5;padding:4px 8px;border-radius:4px;font-size:12px;white-space:nowrap;pointer-events:none}.lb-col.far:hover::before,.lb-col.far:focus::before{left:auto;right:0;transform:none}.lb-col.near:hover::before,.lb-col.near:focus::before{left:0;transform:none}.lb-col:hover i,.lb-col:focus i{filter:brightness(1.2)}
.lb-key{display:inline-block;width:10px;height:10px;border-radius:2px;margin:0 5px 0 0}.lb-key.up{background:var(--lb-good)}.lb-key.down{background:var(--lb-bad);margin-left:12px}.lb details{margin:0 0 8px}.lb summary{cursor:pointer}
@media(max-width:560px){.lb-row{display:block}.lb-row>span{display:block}.lb-row>span:last-child{text-align:left}.lb-col:nth-child(even)>s{display:none}}`;
/* One column a year, above the line or below it. */
function lookChartHTML(years,up,down,label,tip){
  const hi=Math.max(0,...years.map(up)), lo=Math.max(0,...years.map(down)), all=hi+lo; if(!all) return ''; const zero=hi/all*100, n=years.length, step=n>90?20:n>40?10:n>16?5:n>8?2:1;
  return `<div class="lb-scroll"><div class="lb-chart" style="min-width:${Math.min(900,58+n*7)}px">${hi?`<em style="top:0">${label(hi)}</em>`:''}${lo?`<em style="top:120px">${label(-lo)}</em>`:''}<div class="lb-zero" style="top:${(zero*1.2).toFixed(1)}px"></div><div class="lb-bars">${years.map((r,i)=>{ const u=up(r), d=down(r), t=esc(tip(r)); return `<div class="lb-col${i<n*.15?' near':i>n*.8?' far':''}" tabindex="0" role="img" aria-label="${t}" data-tip="${t}">${u?`<i class="up" style="bottom:${(100-zero).toFixed(2)}%;height:${(u/all*100).toFixed(2)}%"></i>`:''}${d?`<i class="down" style="top:${zero.toFixed(2)}%;height:${(d/all*100).toFixed(2)}%"></i>`:''}${r.y%step===0?`<s>${r.y}</s>`:''}</div>`; }).join('')}</div></div></div>`;
}
const lookM=n=>{ const a=Math.abs(n), s=n<0?'−':''; return a>=1000?`${s}$${(a/1000).toFixed(2)}B`:a>=100?`${s}$${Math.round(a)}M`:`${s}${fM(a)}`; }, lookSM=n=>`${n>0?'+':''}${lookM(n)}`;
const lookRow=(a,b)=>`<div class="lb-row"><span>${a}</span><span>${b||''}</span></div>`;
const lookTable=(heads,rows)=>`<div class="lb-scroll"><table><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>i?`<td>${c}</td>`:`<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const LOOK_GO={fly:id=>id?[`Open it`,`flyTo('${id}')`]:['See the programs','openPrograms()'],map:()=>['Open the map',"setTab('map')"],site:id=>['See Sites',id?`goOutpost('${id}')`:"setTab('sites')"],work:()=>['See Commercial',"setTab('commercial')"],research:()=>['See Research',"setTab('rnd')"]};
/* `live`: this is the running campaign today, so names can be followed. */
function lookBackHTML(v,live){
  const E=esc, link=(kind,id,text)=>live&&id&&recordCount(kind,id)?`<button class="link-btn" type="button" onclick="traceRecord('${E(kind)}','${E(id)}')">${E(text)}</button>`:E(text), s=(n,w)=>`${n} ${w}${n===1?'':'s'}`, b=v.business, x=v.explorer, met=v.aims.filter(a=>a.met), fl=v.fleet, top=fl.slice(0,LOOK_ROWS), net=round2(fl.reduce((a,r)=>a+r.net,0)), best=fl.slice().sort((p,q)=>q.net-p.net)[0], worst=fl.slice().sort((p,q)=>p.net-q.net)[0], F=v.failures, own=v.years.filter(r=>r.own!==null);
  const grade=(name,g,text)=>`<div class="lb-grade"><b>${E(g)}</b><div>${name}<div class="soft">${text}</div></div></div>`;
  return `<style>${LOOK_CSS}</style><article class="lb">
    <h2>${E(v.company)}, ${yearOf(v.since)} to ${v.year}</h2><p class="soft">${E(lookTitle(v))} · ${dayToDate(v.day)}</p>
    <p class="lb-lead">${v.lead.map(E).join(' ')}</p>${v.note?`<p class="soft">The plan, in its own words: “${E(v.note)}”</p>`:''}
    <div class="lb-grades">${grade('As an explorer',x.grade,`${s(x.firsts,'first')}, ${s(x.worlds,'world')} reached${x.scooped?`, ${x.scooped} lost to rivals`:''}`)}${grade('As a business',b.grade,b.years||b.deliveries?`${b.paid} of ${s(b.years,'year')} paid their way${b.deliveries?`, ${b.onTime} of ${b.deliveries} deliveries on time`:', no customer deliveries yet'}`:'Too early to say')}</div>
    <p class="soft">Two different measures, from S down to D. A company can be good at either.</p>
    ${own.length?`<h3>The money</h3><p class="soft"><i class="lb-key up"></i>What work left after the bills<i class="lb-key down"></i>What it fell short. Government funding, new investment and loans are not counted.</p>${lookChartHTML(v.years,r=>Math.max(0,r.own||0),r=>Math.max(0,-(r.own||0)),n=>lookM(Math.abs(n)>=1?Math.round(n):n).replace(/\.0+(?=[MB])/,''),r=>r.own===null?`${r.y}: no books kept`:`${r.y}: ${lookSM(r.own)}`)}`:''}
    ${v.flights?`<h3>The flights</h3><p class="soft"><i class="lb-key up"></i>Worked<i class="lb-key down"></i>Fell short or failed</p>${lookChartHTML(v.years,r=>r.won,r=>r.fell,n=>Math.abs(n),r=>`${r.y}: ${r.won} worked, ${r.fell} did not`)}
    <details><summary>Figures by year</summary>${lookTable(['Year','Worked','Did not','Own work','Government','Investment','Loans'],v.years.map(r=>[r.y,r.won,r.fell,...(r.own===null?['—','—','—','—']:[lookSM(r.own),lookM(r.grant),lookM(r.invest),lookM(r.loan)])]))}</details>`:''}
    ${top.length?`<h3>The rockets</h3><p>${net<0?`Flying cost ${lookM(-net)} more than it earned.`:`Flying earned ${lookM(net)} after what the rockets cost.`}${fl.length>1&&best.net>0?` ${E(best.name)} earned the most.`:''}${fl.length>1&&worst.net<0&&worst!==best?` ${E(worst.name)} cost the most.`:''} Prizes and bonuses are not included.</p>
    ${lookTable(['Rocket','Years','Built','Flights','Worked','Paid','Cost','Result'],top.map(r=>[`${r.id&&live?link('product',r.id,r.name):E(r.name)}${r.role?`<div class="soft">Mostly ${E(r.role)}</div>`:''}`,r.from===null?'—':r.from===r.to?r.from:`${r.from}–${r.to}`,r.built,r.flights,r.wins,lookM(r.paid),lookM(r.cost),lookSM(r.net)]))}${fl.length>top.length?`<p class="soft">${s(fl.length-top.length,'more type')} flew less.</p>`:''}`:''}
    ${v.firsts.mine.length||v.firsts.theirs.length?`<h3>The firsts</h3>${v.firsts.mine.map(f=>lookRow(`<b>${link('job',f.id,f.name)}</b>${raceText(f)?`<div class="soft">${E(raceText(f))}</div>`:''}`,f.y)).join('')}${v.firsts.theirs.length?`<details><summary>${s(v.firsts.theirs.length,'thing')} rivals did that this company has not</summary>${v.firsts.theirs.map(f=>lookRow(`${E(f.name)}<div class="soft">${E(f.rival)}</div>`,f.y)).join('')}</details>`:''}`:''}
    ${v.people.length||v.lost.length?`<h3>The people</h3>${v.people.map(p=>lookRow(`<b>${link('person',p.id,p.name)}</b> ${E(p.why)}`,E(p.years))).join('')}${v.lost.length?`<p style="margin-top:12px"><b>In memory of</b></p>${v.lost.map(f=>lookRow(`<b>${E(f.name)}</b><div class="soft">${E(f.mission)}${f.story?`. ${E(f.story)}`:''}</div>`,E(f.when))).join('')}`:''}`:''}
    ${F.bad?`<h3>What went wrong</h3><p>${s(F.bad,'flight')} fell short, and ${F.lost} of them ended in a loss.${F.again?` When the company tried again, the part that had failed worked ${F.held} of ${s(F.again,'time')}.`:''}</p>${F.rows.map(r=>lookRow(`<b>${E(r.part[0].toUpperCase()+r.part.slice(1))}</b><div class="soft">${E(r.known)}</div>`,s(r.n,'time'))).join('')}${F.crews.map(e=>lookRow(`<b>${link('flight',e.id,e.text)}</b>${e.note?`<div class="soft">${E(e.note)}</div>`:''}`,E(e.when))).join('')}`:''}
    ${v.customers.length?`<h3>The customers</h3>${v.customers.map(c=>lookRow(`<b>${E(c.name)}</b>`,[c['on-time']?`${c['on-time']} on time`:'',c.late?`${c.late} late`:'',c.missed?`${c.missed} never made`:''].filter(Boolean).join(', '))).join('')}`:''}
    ${v.sites.length?`<h3>The outposts</h3>${v.sites.map(f=>lookRow(`<b>${E(f.name)}</b>${f.since?` <span class="soft">since ${f.since}</span>`:''}`,`${f.modules?`${s(f.modules,'module')}, `:''}${E(f.now.toLowerCase())}`)).join('')}`:''}
    ${v.records.length?`<h3>The records</h3>${v.records.map(r=>lookRow(`${E(r.label)}${r.when?`<div class="soft">${E(r.when)}</div>`:''}`,`<b>${E(r.text)}</b>`)).join('')}`:''}
    <h3>The aims</h3>${met.length?met.map(a=>lookRow(`<b>${E(a.name)}</b>`,a.y?`met in ${a.y}`:'met')).join(''):'<p>None met yet.</p>'}${met.length<v.aims.length?`<p class="soft">Not taken up or not met: ${v.aims.filter(a=>!a.met).map(a=>E(a.name)+(a.chosen?' (the current one)':'')).join(' · ')}.</p>`:''}
    ${v.left.length?`<h3>${v.why.k==='end'?'What was left':'What is left'}</h3><p class="soft">None of this has to be done.</p>${v.left.map(l=>{ const go=live&&LOOK_GO[l.k]&&LOOK_GO[l.k](E(l.id)); return lookRow(`<b>${E(l.name)}</b>${l.text?`<div class="soft">${E(l.text)}</div>`:''}`,go?pageLink(go[0],`if(hideModal()!==false){${go[1]}}`):''); }).join('')}`:''}
    ${v.unlogged?`<p class="soft">${s(v.unlogged,'early flight')} were made before the company kept a log, so the tables leave them out.</p>`:''}</article>`;
}

/* --- as a page of its own --- */
function lookPage(v){
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(v.company)}, ${yearOf(v.since)} to ${v.year}</title><style>:root{color-scheme:light dark;--ink:#191919;--muted:#5f6468;--line:#e2e4e6;--page:#fff}@media(prefers-color-scheme:dark){:root{--ink:#efefef;--muted:#a3a7aa;--line:#33373a;--page:#191919}}body{margin:0;background:var(--page);font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}main{max-width:860px;margin:0 auto;padding:40px 20px 60px}footer{margin-top:36px;color:var(--muted);font-size:13px}@media(prefers-color-scheme:light){.lb{--lb-good:#257de0!important;--lb-bad:#d93a3b!important}}</style></head><body><main>${lookBackHTML(v,false)}<footer>A fictional company from the game Orbital Ventures.</footer></main></body></html>`;
}
function lookFileName(v){ return `${(v.company||'company').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'company'}-${yearOf(v.since)}-${v.year}.html`; }
function saveLookPage(id){
  const v=lookById(id); try{ const url=URL.createObjectURL(new Blob([lookPage(v)],{type:'text/html'})), a=document.createElement('a'); a.href=url; a.download=lookFileName(v); document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(()=>URL.revokeObjectURL(url),1500); announceAction('The look back was saved as a page.'); return true; }
  catch(e){ showModal(`<h2>The page was not saved</h2><p class="muted">${esc(e.message)}</p>${modalClose()}`); return false; }
}

/* --- in Company History --- */
let _lookShown=null, _lookOther=null; /* a kept one by id; one from another company */
function resetLook(){ _lookShown=null; _lookOther=null; }
function lookById(id){ return _lookOther&&_lookOther.id===id?_lookOther:lookState().kept.find(v=>v.id===id)||lookBack(); }
function openLook(id){ _lookShown=id||null; historyTab='look'; if(modalOpen()&&hideModal()===false) return false; if(state.tab==='history'){ render(); return true; } return setTab('history'); }
function keepLookNow(){ const v=keepLook({k:'now'}); announceAction('Kept.'); _lookShown=v.id; render(); return v; }
function dropLook(id){ const s=lookState(); s.kept=s.kept.filter(v=>v.id!==id); _lookShown=null; render(); }
function lookPageHTML(){
  const kept=lookState().kept, v=_lookShown&&kept.find(x=>x.id===_lookShown), now=!v, show=v||lookBack(), pick=(id,label,on)=>`<button class="bench-tab${on?' active':''}" type="button" aria-pressed="${on}" onclick="openLook(${id?`'${esc(id)}'`:''})">${esc(label)}</button>`;
  return `${kept.length?`<div class="bench-tabs" aria-label="Look backs">${pick('','Today',now)}${kept.map(x=>pick(x.id,`${x.year}: ${lookTitle(x)}`,!now&&x.id===v.id)).join('')}</div>`:''}
    <div class="card">${lookBackHTML(show,now)}<div class="page-actions">${now?pageButton('Keep this one','keepLookNow()'):pageButton('Remove this one',`dropLook('${esc(v.id)}')`)}${pageButton('Save as a page',`saveLookPage('${now?'':esc(v.id)}')`)}${pageButton('Past companies','showPastCompanies()')}</div>
    <p class="muted">${now?'A kept look back stays as it is, and is saved with the campaign.':'Kept as it was on that day.'} A saved page opens in any browser, so you can send it to someone.</p></div>`;
}

/* --- when there is something to look back on --- */
function showLookDue(){
  const s=lookState(), d=s.due.shift(); if(!d) return false; const v=keepLook({k:d.k,id:d.id}), a=AMBITIONS.find(x=>x.id===d.id), on=a&&aimDay(a), at=on==null?null:absDayToParts(on), met=at?(at.y-1942)*12+at.m:absMonth(); careerReviewed();
  const say=a?`${a.blurb} You did it in ${dateOfAbs(met)}${v.unlogged?'':`, after ${plural(flightLog().filter(f=>f.kind&&f.down<absDayOf(1942+Math.floor((met+1)/12),(met+1)%12,0)).length,'flight')}`}.`:`For ${STAND_YEARS} years in a row, work has paid the bills without government money or loans. ${plural(standing().served,'delivery').replace('deliverys','deliveries')} reached customers on time.`;
  timeInterrupt(); showModal(`<h2>✦ ${esc(a?a.name:'Your company stands on its own')}</h2><p>${esc(say)}</p><p class="muted">${v.lead.map(esc).join(' ')}</p><p>${a?'Nothing ends here. You can choose another aim, or none.':'Nothing ends here.'}</p>
    <div class="page-actions"><button class="btn launch" type="button" data-first onclick="openLook('${esc(v.id)}')">Look back at the whole career</button>${a?`<button class="btn" type="button" onclick="if(hideModal()!==false)openPrograms()">Choose another aim</button>`:''}<button class="btn ghost" type="button" onclick="hideModal()">Carry on</button></div>`,true); return true;
}

/* --- past companies: the campaign itself, kept whole --- */
/* Writes the record before anything can replace the campaign. A company that never flew is not kept. */
function archiveCampaign(how){
  if(!_gameStarted||!state||!state.company||!state.career||!(state.flights>0)) return Promise.resolve(null);
  try{ countPlay(Date.now()); return putCampaign(state,JSON.stringify({v:SAVE_VERSION,ts:Date.now(),state}),how,lookBack({k:'end'}),ringMeta()); }catch(e){ _idbWarnOnce(e); return Promise.resolve(null); }
}
/* From the start screen the last game is only in storage, and a new one would be saved over it. */
function archiveStored(){
  try{ const raw=localStorage.getItem(SAVE_KEY), p=raw&&JSON.parse(raw), s=p&&(p.state||p); if(!s||!s.company||!s.career||!(s.flights>0)||!saveCompatibility(p).ok) return Promise.resolve(null);
    const mine=state; let look=null, meta={company:s.company,year:s.year,money:s.money,flights:s.flights,difficulty:s.difficulty}; try{ state=JSON.parse(raw).state||JSON.parse(raw); look=lookBack({k:'end'}); }catch(e){ look=null; } finally{ state=mine; }
    return putCampaign(s,raw,'left',look,meta); }catch(e){ return Promise.resolve(null); }
}
function putCampaign(s,payload,how,look,meta){ const rec={id:'career:'+s.career.id,kind:'career',name:`${s.company} · y${s.year}`,ts:Date.now(),how,since:s.career.since,meta,look,payload}; return idbPut(rec).then(()=>rec); }
function pastCompanies(){ return idbGetAll().then(l=>(l||[]).filter(e=>e&&e.kind==='career').sort((a,b)=>(b.ts||0)-(a.ts||0))); }
const HOW_WORDS={retired:'You stepped down',left:'You started another company'};
function showPastCompanies(){
  return pastCompanies().then(list=>{ const running=_gameStarted&&state.career&&'career:'+state.career.id;
    showModal(`<h2>Past companies</h2><p class="muted">Every company you stepped down from, or left for a new one, is kept whole in this browser.</p>${list.length?list.map(e=>{ const m=e.meta||{}, id=esc(e.id); return `<div class="card page-lead"><b>${esc(m.company||'')}</b><p class="muted">${yearOf(e.since||0)} to ${m.year} · ${plural(m.flights||0,'flight')} · ${fM(m.money||0)} · ${HOW_WORDS[e.how]||''}${e.id===running?'. An earlier copy of the company you are running':''}</p>
      <div class="page-actions">${e.look?`<button class="btn" type="button" onclick="showPastLook('${id}')">Look back</button>`:''}<button class="btn" type="button" onclick="takeUpCompany('${id}')">Take it up again</button><button class="btn ghost" type="button" onclick="forgetCompany('${id}')">Delete…</button></div></div>`; }).join(''):'<p>None yet.</p>'}<button class="btn ghost" type="button" style="width:100%" onclick="${_gameStarted?'hideModal()':'showStartup()'}">${_gameStarted?'Close':'← Back'}</button>`,true); return list; });
}
function showPastLook(id){ return idbGet(id).then(e=>{ if(!e||!e.look) return false; _lookOther=e.look; showModal(`${lookBackHTML(e.look,false)}<div class="page-actions"><button class="btn" type="button" onclick="saveLookPage('${esc(e.look.id)}')">Save as a page</button><button class="btn ghost" type="button" data-first onclick="showPastCompanies()">← Past companies</button></div>`,true); return true; }); }
/* The company being run now is put away first, so the two change places. */
function takeUpCompany(id){ return idbGet(id).then(e=>{ if(!e||!e.payload) return false; const same=_gameStarted&&state.career&&'career:'+state.career.id===id; return (same||!_gameStarted?_gameStarted?Promise.resolve():archiveOther(id):archiveCampaign('left')).then(()=>loadSaveFromText(e.payload,`${(e.meta||{}).company} is yours again.`)); }); }
function archiveOther(id){ try{ const p=JSON.parse(localStorage.getItem(SAVE_KEY)||'null'), s=p&&(p.state||p); if(s&&s.career&&'career:'+s.career.id===id) return Promise.resolve(null); }catch(e){} return archiveStored(); }
function forgetCompany(id,sure){ if(sure) return idbDelete(id).then(showPastCompanies); return idbGet(id).then(e=>{ if(e) showModal(`<h2>Delete ${esc((e.meta||{}).company||'this company')}?</h2><p class="muted">Its campaign and its look back are removed from this browser. This can’t be undone.</p><div class="page-actions"><button class="btn danger" type="button" onclick="forgetCompany('${esc(id)}',true)">Delete it</button><button class="btn ghost" type="button" data-first onclick="showPastCompanies()">Keep it</button></div>`); }); }
/* Kept first, then the choice of a new company. Going back leaves this one running. */
function stepDown(){ return archiveCampaign('retired').then(()=>{ startupNew(); }); }
