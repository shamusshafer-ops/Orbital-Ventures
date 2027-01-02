/* ---------- OV-C4.2: comparing revisions ----------
   Two designs side by side for the job on the bench: what changed, what experience carries over, what still has to be proven,
   and what that does to odds and money. Families, revisions, drawings and the bench can all be compared. Every figure comes
   from the launch quote with that design in place, then undone; opening a comparison changes nothing. */
let _revPick={a:null,b:null};
function resetRevisionCompare(){ _revPick={a:null,b:null}; }
function setRevisionCompare(side,key){ const other=side==='a'?'b':'a'; if(_revPick[other]===key) _revPick[other]=_revPick[side]; _revPick[side]=key; render(); }

/* A recorded configuration as something the bench can hold. Parts the job does not use are left as they are. */
function specFromConfig(c){
  const t=x=>x?{eng:x.eng,count:x.count,prop:x.prop,dia:x.dia}:null, s={stages:c.stages.map(t),boosters:t(c.boosters)||Object.assign({},state.boosters,{count:0}),recovery:c.recovery,landBy:c.landBy?plainRecord(c.landBy):null,engineOut:c.engineOut};
  for(const k of ['transfer','descent','ascent']) if(c[k]) s[k]=t(c[k]); if(c.eclss) s.eclss=c.eclss; if(c.power) s.powerSource=c.power;
  s.parts=Object.assign({},curParts(),{tank:c.tank,wall:c.wall||'stringer',dome:c.dome||'separate',avionics:c.avionics},c.fairing?{fairing:c.fairing}:{}); if(c.fairing){ if(c.size) s.parts.size=plainRecord(c.size); else delete s.parts.size; if(c.release) s.parts.release=c.release; else delete s.parts.release; } return s;
}
const revKey=(fam,n)=>`${fam.id}:${n}`;
function designByKey(key){
  if(key==='bench') return {key,name:'Your bench',spec:benchSpecSnapshot(),fam:null};
  const bp=blueprints().find(b=>b.id===key); if(bp){ const spec=plainRecord(bp.spec); delete spec.livery; return {key,name:bp.name,spec,fam:null}; }
  const at=String(key||'').lastIndexOf(':'), fam=at>0?familyById(key.slice(0,at)):null, r=fam&&familyRevisions(fam).find(x=>x.n===+key.slice(at+1));
  return r&&r.config.stages.length?{key,name:`${fam.name}, revision ${r.n}`,spec:specFromConfig(r.config),fam,rev:r}:null;
}
function comparableDesigns(){
  const revs=f=>familyRevisions(f).slice().reverse().map(r=>({key:revKey(f,r.n),name:`${f.name}, revision ${r.n}`}));
  return [['Now',[{key:'bench',name:'Your bench'}]],['In service',vehicleFamilies().flatMap(revs)],['Drawings',blueprints().map(b=>({key:b.id,name:b.name}))],['Retired',retiredFamilies().flatMap(revs)]].filter(([,l])=>l.length);
}

/* What `b` is to the family `fam`: how its hardware relates, and whose experience it would fly with. */
function designStanding(fam,b,m){
  const config=hardwareConfig(b.spec,m), all=[...vehicleFamilies(),...retiredFamilies()], fit=fam?compareHardware(familyConfig(fam),config):null;
  const own=(b.fam&&familyFitOk(familyFit(b.fam,b.spec,m))?b.fam:null)||(fit&&familyFitOk(fit)?fam:null)||all.find(f=>compareHardware(familyConfig(f),config).relation==='same')||null;
  return {config,fit,own,relation:own&&own===fam?fit.relation:own?'other':fit?fit.relation:'unrelated',carried:own?familyExperience(own):inheritedExperience(fam,fit),exp:fam?familyExperience(fam):0};
}
/* The quote for this design on the bench's job. A design without a family is priced as if it had been registered. */
function designFigures(d,m,standing,proven){
  const fam=standing.own||makeFamilyRecord({id:'compare',name:'compare',inherited:standing.carried,config:standing.config,spec:d.spec}), use=proven?Object.assign({},fam,{successes:Math.max(fam.successes||0,FAM_EXP_CAP)}):fam;
  const change=Object.assign({},plainRecord(d.spec),{hangar:[],activeVehicle:fam.id,vehicles:[...vehicleFamilies().filter(f=>f.id!==fam.id),use],retiredVehicles:retiredFamilies().filter(f=>f.id!==fam.id)});
  if(proven){ const eng={}, part={}; whatIf(change,()=>{ for(const id of vehicleEngineIds(m)) eng[id]=Math.max(engineHeritageFlights(id),QUAL_FLIGHTS); for(const s of ['tank','wall','dome','avionics','fairing']) part[`${s}:${curParts()[s]}`]=PART_QUAL_FLIGHTS; }); change.engineHeritage=Object.assign({},state.engineHeritage,eng); change.partHeritage=Object.assign({},state.partHeritage,part); }
  return whatIf(change,()=>{ const v=computeVehicle(), sim=m.profile?simulateMission(m):null, j=jobView(m); return {j,odds:shownOdds(m,v,sim),cost:round2(v.buildCost),days:Math.ceil(buildMonths(m)*DAYS_PER_MONTH-1e-6),limit:benchLimit(m,v,sim),maiden:!!(j&&j.maiden)}; });
}
/* Engines and advanced parts are proven by any rocket that flies them, so this is the same whatever the family. */
function designEvidence(d,m){
  return whatIf(Object.assign({},plainRecord(d.spec),{testLevel:0}),()=>{
    const p=curParts(), rows=vehicleEngineIds(m).map(id=>({name:ENGINES[id].name,have:engineQualFlights(id),need:QUAL_FLIGHTS,flown:engineHeritageFlights(id),safe:engineNewRisk(id)===0}));
    for(const slot of ['tank','wall','dome','avionics',...(m.crew?[]:['fairing'])]){ const x=PART_TABLES[slot][p[slot]]; if(x&&x.adv) rows.push({part:true,name:x.name,have:partQualFlights(slot,p[slot]),need:PART_QUAL_FLIGHTS,flown:(state.partHeritage||{})[`${slot}:${p[slot]}`]||0,safe:false}); }
    return rows.map(r=>Object.assign(r,{proven:r.safe||r.have>=r.need}));
  });
}

