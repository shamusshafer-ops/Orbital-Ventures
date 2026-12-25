/* ---------- OV-B6: living there, and changing what is already built ----------
   How long a crew can stay comes from what the outpost gives each person. stayLimits() turns that into months, one limit for each need, and the shortest is
   the stay. stationFacts() asks it, so the workshop, the outpost's page and the work done can never disagree. Nothing here is a matter of luck.
   A crew stays for its tour (fs.tour, months). Past the stay the work slows, and long past it they come home.
   A refit changes a module that is already there: refitPlan() is its only judge. An outpost has one refit at a time (fs.refit).
   Work outside needs a way out, unless the work brings one. Without people of yours assigned, crews change by themselves and fs.aboard counts the months of the one that is there. */
const STAY_MAX=48, STAY_WORN=6, TOUR_USUAL=12, TOUR_COST=3;
/* need: months without any of it, by place, then why it ends the stay and what helps. With enough for everyone it lasts STAY_MAX. */
const STAY_NEEDS=[
  {k:'room',name:'Room to move',why:'it is too cramped',fix:'A bigger hull, or fewer racks'},
  {k:'quiet',name:'Sleep',none:()=>12,why:'nobody sleeps well without a cabin',fix:'Private cabins'},
  {k:'fed',name:'Meals',none:()=>3,why:'cold food wears people down',fix:'A galley'},
  {k:'wash',name:'Washing',none:()=>2,why:'there is nowhere to wash',fix:'A washroom'},
  {k:'train',name:'Exercise',none:b=>({earth:4,mars:14})[b]||8,why:'hearts and bones weaken',fix:'An exercise rack'},
  {k:'medic',name:'Health',none:()=>12,why:'there is nothing to treat the sick with',fix:'A sick bay'},
  {k:'cheer',name:'Spirits',none:()=>5,why:'spirits sink',fix:'A common room, a view, a garden or a dish'},
  {k:'guard',name:'Radiation',none:b=>b==='earth'?STAY_MAX:12,why:'the radiation adds up',fix:'A storm shelter, or soil bags'}];
const modRoom=md=>{ if(!md) return 0; const d=md.design; return d?Math.max(0,(MOD_BODIES[d.body].vol||0)-modRacks(d)*1.5):(MOD_STOCK_GEAR[md.id]||{}).vol||0; };
/* F is stationFacts' own record, so far. A cubic metre each is good for a month. */
function stayLimits(F){
  const n=F.people; if(!n) return []; return STAY_NEEDS.map(q=>{ const have=q.k==='room'?F.vol/n:q.k==='guard'?Math.min(1,F.refuge/.35):Math.min(1,F[q.k]/n), none=q.none?q.none(F.body):0; return {k:q.k,name:q.name,why:q.why,fix:q.fix,have,months:Math.floor(Math.min(STAY_MAX,q.k==='room'?have:none+(STAY_MAX-none)*have)+1e-6)}; }).sort((a,b)=>a.months-b.months);
}
const stayFit=(stay,up,people)=>!people?1:up>stay?Math.max(.5,1-.08*(up-stay)):stay>=24?1.05:stay>=18?1.02:1;

