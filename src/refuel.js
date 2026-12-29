/* ---------- OV-X2c: refuelling in orbit ----------
   Two of your own craft that are docked can pump propellant from one to the other, at PUMP_RATE, while the clock runs. A tanker is nothing special: any ship of your own with an engine stage can give what is in its tanks.
   A ship can also go up with its tanks only part full (free.go.fill), and be filled up there by what follows.
   pumpWhy() is the only judge of whether it can be done and pumpRoom() of how much; the screens only show those. The fuel moves as it is pumped, so stopping half way loses nothing. */
const PUMP_RATE=.02; // t a second
const pumpKind=a=>String((ENGINES[a.resources.eng]||{}).prop||'').split(' ')[0];
const pumpName=a=>({'RP-1/LOX':'kerosene and oxygen','LH₂/LOX':'hydrogen and oxygen','LH₂':'hydrogen','CH₄/LOX':'methane and oxygen','Aerozine/N₂O₄':'storable propellant','Alcohol/LOX':'alcohol and oxygen'}[pumpKind(a)]||'another propellant');
const pumpRoom=(from,to)=>Math.max(0,Math.min(from.resources.fuel||0,(to.resources.tank||0)-(to.resources.fuel||0)));
/* Why nothing can be pumped from one to the other, or ''. */
function pumpWhy(from,to){
  if(!from||!to||from.dockedTo!==to.id||to.dockedTo!==from.id||from.status!=='docked') return 'They must be docked first.'; if(!(to.resources.tank>0)) return `${to.name} has no tank for it.`; if(!(from.resources.tank>0)) return `${from.name} has no tank to pump from.`;
  if(pumpKind(from)!==pumpKind(to)) return `${from.name} burns ${pumpName(from)}, and ${to.name} ${pumpName(to)}.`; if(!(from.resources.fuel>.01)) return `${from.name} has nothing left to give.`; return pumpRoom(from,to)>.01?'':`${to.name} is full.`;
}
function pumpMove(from,to,t){ t=Math.min(Math.max(0,t),pumpRoom(from,to)); from.resources.fuel-=t; to.resources.fuel+=t; return t; }
/* All of it at once, from the menus. */
function pumpAll(fromId,toId){ const a=orbitAssetById(fromId), b=orbitAssetById(toId), why=pumpWhy(a,b); if(why) return {ok:false,why}; if(!guardOrdinaryAction('Pumping propellant')) return {ok:false,why:'Ordinary actions are suspended.'}; const t=pumpMove(a,b,Infinity); pumpTold(a,b,t); return {ok:true,tons:t}; }
function pumpTold(a,b,t){ if(t>.005) log('ok',`${a.name} pumped ${t.toFixed(1)} t of propellant into ${b.name}.`); }

/* --- on the orbit screen, with the clock running --- */
function pumpStart(fromId,toId){ const O=_orb, a=orbitAssetById(fromId), b=orbitAssetById(toId), why=pumpWhy(a,b); if(!O) return false; if(why||O.walk){ O.say=why||'Bring the astronaut in first.'; orbShow(true); return false; } O.pump={from:fromId,to:toId,did:0}; O.say=''; if(orbView) orbView.auto=true; O.speed=2; orbShow(true); return true; }
function pumpFly(O,sec){ const P=O.pump, a=orbitAssetById(P.from), b=orbitAssetById(P.to); if(!a||!b||a.dockedTo!==b.id) return pumpEnd(''); P.did+=pumpMove(a,b,PUMP_RATE*sec); if(pumpRoom(a,b)<=1e-6) pumpEnd(a.resources.fuel<=.01?`${a.name} is empty.`:`${b.name} is full.`); }
function pumpEnd(say){ const O=_orb, P=O&&O.pump; if(!P) return; O.pump=null; O.speed=0; const a=orbitAssetById(P.from), b=orbitAssetById(P.to); if(a&&b) pumpTold(a,b,P.did); O.say=`${P.did.toFixed(1)} t pumped. ${say||''}`.trim(); if(orbView) orbLists(); }
/* The two tanks in the panel of docked craft. */
function pumpHTML(a,b){
  const O=_orb, bar=(x,id)=>x.resources.tank>0?`<div class="shop-row"><span>${esc(x.name)}</span><b id="${id}"></b></div><div class="wv-bar"><b id="${id}Bar"></b></div>`:`<div class="shop-row"><span>${esc(x.name)}</span><b>no tank</b></div>`, go=(f,t)=>{ const w=pumpWhy(f,t); return w?'':orbBtn(`Pump into ${esc(t.name)}`,`pumpStart('${f.id}','${t.id}')`); }, both=go(b,a)+go(a,b);
  return `<h3>Propellant</h3>${bar(a,'pumpMe')}${bar(b,'pumpIt')}${O.pump?`<p id="pumpNow"></p><div class="orb-row">${orbBtn('Stop pumping',"pumpEnd('');orbShow(true)")}</div>`:both?`<div class="orb-row">${both}</div>`:`<p class="dim">${esc(pumpWhy(b,a))}</p>`}`;
}
function pumpShow(a){
  const b=a.dockedTo&&orbitAssetById(a.dockedTo); if(!b) return; for(const [x,id] of [[a,'pumpMe'],[b,'pumpIt']]) if(x.resources.tank>0){ orbText(id,`${x.resources.fuel.toFixed(1)} of ${x.resources.tank.toFixed(1)} t · ${orbMs(ocLeft(x))}`); const e=$(id+'Bar'), w=Math.round(clampA(x.resources.fuel/x.resources.tank,0,1)*1000)/10+'%'; if(e&&e.style&&e.style.width!==w) e.style.width=w; }
  const P=_orb.pump; if(P){ const f=orbitAssetById(P.from), t=orbitAssetById(P.to); if(f&&t) orbText('pumpNow',`Pumping into ${t.name}: ${orbTime(pumpRoom(f,t)/PUMP_RATE)} to go.`); }
}

