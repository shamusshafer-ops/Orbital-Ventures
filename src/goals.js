/* ---------- OV-X6: goals ----------
   A deep space mission is also a goal: something that has been done, by whatever ship did it. The mission is one way to reach it, with a rocket and a ship laid out for it. A ship of your own that does the same reaches it too, for the same pay, reputation and science.
   GOALS says what must have happened. The facts are read from the flight itself (moonDid: what it has done), never from what it set out to do. A goal pays once: state.completed is still the one record of it, and firstReached() (sim.js) its one writer, for a mission and for a ship of your own.
   So far: the flights that pass a world or go round it. Landings follow when any ship can land (OV-X7). Sample return and astrobiology stay missions, because they carry instruments of their own. Work for customers stays a contract.
   do: 'pass' (past it, without stopping) or 'orbit'. home: the crew must be back on the Earth. crew: how many must be aboard. No random numbers. */
const GOALS={
  luna_flyby:{to:'moon',do:'pass',home:true}, luna_orbit:{to:'moon',do:'orbit',home:true}, mars_flyby:{to:'mars',do:'pass',home:true}, mars_orbit:{to:'mars',do:'orbit',home:true},
  belt_survey:{to:'belt',do:'orbit'}, belt_mining:{to:'belt',do:'orbit',home:true}, jupiter_flyby:{to:'jupiter',do:'pass',home:true}, jupiter_orbit:{to:'jupiter',do:'orbit',home:true}, saturn_orbit:{to:'saturn',do:'orbit',home:true}};
const goalJob=id=>MISSIONS.find(m=>m.id===id), goalOpen=id=>!!GOALS[id]&&!state.completed[id], goalSeats=a=>a&&a.crewId?a.resources.seats||1:0;
const goalWorld=to=>to==='moon'?'the Moon':TRIP_TO[to].name;
/* What it asks, in words. */
function goalSays(id){ const G=GOALS[id], n=goalJob(id).crew, who=n?`${['','One','Two','Three','Four'][n]||n} ${n>1?'people':'person'}`:'Any ship'; return G.do==='pass'?`${who} fly past ${goalWorld(G.to)} without stopping${G.home?' and come home':''}.`.replace(/^(One person|Any ship) fly past(.*) and come home/,'$1 flies past$2 and comes home'):`${who} go into orbit round ${goalWorld(G.to)}${G.home?' and come home':''}.`.replace(/^(One person|Any ship) go into/,'$1 goes into').replace(/^(One person .*) and come home/,'$1 and comes home'); }
/* What it pays today: as the mission would for its first success, on an ordinary launch day and without the bonuses of one astronaut or a new rocket. */
function goalPays(m){ return {money:round2(m.payout*diff().payoutMult*econPayoutMult()*doctrineMult('payout')*(state.scooped[m.id]?SCOOP_PAYOUT_MULT:1)),rep:Math.max(0,Math.round(m.rep*doctrineMult('rep'))),sci:Math.max(1,Math.round((m.rep*.12+5)*sciYieldMult()*doctrineMult('sci')))}; }
/* The goals that these facts reach. f: {to, pass, orbit, home, crew}. */
const goalsBy=f=>Object.keys(GOALS).filter(id=>{ const G=GOALS[id]; return goalOpen(id)&&G.to===f.to&&(G.do==='orbit'?f.orbit:f.pass&&!f.orbit)&&(!G.home||f.home)&&f.crew>=goalJob(id).crew; });
/* What a ship of its own has done so far on this flight. */
const goalFacts=(rec,home)=>{ const P=moonOf(rec); return {to:P.to||'moon',pass:moonDid(P,'pass'),orbit:moonDid(P,'stop'),home:!!home,crew:goalSeats(ownCraft(rec))}; };
/* The goal is reached: pay it, once. Returns the page that celebrates it. */
function goalPay(id,rec,days){
  if(!goalOpen(id)) return null; const m=goalJob(id), a=ownCraft(rec), X=goalPays(m); state.money+=X.money; bookCash(X.money,'payout',m.name,a&&a.hullId); state.rep+=X.rep; state.science=round2((state.science||0)+X.sci); addSupport(clampA(2+m.rep*.05,2,10),'routineSuccess'); state.deepFlights=(state.deepFlights||0)+1; recordFlightLedger(X.money,0); state.lastMonth.flights=Math.max(0,(state.lastMonth.flights||1)-1);
  const show=firstReached(Object.assign({},m,{days:Math.max(1,Math.round(days))}),X.money,X.rep,null); log('ok',`${rec.name} has done it: ${m.name}. +${fM(X.money)}, +${X.rep} rep, +${X.sci} sci.`); recordEvent('flight','ok',`${rec.name} reached a goal: ${m.name}.`,[aboutPerson(a&&a.crewId)]); if(state.activeMission===id) autoAdvanceMission(); return show;
}
/* Look what a ship has reached now. Returns what to show, or null. */
function goalCheck(rec,home){ if(!isOwn(rec)||!ownCraft(rec)||moonOf(rec).live) return null; let show=null; for(const id of goalsBy(goalFacts(rec,home))) show=goalPay(id,rec,absDay()-rec.launchAbs)||show; return show; }
function goalShow(show){ if(!show) return false; try{ stopTimeAuto(); }catch(e){} if(!animEnabled||modalOpen()) return true; show(); return true; }
/* Each day: what was reached without coming home. True when the clock should stop. */
function goalDay(){ let on=false; for(const rec of moonFlights().filter(isOwn)) if(goalShow(goalCheck(rec,false))) on=true; return on; }

/* --- in words, for the planner and the panels --- */
/* What a planned trip would reach: f as goalsBy() wants it, with crew for a ship not built yet left open. */
function goalPlanHTML(to,way,crew,any){
  const f={to,pass:way==='round',orbit:way==='stay'||way==='back',home:way==='round'||way==='back',crew:any?9:crew}, L=goalsBy(Object.assign({},f,{crew:9})); if(!L.length) return ''; return L.map(id=>{ const m=goalJob(id), X=goalPays(m), few=!any&&crew<m.crew; return `<p class="goal${few?' dim':''}"><b>Goal: ${esc(m.name)}</b><br>${few?`It needs ${m.crew===1?'one person':`a crew of ${m.crew}`} aboard. This ship has ${crew||'nobody'}${crew?'':' aboard'}.`:`Pays ${fM(X.money)} and ${X.rep} reputation${GOALS[id].home?' when it is home':' when it is there'}${any&&m.crew?`, with ${m.crew===1?'one person':`a crew of ${m.crew}`} aboard`:''}.`}</p>`; }).join('');
}
const goalNote=id=>goalOpen(id)?`<p class="dim">This is also a goal: ${goalSays(id).replace(/^\w/,c=>c.toLowerCase()).replace(/\.$/,'')}. Any ship of yours that does it is paid for it, once.</p>`:'';
/* The dose a crew takes is that of the mission to the same world. */
const goalDose=to=>({mars:'mars_orbit',belt:'belt_mining',jupiter:'jupiter_orbit',saturn:'saturn_orbit'})[to]||null;
