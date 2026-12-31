/* ---------- OV-X6: goals ----------
   A deep space mission is also a goal: something that has been done, by whatever ship did it. The mission is one way to reach it, with a rocket and a ship laid out for it. A ship of your own that does the same reaches it too, for the same pay, reputation and science.
   GOALS says what must have happened. The facts are read from the flight itself (moonDid: what it has done), never from what it set out to do. A goal pays once: state.completed is still the one record of it, and firstReached() (sim.js) its one writer, for a mission and for a ship of your own.
   So far: the flights that pass a world or go round it, the landings (OV-X7c), and the soil of the Moon. Astrobiology stays a mission, because it carries instruments of its own. Work for customers stays a contract.
   do: 'pass' (past it, without stopping), 'orbit', 'land' (people set foot on it, and come home) or 'soil' (a lander that can dig comes back up to its ship, and the ship comes home). What a flight did on the ground is written down as it happens: ctx.moon.walked {b, seats, feet} by groundDown() and ctx.moon.soil [worlds] by riseMet(). home: the crew must be back on the Earth. crew: how many must be aboard. No random numbers. */
const GOALS={
  luna_flyby:{to:'moon',do:'pass',home:true}, luna_orbit:{to:'moon',do:'orbit',home:true}, mars_flyby:{to:'mars',do:'pass',home:true}, mars_orbit:{to:'mars',do:'orbit',home:true},
  belt_survey:{to:'belt',do:'orbit'}, belt_mining:{to:'belt',do:'orbit',home:true}, jupiter_flyby:{to:'jupiter',do:'pass',home:true}, jupiter_orbit:{to:'jupiter',do:'orbit',home:true}, saturn_orbit:{to:'saturn',do:'orbit',home:true},
  sample_return:{to:'moon',do:'soil',home:true}, luna_landing:{to:'moon',do:'land',home:true}, mars_landing:{to:'mars',do:'land',home:true}, titan_landing:{to:'titan',do:'land',home:true}};
const goalJob=id=>MISSIONS.find(m=>m.id===id), goalOpen=id=>!!GOALS[id]&&!state.completed[id], goalSeats=a=>a&&a.crewId?a.resources.seats||1:0;
const goalWorld=to=>groundOk(to)?groundName(to):TRIP_TO[to].name, goalGround=G=>G.do==='land'||G.do==='soil';
/* What it asks, in words. */
function goalSays(id){ const G=GOALS[id], n=goalJob(id).crew, who=n?`${['','One','Two','Three','Four'][n]||n} ${n>1?'people':'person'}`:'Any ship'; if(G.do==='soil') return `A lander brings soil up from ${goalWorld(G.to)}, and its ship brings it home.`; if(G.do==='land') return `${who} set foot on ${goalWorld(G.to)} and come home.`; return G.do==='pass'?`${who} fly past ${goalWorld(G.to)} without stopping${G.home?' and come home':''}.`.replace(/^(One person|Any ship) fly past(.*) and come home/,'$1 flies past$2 and comes home'):`${who} go into orbit round ${goalWorld(G.to)}${G.home?' and come home':''}.`.replace(/^(One person|Any ship) go into/,'$1 goes into').replace(/^(One person .*) and come home/,'$1 and comes home'); }
/* What it pays today: as the mission would for its first success, on an ordinary launch day and without the bonuses of one astronaut or a new rocket. */
function goalPays(m){ return {money:round2(m.payout*diff().payoutMult*econPayoutMult()*doctrineMult('payout')*(state.scooped[m.id]?SCOOP_PAYOUT_MULT:1)),rep:Math.max(0,Math.round(m.rep*doctrineMult('rep'))),sci:Math.max(1,Math.round((m.rep*.12+5)*sciYieldMult()*doctrineMult('sci')))}; }
/* The goals that these facts reach. f: {to, pass, orbit, home, crew, feet: [{b, seats}], soil: [worlds]}. */
const goalsBy=f=>Object.keys(GOALS).filter(id=>{ const G=GOALS[id], n=goalJob(id).crew; if(goalGround(G)) return goalOpen(id)&&(!G.home||!!f.home)&&(G.do==='soil'?(f.soil||[]).includes(G.to):f.crew>=n&&(f.feet||[]).some(w=>w.b===G.to&&w.seats>=n)); return goalOpen(id)&&G.to===f.to&&(G.do==='orbit'?f.orbit:f.pass&&!f.orbit)&&(!G.home||f.home)&&f.crew>=goalJob(id).crew; });
/* What a ship of its own has done so far on this flight. */
const goalFacts=(rec,home)=>{ const P=moonOf(rec); return {to:P.to||'moon',pass:moonDid(P,'pass'),orbit:moonDid(P,'stop'),home:!!home,crew:goalSeats(ownCraft(rec)),feet:(P.walked||[]).filter(w=>w.feet!==false),soil:P.soil||[]}; };
let _goalAfter=null; /* the page that waits for a choice */
function goalNext(){ const f=_goalAfter; _goalAfter=null; if(!f||!animEnabled) return false; f(); return true; }
/* The goal is reached: pay it, once. Returns the page that celebrates it. */
function goalPay(id,rec,days){
  if(!goalOpen(id)) return null; const m=goalJob(id), a=ownCraft(rec), X=goalPays(m); state.money+=X.money; bookCash(X.money,'payout',m.name,a&&a.hullId); state.rep+=X.rep; state.science=round2((state.science||0)+X.sci); addSupport(clampA(2+m.rep*.05,2,10),'routineSuccess'); state.deepFlights=(state.deepFlights||0)+1; recordFlightLedger(X.money,0); state.lastMonth.flights=Math.max(0,(state.lastMonth.flights||1)-1);
  let show=firstReached(Object.assign({},m,{days:Math.max(1,Math.round(days))},GOALS[id].do==='land'?{crew:goalSeats(a)}:null),X.money,X.rep,null); if(m.sciYield){ /* what it brought home is kept or sold, as after the mission; then comes the page */ triggerSampleDecision(m,Math.round(m.sciYield*sciYieldMult()*doctrineMult('sci'))); const page=show; show=()=>{ if(!_pendingSampleDecision) return page(); _goalAfter=page; showSampleDecisionModal(); }; } log('ok',`${rec.name} has done it: ${m.name}. +${fM(X.money)}, +${X.rep} rep, +${X.sci} sci.`); recordEvent('flight','ok',`${rec.name} reached a goal: ${m.name}.`,[aboutPerson(a&&a.crewId)]); if(state.activeMission===id) autoAdvanceMission(); return show;
}
/* Look what a ship has reached now. Returns what to show, or null. */
function goalCheck(rec,home){ if(!isOwn(rec)||!ownCraft(rec)||moonOf(rec).live) return null; let show=null; for(const id of goalsBy(goalFacts(rec,home))) show=goalPay(id,rec,absDay()-rec.launchAbs)||show; return show; }
function goalShow(show){ if(!show) return false; try{ stopTimeAuto(); }catch(e){} if(!animEnabled||modalOpen()) return true; show(); return true; }
/* Each day: what was reached without coming home. True when the clock should stop. */
function goalDay(){ let on=false; if(_pendingSampleDecision&&animEnabled&&!modalOpen()){ maybeShowSampleDecision(); on=modalOpen(); } for(const rec of moonFlights().filter(isOwn)) if(goalShow(goalCheck(rec,false))) on=true; return on; }

