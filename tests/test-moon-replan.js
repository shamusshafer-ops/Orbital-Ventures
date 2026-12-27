/* OV-W4b: the rest of a Moon trip, worked out again from anywhere on the way. */
{
let pass=0,total=0; const check=(n,ok,extra)=>{ total++; if(ok) pass++; else console.log('FAIL',n,extra===undefined?'':extra); };
const _els={}, _get=document.getElementById.bind(document); document.getElementById=id=>_els[id]||(_els[id]=_get(id));
const near=(a,b,e)=>Math.abs(a-b)<=e, high=p=>(ocLen(p)-FM_RE)/1000;
newGame('engineer');

/* --- a company with a Moon rocket --- */
const shut=()=>{ try{ hideModal(); }catch(e){} $('modal').classList.add('hidden'); };
function setup(id){ newGame('engineer'); _gameStarted=true; try{ hideModal(); }catch(e){} state.uiLayer='advanced'; state.money=900; for(const e in ENGINES) state.unlocked[e]=true; RESEARCH.forEach(r=>state.research[r.id]=true); state.lunarArch='lor'; state.year=1969; state.month=6; state.day=10; state.activeMission=id; animEnabled=false; animState=null; _flightResolving=false; state.eraSeen=eraIndexForYear(1969); for(let i=0;i<2;i++){ advanceDays(1); shut(); } }
function send(id,kind,more,crewId){ setup(id); if(crewId){ state.rep=900; hirePersonnel(crewId); state.assignedAstronaut=crewId; } const m=curMission(), h=makeHull({recovery:false},'t'); markHullLaunched(h.id,'t'); const sim=simulateMission(m); sim.legs.forEach(l=>{ l.pass=true; });
  const tx=state.launchTxn=makeLaunchTransactionRecord({id:'ltxM',requestId:'m1',source:'hangar',phase:'settling',missionId:m.id,hullId:h.id,spec:queueSpecSnapshot(m),context:{},applied:{ownership:true,cash:true,stock:true,time:true,pad:true,liftoff:true,cruise:false}});
  const ctx={m,v:computeVehicle(),sim,windowQuality:1,flightExpense:1,routine:false,crewed:m.crew>0,transactionId:'ltxM',outcome:Object.assign({kind,rel:.9,story:'a fault.',failPhase:null,subsystem:null},more),rehearsed:false,famId:null,hullId:h.id,crewId:crewId||null,ab:{rel:0,payoutMult:1},depotUse:0}; _flightResolving=true; const d0=absDay(), m0=state.money; quietFlight(()=>continueLaunch(ctx)); return {ctx,d0,m0,f:moonFlights()[0],P:ctx.moon,tx}; }
const days=(n,stop)=>{ for(let i=0;i<n;i++){ const d=absDay(); advanceDays(1); if(absDay()===d||stop&&stop()) break; } }, gone=()=>!moonFlights().length;

/* the planner, from a push in any direction anywhere on the way */
{ const R=(i=>()=>{ i=Math.imul(i^i>>>15,1|i); i=i+Math.imul(i^i>>>7,61|i)^i; return ((i^i>>>14)>>>0)/4294967296; })(77); let n=0, slow=0; const bad=[]; for(const id of ['luna_orbit','luna_landing','luna_flyby']) for(let q=0;q<60;q++){ const s=send(id,'success'), P=s.P; P.fuel=9000; const t=P.legs[0].t+(P.home-P.legs[0].t)*R()*.97; for(const e of P.ev) if(e.t<t) e.done=true; const u=ocUnit([R()-.5,R()-.5,R()-.5]); if(moonDid(P,'land')&&!moonDid(P,'up')) continue; const x=moonLegAt(P,t), k=[3,30,90][q%3], y={t:x.t,b:x.b,p:x.p,v:ocMix(x.v,u,k)}, t0=Date.now(); moonSee(s.f,y,k); const r=moonAgain(s.f,y); slow=Math.max(slow,Date.now()-t0); n++; let jump=0; for(let j=1;j<P.legs.length;j++) if(P.legs[j].t>y.t) jump=Math.max(jump,ocLen(ocLess(moonPlace({legs:P.legs.slice(0,j)},P.legs[j].t),moonPlace(P,P.legs[j].t))));
    if(!r||P.lost||jump>5||!near(high(moonPlace(P,P.home)),120,3)||!P.ev.every((e,j)=>!j||e.t>=P.ev[j-1].t-1)) bad.push([id,k,x.b,((t/OC_DAY)-P.day).toFixed(2),jump,P.short,P.lost,P.ev.map(e=>e.k+(e.dv||'')).join(' ')]); }
  check('from anywhere on the way there is a whole path that does the job',n>150&&bad.length===0,bad.slice(0,4)); check('worked out without a wait',slow<900,slow); }
console.log(`${pass}/${total} checks passed`); if(pass!==total) process.exitCode=1;
}
