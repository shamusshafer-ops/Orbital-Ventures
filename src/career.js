/* ---------- OV-C5.1: career checkpoints ----------
   How long a person really played before each of the nine points in design §8, with the settings they started from and
   the company they had at the time. state.career belongs to one campaign; this browser also keeps the last few careers
   (CAREER_KEY), so a new game does not erase the one before it. Nothing in the simulation may read any of this.
   Active time runs from one input to the next. A pause longer than CAREER_IDLE_MS counts only that long, a hidden page
   not at all, and the calendar running by itself is not an input. */
const CAREER_KEY='ov_careers', CAREER_KEEP=12, CAREER_IDLE_MS=5*60000, CAREER_NOTE_MAX=400, CAREER_SERVICE=3, CAREER_MARS_DAYS=365;
/* [id, name, hours the design aims for, what counts, test]. Tests only read the campaign. */
const CAREER_POINTS=Object.freeze([
  ['launch','First launch',[0,1],'The first flight of any kind, whether or not it works.',()=>state.flights>0,'first_flight'],
  ['satellite','First satellite',[1,3],'First Satellite succeeds.',()=>!!state.completed.first_sat,'first_sat'],
  ['service','Sustained service',[3,5],`${CAREER_SERVICE} deliveries reach the same customer.`,()=>Object.values(state.clients||{}).some(c=>c.terms.reduce((n,t)=>n+t.promises.filter(p=>p.status==='on-time'||p.status==='late').length,0)>=CAREER_SERVICE)],
  ['crew','Crew in orbit',[5,7],'A crew reaches orbit, on any mission.',()=>featDone('crew_orbit'),'crew_orbit'],
  ['moon','Lunar landing',[7,10],'Lunar Landing succeeds.',()=>!!state.completed.luna_landing,'luna_landing'],
  ['scale','Scaled operations',[10,13],'Two of these: a rocket flown again, a station or base customer served, fuel delivered to the depot, a second build line.',()=>careerScale().length>=2],
  ['mars','Sustained Mars work',[13,16],'A Mars Base stays open and supplied for a year.',()=>state.career.marsSince!==null&&absDay()-state.career.marsSince>=CAREER_MARS_DAYS],
  ['outer','Outer system',[16,19],'A mission to Jupiter or beyond succeeds.',()=>['jupiter_flyby','jupiter_orbit','saturn_orbit','titan_landing','oort_precursor'].some(id=>state.completed[id]),'jupiter_flyby'],
  ['review','Looking back',[19,null],'An aim is met, the company stands on its own, or you step down. The latest time counts.',()=>false],
].map(([id,name,hours,what,test,mission])=>Object.freeze({id,name,hours,what,test,mission})));
function careerScale(){
  return [(state.hulls||[]).some(h=>h&&h.reuseCount>0)&&'reuse', Object.values(state.siteClients||{}).some(c=>c.done>0)&&'site customers', (state.depot>0||(state.flightLog||[]).some(f=>f.missionId==='tanker_leo'&&f.kind==='success'))&&'depot', buildSlots()>1&&'second build line'].filter(Boolean);
}
function careerSettings(){ const c=state.difficulty==='custom'?state.customDifficulty:null; return {difficulty:state.difficulty,custom:c?Object.assign({},c):null,ironman:!!(state.campaignRules&&state.campaignRules.ironman)}; }

