/* OV-X3: flights to Ceres, Jupiter, Saturn and Titan flown by hand: whole trips, mistakes, faults, saves. */
{
let pass=0,total=0; const check=(n,ok,extra)=>{ total++; if(ok) pass++; else console.log('FAIL',n,extra===undefined?'':extra); };
const _els={}, _get=document.getElementById.bind(document); document.getElementById=id=>_els[id]||(_els[id]=_get(id));
const near=(a,b,e)=>Math.abs(a-b)<=e, M=id=>MISSIONS.find(m=>m.id===id);
newGame('engineer');
const shut=()=>{ _pendingRivalDisaster=null; /* or it holds up every flight that comes home */ try{ hideModal(); }catch(e){} $('modal').classList.add('hidden'); };
function setup(id,air){ newGame('engineer'); _gameStarted=true; shut(); state.uiLayer='advanced'; state.money=5000; for(const e in ENGINES) state.unlocked[e]=true; RESEARCH.forEach(r=>state.research[r.id]=true); state.research.aerocapture=!!air; state.year=2050; state.month=0; state.day=1; state.activeMission=id; animEnabled=false; animState=null; _flightResolving=false; state.eraSeen=eraIndexForYear(2050);
  const w=windowsFor(id)[0], p=absDayToParts(w.abs); state.committedWindow={missionId:id,abs:w.abs,quality:1,trip:Object.assign({},w.trip)}; state.year=p.y; state.month=p.m; state.day=p.d; return w.trip; }
function send(id,kind,more,crewId,air){ const trip=setup(id,air); if(crewId){ state.rep=900; hirePersonnel(crewId); state.assignedAstronaut=crewId; } const m=curMission(), h=makeHull({recovery:false},'t'); markHullLaunched(h.id,'t'); const sim=simulateMission(m); sim.legs.forEach(l=>{ l.pass=true; });
  const tx=state.launchTxn=makeLaunchTransactionRecord({id:'ltxM',requestId:'m1',source:'hangar',phase:'settling',missionId:m.id,hullId:h.id,spec:queueSpecSnapshot(m),context:{},applied:{ownership:true,cash:true,stock:true,time:true,pad:true,liftoff:true,cruise:false}});
  const ctx={m,v:computeVehicle(),sim,windowQuality:1,flightExpense:1,routine:false,crewed:m.crew>0,transactionId:'ltxM',outcome:Object.assign({kind,rel:.9,story:'a fault.',failPhase:null,subsystem:null},more),rehearsed:false,famId:null,hullId:h.id,crewId:crewId||null,ab:{rel:0,payoutMult:1},depotUse:0}; _flightResolving=true; const d0=absDay(), m0=state.money; const live=liveCallFlag, deep=deepCallFlag, ops=rollMissionEvents; liveCallFlag=deepCallFlag=rollMissionEvents=()=>null; try{ quietFlight(()=>continueLaunch(ctx)); }finally{ liveCallFlag=live; deepCallFlag=deep; rollMissionEvents=ops; } return {ctx,d0,m0,trip,f:moonFlights()[0],P:ctx.moon,tx}; }
const days=(n,stop)=>{ for(let i=0;i<n;i++){ const d=absDay(); advanceDays(1); _pendingRivalDisaster=null; if(stop&&stop()||absDay()===d) break; if(modalOpen()&&!activeLaunchTransaction()){ shut(); pumpFlightArrivals(); if(stop&&stop()) break; } } }, gone=()=>!moonFlights().length;
const tick=(n,f)=>{ for(let i=0;i<n&&worldView;i++){ if(modalOpen()) shut(); worldView.n++; worldTick(worldView,.05); if(!worldView||f&&f()) return true; } return false; };
const take=(id,kind,more,crew,air)=>{ const s=send(id,kind||'success',more,crew,air); s.P.call=false; openWorld('flight:'+s.f.id); s.ok=moonTake(s.f.id); return s; };
const upTo=(s,late)=>{ const e=moonGoal(s.P); let g=0; for(let q=0;q<400&&worldView&&worldView.hand&&e.t-ocNow()>2*OC_DAY;q++){ worldPass(e.t-ocNow()-OC_DAY); tick(1); } while(moonNext(s.f)&&moonNext(s.f)!==e&&g++<5){ worldPass(moonNext(s.f).t-ocNow()+1); tick(2); } moonSkip(); tick(3000,()=>!worldView.skip); worldRate(1); tick(6000,()=>e.t-e.sec/2+(late||0)<=ocNow()); return e; };
const burn=(s,late)=>{ const e=upTo(s,late), ok=moonEngine(true); worldRate(2); tick(9000,()=>!worldView.hand||!worldView.hand.on); tick(200,()=>!s.P.live); return ok&&e; };
const plain=h=>!/NaN|undefined|Infinity/.test(h), panel=s=>marsInfo(s.f,ocNow())+worldView.hand.say+marsAhead(s.P,worldView.hand.s).text+JSON.stringify(stateFacts(craftState(worldView,worldView.at,ocNow()),worldView.at,worldView));
const all=(s,late)=>{ const did=[]; let ok=true; while(worldView&&worldView.hand&&moonGoal(s.P)&&did.length<12){ const e=burn(s,did.length?0:late); if(!e) break; did.push(e.k); if(worldView&&worldView.hand) ok=ok&&plain(panel(s)); } return {did,ok}; };

const NAME={belt:'Ceres',jupiter:'Jupiter',saturn:'Saturn'};

/* --- whole trips --- */
for(const [id,air,late] of [['belt_survey',false,0],['belt_mining',false,60],['jupiter_flyby',false,0],['jupiter_orbit',false,60],['jupiter_orbit',true,0],['titan_landing',false,0],['titan_landing',true,0]]){
  const crew=M(id).crew>0?'a01':null, s=take(id,'success',null,crew,air), n=NAME[s.P.to], q=`${id}${air?', braking in the air':''}${late?', a minute late':''}: `, need=moonNeed(s.P.ev), had=s.P.fuel; check(q+'the player can take it',s.ok&&!!worldView.hand,moonWhyNot(s.f,ocNow())); if(!s.ok) continue; check(q+'the tanks hold the plan and a little more',had>need+100,[had,need]);
  const {did,ok}=all(s,late); if(globalThis.__say) console.log(q,s.trip.days,'d; plan',Math.round(need),'had',Math.round(had),'left',Math.round(s.P.fuel),s.P.ev.map(e=>e.k+(e.dv||'')).join(' '));
  check(q+'flown by hand, the job is done',!s.P.lost&&!s.P.short&&moonDid(s.P,'go')&&moonDid(s.P,id==='jupiter_flyby'?'pass':'stop'),s.P.ev.map(e=>e.k+e.dv).join()); check(q+'the panel is whole all the way',ok); check(q+'the words are for this place',!/Mars/.test(marsInfo(s.f,ocNow()))&&s.P.ev.every(e=>!/Mars/.test(moonSay(s.P,e.k).name))); check(q+'few corrections',did.filter(k=>k==='fix'||k==='trim').length<=5&&did.length<=10,did.join()); if(air) check(q+'the climb out of the air by hand too',did.includes('lift'),did.join()); check(q+'fuel is left',s.P.fuel>5,s.P.fuel); if(s.trip.back) check(q+'it ends with coming home',s.P.ev[s.P.ev.length-1].k==='home');
  if(worldView) closeWorld(true); days(5000,gone); check(q+'and it is paid for',gone()&&!!state.completed[id]&&state.lastDebrief.kind==='success'&&(!crew||!isCrewDeployed('a01')),state.lastDebrief&&state.lastDebrief.kind); if(s.trip.back) check(q+'home about when it said',absDay()-s.d0<=s.trip.days+31,[absDay()-s.d0,s.trip.days]); }

console.log(`${pass}/${total} checks passed`); if(pass!==total) process.exitCode=1;
}
