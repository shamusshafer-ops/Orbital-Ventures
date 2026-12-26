/* ---------- OV-C7.3: closing the operating cycle ----------
   An outpost lives on what is on its way to it. A supply ship is judged by the day it lands, not the day it leaves: stockAt() says what will be in the stores then,
   and a ship carries what is missing on that day. So a far base has several ships under way at once, and lineWants() is the only judge of when the next one goes.
   Return burns use tonnes from the tank of the base they start from (fs.tank), filled by its own plant before anything goes to the depot. localFuelFor() is its only judge.
   A closed outpost (mothballed, or nobody aboard) gives nothing to anyone: ask siteOpen(). Only the cheaper flights last two years more. Opening it again takes as long as the crew needs to get there (fs.restart).
   Spares follow the same rule (sparesRoom).
   On a facility: from (site that feeds it), ration, tank, restart, closed, lineWas, lineBroke. state.held: cargo that waits at a closed outpost, with its pay. */
const LINE_SPARE=3, LINE_FAST=.6, LINE_FAST_PRICE=2.5, LINE_LEAST=1, RATION_EATS=.6, RATION_WORK=.75, FEED_PRICE=.5, FEED_FUEL=.15, FEED_TIER=4, TANK_BASE=10, TANK_PLANT=25, HELD_MONTHS=24, HELD_PART=.5, RESTART_DAYS=20, RESTART_AGE=.01, RESTART_MOST=.25, KNOWN_DAYS=730;
const siteOpen=fid=>facilityBuilt(fid)&&!facilityMothballed(fid)&&!facilityState(fid).empty;
/* What was learned there makes flights cheaper for a while after it is mothballed. Closing is what a company without money does, and must not be what ruins it. */
const siteRemembered=fid=>{ const fs=facilityState(fid); return facilityBuilt(fid)&&!!fs.mothballed&&!fs.empty&&fs.closed!=null&&absDay()-fs.closed<KNOWN_DAYS; };
const lineFar=fid=>logiTransitDays(facilityById(fid).body)>=DEFER_CRUISE_DAYS;
const lineOn=fid=>{ const fs=facilityState(fid); return !!fs&&(!!fs.autoResupply||stationContractActive(fs)||!!(fs.restart&&fs.lineWas)); };
const shipDays=(fid,fast)=>Math.round(logiTransitDays(facilityById(fid).body)*(fast?LINE_FAST:1));
const shipsTo=fid=>(state.activeFlights||[]).filter(f=>f&&f.kind==='logistics'&&f.facId===fid).sort((a,b)=>a.arriveAbs-b.arriveAbs);
/* A ship should land while this many months are left: enough for the longest delay on the way (LOGI_MISHAP_DELAY_MAX). */
const lineReserve=fid=>Math.max(LINE_SPARE,Math.floor(supplyMax(fid)*.25));
/* The stores after `days`: s now, ships [{at: days from now, load}], nobody eating before day `opens`. */
function stockRun(s,days,ships,drain,max,opens){
  let t=0; const eat=to=>{ s=Math.max(0,s-drain*Math.max(0,to-Math.max(t,opens||0))/DAYS_PER_MONTH); t=Math.max(t,to); };
  for(const q of ships) if(q.at<=days){ eat(Math.max(0,q.at)); s=Math.min(max,s+q.load); } eat(days); return s;
}
const shipQueue=fid=>shipsTo(fid).map(f=>({at:f.arriveAbs-absDay(),load:f.monthsShipped||0}));
const siteOpens=fid=>{ const fs=facilityState(fid); return fs.restart?Math.max(0,fs.restart-absDay()):0; };
const stockAt=(fid,days)=>stockRun(facilitySupply(fid),days,shipQueue(fid),facilitySupplyDrain(fid),supplyMax(fid),siteOpens(fid));
/* Months a ship sent today would carry. Near Earth it is there at once. */
const shipLoad=(fid,fast)=>Math.max(0,supplyMax(fid)-(lineFar(fid)?stockAt(fid,shipDays(fid,fast)):facilitySupply(fid)));
const lineWants=fid=>lineFar(fid)?stockAt(fid,shipDays(fid))<=lineReserve(fid):facilitySupply(fid)<=supplyOrderAt(fid);
/* Ships the line will still send in the coming months, for the plan: [{at: days from now, load}]. */
function lineAhead(fid,months){
  const T=shipDays(fid), drain=facilitySupplyDrain(fid), max=supplyMax(fid), least=lineReserve(fid), all=shipQueue(fid), out=[], o=siteOpens(fid); if(!lineOn(fid)||!lineFar(fid)) return out;
  for(let d=0;d+T<=months*DAYS_PER_MONTH;d+=DAYS_PER_MONTH){ const there=stockRun(facilitySupply(fid),d+T,all,drain,max,o); if(there<=least&&max-there>=LINE_LEAST){ const q={at:d+T,load:max-there}; out.push(q); all.push(q); all.sort((a,b)=>a.at-b.at); } } return out;
}
/* The day the stores are empty although every ship that is under way arrives, or null. */
function lineGap(fid){ const q=shipQueue(fid), drain=facilitySupplyDrain(fid), max=supplyMax(fid), o=siteOpens(fid), end=o+Math.max(shipDays(fid),60)+30; for(let d=0;d<=end;d+=10) if(stockRun(facilitySupply(fid),d,q,drain,max,o)<=0) return absDay()+d; return null; }
/* What can still be done about it. */
function lineHelp(fid){ const fast=shipLoad(fid,true)>=LINE_LEAST, eat=!facilityState(fid).ration; return !lineFar(fid)?'':fast&&eat?' A fast ship and short rations help to bridge it.':eat?' Short rations stretch what is left.':fast?' A fast ship shortens the wait.':` If the wait is too long, mothball it: closed, it loses nothing. Hungry for ${FAC_STARVE_ABANDON_MONTHS} months, it loses a module.`; }
/* Something to decide here: '' or what is wrong. */
function lineTrouble(fid){
  if(!siteOpen(fid)) return ''; if(facilityStarved(fid)) return 'is out of supplies'; if(!lineFar(fid)) return '';
  const gap=lineGap(fid), next=shipsTo(fid).find(f=>f.arriveAbs>gap); return gap!=null&&(!lineOn(fid)||gap<absDay()+shipDays(fid))?`runs out of supplies ${dayToDate(gap)}${next?`, and the next ship lands ${dayToDate(next.arriveAbs)}`:''}`:'';
}