/* --- words --- */
function revisionVerdict(a,b,s){
  const fam=a.fam, n=x=>`${x} flight${x===1?'':'s'}`, core=s.fit&&s.fit.core;
  if(!fam) return s.own?[`This is ${esc(s.own.name)}. It flies with that record.`,'--ok']:['Neither is registered, so there is no experience to carry over.','--muted'];
  if(s.relation==='same') return [`The same hardware as ${esc(fam.name)} was registered with. All its experience applies.`,'--ok'];
  if(s.relation==='minor') return [`A small change. It is still ${esc(fam.name)} and keeps all its experience.`,'--ok'];
  if(s.relation==='other') return [`This is ${esc(s.own.name)}, a different family with its own record.`,'--readout'];
  if(s.relation==='unrelated') return [`A different rocket. It shares no core stage with ${esc(fam.name)}, so nothing carries over.`,'--warn'];
  return s.carried?[`A new rocket built on ${esc(fam.name)}. Register it as its own family and it keeps ${s.carried} of ${n(s.exp)} of experience, from the ${esc(core)}.`,'--warn']:[`A new rocket built on ${esc(fam.name)}, which has too little experience to pass on yet.`,'--warn'];
}
function provingText(rows){
  const open=rows.filter(r=>!r.proven); if(!open.length) return ''; const eng=open.some(r=>!r.part), part=open.some(r=>r.part), two=testLevelUnlocked(2);
  const credit=t=>eng&&part?`${TEST_QUAL_CREDIT[t]} flights for engines and ${PART_TEST_CREDIT[t]} for parts`:plural(eng?TEST_QUAL_CREDIT[t]:PART_TEST_CREDIT[t],'flight'), known=researchQualCredit();
  return `Every flight that works proves the hardware on it. For one launch, a static fire counts as ${credit(1)}${two?`, an uncrewed test flight as ${credit(2)}`:''}.${known?` Your testing research already counts as ${plural(known,'flight')}, included above.`:''}`;
}
function revisionPicks(fam){
  const all=comparableDesigns().flatMap(([,l])=>l.map(x=>x.key)), latest=f=>revKey(f,familyRevisions(f)[familyRevisions(f).length-1].n), sel=selectedFamily(), base=fam||sel||vehicleFamilies()[0]||retiredFamilies()[0]; if(!base) return null;
  const mine=key=>all.includes(key)&&(!fam||String(key).startsWith(fam.id+':')); /* on a product's own page the left side is always that product */
  let a=mine(_revPick.a)?_revPick.a:latest(base), b=all.includes(_revPick.b)&&_revPick.b!==a?_revPick.b:a==='bench'?latest(base):'bench'; return [a,b];
}
function revisionCompareHTML(fam){
  const m=curMission(), keys=m&&revisionPicks(fam); if(!keys) return '';
  const [a,b]=keys.map(designByKey); if(!a||!b) return ''; const base=a.fam||(b.fam&&a.key!==b.key?b.fam:null), flip=!a.fam&&!!b.fam; /* the registered side is the one measured from */
  const from=flip?b:a, to=flip?a:b, sTo=designStanding(from.fam,to,m), sFrom=designStanding(from.fam,from,m), S=flip?[sTo,sFrom]:[sFrom,sTo], D=[a,b];
  const F=D.map((d,i)=>designFigures(d,m,S[i])), P=D.map((d,i)=>designFigures(d,m,S[i],true)), diff=compareHardware(sFrom.config,sTo.config), changed=diff.major.concat(diff.minor), rows=designEvidence(to,m), was=designEvidence(from,m).map(r=>r.name);
  const [verdict,col]=revisionVerdict(from,to,sTo), groups=comparableDesigns(), pick=side=>{ const i=side==='a'?0:1, own=side==='a'&&fam; return `<select aria-label="${i?'Second':'First'} design" onchange="setRevisionCompare('${side}',this.value)">${groups.map(([g,l])=>{ const list=own?l.filter(x=>x.key.startsWith(fam.id+':')):l; return list.length?`<optgroup label="${g}">${list.map(x=>`<option value="${esc(x.key)}"${x.key===keys[i]?' selected':''}>${esc(x.name)}</option>`).join('')}</optgroup>`:''; }).join('')}</select>`; };
  const pct=x=>`${Math.round(x*100)}%`, cell=(f,better)=>{ const t=F.map(f.show), v=F.map(f.val), win=t[0]===t[1]?-1:better==='high'?(v[0]>v[1]?0:1):(v[0]<v[1]?0:1); return t.map((x,i)=>`<td${i===win?' style="color:var(--ok)"':''}>${x}</td>`).join(''); }, row=(k,f,better)=>`<tr><th scope="row">${k}</th>${cell(f,better)}</tr>`;
  const spare=x=>x.limit?`${x.limit.ok?'✓':'△'} ${benchAmount(Math.abs(x.limit.spare),x.limit.unit)} ${x.limit.ok?'to spare':x.limit.over?'too heavy':'short'}`:'—', plain=(k,f)=>`<tr><th scope="row">${k}</th>${F.map((x,i)=>`<td>${f(x,i)}</td>`).join('')}</tr>`;
  const expRow=from.fam?`<div class="fin-row"><span>Flights as this rocket</span><b style="color:var(${familyFitOk(sTo.fit)&&sTo.own===from.fam?'--ok':sTo.carried?'--warn':'--muted'})">${sTo.own===from.fam?sTo.exp?`all ${sTo.exp}`:'none yet':sTo.own?`${sTo.carried} of its own`:sTo.carried?`${sTo.carried} of ${sTo.exp}, once registered`:'none'}</b></div>`:'';
  const evidence=rows.map(r=>`<div class="fin-row"><span>${esc(r.name)}${was.includes(r.name)?'':' <span class="pill">new here</span>'}</span><b style="color:var(${r.proven?'--ok':'--warn'})">${r.safe?'well known':r.proven?'proven':`${r.have} of ${r.need} flights`}</b></div>`).join('');
  const act=to.key==='bench'?(!sTo.own?pageButton(`Register as ${nextFamilyName()}`,`registerFrom('${from.fam?from.fam.id:''}')`):sTo.own!==selectedFamily()?pageButton(`Fly it as ${sTo.own.name}`,`flyAs('${sTo.own.id}')`):''):pageButton('Put it on the bench',`benchDesign('${esc(to.key)}')`);
  const fixes=Object.keys(state.subsysTrim||{});
  return `<div class="card cmp-card rev-card"${fam?' id="revisionCompare"':''}><h3>Compare designs</h3><p class="muted">For ${esc(m.name)}, the job on your bench.</p>
    <p class="cmp-verdict" style="border-color:var(${col})" role="status">${verdict}</p>
    <table class="cmp-table"><thead><tr><th scope="col"></th><th scope="col">${pick('a')}</th><th scope="col">${pick('b')}</th></tr></thead><tbody>
    ${plain('Does it do the job?',spare)}${row('Chance of success',{show:x=>pct(x.odds),val:x=>x.odds},'high')}${plain('…once proven',(x,i)=>pct(P[i].odds))}${row('Rocket',{show:x=>fM(x.cost),val:x=>x.cost},'low')}${row('Time to build',{show:x=>plural(x.days,'day'),val:x=>x.days},'low')}
    ${F.every(x=>x.j&&x.limit&&x.limit.ok)?row('Margin after rocket and flight',{show:x=>signedM(x.j.contribution),val:x=>x.j.contribution},'high'):''}</tbody></table>
    <div class="fin-grid"><div><h4>What changes</h4>${changed.length?changed.map(t=>`<div class="fin-row"><span>${esc(t)}</span></div>`).join(''):'<p class="muted">Nothing that flies. Names and paint do not count.</p>'}</div>
    <div><h4>What ${to.key==='bench'?'your bench':esc(to.name)} has behind it</h4>${expRow}${evidence}${fixes.length?`<div class="fin-row"><span>Past redesigns: ${esc(fixes.map(k=>(SUBSYS_LABEL[k]||k).toLowerCase()).join(', '))}</span><b style="color:var(--ok)">apply to every rocket</b></div>`:''}</div></div>
    <p class="muted cmp-note">${provingText(rows)}${teamRelCeiling()<1&&F.some(x=>x.odds>=teamRelCeiling()-0.03)?` Your engineering teams hold a rocket of standard parts to ${pct(teamRelCeiling())} at most. Safer parts move that a little; hiring raises it.`:''}${F.some(x=>x.maiden)?` A new design’s first flight pays ${Math.round(FIRST_DESIGN_PAYOUT_BONUS*100)}% more, once. That is in the margin.`:''}${D.some((d,i)=>!S[i].own)?' A design with no family is shown as if you had registered it.':''}</p>${act?`<div class="page-actions">${act}</div>`:''}</div>`;
}