/* --- who is up there, and for how long --- */
/* Your own astronauts: since when each is there. A month there takes half a month at home to mend. */
function crewStints(fs){
  const ids=stationCrewIds(fs), S=fs.crewSince=fs.crewSince||{}, home=state.crewHome=state.crewHome||{}, now=absMonth();
  for(const id in S) if(!ids.includes(id)){ home[id]={months:Math.max(0,now-S[id]),abs:now}; delete S[id]; }
  for(const id of ids) if(S[id]==null){ const h=home[id]; S[id]=now-(h?Math.max(0,h.months-2*(now-h.abs)):0); delete home[id]; } return S;
}
function crewMonths(fs){ if(!fs.crewManaged) return fs.aboard||0; const S=crewStints(fs), now=absMonth(); return Object.values(S).reduce((m,at)=>Math.max(m,now-at),0); }
const crewTour=fs=>fs.tour||TOUR_USUAL;
const tourChoices=body=>body==='earth'?[3,6,12,18,24]:body==='moon'?[6,12,18,24,36]:[12,18,24,36,48];
/* What changing crews costs a month, against the usual year, which is in the running cost already. Yours fly with you, so they cost nothing here. */
function tourCost(fid,months){ const fs=facilityState(fid), def=facilityById(fid); if(!fs||!def||fs.crewManaged||fs.empty||(months||crewTour(fs))===TOUR_USUAL) return 0; const n=stationFacts(fs,def.body).people, ride=TOUR_COST*n/3*bodyResupplyMult(def.body)*eraCostMult(); return round2(ride/(months||crewTour(fs))-ride/TOUR_USUAL); }
function setTour(fid,months){ const fs=facilityState(fid), def=facilityById(fid); if(!fs||!tourChoices(def.body).includes(months)||!guardOrdinaryAction('Crew tours')) return; fs.rotationDueAbs=(stationOps(fs).rotationDueAbs||absMonth())+months-crewTour(fs); fs.tour=months; render(); }
/* Once a month, after the wear. */
function stayTick(fid){
  const fs=facilityState(fid), def=facilityById(fid); if(fs.empty){ fs.aboard=0; return; } const own=fs.crewManaged; if(!own){ fs.aboard=(fs.aboard||0)+1; if(fs.aboard>=crewTour(fs)){ fs.aboard=0; fs.tired=0; return; } }
  const F=stationFacts(fs,def.body); if(!F.people) return; if(F.up<=F.stay){ fs.tired=0; return; } const why=F.limits[0].why; if(!fs.tired){ fs.tired=1; log('note',`${def.name}: after ${craftMonths(F.up)} the crew is wearing down, because ${why}. Work slows until they are relieved.`); }
  if(F.up<=F.stay+STAY_WORN) return; fs.tired=0;
  if(own){ const S=crewStints(fs), gone=stationCrewIds(fs).filter(id=>absMonth()-S[id]>F.stay+STAY_WORN); fs.crewIds=fs.crewIds.filter(id=>!gone.includes(id)); crewStints(fs); log('bad',`${def.name}: ${gone.map(id=>(personById(id)||{}).name||id).join(', ')} came home worn out, because ${why}.`); return; }
  const cost=round2(TOUR_COST*F.people/3*bodyResupplyMult(def.body)*eraCostMult()); state.money=round2(state.money-cost); bookCash(-cost,'supply',`${def.name}, crew brought home early`,fid); fs.aboard=0; state.rep=Math.max(0,state.rep-2); log('bad',`${def.name}: the crew came home early and worn out, because ${why}. A new one was sent (−${fM(cost)}).`);
}

/* --- supplies --- */
/* Months of supplies there is room for: eight, and what the pantries add. */
function supplyMax(fid){ const fs=facilityState(fid), def=facilityById(fid); if(!fs||!def||!facilityModuleList(fs).some(id=>((ownModuleDef(id)||{}).fixed||{}).food)) return FAC_SUPPLY_MONTHS; const F=stationFacts(fs,def.body); return FAC_SUPPLY_MONTHS+(F.food?Math.min(24,Math.floor(F.food/Math.max(1,F.people||F.berths))):0); }
/* Order again when this many months are left: sooner where the ship takes long, if there is room for more. */
const supplyOrderAt=fid=>Math.max(AUTO_RESUPPLY_THRESHOLD,Math.min(Math.ceil(logiTransitDays(facilityById(fid).body)/30*facilitySupplyDrain(fid))+2,supplyMax(fid)-2));

