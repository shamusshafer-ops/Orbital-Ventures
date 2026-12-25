/* ---------- OV-C6.7: The Knock ----------
   The night before a launch, the engineer on a console may ask the player not to fly. Only about a part that failed, whose cause was never
   found, and whose risk the player accepted. Whether the part is flawed was settled by the failure rules (state.flaws); a better engineer
   senses it more often and raises fewer false alarms. The odds on screen never move, and the message says so.
   inv.sense  a number saved when the risk is accepted. It settles the knock, so loading a save cannot change it. No campaign draw is used.
   inv.knock  'said' or 'none', decided once, at the first launch that carries the part with someone on its console.
   state.knocks  every warning: {who, day, sub, inv, hull, mission, answer:null|'fly'|'down', found:null|true|false}. */
const KNOCK_MAX=5, KNOCK_HIT=[.45,.50], KNOCK_FALSE=[.45,-.35]; // most in one campaign; chance of speaking up = first + second × skill, with a flaw and without
const knockList=()=>Array.isArray(state.knocks)?state.knocks:(state.knocks=[]);
const knockChance=(skill,flaw)=>{ const [a,b]=flaw?KNOCK_HIT:KNOCK_FALSE; return a+b*Math.max(0,Math.min(1,skill)); };
const knockSub=sub=>(SUBSYS_LABEL[sub]||sub).toLowerCase();
function knockAccepted(inv){ inv.knock=null; inv.sense=inv.finding==null?mulberryValue((state.randomState^0x5bd1e995)>>>0):null; }

/* Who sits at the console for this part on this flight, or null. */
function knockEngineer(sub,m){ const seat=CONSOLE_SEATS.find(s=>s.subs.includes(sub)), t=seat&&plannedTeam(m), id=t&&t.console&&t.console[seat.key]; return id&&isHired(id)?id:null; }
/* Settles any undecided knock for this launch and returns the one waiting for an answer, or null. Expects the rocket on the bench. */
function knockFor(h,m){
  const open=knockList().find(k=>k.hull===h.hullId&&!k.answer); if(open) return open;
  if(knockList().length>=KNOCK_MAX) return null;
  const carried=new Set(subsystemFragilities(m,computeVehicle(),m.profile?simulateMission(m):null,(m.crew||0)>0,h.spec&&h.spec.docking).map(f=>f.key)), all=state.investigations||[];
  for(const inv of all){
    if(inv.closedWhy!=='accepted'||inv.sense==null||inv.knock||!carried.has(inv.sub)||all.some(x=>x!==inv&&x.sub===inv.sub&&x.abs>=inv.abs&&all.indexOf(x)>all.indexOf(inv))) continue;
    const who=knockEngineer(inv.sub,m); if(!who) continue;
    inv.knock=inv.sense<knockChance(effSkill(who),!!(state.flaws&&state.flaws[inv.sub]))?'said':'none'; if(inv.knock==='none') continue;
    const k={who,day:absDay(),sub:inv.sub,inv:inv.id,hull:h.hullId,mission:m.id,answer:null,found:null}; knockList().push(k); return k;
  }
  return null;
}
/* Called by launchFromHangar before anything is spent. True when the launch waits for the player's answer. A standing order flies without asking. */
function knockHolds(h,m,requestId,quote){
  if(_delegBusy) return false; const before=JSON.stringify([state.knocks,(state.investigations||[]).map(i=>i.knock)]), k=knockFor(h,m);
  if(before!==JSON.stringify([state.knocks,(state.investigations||[]).map(i=>i.knock)])) checkpointLaunchSave();
  if(!k) return false; showKnock(k,h,m,requestId,quote); return true;
}

/* --- the question --- */
function knockQuote(k){ const inv=investigationById(k.inv); return inv&&inv.closedWhy==='accepted'?invProgramQuote(inv,'inspect'):null; }
function knockPast(who){ const p=knockList().filter(k=>k.who===who&&k.found!=null), r=p.filter(k=>k.found).length; return p.length?`Inspected warnings from ${personById(who).name} so far: ${r} right, ${p.length-r} wrong.`:''; }
function showKnock(k,h,m,requestId,quote){
  const inv=investigationById(k.inv), p=personById(k.who), q=knockQuote(k), name=esc(p.name), ship=esc(rocketName(h.hullId)), sub=knockSub(k.sub), odds=quote&&quote.successProbability!=null?Math.round(quote.successProbability*100):null;
  const ready=q?absDay()+Math.round(q.months*DAYS_PER_MONTH):0, cw=m.window&&state.committedWindow, late=!!(cw&&q&&ready>cw.abs), poor=!!(q&&state.money<q.cost), past=knockPast(k.who);
  showModal(`<h2>${name} asks you not to fly</h2>
    <p>It is the night before ${ship} flies ${esc(m.name)}. “We never found out why the ${sub} failed on ${esc(inv?inv.mName:'that flight')}. I have been through the numbers again, and I don't like them. I can't prove it. Please don't fly tomorrow.”</p>
    <p>${odds!=null?`The odds on screen say ${odds}%. They`:'The odds on screen'} leave this warning out. ${name} works at skill ${Math.round(effSkill(k.who)*100)}. Better engineers are right more often. Nobody always is.${past?` ${esc(past)}`:''}</p>
    ${q?`<p>Standing down keeps ${ship} in the hangar and inspects the ${sub}: ${fM(q.cost)}, results ${dayToDate(ready)}.${late?` That is after your launch window on ${dayToDate(cw.abs)}.`:''}</p>`:''}
    <div class="page-actions"><button class="btn" type="button" onclick="knockAnswer('fly','${h.id}','${esc(String(requestId))}')">Fly</button>${q?`<button class="btn" type="button" onclick="knockAnswer('down','${h.id}')" ${poor?'disabled':''}>Stand down and inspect</button>`:''}</div>${poor?`<p class="muted">You have ${fM(state.money)}.</p>`:''}`); return true;
}
function knockAnswer(answer,recId,requestId){
  const h=hangarList().find(x=>x.id===recId), k=h&&knockList().find(x=>x.hull===h.hullId&&!x.answer); if(!k||!guardOrdinaryAction('Answering')) return false;
  const who=personById(k.who).name, ship=rocketName(h.hullId), about=[aboutPerson(k.who,'gave the warning'),aboutRocket(h.hullId)];
  if(answer==='down'){
    const inv=investigationById(k.inv), q=knockQuote(k); if(!q||state.money<q.cost) return false;
    k.answer='down'; inv.status='open'; inv.closedWhy=null; hideModal(); recordEvent('rocket','note',`${who} asked that ${ship} not fly, over its ${knockSub(k.sub)}. It stood down for an inspection.`,about);
    startInvestigationProgram(inv.id,'inspect'); checkpointLaunchSave(); return true;
  }
  k.answer='fly'; hideModal(); recordEvent('rocket','note',`${who} asked that ${ship} not fly, over its ${knockSub(k.sub)}. It flew.`,about);
  return launchFromHangar(h.id,h.hullId,requestId);
}
/* An inspection or a redesign has shown whether there was a flaw. */
function knockProven(inv,flaw){
  const k=knockList().find(x=>x.inv===inv.id&&x.found==null); if(!k) return; k.found=!!flaw; const p=personById(k.who); if(p) log('note',flaw?`${p.name} was right about the ${knockSub(k.sub)}.`:`${p.name} was wrong about the ${knockSub(k.sub)}.`);
}
