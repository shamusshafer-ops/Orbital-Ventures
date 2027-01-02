/* ---------- Drop-downs for choosing (the owner's request, 2027-01-02) ----------
   Choosing one of several things is a drop-down, made here. Buttons are for doing something, for the pages of a screen, for flying, and for choices that need a picture.
   list: [value, words, {off, about}] for each. call: what happens, with this.value in it. o: {label, off, info: the table of the part card for a right-click, row: as a line of a form, id}. */
function pickHTML(list,at,call,o){
  o=o||{}; const s=`<select${o.id?` id="${o.id}"`:''}${o.info?` data-pick="${o.info}"`:''}${o.row?' style="flex:1;min-width:0"':''}${o.label?'':` aria-label="${esc(o.aria||'Choose')}"`} ${o.off?'disabled':''} onchange="${call}">${list.map(([v,t,x])=>`<option value="${esc(String(v))}"${String(v)===String(at)?' selected':''}${x&&x.off?' disabled':''}${x&&x.about?` title="${esc(x.about)}"`:''}>${esc(t)}</option>`).join('')}</select>`;
  return o.row?`<div class="row"><label${o.id?` for="${o.id}"`:''}>${o.label}</label>${s}</div>`:o.label?`<label class="pln-pick"><span>${o.label}</span>${s}</label>`:s;
}
/* A heading of a list of parts: which group is shown. */
const pickGroup=(groups,at,call)=>pickHTML(groups.map(g=>[g,g]),at,call,{label:'Show'});

/* ---------- Choosing a fuel ----------
   What each fuel you have an engine for would do to one stage, with as many tonnes in it and about as much push as now: {key, eng, n, size, dry, dv, cost, now}. The best engine of each fuel is taken, by the speed of the whole rocket. It only reads: nothing is changed. */