/* --- where it comes from --- */
/* Why this outpost of yours cannot feed that one, or ''. */
function feedWhy(from,to){
  const def=facilityById(from); if(!def||from===to||!isSurfaceBase(def)||!isSurfaceBase(facilityById(to))||!facilityBuilt(from)) return 'There is nothing there.'; if(logiTransitDays(def.body)>=logiTransitDays(facilityById(to).body)) return 'It is farther out.';
  return !siteOpen(from)?'It is closed.':facilityStarved(from)?'It is out of supplies itself.':baseTier(from)<FEED_TIER?`It has to be ${BASE_TIERS[FEED_TIER-1].name} first.`:'';
}
const feedTons=(fid,months)=>round2(months*Math.max(1,facilityState(fid).modules||1)*FEED_FUEL);
/* The outpost that would send a ship with this load today, or null for Earth. */
const feedsNow=(fid,months)=>{ const f=(facilityState(fid)||{}).from; return f&&!feedWhy(f,fid)&&tankFree(f)>=feedTons(fid,months)?f:null; };
function setFeed(fid,from){ if(!guardOrdinaryAction('Supply lines')) return; const fs=facilityState(fid); if(!fs||from&&feedWhy(from,fid)) return; if(from) fs.from=from; else delete fs.from; log('note',`${facilityById(fid).name}: supplies now come from ${from?facilityById(from).name:'Earth'}.`); render(); }
function setRation(fid,on){ if(!guardOrdinaryAction('Rations')) return; const fs=facilityState(fid); if(!fs||!!fs.ration===!!on) return; if(on) fs.ration=true; else delete fs.ration; log('note',`${facilityById(fid).name}: ${on?`on short rations. The stores last longer, and a quarter less work gets done`:'full meals again'}.`); render(); }
/* Supplies that travel ahead of a far base, so that it lives until the first ship ordered from there arrives: days after opening, each with a part load. */
function aheadShips(fid){ const T=shipDays(fid)/DAYS_PER_MONTH, step=FAC_SUPPLY_MONTHS-LINE_SPARE, out=[]; if(lineFar(fid)) for(let t=step;t<T+1;t+=step) out.push({at:Math.round(t*DAYS_PER_MONTH),load:step}); return out; }
function aheadCost(fid){ const n=aheadShips(fid).reduce((s,q)=>s+q.load,0); return n?round2(resupplyCostFull(fid,CORE_ALONE)*n/FAC_SUPPLY_MONTHS+spareCost(fid,aheadCrates(fid)*aheadShips(fid).length)):0; }
const foundTotal=fid=>round2(coreCost(fid)+aheadCost(fid));
/* Crates of spares a month that its parts use up, and how many more may be sent: what is on its way to a far base is partly used by the time it lands. */
function spareUse(fid,as){ const fs=as||facilityState(fid), hazard=hazardDecayMult(facilityById(fid).body); return facilityModuleList(fs).reduce((s,id)=>s+modGearOf(stationModuleDef(id)).gear.reduce((t,g)=>t+g.n*g.big/g.months,0),0)*hazard; }
const sparesOnWay=fid=>lineFar(fid)?Math.ceil(spareUse(fid)*shipDays(fid)/DAYS_PER_MONTH):0;
const sparesRoom=fid=>{ const fs=facilityState(fid); return stationFacts(fs,facilityById(fid).body).crates+sparesOnWay(fid)-(fs.spares||0)-sparesComing(fs); };
function sparesMonth(fid){ const fs=facilityState(fid), short=fs.keepSpares>0?fs.keepSpares+sparesOnWay(fid)-(fs.spares||0)-sparesComing(fs):0; if(short>0) buySpares(fid,short,true); }
const CORE_ALONE={modules:1,moduleList:['can_std']};
const aheadCrates=fid=>aheadShips(fid).length?Math.max(1,Math.ceil(spareUse(fid,CORE_ALONE)*(FAC_SUPPLY_MONTHS-LINE_SPARE))):0; // in each of those ships
function sendAhead(fid){ const T=shipDays(fid), def=facilityById(fid); state.activeFlights=state.activeFlights||[]; for(const q of aheadShips(fid)) state.activeFlights.push({id:'flt'+(++_flightSeq),kind:'logistics',deferred:true,facId:fid,monthsShipped:q.load,launchAbs:absDay()+q.at-T,arriveAbs:absDay()+q.at,name:`Resupply — ${def.name}`,crew:0}); facilityState(fid).sparesDue=aheadShips(fid).map(q=>({abs:absDay()+q.at,n:aheadCrates(fid)})); }