/* --- in words, for the planner and the panels --- */
/* What a planned trip would reach: f as goalsBy() wants it, with crew for a ship not built yet left open. */
/* land: {b, f}: the world it stops at, and the lander aboard, or null. A lander needs a ship that waits. */
function goalPlanHTML(to,way,crew,any,land){
  const f={to,pass:way==='round',orbit:way==='stay'||way==='back',home:way==='round'||way==='back',crew:any?9:crew}, L=goalsBy(Object.assign({},f,{crew:9})), down=land&&land.b&&way==='stay'?goalLandHTML(land.b,land.f,crew,any):''; if(!L.length) return down; return L.map(id=>{ const m=goalJob(id), X=goalPays(m), few=!any&&crew<m.crew; return `<p class="goal${few?' dim':''}"><b>Goal: ${esc(m.name)}</b><br>${few?`It needs ${m.crew===1?'one person':`a crew of ${m.crew}`} aboard. This ship has ${crew||'nobody'}${crew?'':' aboard'}.`:`Pays ${fM(X.money)} and ${X.rep} reputation${GOALS[id].home?' when it is home':' when it is there'}${any&&m.crew?`, with ${m.crew===1?'one person':`a crew of ${m.crew}`} aboard`:''}.`}</p>`; }).join('')+down;
}
/* The goals on the ground of a world, for a lander (f, null: none aboard) and the crew that goes with it. */
/* A ship with nobody aboard burns up as it comes home. With a robot that brings soil up it also carries a small capsule with a shield of its own, as Luna 16 did, and that comes down. */
const SOIL_CAP=.04, goalSoilCap=f=>!f.seats&&!!f.land&&!groundCrewed(f.land)&&goalDigs(f.land); // t
const goalDigs=f=>!!f&&!!f.up&&landerFacts(f.design,1).ladder;
function goalLandHTML(b,f,crew,any){
  return Object.keys(GOALS).filter(id=>goalOpen(id)&&goalGround(GOALS[id])&&GOALS[id].to===b).map(id=>{ const m=goalJob(id), X=goalPays(m), soil=GOALS[id].do==='soil', people=groundCrewed(f), why=soil?!f?'It needs a robot lander with an arm or a drill, and an upper half to come back up.':people?'It needs a robot lander.':!f.up?'This lander has no upper half to come back up.':!goalDigs(f)?'This lander has no arm and no drill.':'':!f||!people?`It needs a lander for a crew of ${m.crew}.`:crew<m.crew?`It needs a crew of ${m.crew}.`:!landerFacts(f.design,1).ladder?'This lander has no ladder, so nobody can set foot there.':'';
    return `<p class="goal${why&&!any?' dim':''}"><b>Goal: ${esc(m.name)}</b><br>${why&&!any?why:any?`${goalSays(id)} Pays ${fM(X.money)} and ${X.rep} reputation. ${soil?'It needs a robot lander that can dig and come back up.':'It needs a lander for the crew.'}`:`Pays ${fM(X.money)} and ${X.rep} reputation when ${soil?'the soil is':'they are'} home.`}</p>`; }).join('');
}
/* What this ship has done and will be paid for once it is home. */
function goalDueHTML(rec){ if(!isOwn(rec)||!ownCraft(rec)) return ''; const L=goalsBy(goalFacts(rec,true)).filter(id=>goalGround(GOALS[id])); return L.map(id=>`<p class="goal"><b>Goal: ${esc(goalJob(id).name)}</b><br>Done, once ${GOALS[id].do==='soil'?'the soil is':'they are'} home. Pays ${fM(goalPays(goalJob(id)).money)}.</p>`).join(''); }
const goalNote=id=>goalOpen(id)?`<p class="dim">This is also a goal: ${goalSays(id).replace(/^\w/,c=>c.toLowerCase()).replace(/\.$/,'')}. Any ship of yours that does it is paid for it, once.</p>`:'';
/* The dose a crew takes is that of the mission to the same world. */
const goalDose=to=>({mars:'mars_orbit',belt:'belt_mining',jupiter:'jupiter_orbit',saturn:'saturn_orbit'})[to]||null;