/* --- a first module of your own --- */
const FREIGHT=.35; // $M a tonne to low orbit, before the distance
function modCoreParts(d,body,put,scrub){
  const cabin=craftOpen(MOD_PARTS.m_cabin); put(cabin?'m_cabin':'m_bunk',3); put(scrub,scrub==='m_scrub2'?1:2); for(const id of ['m_oxygen','m_galley','m_wash','m_gym','m_medic','m_water']) if(modRacks(d)<MOD_BODIES[d.body].racks-2) put(id,1); // two places stay free, for the battery and the pump
  put('m_lock',1); if(modGround(body)){ put('m_lounge',1); put('m_shelter',1); put('m_pantry',1); if(modSolar(body)<=.2) put('m_reactor',1); }
}
/* Why nobody could live in this alone, or ''. */
function coreWhy(md,body){
  if(!md||!md.design) return 'That is not one of your designs.'; const ok=moduleFacilityCompatible({body},md); if(!ok.ok) return ok.why+'.'; _modTry=md; const F=stationFacts({moduleList:['own_try'],body},body), n1=x=>Math.round(x*10)/10;
  return F.berths<2?'It needs beds for two.':F.net<-.05?`It needs more power: ${n1(F.gen)} of ${n1(F.draw)} kW.`:F.breath<F.people?`It has clean air for ${F.breath}, and beds for ${F.people}.`:F.heat>1.25?`It needs more cooling: ${n1(F.shed)} of ${n1(F.draw)} kW.`:'';
}
/* What a core of your own costs against the ready-made one. It never takes more than a third off. */
function coreExtra(fid,md){ const def=facilityById(fid), S=stationModuleDef('can_std'), base=facilityFoundCost(fid); return round2(Math.max(-base*.33,(md.cost-S.cost)*facilityBodyMult(def)+(md.stats.mass-S.stats.mass)*FREIGHT*bodyResupplyMult(def.body))); }
const coreFor=fid=>{ const id=(state.coreFor||{})[fid], md=id&&ownModuleDef(id); return md&&!coreWhy(md,facilityById(fid).body)?md:null; };
const coreCost=fid=>{ const md=coreFor(fid); return round2(facilityFoundCost(fid)+(md?coreExtra(fid,md):0)); };
function pickCore(fid,id){ if(!guardOrdinaryAction('Founding a facility')) return; state.coreFor=Object.assign({},state.coreFor); if(id) state.coreFor[fid]=id; else delete state.coreFor[fid]; render(); }
function coreChoiceHTML(def){
  const L=Object.values(ownModules()).filter(md=>!md.site&&!coreWhy(md,def.body)), md=coreFor(def.id), card=(id,name,text,img)=>`<button type="button" class="shop-card core-card${(md?md.id:'')===id?' on':''}" aria-pressed="${(md?md.id:'')===id}" onclick="pickCore('${def.id}','${id}')">${img?`<img alt="" src="${img}">`:''}<b>${esc(name)}</b><span>${text}</span></button>`, T=craftKitArt();
  return `<div class="core-pick"><div class="mission-tag">It starts with</div>${card('','Ready-made habitat','Three beds, 18 tonnes. Good for a year at a time.',T&&T.thumbs.hull_long)}${L.map(m=>{ _modTry=m; const F=stationFacts({moduleList:['own_try'],body:def.body},def.body), x=coreExtra(def.id,m); return card(m.id,m.name,`${m.stats.crew} beds, ${m.stats.mass.toFixed(1)} tonnes. Good for ${craftMonths(F.stay)} at a time. ${x<0?`${fM(-x)} cheaper`:`${fM(x)} more`}.`,T&&T.thumbs[m.design.body]); }).join('')}<button type="button" class="btn ghost" style="margin:2px 0 10px" onclick="showModShop('${def.id}',null,null,'core')">Design the first module</button></div>`;
}

/* --- changing one that is there --- */
/* A ready-made module as the workshop would build it, so that it too can be changed. Known by its hull and what is in it. */
const MOD_STOCK_PLAN={
  can_std:['hull_long','m_bunk',3,'m_scrub',2,'m_oxygen',1,'m_water',1,'m_galley',1,'m_gym',1,'m_wash',1,'m_cool',1,'m_batt',1,'m_lock',1,'m_wing',2,'m_panel',2,'m_gyros',1],
  hab_dome:['hull_dome','m_bunk',4,'m_scrub',2,'m_oxygen',1,'m_water',1,'m_galley',1,'m_gym',1,'m_wash',1,'m_lounge',1,'m_cool',1,'m_batt',1,'m_lock',1,'m_wing',4,'m_panel',2,'m_soil',2],
  lab_mod:['hull_long','m_lab',6,'m_cool',1,'m_batt',1,'m_panel',2,'m_gyros',1],power_truss:['hull_truss','m_wing2',2,'m_panel',2,'m_gyros',1],node_hub:['hull_node','m_batt',1,'m_gyros',1],depot_mod:['hull_truss','m_tank',2,'m_gyros',1],
  greenhouse:['hull_long','m_garden',4,'m_cool',1,'m_batt',1,'m_panel',2,'m_gyros',1],isru_plant:['hull_hut','m_isru',2,'m_cool',1,'m_batt',2,'m_panel',2],reactor_pad:['hull_hut','m_reactor',1],rover_garage:['hull_hut','m_rover',1,'m_cool',1,'m_batt',1,'m_panel',1]};
