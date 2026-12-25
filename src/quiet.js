/* ---------- OV-C6.5: The Quiet One ----------
   An engineer asks once to add a small probe to a rocket already going to orbit. It earns nothing. Its mass is real: it sits on that
   one rocket's spec as `rider`. Listening costs a little each month and can be stopped at any time. Once a year it says something.
   state.quiet is null until answered, then {said, who, plate, left, aboard, launched, listening, heard}. Nothing here is drawn at random, and the
   game never mentions the plate again or suggests that stopping is wrong. */
const QUIET_T=.013, QUIET_COST=.02, QUIET_BUILT=2, QUIET_LAST_YEAR=1985, QUIET_PLATE=60; // tonnes with its motor; $M a month; how many were made; the last year it is asked; letters on the plate
const quietListening=()=>!!(state.quiet&&state.quiet.listening);
const quietCost=()=>quietListening()?QUIET_COST:0;

/* --- a rocket with room for it --- */
/* What the launcher has to spare with the probe aboard, in m/s, or null if this rocket is not one for it. */
function quietSpare(rec){
  const m=rec&&rec.spec&&missionById(rec.missionId); if(!m||m.crew>0||m.tanker||!missionReachesOrbit(m)) return null;
  return withOrderSpec(rec,()=>{ const now=curMission(), was=state.rider, need=now.profile?9400:effectiveReqDv(now); try{ state.rider=0; const bare=computeVehicle(); state.rider=QUIET_T; const v=computeVehicle(), sim=now.profile?simulateMission(now):null; const left=Math.floor(v.totalDv-need); return left>0&&v.reliability>=bare.reliability-1e-9&&(!sim||sim.pass)?left:null; } finally{ state.rider=was; } });
}
function quietRocket(){ for(const rec of hangarList()){ const spare=quietSpare(rec); if(spare!=null) return {rec,spare}; } return null; }
const quietEngineer=()=>{ const s=(state.staff||[]).find(x=>roleOf(x.id)==='eng'); return s?personById(s.id):null; };

/* --- the question --- */
function quietAsk(){ if(state.quiet||state.year>QUIET_LAST_YEAR||state.launchTxn||!hangarList().length) return null; const who=quietEngineer(); if(!who) return null; const r=quietRocket(); return r?{who,rec:r.rec,spare:r.spare}:null; }
function showQuietAsk(){
  const a=quietAsk(); if(!a) return false; const ship=esc(rocketName(a.rec.hullId)), name=esc(a.who.name);
  showModal(`<h2>${name} has a question</h2>
    <p>${ship} has room to spare. In the evenings a few of us built a probe. It weighs three kilograms, thirteen with the motor that takes it out past the Moon and round the Sun. It counts dust and measures sunlight. Nobody ordered it, and nobody will pay for it.</p>
    <p>${ship} would still make its orbit with ${a.spare.toLocaleString()} m/s to spare, at the same odds. We made two, so if this one is lost the other goes on the next rocket with room.</p>
    <p>Hearing it takes a dish and someone to sit with it: ${fM(QUIET_COST)} a month, for as long as you want to.</p>
    <p class="muted">You will be asked this once.</p>
    <div class="page-actions"><button class="btn launch" type="button" onclick="showQuietPlate()">Take it along</button><button class="btn" type="button" onclick="quietAnswer(false)">No</button></div>`); return true;
}
function showQuietPlate(){
  if(!quietAsk()) return false;
  showModal(`<h2>The plate</h2><p>There is a small plate on its side, with room for one line. What should it say?</p>
    <input id="quietPlate" type="text" maxlength="${QUIET_PLATE}" autocomplete="off" aria-label="One line for the plate" style="width:100%;font-size:16px;padding:9px 10px;margin:4px 0 12px" onkeydown="if(event.key==='Enter') quietAnswer(true,this.value)">
    <div class="page-actions"><button class="btn launch" type="button" onclick="quietAnswer(true,document.getElementById('quietPlate').value)">Engrave it</button><button class="btn" type="button" onclick="quietAnswer(true,'')">Leave it blank</button></div>`);
  const box=$('quietPlate'); if(box&&box.focus) box.focus(); return true;
}
function quietAnswer(yes,line){
  const a=quietAsk(); if(!a||!guardOrdinaryAction('Answering')) return false;
  state.quiet={said:yes?'yes':'no',who:a.who.id}; if(yes){ Object.assign(state.quiet,{plate:String(line||'').replace(/\s+/g,' ').trim().slice(0,QUIET_PLATE),left:QUIET_BUILT,launched:null,listening:false,heard:0}); quietLoad(a.rec); log('note',`${a.who.name}'s probe is aboard ${rocketName(a.rec.hullId)}.`); }
  hideModal(); render(); return true;
}