/* --- fuel made there --- */
/* Titan's would never be used: nobody flies home from there on its fuel, and nothing lies farther out to feed. */
const tankUsed=def=>isSurfaceBase(def)&&(Object.values(ISRU_FREE_LEG).some(r=>r.site===def.id)||FACILITY_DEFS.some(d=>logiTransitDays(d.body)>logiTransitDays(def.body)));
const tankMax=fid=>{ if(!tankUsed(facilityById(fid))) return 0; const l=facilityModuleList(facilityState(fid)); return TANK_BASE+TANK_PLANT*(modCount(l,'isru_plant')+modCount(l,'depot_mod')); };
/* Set aside for flights that are on their way. */
const tankHeld=fid=>(state.activeFlights||[]).reduce((s,f)=>{ const L=f&&f.ctx&&f.ctx.localFuel; return s+(L&&L.site===fid?L.tons:0); },0);
const tankFree=fid=>siteOpen(fid)?Math.max(0,round2((facilityState(fid).tank||0)-tankHeld(fid))):0;
/* Fuel made in a day goes into the tank first. Returns what is left for the depot. */
function tankFill(fid,t){ if(!tankUsed(facilityById(fid))) return t; const fs=facilityState(fid), n=Math.min(t,Math.max(0,tankMax(fid)-(fs.tank||0))); fs.tank=(fs.tank||0)+n; return t-n; }
/* A burn that can be made with fuel from there: the tonnes missing in its own tanks, and whether they are there. null: it is not such a burn, or it carries enough. `mass`: everything it pushes. */
function localFuelFor(m,leg,mass,prop,isp,dv){
  const R=ISRU_FREE_LEG[m.id]; if(!R||leg.name!==R.leg||!state.research[R.research]) return null; const tons=(mass-prop)*(Math.exp(dv/(isp*G0))-1)-prop; if(tons<=1e-6) return null;
  if(!R.site) return {label:R.label,ok:true}; const have=tankFree(R.site); return {label:R.label,site:R.site,tons:round2(tons),have,ok:have>=tons};
}
const localFuelText=L=>{ const def=facilityById(L.site); return !facilityBuilt(L.site)?`A ${def.name} could make the ${L.tons.toFixed(1)} t this burn is missing.`:!siteOpen(L.site)?`${def.name} is closed, so there is no fuel for this burn.`:`The tank at ${def.name} has ${L.have.toFixed(1)} of the ${L.tons.toFixed(1)} t this burn is missing.`; };
const localFuelUsed=sim=>{ const l=sim&&(sim.legs||[]).find(q=>q.isru&&q.local); return l?{site:l.local.site,tons:l.local.tons}:null; };
function localFuelSpend(ctx){ const L=ctx&&ctx.localFuel, fs=L&&facilityState(L.site); if(fs) fs.tank=Math.max(0,round2((fs.tank||0)-L.tons)); }