function modStockDesign(id,body){ const P=MOD_STOCK_PLAN[id]; if(!P) return null; const d={body:P[0],parts:[]}; for(let i=1;i<P.length;i+=2){ const D=MOD_PARTS[P[i]]; if(!modFits(D,body)) continue; const one=D.on[0]==='in', p=craftRoom(d,P[i],P[i+1])||craftRoom(d,P[i],1); if(p) d.parts.push(Object.assign(p,{uid:craftUid(d)})); if(one&&p&&p.n<P[i+1]) for(let k=p.n;k<P[i+1];k++){ const q=craftRoom(d,P[i],1); if(q) d.parts.push(Object.assign(q,{uid:craftUid(d)})); } } return d; }
/* The design that stands at place i. */
function modThere(fid,i){ const fs=facilityState(fid), md=fs&&stationModuleDef(facilityModuleList(fs)[i]); return md?md.design||modStockDesign(md.id,facilityById(fid).body):null; }
const modTally=d=>d.parts.reduce((t,p)=>{ t[p.def]=(t[p.def]||0)+p.n; return t; },{});
const modSwapped=(fs,i,m)=>{ _modTry=m; const l=facilityModuleList(fs).slice(); l[i]='own_try'; return Object.assign({},fs,{moduleList:l,body:facBody(fs),refit:null}); };
const refitBusy=(fs,i)=>!!(fs.refit&&fs.refit.i===i&&i>0&&absDay()>=fs.refit.start);
const bedsWith=(fs,i,n)=>facilityModuleList(fs).reduce((s,id,k)=>s+(k===i?n:((stationModuleDef(id)||{}).stats||{}).crew||0),0);
/* What it takes to turn module i into this design: parts to send, days, money, and why it cannot be done now, or ''. */
function refitPlan(fid,i,d){
  const fs=facilityState(fid), def=facilityById(fid), was=modThere(fid,i), a=modTally(was), b=modTally(d), add=[], off=[], far=bodyResupplyMult(def.body), era=eraCostMult(); for(const k in b) if(b[k]>(a[k]||0)) add.push({def:k,n:b[k]-(a[k]||0)}); for(const k in a) if(a[k]>(b[k]||0)) off.push({def:k,n:a[k]-(b[k]||0)});
  const at=q=>JSON.stringify(q.parts.map(p=>[p.def,p.on,p.n,Math.round(p.a),Math.round(p.y*100)]).sort()), moved=!add.length&&!off.length&&at(was)!==at(d), n=add.concat(off).reduce((s,q)=>s+q.n,0), sum=k=>add.reduce((s,q)=>s+craftPart(d,q.def)[k]*q.n,0), mass=round2(sum('mass')*1.1), outside=add.concat(off).some(q=>MOD_PARTS[q.def].on[0]!=='in')||moved;
  const cost=round2((sum('cost')*1.05+n*.03)*era+mass*FREIGHT*far*era), travel=mass?Math.max(20,logiTransitDays(def.body)):0, work=Math.max(10,6*n), F=stationFacts(fs,def.body), beds=bedsWith(fs,i,modMake(d).stats.crew), crew=fs.crewManaged?stationCrewIds(fs).length:0, bad=d.parts.find(p=>!modFits(MOD_PARTS[p.def],def.body));
  const why=!n&&!moved?'Nothing is changed yet.':fs.mothballed?'It is mothballed. Reactivate it first.':fs.empty||F.people<1?'Nobody is aboard to do the work.':fs.refit?`One job at a time. The crew is still at work on the ${fs.refit.name}.`:bad?`${MOD_PARTS[bad.def].name}: ${modGround(def.body)?'only works in orbit':'only works on the ground'}.`:outside&&!F.eva&&!add.some(q=>MOD_PARTS[q.def].eva)?'Some of it is outside, and there is no airlock or arm. Add one, and it can go up with the rest.':crew>beds?`There would be beds for ${beds}, and ${crew} of your people are aboard.`:i===0&&beds<1?'Somebody has to sleep somewhere.':state.money<cost?`Needs ${fM(cost)}.`:'';
  return {add,off,moved,mass,cost,travel,work,days:travel+work,outside,why};
}
function refitStart(fid,i,d,name){
  if(!guardOrdinaryAction('Station refit')) return false; const P=refitPlan(fid,i,d), fs=facilityState(fid), def=facilityById(fid), md=stationModuleDef(facilityModuleList(fs)[i]); if(P.why){ announceAction(P.why); return false; }
  state.money=round2(state.money-P.cost); bookCash(-P.cost,'sitebuild',`${def.name}, ${md.name} refitted`,fid); fs.refit={i,from:md.id,design:craftCopy(d),name:(name||md.name).trim().slice(0,28),start:absDay()+P.travel,abs:absDay()+P.days,cost:P.cost}; log('note',`${def.name}: work ordered on the ${md.name} (−${fM(P.cost)}). Done in about ${craftMonths(P.days/30)}.`); return true;
}
function refitStop(fid){ const fs=facilityState(fid), R=fs&&fs.refit; if(!R||absDay()>=R.start&&R.cost>0||!guardOrdinaryAction('Station refit')) return; const back=round2(R.cost/2); fs.refit=null; state.money=round2(state.money+back); if(back) bookCash(back,'sitebuild',`${facilityById(fid).name}, refit called off`,fid); log('note',`${facilityById(fid).name}: the work on the ${R.name} is called off (+${fM(back)}).`); render(); }
/* The wear of the parts that stay goes with them; when some are taken out, the most worn go first. */
function refitGear(fid,i,id,was){
  const fs=facilityState(fid), old=was?modGearOf(stationModuleDef(was.id)):{gear:[]}, pool={}; old.gear.forEach((g,k)=>(pool[g.part]=pool[g.part]||[]).push(...((was.parts||[])[k]||[]))); for(const k in pool) pool[k].sort((a,b)=>b.left-a.left); fs.mends=(fs.mends||0)+1;
  return {id,parts:modGearOf(stationModuleDef(id)).gear.map((x,k)=>Array.from({length:x.n},(_,c)=>(pool[x.part]||[]).shift()||{left:gearLife(x.months,[fid,i,id,k,c,'r',fs.mends].join('|')),told:0}))};
}
function refitTick(fid){
  const fs=facilityState(fid), def=facilityById(fid), R=fs.refit; if(!R||absDay()<R.abs) return; const list=facilityModuleList(fs); if(fs.empty||list[R.i]!==R.from){ if(fs.empty&&list[R.i]===R.from) return; fs.refit=null; log('note',`${def.name}: the work on the ${R.name} stopped, because the module is gone.`); return; }
  gearKeep(fid); const id=modKeep(R.design,R.name), was=ownModuleDef(R.from); Object.assign(state.ownModules[id],{name:R.name,site:fid}); const gear=refitGear(fid,R.i,id,fs.gear[R.i]); list[R.i]=id; fs.gear[R.i]=gear; fs.refit=null; if(was&&was.site) modForget(was.id);
  log('ok',`${def.name}: the ${R.name} is refitted.`); recordEvent('site','ok',`${R.name} refitted at ${def.name}.`,[aboutSite(fid)]);
}