/* --- acting on it --- */
function flyAs(id){ if(!guardOrdinaryAction('Vehicle redesign')) return false; const f=familyById(id); if(!f) return false; if(retiredFamilies().includes(f)) return reopenFamily(id)&&flyAs(id); state.activeVehicle=id; render(); return true; }
function registerFrom(id){ if(!guardOrdinaryAction('Vehicle-family registration')) return false; state.activeVehicle=id&&familyById(id)?id:null; return saveAsFamily(); }
function benchDesign(key){ const d=designByKey(key); if(!d||!guardOrdinaryAction('Vehicle redesign')) return false; applyFullSnapshot(d.spec); state.activeVehicle=d.fam?d.fam.id:null; setTab('bench'); return true; }
function openRevisionCompare(id){ _revPick={a:null,b:'bench'}; openFleet('product',id); coachPulse('#revisionCompare'); }

/* One-off rockets of the same hardware, flown before it was registered. Their record joins the family, losses included. */
function oneOffsLike(config){ return hullList().filter(h=>!h.familyId&&h.config&&!['hangar','preparing','in-flight'].includes(h.status)&&familyFitOk(compareHardware(config,h.config))&&flightLog().some(f=>f.hull===h.id&&f.kind)); }
function adoptOneOffs(fam){
  let n=0; for(const h of oneOffsLike(familyConfig(fam))){
    const rev=takeRevision(fam,h.config); h.familyId=fam.id; h.familyName=fam.name; h.config=null; (h.builds||[]).forEach(b=>{ b.rev=rev; });
    for(const f of flightLog().filter(x=>x.hull===h.id&&x.kind)){ f.fam=fam.id; f.rev=rev; n++; fam.flights=(fam.flights||0)+1; if(f.kind==='success'){ fam.successes=(fam.successes||0)+1; if(h.recoveryFitted) fam.reflights=(fam.reflights||0)+1; } else if(f.kind!=='partial'&&f.kind!=='scrub') fam.losses=(fam.losses||0)+1; } }
  return n;
}