let _fuelOpen=false;
function fuelChoices(i){
  const S=state.stages, st=S[i]; if(!st||!ENGINES[st.eng]) return []; const push=e=>i?e.thrustVac:e.thrustSL, T=push(ENGINES[st.eng])*st.count, load=lvPayload(curMission()), best={}, E=hangarEngines(), all=E.some(e=>e.id===st.eng)?E:E.concat(ENGINES[st.eng]), mine=fuelKey(st.eng);
  for(const e of all){ const now=e.id===st.eng, n=now?st.count:Math.max(1,Math.ceil(T*.9/Math.max(1,push(e)))), key=fuelKey(e.id); if(n>BENCH_MAX_ENGINES||key===mine&&!now) continue; const s=Object.assign({},st,{eng:e.id,count:n}), L=S.map((x,j)=>j===i?s:x), dv=stackPerformance(L,load).totalDv; if(!best[key]||best[key].raw<dv) best[key]={key,eng:e.id,n,now,raw:dv,L,size:hangarTankSize(st.prop,'small',stageDia(st),e.id),dry:stageMasses(s,i).dry}; }
  const V=stages=>{ const v=whatIf({stages},computeVehicle); return [v.totalDv,v.buildCost]; }, was=V(S); return Object.values(best).map(c=>{ const [a,b]=c.now?was:V(c.L); return {key:c.key,eng:c.eng,n:c.n,now:c.now,size:c.size,dry:c.dry,dv:a-was[0],cost:b-was[1]}; }).sort((a,b)=>b.dv-a.dv);
}
/* The same for a stage that burns in space: x {eng, prop, carried: what it pushes besides itself, days, engines, price: of a whole rocket with engine e}. Speed counts what boils away over the trip. */
function fuelChoicesSpace(x){
  const one=e=>{ const dry=inSpaceDry({eng:e.id,prop:x.prop}), lost=Math.min(BOILOFF_CAP,fuelBoils(e.id)*(x.days||0)/30), left=x.prop*(1-lost); return {key:fuelKey(e.id),eng:e.id,n:1,now:e.id===x.eng,size:hangarTankSize(x.prop,'small',1,e.id),dry,lost,v:e.ispVac*9.80665*Math.log((x.carried+dry+left)/(x.carried+dry)),slow:!!e.lowThrust}; }, now=ENGINES[x.eng]&&one(ENGINES[x.eng]), best={}; if(!now) return []; now.now=true;
  for(const e of x.engines){ const c=one(e); if(c.key!==now.key&&(!best[c.key]||best[c.key].v<c.v)) best[c.key]=c; } best[now.key]=now; const was=x.price(x.eng); return Object.values(best).map(c=>Object.assign(c,{dv:c.v-now.v,cost:c.now?0:x.price(c.eng)-was})).sort((a,b)=>b.dv-a.dv);
}
/* The drop-down and the comparison under it. call: with the key of the fuel as this.value. */
function fuelPickHTML(L,call,say,off){
  const now=L.find(c=>c.now); if(!now) return ''; const sign=(v,f)=>Math.abs(v)<.005?'same':`${v>0?'+':'−'}${f(Math.abs(v))}`, t=v=>v<1?`${Math.round(v*1000)} kg`:`${v.toFixed(v<10?2:1)} t`;
  return pickHTML(L.map(c=>[c.key,`${fuelOf(c.key).name}${c.now?'':` (${c.dv>=0?'+':'−'}${fI(Math.abs(Math.round(c.dv)))} m/s)`}`]),now.key,call,{label:'Propellants',off})
    +(L.length<2?'<p class="dim">You have engines for one propellant combination only. Research opens others.</p>':`<details class="fuel-cmp" ${_fuelOpen?'open':''} ontoggle="_fuelOpen=this.open"><summary>Compare propellants</summary><table><thead><tr><th>Tank</th><th>Dry mass</th><th>Δv, m/s</th><th>Cost</th></tr></thead><tbody>${L.map(c=>{ const k=c.now?' class="now"':''; return `<tr${k}><th colspan="4" scope="rowgroup">${fuelOf(c.key).name}<small>${esc(ENGINES[c.eng].name)}${c.n>1?' ×'+c.n:''}; ${c.lost>.004?`${Math.round(c.lost*100)}% boil-off`:fuelKeeps(c.key)}${fuelOf(c.key).poison?'; toxic':''}${c.slow?'; low thrust':''}</small></th></tr><tr${k}><td>${c.size.D.toFixed(1)} × ${c.size.L.toFixed(1)} m</td><td>${t(c.dry)}</td><td>${c.now?'now':sign(Math.round(c.dv),v=>fI(v))}</td><td>${c.now?'now':sign(c.cost,fM)}</td></tr>`; }).join('')}</tbody></table><p class="dim">${say}</p></details>`);
}
/* In the hangar: the stage that part `uid` belongs to. */
function fuelStageHTML(b,uid,i){ const L=fuelChoices(i); return fuelPickHTML(L,`fuelTake('${uid}',this.value)`,'Same propellant mass and about the same thrust. Δv is that of the whole vehicle; dry mass includes the engine.'); }
function fuelTake(uid,key){
  const c=benchClone(benchBuild()), i=hangarStageOf(c,uid), pick=i>=0&&fuelChoices(i).find(x=>x.key===key), p=pick&&c.parts.find(q=>{ const d=partDef(q.defId); return d&&d.engId&&!d.phys.propMass&&hangarStageOf(c,q.uid)===i&&stackSpine(c).some(s=>s.uid===q.uid); }); if(!p||pick.now) return false;
  p._engOverride=pick.eng; p._countOverride=pick.n; if(!benchReplace(c)) return false; hangarAfter(`${fuelOf(key).name}: ${pick.n>1?pick.n+' × ':''}${ENGINES[pick.eng].name} fitted. `); return true;
}
/* On the card of the stage that burns in space. */
function fuelTransferList(m){ const T=state.transfer; return fuelChoicesSpace({eng:T.eng,prop:T.prop,days:(asFlown(m)||m).days,engines:Object.values(ENGINES).filter(e=>state.unlocked[e.id]&&!e.solid),carried:Math.max(.1,lvPayload(m)-inSpaceWet(T)),price:e=>whatIf({transfer:Object.assign({},T,{eng:e})},computeVehicle).buildCost}); }
const fuelTransferHTML=m=>fuelPickHTML(fuelTransferList(m),'fuelTransfer(this.value)','Same propellant mass. Δv is what is left at the end of the trip, after boil-off; dry mass includes the engine.');
function fuelTransfer(key){ const c=fuelTransferList(curMission()).find(q=>q.key===key); if(c&&!c.now) setTransferEng(c.eng); }
function fuelFree(m){ const g=m.free.go, price=e=>whatIf({contractOffers:state.contractOffers.map(o=>o.id!==m.id?o:Object.assign({},o,{free:Object.assign({},o.free,{go:Object.assign({},g,{eng:e})})}))},computeVehicle).buildCost; return fuelChoicesSpace({eng:g.eng,prop:g.prop,days:m.free.days,engines:freeEngines(),carried:Math.max(.1,freeFigures(m).dry-inSpaceDry(g)),price}); }
const fuelFreeHTML=(m,off)=>m.free.go?fuelPickHTML(fuelFree(m),"fuelFreeTake(this.value)",'With full tanks. Δv is what is left after as many days as its consumables last, less boil-off; dry mass includes the engine.',off):'';
function fuelFreeTake(key){ const m=missionById(state.activeMission), c=m&&isFree(m)&&m.free.go&&fuelFree(m).find(q=>q.key===key); if(c&&!c.now) freeChange('eng',c.eng); }