/* --- on its way --- */
function quietLoad(rec){ rec.spec.rider=QUIET_T; state.quiet.aboard=rec.hullId; }
const quietOnItsWay=()=>flightLog().some(f=>f.hull===state.quiet.aboard&&!f.kind); // launched, not yet arrived
const quietWaiting=()=>!!(state.quiet&&state.quiet.left>0&&state.quiet.launched==null);
/* A flight has ended. Was the probe on it? */
function quietFlown(outcome,hullId){
  state.rider=0; const q=state.quiet; if(!quietWaiting()||!hullId||q.aboard!==hullId) return; q.aboard=null; const ship=rocketName(hullId), about=[aboutRocket(hullId,'carried it'),aboutPerson(q.who,'built it')];
  if(outcome.kind==='success'||outcome.kind==='partial'){ q.launched=absDay(); q.listening=true; q.left--; recordEvent('probe','note',`A small probe left ${ship} and went on past the Moon.`,about); log('note',`The probe is on its way. Its signal is clear.`); }
  else { q.left--; recordEvent('probe','note',`A small probe was lost with ${ship}.`,about); log('note',q.left?'The probe was lost with the rocket. The second one goes on the next rocket with room.':'The second probe was lost with the rocket. There are no more.'); }
}
const QUIET_YEAR=365.25;
/* Runs every day. The second probe, or one whose rocket was scrapped, finds the next rocket with room. */
function quietDay(){
  const q=state.quiet; if(!q||q.said!=='yes') return;
  if(quietWaiting()){ if(state.launchTxn||!hangarList().length||hangarList().some(r=>r.spec&&r.spec.rider)||quietOnItsWay()) return; const key=hangarList().map(r=>r.id).join(); if(key===_quietTried) return; _quietTried=key; const r=quietRocket(); if(r){ quietLoad(r.rec); log('note',`The probe is aboard ${rocketName(r.rec.hullId)}.`); } return; }
  if(q.launched==null||!q.listening) return; const years=Math.floor((absDay()-q.launched)/QUIET_YEAR); if(years<=q.heard) return; q.heard=years;
  const says=quietMessage(years); recordEvent('probe','note',`From the probe, year ${years}: “${says}”`,[]); log('note',`From the probe: “${says}”`);
}
let _quietTried='';

/* --- what it says --- */
const quietFar=y=>2*Math.sin(Math.min(1,y/18)*Math.PI/2)*149.6; // million km from Earth as it falls behind on its own path round the Sun
function quietMessage(y){
  const km=Math.round(quietFar(y)), min=km/17.99, roll=n=>Math.floor((Math.sin(y*12.9898+n*78.233)*43758.5453%1+1)%1*1000), hits=3+roll(1)%19, warm=4+roll(2)%14, cold=-(38+roll(3)%30), month=MONTH_NAMES_QUIET[roll(4)%12];
  const lines=[`All well. ${km} million km out. ${warm} °C inside.`,`${hits} dust hits this year. Nothing broken.`,`Earth is one bright point from here.`,`A flare in ${month}. Counted it.`,`Clock is ${1+roll(5)%8} seconds slow. Everything else is right.`,`Quiet Sun. Quiet year.`,`This takes ${min.toFixed(1)} minutes to reach you.`,`Warm side ${warm+30} °C, cold side ${cold} °C. Still turning.`,`One battery has stopped. The other is good.`,`${hits} dust hits. ${km} million km.`,`Nothing to report.`];
  return lines[(y-1)%lines.length];
}
const MONTH_NAMES_QUIET=['January','February','March','April','May','June','July','August','September','October','November','December'];

/* --- the line in Finance --- */
let quietStopping=false;
function quietStop(step){ if(step==='ask'||step==='keep'){ quietStopping=step==='ask'; render(); return true; } if(!quietListening()||!guardOrdinaryAction('Changing monthly costs')) return false; quietStopping=false; state.quiet.listening=false; render(); return true; }
function quietRowHTML(x){
  const b=(t,s)=>`<button class="btn ghost" type="button" style="padding:2px 9px;margin:0 0 0 8px;font-size:12px" onclick="quietStop('${s}')">${t}</button>`;
  return `<div class="fin-row"><span>Listening${quietStopping?` <span class="dim">Stop for good?</span>${b('Stop','stop')}${b('Keep','keep')}`:b('Stop','ask')}</span><b style="color:var(--bad)">−${fM(x.amount)}</b></div>`;
}