/* --- taking one off --- */
const undockCost=fid=>round2((facilityById(fid).body==='earth'?1:.5*bodyResupplyMult(facilityById(fid).body))*eraCostMult());
function undockWhy(fid,i){
  const fs=facilityState(fid), def=facilityById(fid), list=facilityModuleList(fs), md=stationModuleDef(list[i]), rest=list.filter((_,k)=>k!==i), crew=fs.crewManaged?stationCrewIds(fs).length:0;
  return i===0?'Everything else is built on the first module.':fs.mothballed?'It is mothballed. Reactivate it first.':fs.refit?`One job at a time. The crew is still at work on the ${fs.refit.name}.`:rest.length>facilityPortCap(Object.assign({},fs,{moduleList:rest}),def)?'Its doors hold other modules. Take those off first.':crew>bedsWith(fs,i,0)?'Your people aboard need its beds.':state.money<undockCost(fid)?`Needs ${fM(undockCost(fid))}.`:'';
}
/* Saved places are kept by number: close the gap, and let what was fixed to it find a new place. */
function layoutWithout(fid,i){
  const all=state.assemblyLayouts||{}; for(const scope of ['station:'+fid,'base:'+fid]){ const L=all[scope]; if(!L) continue; const N={}; for(const k in L){ const n=+k, p=L[k]; if(n===i||p.parent===i) continue; N[n>i?n-1:n]=Object.assign({},p,{parent:p.parent>i?p.parent-1:p.parent}); } all[scope]=N; if(!Object.keys(N).length) delete all[scope]; }
}
function undockModule(fid,i){
  if(!guardOrdinaryAction('Taking a module off')) return false; const why=undockWhy(fid,i); if(why){ announceAction(why); return false; } const fs=facilityState(fid), def=facilityById(fid), list=facilityModuleList(fs), md=stationModuleDef(list[i]), cost=undockCost(fid);
  gearKeep(fid); state.money=round2(state.money-cost); bookCash(-cost,'sitebuild',`${def.name}, ${md.name} taken off`,fid); list.splice(i,1); fs.gear.splice(i,1); fs.modules=list.length; layoutWithout(fid,i); assembly3dSelection=null; if(md.site) modForget(md.id);
  log('note',`${def.name}: the ${md.name} is gone (−${fM(cost)}). ${def.body==='earth'?'It burned up over the ocean.':'It stands empty, a short walk away.'}`); recordEvent('site','note',`${md.name} taken off ${def.name}.`,[aboutSite(fid)]); render(); return true;
}
/* Ask first, and say what would be different. */
function askUndock(fid,i){
  const why=undockWhy(fid,i); if(why){ announceAction(why); return; } const fs=facilityState(fid), def=facilityById(fid), md=stationModuleDef(facilityModuleList(fs)[i]), part=a=>Array.isArray(a)?a.filter((_,k)=>k!==i):a, then=Object.assign({},fs,{moduleList:part(fs.moduleList),gear:part(fs.gear),body:def.body}), old=stationWarnings(fs,def.body).map(w=>w.text), W=stationWarnings(then,def.body).filter(w=>!old.includes(w.text)), a=facilityProduction(def,fs), b=facilityProduction(def,then);
  showModal(`<h2>Take off the ${esc(md.name)}?</h2><p>It is lost for good, with everything in it. The work costs ${fM(undockCost(fid))}.</p><div class="shop-row"><span>Income a month</span><b>${fM(a.income)} → ${fM(b.income)}</b></div><div class="shop-row"><span>Science a month</span><b>${a.sci.toFixed(1)} → ${b.sci.toFixed(1)}</b></div>${W.map(w=>`<div class="flag ${w.bad?'bad':'warn'}">${esc(w.text)}</div>`).join('')}<div style="display:flex;gap:8px;margin-top:14px"><button class="btn launch" onclick="hideModal();undockModule('${fid}',${i})">Take it off</button><button class="btn ghost" style="white-space:nowrap" onclick="hideModal()">Keep it</button></div>`);
}

