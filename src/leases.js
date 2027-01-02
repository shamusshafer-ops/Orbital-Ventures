/* ---------- OV-B7: tenants ----------
   Customers that only an outpost can have. A tenant takes something real: part of the laboratory work, tonnes of propellant, or berths and the
   supplies its guests eat. They are served before you, day by day, and pay at the end of each month for what they got. So a breakdown, empty
   stores, a worn crew or a mothballed site lowers the rent by itself, and LEASE_PATIENCE bad months in a row end it.
   state.leases[id] = {site, q (units a month), rate ($M a unit), since, until, due, got, short, weak, paid, last}. One tenant, one lease, one site. */
const LEASE_TERM=36, LEASE_PATIENCE=3, LEASE_WEAK=6, LEASE_AWAY=12, LEASE_EXIT=3, LEASE_RAISE=.05, LEASE_RAISES=3, HUB_EATS=.25;
const LEASES=[
  {id:'leo_lab',kind:'lab',tenant:'Pharmaceutical consortium',sites:['leo_station'],tier:2,rate:.12,most:12,blurb:'Crystals and proteins that only grow without weight.'},
  {id:'moon_lab',kind:'lab',tenant:'Partner space agencies',sites:['lunar_base'],tier:2,rate:.16,most:12,blurb:'Bench space and rover time on the Moon.'},
  {id:'moon_fuel',kind:'fuel',tenant:'Lunar traffic operators',sites:['lunar_base'],tier:3,rate:.6,most:6,blurb:'Propellant made on the Moon saves them lifting it from Earth.'},
  {id:'mars_lab',kind:'lab',tenant:'Mars science consortium',sites:['mars_base'],tier:2,rate:.22,most:18,blurb:'Universities share the only laboratory on Mars.'},
  {id:'mars_fuel',kind:'fuel',tenant:'Mars return flights',sites:['mars_base'],tier:3,rate:.8,most:6,blurb:'Everyone who lands there needs propellant to come home.'},
  {id:'outer_lab',kind:'lab',tenant:'Outer planets charter',sites:['callisto_base','titan_base'],tier:2,rate:.3,most:20,blurb:'Many nations pay for work at Jupiter or Saturn, on the spot.'},
  {id:'hub',kind:'hub',tenant:'Other operators',sites:['lunar_base','mars_base','callisto_base','titan_base'],tier:5,rate:3,most:1,blurb:'They stop at your hub for a berth, a bed and a meal.'}];
const LEASE_PARTS={lab:[.25,.5,.75],fuel:[.25,.5,.75,1],hub:[1]};
const leaseDef=id=>LEASES.find(L=>L.id===id), leaseOf=id=>(state.leases||{})[id]||null, leasesAt=fid=>Object.keys(state.leases||{}).filter(id=>state.leases[id].site===fid);
/* What the outpost turns out in a month of this, as it is today, before anyone takes a share. */
function leaseMakes(fid,kind,pr){
  const fs=facilityState(fid), def=facilityById(fid); if(!fs||!def||!facilityBuilt(fid)||facilityMothballed(fid)||fs.empty) return 0;
  if(kind==='hub') return outpostTierFor(def,fs)>=5&&!facilityStarved(fid)?1:0; pr=pr||facilityProduction(def,fs); return Math.max(0,(kind==='lab'?pr.sci:pr.fuel)*facilitySupplyFactor(fid)*crisisFacilityMult());
}
const leaseGets=(id,pr)=>{ const L=leaseOf(id); return L?Math.min(L.q,leaseMakes(L.site,leaseDef(id).kind,pr)):0; };
/* What tenants take of an outpost's science and propellant in a month. `pr`: its production, if already known. */
function leaseTakes(fid,pr){ const out={sci:0,fuel:0}; for(const id of leasesAt(fid)){ const k=leaseDef(id).kind; if(k!=='hub') out[k==='lab'?'sci':'fuel']+=leaseGets(id,pr); } return out; }
const leaseEats=fid=>leaseOf('hub')&&leaseOf('hub').site===fid?HUB_EATS:0;
const leasePays=id=>{ const L=leaseOf(id); return L?leaseGets(id)*L.rate:0; };
const leaseIncome=()=>Object.keys(state.leases||{}).reduce((s,id)=>s+leasePays(id),0);
/* What has been earned this month and not paid yet. */
const leaseEarned=()=>Object.values(state.leases||{}).reduce((s,L)=>s+L.got*L.rate,0);