/* --- customers' cargo and a closed door --- */
const siteOfJob=m=>{ const a=m&&m.customer&&CONTRACT_ARCHETYPES.find(x=>x.kind===m.customer); return m&&m.site||(a?a.facility||(a.lane==='station'?'leo_station':null):null); };
/* What the customer pays today. Cargo waits for a closed outpost and is paid for when it opens; visitors had to turn round. */
function settleAtSite(m,pay){
  const fid=siteOfJob(m); if(!fid||siteOpen(fid)) return pay; const def=facilityById(fid), there=facilityBuilt(fid), part=round2(pay*HELD_PART);
  if(there&&!(m.crew>0)){ (state.held=state.held||[]).push({id:m.id,site:fid,name:m.name,customer:m.customer||'',pay:round2(pay),until:absMonth()+HELD_MONTHS}); log('bad',`${def.name} is closed. The cargo waits there, and the customer pays ${fM(pay)} when it opens, if that is within two years.`); return 0; }
  log('bad',`${there?`${def.name} is closed, and the visitors had to turn round`:`${def.name} is gone, and nobody could take the delivery`}. The customer pays half, ${fM(part)}.`); return part;
}
function heldTick(){
  for(const h of (state.held||[]).slice()){ const def=facilityById(h.site), open=siteOpen(h.site); if(!open&&facilityBuilt(h.site)&&absMonth()<h.until) continue; state.held=state.held.filter(x=>x!==h);
    const pay=open?h.pay:round2(h.pay*HELD_PART), c=(state.siteClients||{})[h.customer]; state.money=round2(state.money+pay); bookCash(pay,'payout',h.name,h.site); if(c) c.paid=round2(c.paid+pay); log(open?'ok':'bad',open?`${def.name}: the cargo that waited is unloaded. ${h.name} pays ${fM(pay)}.`:`${h.name}: the customer stopped waiting for ${def.name} and pays half, ${fM(pay)}.`); }
}