/* --- in the outpost's own page --- */
const stayRowsHTML=(F,n)=>F.limits.slice(0,n||9).map((q,i)=>`<div class="life-row${i===0&&q.months<12?' bad':''}"><span>${q.name}</span><i><b style="width:${Math.round(q.months/STAY_MAX*100)}%"></b></i><em>${q.months>=STAY_MAX?'4 years +':craftMonths(q.months)}</em></div>`).join('');
function stayHTML(def,fs){
  const F=stationFacts(fs,def.body), t=crewTour(fs), cost=m=>tourCost(def.id,m); if(!F.people) return ''; const q=F.limits[0];
  return `<div class="mission-tag" style="margin-top:10px">How long a crew can stay: ${craftMonths(F.stay)}</div><div class="life">${stayRowsHTML(F)}</div><p style="margin:4px 0;font-size:12px">${F.stay>=STAY_MAX?'Nothing sends them home.':`After that ${q.why}. What helps: ${q.fix[0].toLowerCase()+q.fix.slice(1)}.`} This crew has been here ${F.up?craftMonths(F.up):'less than a month'}.</p>
    <div class="gear-row"><span><b>Each crew stays</b> <small>${fs.crewManaged?'your own people; relieve them in time':'a longer tour means fewer rides'}</small></span></div><div class="shop-tabs">${tourChoices(def.body).map(m=>{ const c=cost(m); return `<button type="button" class="${m===t?'on':''}" aria-pressed="${m===t}" onclick="setTour('${def.id}',${m})">${craftMonths(m)}${fs.crewManaged||!c?'':` <small>${c<0?'saves '+fM(-c):'+'+fM(c)}</small>`}</button>`; }).join('')}</div>${t>F.stay?`<div class="flag warn">That is ${craftMonths(t-F.stay)} longer than they can stand. The work will slow${t>F.stay+STAY_WORN?', and they will come home early':''}.</div>`:''}`;
}
/* Every module that is there, each with its tools. */
function modulesHereHTML(def,fs){
  const R=fs.refit, shop=!!craftKitArt(), waits=R&&absDay()<R.start; return `<div class="mission-tag" style="margin-top:10px">What it is made of</div>${facilityModuleList(fs).map((id,i)=>{ const md=stationModuleDef(id); if(!md) return ''; const busy=R&&R.i===i, down=gearDown(fs,i), no=undockWhy(def.id,i);
    return `<div class="gear-row${down?' bad':''}"><span><b>${esc(md.name)}</b> <small>${i===0?'the first module':`${(md.stats.mass||0).toFixed(1)} t`}${md.stats.crew?`, ${md.stats.crew} beds`:''}${down?`, ${down} broken`:''}${busy?`, ${waits?'parts on the way':'being refitted'}, done in ${craftMonths(Math.max(1,(R.abs-absDay())/30))}`:''}</small></span>${busy?(waits?`<button class="btn ghost" style="font-size:11px" onclick="refitStop('${def.id}')">Call it off</button>`:''):`<button class="btn ghost" style="font-size:11px" onclick="showModShop('${def.id}',null,${i})" ${shop&&!R?'':'disabled'}>Change it</button>${i?`<button class="btn ghost" style="font-size:11px" onclick="askUndock('${def.id}',${i})" ${no?`disabled title="${esc(no)}"`:''}>Take it off</button>`:''}`}</div>`; }).join('')}`;
}
/* --- broken parts look broken --- */
const gearDown=(fs,i)=>{ const g=fs&&fs.gear&&fs.gear[i]; return g?g.parts.reduce((n,c)=>n+c.filter(x=>x.left<=0).length,0):0; };
/* For the views: which copies of which parts have failed, as "uid:copy". Parts are listed in the order modMake() met them. */
function gearDead(fs,i){ const g=fs&&fs.gear&&fs.gear[i], md=g&&stationModuleDef(g.id), out=new Set(); if(!md||!md.design) return out; md.design.parts.filter(p=>craftPart(md.design,p.def).months).forEach((p,k)=>(g.parts[k]||[]).forEach((c,j)=>{ if(c.left<=0) out.add(p.uid+':'+j); })); return out; }
const gearLook=cur=>{ const fs=cur&&cur.fs; return fs&&fs.gear?fs.gear.map((g,i)=>gearDown(fs,i)?i+':'+[...gearDead(fs,i)].join('.')+'/'+gearDown(fs,i):'').filter(Boolean).join(';'):''; };