/* --- signing and changing --- */
/* '' if they would sign here now. */
function leaseWhy(id,fid){
  const D=leaseDef(id), L=leaseOf(id), def=facilityById(fid), fs=facilityState(fid); if(!D||!D.sites.includes(fid)||!fs||!facilityBuilt(fid)) return 'There is no outpost for them there.';
  if(L) return L.site===fid?'':`They already rent at ${facilityById(L.site).name}.`; const away=((state.leaseAway||{})[id]||0)-absMonth(); if(away>0) return `They left. They will talk again in ${craftMonths(away)}.`;
  if(fs.mothballed) return 'It is mothballed.'; if(fs.empty) return 'Nobody is aboard.'; const T=outpostTiers(def)[D.tier-1]; if(outpostTierFor(def,fs)<D.tier) return `They want ${/^[AEIOU]/.test(T.name)?'an':'a'} ${T.name}.`;
  return leaseMakes(fid,D.kind)>.05?'':D.kind==='fuel'?'It makes no propellant now.':D.kind==='lab'?'No laboratory work gets done there now.':'It is out of supplies.';
}
const leaseAmount=(id,fid,part)=>Math.min(leaseDef(id).most,round2(leaseMakes(fid,leaseDef(id).kind)*part));
/* The price of giving a tenant less than was agreed. */
const leaseExit=(id,q)=>{ const L=leaseOf(id); return L?round2(Math.max(0,L.q-q)*L.rate*LEASE_EXIT):0; };
/* q units a month at this outpost: signs, changes the amount, or with 0 ends it. */
function leaseSet(id,fid,q){
  const D=leaseDef(id), L=leaseOf(id), def=facilityById(fid); if(!D||L&&L.site!==fid||!guardOrdinaryAction('Outpost leases')) return false; q=round2(Math.max(0,Math.min(D.most,q)));
  if(!L){ const why=leaseWhy(id,fid); if(why||!q){ if(why) announceAction(why); return false; }
    state.leases=Object.assign({},state.leases,{[id]:{site:fid,q,rate:D.rate,since:absMonth(),until:absMonth()+LEASE_TERM,due:0,got:0,short:0,weak:0,times:0,paid:0,last:null}});
    recordEvent('site','ok',`${D.tenant} signed a lease at ${def.name}.`,[aboutSite(fid)]); log('ok',`${def.icon} ${D.tenant} will rent at ${def.name}: ${leaseWords(D,q)}, about ${fM(q*D.rate)} a month.`); render(); return true; }
  if(Math.abs(q-L.q)<.005) return false; const cost=leaseExit(id,q); if(cost>state.money){ announceAction(`That costs ${fM(cost)}.`); return false; }
  if(cost){ state.money=round2(state.money-cost); bookCash(-cost,'broken',`${D.tenant}, ${q?'less than agreed':'lease ended early'}`,fid); }
  if(q){ L.q=q; log('note',`${def.name}: ${D.tenant} now get ${leaseWords(D,q)}.${cost?` You paid them ${fM(cost)} for the change.`:''}`); }
  else { leasePay(id); leaseDrop(id,0); recordEvent('site','note',`You ended the lease of ${D.tenant} at ${def.name}.`,[aboutSite(fid)]); log('note',`${def.name}: you ended the lease of ${D.tenant}${cost?` and paid them ${fM(cost)}`:''}.`); }
  render(); return true;
}
function leaseDrop(id,away){ const all=Object.assign({},state.leases); delete all[id]; state.leases=all; if(away) state.leaseAway=Object.assign({},state.leaseAway,{[id]:absMonth()+away}); }