/* --- The record --- */
function startCareer(){
  const joined=state.flights>0||absDay()>absDayOf(1942,0,0);
  state.career={id:(state.randomState>>>0).toString(36)+'-'+absDay(), since:absDay(), joined, start:careerSettings(), money:state.money, changes:[], ms:0, redone:0, note:'', marsSince:null, marks:{}};
  /* Reached before the clock existed: keep the month if the campaign knows it, and never invent a time. */
  if(joined) for(const p of CAREER_POINTS) if(p.test()){ const m=(state.firstDates||{})[p.mission]; state.career.marks[p.id]={untimed:true,day:m===undefined?null:absDayOf(1942+Math.floor(m/12),m%12,0)}; }
}
function careerYear(){ /* cash by group over the last twelve months the ledger still holds */
  const out={}, L=state.ledger; if(!L||!L.cur) return out;
  for(const r of [...L.months,L.cur]) if(r.m>absMonth()-12) for(const k in r.flows){ const n=r.flows[k]; if(['payout','contract','lease','sites','grant'].includes(k)) out[k]=round2((out[k]||0)+n); else if(n<0) out.spent=round2((out.spent||0)+n); }
  return out;
}
function careerCompany(){
  const f=state.flightLog||[];
  return {flights:state.flights, won:state.successes, money:round2(state.money), rep:state.rep, loans:state.bailouts||0, reorganized:state.reorganizationAttempts||0, doctrine:state.doctrine||null, ambition:state.ambition||null,
    research:Object.keys(state.research).filter(id=>state.research[id]).length, contracts:(state.passiveContracts||[]).length, sites:Object.keys(state.facilities||{}).filter(facilityBuilt), scale:careerScale(), staff:(state.staff||[]).length, year:careerYear(), standing:!!state.delegation};
}
function markCareer(id){ const c=state.career; c.marks[id]=Object.assign({day:absDay(),ms:c.ms,redone:c.redone,note:c.note,settings:careerSettings()},careerCompany()); }
/* Daily, and after each flight settles. Reads the campaign; writes only state.career. */
function checkCareer(){
  const c=state.career; if(!c) return;
  const now=careerSettings(), was=c.changes.length?c.changes[c.changes.length-1].to:c.start;
  if(JSON.stringify(now)!==JSON.stringify(was)) c.changes.push({day:absDay(),ms:c.ms,to:now});
  const base=facilityState('mars_base'), kept=facilityBuilt('mars_base')&&!facilityMothballed('mars_base')&&!base.starvedMonths;
  if(!kept) c.marsSince=null; else if(c.marsSince===null) c.marsSince=absDay();
  for(const p of CAREER_POINTS) if(!c.marks[p.id]&&p.test()) markCareer(p.id);
}
function careerReviewed(){ if(!state.career) return; countPlay(Date.now()); markCareer('review'); keepCareer(); }

/* --- Active time --- */
let _playInput=null, _playCounted=0; /* no time runs until the first input after a start or a load */
function resetPlayClock(){ _playInput=null; _playCounted=0; }
function countPlay(now){
  if(_playInput===null||!state||!state.career) return;
  const end=Math.min(now,_playInput+CAREER_IDLE_MS); if(end>_playCounted){ state.career.ms+=end-_playCounted; _playCounted=end; }
}
function playInput(){ if(!_gameStarted||document.hidden) return; const now=Date.now(); countPlay(now); _playInput=_playCounted=now; }
function playHidden(){ countPlay(Date.now()); resetPlayClock(); }
try{
  for(const e of ['pointerdown','pointermove','keydown','wheel']) document.addEventListener(e,playInput,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{ if(document.hidden){ playHidden(); keepCareer(); autosave(true); } else playInput(); });
}catch(e){}

/* --- OV-C5.5: how the time goes, which only a person's play can show. Counts only: how often the clock was moved, how often straight on with
   nothing done since it last stopped, how many pages were opened, and how many looked just as they had last time. --- */
let _pressSeen='', _pageSeen={}, _lookOwner=null;
function campaignLook(){ return JSON.stringify([buildQueueList().map(o=>[o.id,o.status,o.missionId]),hangarList().map(h=>h.id),state.activeResearch&&state.activeResearch.id,Object.keys(state.research).length,state.activeMission,(state.staff||[]).length,(state.passiveContracts||[]).length,state.flights,state.testLevel,state.committedWindow&&state.committedWindow.abs]); }
function careerUse(){ if(_lookOwner!==state){ _lookOwner=state; _pressSeen=''; _pageSeen={}; } const c=state.career; return c&&_gameStarted?c.use=c.use||{runs:0,straight:0,pages:0,same:0}:null; }
function noteTimePress(){ if(timeAuto.unit) return; const u=careerUse(); if(!u) return; u.runs++; if(_pressSeen&&_pressSeen===campaignLook()) u.straight++; }
function notePage(from,to){ const u=careerUse(); if(!u) return; const look=JSON.stringify([absDay(),round2(state.money),(state.contractOffers||[]).length])+campaignLook(); _pageSeen[from]=look; u.pages++; if(_pageSeen[to]===look) u.same++; }