/* --- closing and opening again --- */
const restartDays=fid=>Math.max(RESTART_DAYS,shipDays(fid));
function siteOpensNow(fid){
  const fs=facilityState(fid), def=facilityById(fid); if(fs.empty) crewAboard(fid,gearList(fid).filter(g=>g.vital&&g.left<=0)); fs.mothballed=false; if(fs.lineWas) fs.autoResupply=true; for(const k of ['restart','closed','lineWas']) delete fs[k]; fs.aboard=0; fs.tired=0;
  recordEvent('site','ok',`${def.name} open again.`,[aboutSite(fid)]); timeInterrupt(`${def.name} is open again`); log('ok',`${def.icon} ${def.name} is open again, with ${facilitySupplyMonths(fid)} months of supplies.`);
}
function supplyDay(){ for(const fid in (state.facilities||{})){ const fs=facilityState(fid); if(fs.restart&&absDay()>=fs.restart) siteOpensNow(fid); } }
/* One month of a supply line. Says once when it cannot be paid. */
function lineMonth(fid,source){
  const fs=facilityState(fid), def=facilityById(fid); if(!lineWants(fid)||shipLoad(fid)<LINE_LEAST) return; const chk=canResupply(fid);
  if(!chk.ok){ if(state.money<resupplyCost(fid)&&!fs.lineBroke){ fs.lineBroke=true; timeInterrupt(`No money for supplies to ${def.name}`); log('bad',`${def.name}: no money for the next supply ship, ${fM(resupplyCost(fid))}.`); } return; }
  if(!source) log('note',`${def.icon} ${def.name}: auto-resupply triggered — supply at ${facilitySupplyMonths(fid)} mo of provisions.`); resupplyFacility(fid,source); delete fs.lineBroke;
}
function supplyMonth(){ for(const fid in (state.facilities||{})){ const fs=facilityState(fid); if(fs.tank) fs.tank=round2(fs.tank); if(facilityBuilt(fid)&&fs.restart){ if(fs.lineWas) lineMonth(fid); if(lineFar(fid)){ gearKeep(fid); sparesMonth(fid); } } } heldTick(); }