/* --- the days and the months --- */
/* Called for every outpost that is running, with its production that day. Returns what is left for you. */
function leaseDay(fid,pr,factor){
  let sci=pr.sci*factor, fuel=pr.fuel*factor; for(const id of leasesAt(fid)){ const L=leaseOf(id), k=leaseDef(id).kind, n=leaseGets(id,pr); L.got+=perDay(n); if(k==='lab') sci=Math.max(0,sci-n); if(k==='fuel') fuel=Math.max(0,fuel-n); } return {sci,fuel};
}
/* Everything promised, whether the outpost runs or not. */
function leaseDue(){ for(const id in (state.leases||{})) state.leases[id].due+=perDay(state.leases[id].q); }
function leasePay(id){ const L=leaseOf(id), pay=round2(L.got*L.rate); if(pay>0){ state.money=round2(state.money+pay); bookFlow(pay,'lease'); L.paid=round2(L.paid+pay); } L.last={due:round2(L.due),got:round2(L.got),pay}; L.due=L.got=0; return pay; }
function leaseTick(){
  for(const id of Object.keys(state.leases||{})){
    const L=leaseOf(id), D=leaseDef(id), def=facilityById(L.site), at=[aboutSite(L.site)]; if(!facilityBuilt(L.site)){ leasePay(id); leaseDrop(id,LEASE_AWAY); log('bad',`${D.tenant} lost their place when ${def.name} was given up.`); continue; }
    const bad=L.due>0&&L.got<L.due*.5; leasePay(id); L.short=bad?L.short+1:0; if(bad) L.weak++;
    if(L.short>=LEASE_PATIENCE){ leaseDrop(id,LEASE_AWAY); state.rep=Math.max(0,state.rep-5); recordEvent('site','bad',`${D.tenant} left ${def.name}.`,at); timeInterrupt(`${D.tenant} left ${def.name}`); log('bad',`${def.name}: ${D.tenant} left after ${LEASE_PATIENCE} months of getting less than half of what they rent (−5 rep). They will talk again in a year.`); continue; }
    if(L.short===1) log('bad',`${def.name}: ${D.tenant} got less than half of what they rent, and paid only for that. ${LEASE_PATIENCE-1} more months like it and they leave.`);
    if(absMonth()>=L.until){ if(L.weak>=LEASE_WEAK){ leaseDrop(id,LEASE_AWAY); recordEvent('site','note',`The lease of ${D.tenant} at ${def.name} ran out.`,at); log('note',`${def.name}: ${D.tenant} did not renew. They were let down in ${L.weak} of ${LEASE_TERM} months.`); continue; }
      const up=L.times<LEASE_RAISES; L.times++; L.weak=0; L.until+=LEASE_TERM; if(up) L.rate=Math.round(L.rate*(1+LEASE_RAISE)*1e4)/1e4; log('ok',`${def.name}: ${D.tenant} renewed for three years${up?`, and pay ${Math.round(LEASE_RAISE*100)}% more`:''}.`); }
  }
  for(const D of LEASES) if(!leaseOf(D.id)&&!(state.leaseTold||{})[D.id]){ const fid=D.sites.find(f=>facilityBuilt(f)&&!leaseWhy(D.id,f)); if(fid){ state.leaseTold=Object.assign({},state.leaseTold,{[D.id]:true}); log('ok',`${D.tenant} would like to rent at ${facilityById(fid).name}. See Tenants on its page.`); } }
}