/* One line in the bench brief, only when the family matters to the rocket in hand. */
function benchFamilyLineHTML(m){
  if(!state.completed.first_flight) return ''; const line=(text,act,label,warn)=>`<div class="bench-lesson" id="benchFamily"${warn?' style="border-color:var(--warn)"':''}>${text} <button class="link-btn" type="button" onclick="${act}">${esc(label)}</button></div>`;
  const config=hardwareConfig(state,m), sel=selectedFamily();
  if(sel){ const fit=compareHardware(familyConfig(sel),config); if(familyFitOk(fit)) return ''; const n=inheritedExperience(sel,fit), had=familyExperience(sel); return line(`<b>This is no longer ${esc(sel.name)}.</b> ${!had?'It would fly as a one-off.':n?`${n} of its ${had} flights of experience can carry over.`:'None of its experience carries over.'}`,`openRevisionCompare('${sel.id}')`,'See what changed',true); }
  const known=vehicleFamilies().find(f=>familyFitOk(compareHardware(familyConfig(f),config))); if(known) return line(`<b>This is ${esc(known.name)}, set to fly as a one-off.</b> It would miss ${esc(known.name)}’s experience.`,`flyAs('${known.id}')`,`Fly it as ${known.name}`,true);
  if(vehicleFamilies().length||retiredFamilies().length) return ''; const n=oneOffsLike(config).reduce((t,h)=>t+flightLog().filter(f=>f.hull===h.id&&f.kind).length,0);
  return line(`<b>Planning to fly this again?</b> Register it, and each success makes the next one safer and cheaper.${n?` ${n===1?'The flight':`The ${n} flights`} it has made count.`:''}`,"registerFrom('')",`Register as ${nextFamilyName()}`);
}