/* --- Careers kept in this browser --- */
function keptCareers(){ try{ const a=JSON.parse(localStorage.getItem(CAREER_KEY)||'[]'); return Array.isArray(a)?a.filter(c=>c&&c.id&&c.marks&&c.start&&Array.isArray(c.changes)):[]; }catch(e){ return []; } }
function keepCareer(){
  const c=state&&state.career; if(!c||!_gameStarted||(!c.ms&&!Object.keys(c.marks).length)) return;
  try{ localStorage.setItem(CAREER_KEY,JSON.stringify([Object.assign({company:state.company,last:absDay()},c),...keptCareers().filter(x=>x.id!==c.id)].slice(0,CAREER_KEEP))); }catch(e){}
}
/* Going back to an older save does not give the hours back. They are kept apart, so both readings are there. */
function careerLoaded(){
  if(!state.career){ startCareer(); return; }
  const c=state.career, k=keptCareers().find(x=>x.id===c.id); if(k) c.redone=Math.max(c.redone,k.ms+k.redone-c.ms);
}

/* --- Company History: the timeline --- */
function setCareerNote(v){ if(state.career) state.career.note=String(v).slice(0,CAREER_NOTE_MAX); }
function playTime(ms){ const m=Math.floor(ms/60000); return m<60?`${m} min`:`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')} min`; }
function careerHours(h){ return h[1]===null?`from ${h[0]} h`:`${h[0]}–${h[1]} h`; }
function settingsText(s){ return `${diffLabel(s.difficulty)}${s.ironman?', Ironman':''}${s.custom?` (${CUSTOM_KNOBS.map(k=>`${k.key} ${s.custom[k.key]}`).join(', ')})`:''}`; }
function careerMarkText(m){
  if(m.untimed) return 'Reached before play time was recorded.';
  const y=m.year||{}, inc=[['payout','flights'],['contract','contracts'],['lease','tenants'],['sites','sites'],['grant','government']].filter(([k])=>y[k]>0).map(([k,l])=>`${l} ${fM(y[k])}`);
  return [`${m.won} of ${m.flights} flights worked`,`${fM(m.money)} in cash`,`${m.rep} reputation`,`${m.research} research`,m.contracts?`${m.contracts} contract${m.contracts===1?'':'s'}`:'',m.sites.length?`${m.sites.length} site${m.sites.length===1?'':'s'}`:'',m.loans?`${m.loans} rescue loan${m.loans===1?'':'s'}`:'',m.reorganized?`reorganized ${m.reorganized}×`:'',m.doctrine&&DOCTRINES[m.doctrine]?`${DOCTRINES[m.doctrine].name} doctrine`:'',inc.length?`income in the last year: ${inc.join(', ')}`:''].filter(Boolean).join(' · ');
}
function careerText(c,company){
  const L=[`${company} · started ${dayToDate(c.since)}${c.joined?' (already under way when timing began)':''}`,`Settings: ${settingsText(c.start)}, ${fM(c.money)}`,...c.changes.map(x=>`Changed ${dayToDate(x.day)} at ${playTime(x.ms)}: ${settingsText(x.to)}`),`Strategy: ${c.note||'not written down'}`,`Active play: ${playTime(c.ms)}${c.redone>=60000?`, and ${playTime(c.redone)} undone by loading an older save`:''}`,...(c.use?[`Clock moved ${c.use.runs} times, ${c.use.straight} straight on. Pages opened ${c.use.pages}, ${c.use.same} unchanged.`]:[]),''];
  for(const p of CAREER_POINTS){ const m=c.marks[p.id]; L.push(`${p.name} (aim ${careerHours(p.hours)}): ${!m?'not reached':`${m.untimed?'no time':playTime(m.ms)+(m.redone>=60000?` + ${playTime(m.redone)} undone`:'')}${m.day===null?'':`, ${dayToDate(m.day)}`}. ${careerMarkText(m)}${m.note&&m.note!==c.note?` Strategy then: ${m.note}`:''}`}`); }
  return L.join('\n');
}
function copyCareer(){
  countPlay(Date.now()); keepCareer(); const all=[careerText(state.career,state.company),...keptCareers().filter(c=>c.id!==state.career.id).map(c=>careerText(c,c.company))].join('\n\n');
  const box=()=>showModal(`<h2>Career timeline</h2><p class="muted">Select the text and copy it.</p><textarea class="career-text" readonly rows="16" onfocus="this.select()">${esc(all)}</textarea><button class="btn" onclick="hideModal()">Close</button>`,true);
  try{ navigator.clipboard.writeText(all).then(()=>announceAction('Career timeline copied.'),box); }catch(e){ box(); }
}
function careerTableHTML(c){
  return `<table class="career-table"><thead><tr><th>Checkpoint</th><th>Active play</th><th>Aim</th><th>Date</th></tr></thead><tbody>${CAREER_POINTS.map(p=>{ const m=c.marks[p.id], late=m&&!m.untimed&&p.hours[1]!==null&&m.ms>p.hours[1]*3600000, early=m&&!m.untimed&&m.ms<p.hours[0]*3600000;
    return `<tr><td><b>${p.name}</b><div class="muted">${m?careerMarkText(m):p.what}</div></td><td>${!m?'—':m.untimed?'Not timed':`${playTime(m.ms)}${late?'<div class="muted">later than the aim</div>':early?'<div class="muted">earlier than the aim</div>':''}`}</td><td>${careerHours(p.hours)}</td><td>${m&&m.day!==null?dayToDate(m.day):'—'}</td></tr>`; }).join('')}</tbody></table>`;
}
function careerPageHTML(){
  const c=state.career; if(!c) return ''; const others=keptCareers().filter(x=>x.id!==c.id);
  return `<div class="card"><h3>Career timeline</h3><p class="muted">Time you spent playing, not time the game was open. Pauses over ${CAREER_IDLE_MS/60000} minutes and hidden tabs are left out. The aim is a full exploration career of about twenty hours.</p>
    ${clientFacts([['Active play',playTime(c.ms)],c.redone>=60000?['Undone by loading an older save',playTime(c.redone)]:null,c.use&&c.use.runs?['Clock moved',`${fI(c.use.runs)} times, ${fI(c.use.straight)} of them straight on with nothing done`]:null,c.use&&c.use.pages?['Pages opened',`${fI(c.use.pages)}, ${fI(c.use.same)} of them unchanged since last time`]:null,
      ['Started',`${dayToDate(c.since)}${c.joined?', already under way':''}`],['Settings',`${esc(settingsText(c.start))}, ${fM(c.money)}`],...c.changes.map(x=>[`Changed ${dayToDate(x.day)}`,esc(settingsText(x.to))])])}
    <label class="cmp-pick career-note">Your strategy, in a few words<textarea id="careerNote" rows="2" maxlength="${CAREER_NOTE_MAX}" oninput="setCareerNote(this.value)">${esc(c.note)}</textarea><span class="muted">Saved with each checkpoint, so you can compare careers later.</span></label>
    ${careerTableHTML(c)}<div class="page-actions">${pageButton('Copy as text','copyCareer()')}</div></div>
    ${others.length?`<div class="card"><h3>Earlier careers in this browser</h3>${others.map(x=>`<details class="att-more" data-fold="career-${esc(x.id)}"><summary>${esc(x.company)}, ${esc(diffLabel(x.start.difficulty))}, ${playTime(x.ms)}, ${Object.keys(x.marks).length} of ${CAREER_POINTS.length} checkpoints</summary>${x.note?`<p>${esc(x.note)}</p>`:''}${careerTableHTML(x)}</details>`).join('')}</div>`:''}`;
}