/* --- pages --- */
const leaseWords=(D,q)=>D.kind==='hub'?'berths and crew accommodation':D.kind==='lab'?`${q.toFixed(1)} science a month`:`${q.toFixed(1)} t of propellant a month`;
const leaseCosts=D=>D.kind==='hub'?`Guests eat ${Math.round(HUB_EATS*100)}% more of your supplies.`:D.kind==='lab'?'What they rent does not count for your research.':'What they buy never reaches your depot.';
function leasesHTML(def,fs){
  const rows=LEASES.filter(D=>D.sites.includes(def.id)).map(D=>{
    const L=leaseOf(D.id), here=L&&L.site===def.id, why=leaseWhy(D.id,def.id); if(why) return `<div class="gear-row"><span><b>${esc(D.tenant)}</b> <small>${esc(why)}</small></span></div>`;
    const gets=here?leaseGets(D.id):0, low=here&&gets<L.q*.995, opts=LEASE_PARTS[D.kind].map(p=>[p,leaseAmount(D.id,def.id,p)]).filter(([,q],i,a)=>q>0&&!a.slice(0,i).some(x=>x[1]===q)), name=(p,q)=>D.kind==='hub'?'Open the hub to them':q>=D.most?'All they want':p===1?'All of it':p===.75?'Three quarters':p===.5?'Half':'A quarter';
    const has=here?L.q:0, opt=(q,text)=>{ const cost=here?leaseExit(D.id,q):0, on=Math.abs(has-q)<.005; return [on?'on':q,`${text}${on?'':cost?`, costs ${fM(cost)}`:q?`, ${fM(q*(here?L.rate:D.rate))} a month`:''}`,{off:cost>state.money}]; }, all=[opt(0,'Nothing'),...opts.map(([p,q])=>opt(q,name(p,q)))]; if(!all.some(o=>o[0]==='on')) all.push(['on',leaseWords(D,has)]);
    return `<div class="gear-row${here&&L.short?' bad':''}"><span><b>${esc(D.tenant)}</b> <small>${here?`${leaseWords(D,L.q)}, until ${dateOfAbs(L.until)}`:esc(D.blurb)}</small></span>${here?`<em>${fM(gets*L.rate)}/mo</em>`:''}</div>${pickHTML(all,'on',`this.value!=='on'&&leaseSet('${D.id}','${def.id}',+this.value)`,{aria:'What they rent'})}${low?`<div class="flag ${gets<L.q*.5?'bad':'warn'}">They now get only ${Math.round(gets/L.q*100)}% of what they rent, and pay for that.${gets<L.q*.5?` After ${LEASE_PATIENCE} such months in a row they leave.`:''}</div>`:''}<p class="muted" style="margin:2px 0 6px;font-size:12px">${leaseCosts(D)}</p>`; });
  return rows.length?`<div id="tenants"><div class="mission-tag" style="margin-top:10px">Tenants</div>${rows.join('')}</div>`:'';
}
/* On the Commercial page. */
function leaseClientsHTML(){
  const rows=LEASES.map(D=>{ const L=leaseOf(D.id), fid=L?L.site:D.sites.find(f=>facilityBuilt(f)&&!leaseWhy(D.id,f))||D.sites.find(f=>facilityBuilt(f)); if(!fid) return ''; const def=facilityById(fid), why=L?'':leaseWhy(D.id,fid);
    return `<div class="fin-row"><span><b>${esc(D.tenant)}</b><br><span class="dim">${esc(def.name)}. ${L?`${leaseWords(D,L.q)}, ${fM(leasePays(D.id))} a month now, ${fM(L.paid)} paid so far. Until ${dateOfAbs(L.until)}.`:esc(why||`${D.blurb} Up to ${fM(leaseAmount(D.id,fid,Math.max(...LEASE_PARTS[D.kind]))*D.rate)} a month.`)}</span></span><button class="btn" type="button" style="white-space:nowrap" onclick="goOutpost('${fid}')">${L?'Change it':why?'See it':'Offer room'}</button></div>`; }).filter(Boolean);
  return rows.length?`<article class="card client-card"><h3>Tenants</h3><p class="muted">They rent laboratories, buy propellant or stay at your outposts, and pay monthly for what they get. Leases renew by themselves every three years.</p>${rows.join('')}</article>`:'';
}