/* --- in the menus --- */
/* What full tanks would give, or null when there is nothing to fill. */
function fullDv(a){ const R=a&&a.resources; return R&&R.tank>0&&R.tank-R.fuel>.5?Math.max(0,R.rendezvousDv)+ocVe(a)*Math.log(1+R.tank/ocDry(a)):null; }
function pumpGoHTML(a){ const f=fullDv(a); return f==null?'':`<div class="shop-row"><span>With full tanks</span><b>${orbMs(f)}</b></div><p class="dim">There is room for ${(a.resources.tank-a.resources.fuel).toFixed(1)} t more. ${orbBtn('Send up a tanker',`tankerFor('${esc(a.id)}')`)}</p>`; }
/* A ship without a crew that burns the same, with what is missing, bound for the same orbit. */
function tankerFor(id){
  const a=orbitAssetById(id); if(!a||!(a.resources.tank>0)||ownTrip(a)) return false; if(!guardOrdinaryAction('Planning a launch')) return false; const E=freeEngines(), e=E.find(x=>x.id===a.resources.eng)||E.find(x=>String(x.prop||'').split(' ')[0]===pumpKind(a)); if(!e){ announceAction(`You have no engine that burns ${pumpName(a)}.`); return false; }
  if(orbView) closeOrbit(true); if(worldView) closeWorld(true); if(modalOpen()&&hideModal()===false) return false; const m=freeNew(`Tanker for ${a.name}`.slice(0,28)); m.free={go:{eng:e.id,prop:clampA(Math.ceil((a.resources.tank-a.resources.fuel)*2)/2,...FREE_PROP)},seats:0,days:1,aim:FREE_WITH+a.id}; freeSync(m); selectMission(m.id); capsuleShow(); render(); announceAction(`${m.name}: now give it a rocket.`); return m;
}
/* The plane of another craft's orbit, and when the pad passes under it today. Null when it is not there to be met. */
const FREE_WITH='with:', freeWith=aim=>String(aim||'').startsWith(FREE_WITH)?orbitAssetById(String(aim).slice(FREE_WITH.length)):null;
function freeWithWay(aim){ const a=freeWith(aim); if(!a||a.bodyId!=='earth'||ownTrip(a)) return null; const n=ocWay(ocPathOf(a)).n, k=180/Math.PI, tilt=Math.acos(clampA(n[2],-1,1))*k, node=Math.atan2(n[0],-n[1])*k; return Object.assign({tilt,node},liftoffMoment(tilt,node,absDay())); }
/* Craft that lie in another plane than the company's usual one. */
const freeWithList=()=>orbitAssetList().filter(a=>a.kind!=='satellite'&&a.bodyId==='earth'&&!ownTrip(a)&&ocWay(ocPathOf(a)).n[2]!=null&&ocDot(ocWay(ocPathOf(a)).n,ocWay(ocPlaced(FM_RE+400000,0,Math.sqrt(FM_MU/(FM_RE+400000)),28.5,0,0)).n)<Math.cos(1*Math.PI/180));