/* --- pages --- */
const lineMonthly=fid=>round2(resupplyCostFull(fid)/FAC_SUPPLY_MONTHS*facilitySupplyDrain(fid)*(feedsNow(fid,1)?FEED_PRICE:1));
/* What an outpost earns and costs in a month, everything counted. */
function siteBalance(fid){ const def=facilityById(fid), fs=facilityState(fid), open=siteOpen(fid), made=open?facilityProduction(def,fs).income*facilitySupplyFactor(fid)*crisisFacilityMult():0, rent=leasesAt(fid).reduce((s,id)=>s+leasePays(id),0), run=facilityOpex(fid), eat=open?lineMonthly(fid):0; return {made:round2(made),rent:round2(rent),run,eat,net:round2(made+rent-run-eat)}; }
const loadText=n=>`${Math.round(n)} month${Math.round(n)===1?'':'s'} of supplies`;
function supplyLineHTML(def,fs){
  const fid=def.id, far=lineFar(fid), q=shipsTo(fid), base=isSurfaceBase(def), b=siteBalance(fid), row=(name,small,val)=>`<div class="gear-row"><span><b>${name}</b>${small?` <small>${small}</small>`:''}</span>${val?`<em>${val}</em>`:''}</div>`, pick=(on,act,text,off)=>`<button type="button" class="${on?'on':''}" aria-pressed="${!!on}" onclick="${act}" ${off?`disabled title="${esc(off)}"`:''}>${text}</button>`;
  const send=fast=>{ const n=shipLoad(fid,fast), c=resupplyCost(fid,fast), chk=canResupply(fid,fast); return `<button class="btn ghost" type="button" style="font-size:11px" onclick="resupplyFacility('${fid}'${fast?`,'fast'`:''})" ${chk.ok?'':`disabled title="${esc(chk.why)}"`}>${fast?'Send a fast ship':far?'Send a ship':'Send supplies'}${n>=LINE_LEAST?` · ${fM(c)} <small>${loadText(n)}, ${far?`lands ${dayToDate(absDay()+shipDays(fid,fast))}`:'there at once'}</small>`:` <small>${far?'the stores will still be full':'the stores are full'}</small>`}</button>`; };
  const feeders=FACILITY_DEFS.filter(d=>base&&d.id!==fid&&isSurfaceBase(d)&&facilityBuilt(d.id)&&logiTransitDays(d.body)<logiTransitDays(def.body)), bad=lineTrouble(fid), held=(state.held||[]).filter(h=>h.site===fid), shut=facilityMothballed(fid)&&!fs.restart;
  return `<div id="supplyLine"><div class="mission-tag" style="margin-top:10px">Supply line</div>${bad?`<div class="flag bad">${esc(def.name)} ${esc(bad)}.${lineHelp(fid)}</div>`:''}${held.length?`<div class="flag warn">${held.length===1?'A customer’s cargo waits':`${held.length} customers’ cargoes wait`} here, worth ${fM(held.reduce((s,h)=>s+h.pay,0))}. ${held.length===1?'It is':'They are'} paid for when this opens.</div>`:''}
    ${far&&(!shut||q.length)?row(q.length?`${q.length} ship${q.length===1?'':'s'} on the way`:'No ship on the way',q.length?`the next lands ${dayToDate(q[0].arriveAbs)} with ${loadText(q[0].monthsShipped)}`:`a ship takes ${craftMonths(shipDays(fid)/30)}`):''}
    ${shut?'':`${base?`<div class="gear-row"><span><b>Keep it supplied</b> <small>${far?`a ship leaves whenever the stores would be low on the day it lands`:`orders again at ${supplyOrderAt(fid)} months`}</small></span></div><div class="shop-tabs">${pick(lineOn(fid),`lineOn('${fid}')||toggleAutoResupply('${fid}')`,`Yes <small>about ${fM(lineMonthly(fid))}/mo</small>`)}${pick(!lineOn(fid),`facilityState('${fid}').autoResupply&&toggleAutoResupply('${fid}')`,'No, I send ships')}</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0">${send(false)}${far?send(true):''}</div>`:''}
    ${feeders.length?`<div class="gear-row"><span><b>Supplies come from</b> <small>half the price from a base that feeds itself, but it burns that base’s fuel</small></span></div><div class="shop-tabs">${pick(!fs.from,`setFeed('${fid}','')`,'Earth')}${feeders.map(d=>pick(fs.from===d.id,`setFeed('${fid}','${d.id}')`,esc(d.name),feedWhy(d.id,fid))).join('')}</div>${fs.from&&!feedsNow(fid,LINE_LEAST)?`<div class="flag warn">${esc(facilityById(fs.from).name)} cannot send any now${feedWhy(fs.from,fid)?'':': its tank is too low'}. Earth does.</div>`:''}`:''}
    <div class="gear-row"><span><b>Meals</b> <small>short rations stretch the stores by two thirds, and a quarter less work gets done</small></span></div><div class="shop-tabs">${pick(!fs.ration,`setRation('${fid}',false)`,'Full')}${pick(fs.ration,`setRation('${fid}',true)`,'Short rations')}</div>`}
    ${tankUsed(def)?row('Fuel tank',tankHeld(fid)?`${tankHeld(fid).toFixed(1)} t set aside for flights under way`:`filled before anything goes to the depot, for ${Object.values(ISRU_FREE_LEG).some(r=>r.site===fid)?'flights that come home from here':'supply ships that leave from here'}`,`${(fs.tank||0).toFixed(1)} of ${tankMax(fid)} t`):''}
    ${shut?'':row('Everything counted',`${fM(b.made)} earned${b.rent?`, ${fM(b.rent)} rent`:''}, ${fM(b.run)} to run, ${fM(b.eat)} for supplies`,`${b.net<0?'−':'+'}${fM(Math.abs(b.net))}/mo`)}</div>`;
}
