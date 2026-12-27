/* OV-W2: the world map. Where things are, the clock, and the way in and out. */
{
let pass=0,total=0; const check=(n,ok,extra)=>{ total++; if(ok) pass++; else console.log('FAIL',n,extra===undefined?'':extra); };
const _els={}, _get=document.getElementById.bind(document); document.getElementById=id=>_els[id]||(_els[id]=_get(id));
const deg=180/Math.PI, ang=(a,b)=>Math.acos(Math.max(-1,Math.min(1,ocDot(ocUnit(a),ocUnit(b)))))*deg;
const T=(y,m,d,h)=>(Date.UTC(y,m-1,d,h||0)-Date.UTC(1942,0,1))/1000;
newGame('engineer'); state.uiLayer='advanced';

/* the real sky */
{ const t=T(1970,3,7,17.6), a=ang(worldBody('sun',t),worldMoon(t)); check('the Moon covers the Sun at the 1970 eclipse',a<1.2,a); }
{ const t=T(1942,3,3,0.4), a=ang(worldBody('sun',t),worldMoon(t)); check('the Moon is opposite the Sun at the 1942 lunar eclipse',a>178.5,a); }
{ const u=worldUnder(worldBody('sun',T(1942,6,21,12)),T(1942,6,21,12)); check('at midsummer the Sun is over the northern tropic',Math.abs(u.lat-23.44)<.1,u.lat); check('at noon in London the Sun is over London’s meridian',Math.abs(u.lon)<3,u.lon); }
{ let lo=1e12,hi=0; for(let d=0;d<400;d++){ const r=ocLen(worldMoon(d*OC_DAY))/1000; lo=Math.min(lo,r); hi=Math.max(hi,r); } check('the Moon goes between its real nearest and furthest',lo>355000&&lo<371000&&hi>403000&&hi<407500,[lo,hi]); }
{ const p=worldSpot(28.6,-80.6,5e6), u=worldUnder(p,5e6); check('a place on the ground keeps its latitude and longitude',Math.abs(u.lat-28.6)<1e-6&&Math.abs(u.lon+80.6)<1e-6&&Math.abs(u.km)<1e-3,u); }

/* the clock */
{ const d0=absDay(); state.orbitSec=OC_DAY-10; const r=worldPass(20); check('the clock runs past midnight into the next day',r&&absDay()===d0+1&&Math.abs(state.orbitSec-10)<1e-6,[absDay()-d0,state.orbitSec]); const s=state.orbitSec; worldPass(0); check('no time passes when none is asked for',state.orbitSec===s); worldPass(3*OC_DAY); check('three days are three days',absDay()===d0+4&&Math.abs(state.orbitSec-10)<1e-6,[absDay()-d0,state.orbitSec]); }

/* what the company has */
state.year=1969; state.month=6; state.day=15; state.orbitSec=50000; const D=absDay();
const id=nextOrbitAssetId(), hull=makeHull({recovery:false},id); markHullLaunched(hull.id,id);
const craft=appendOrbitAsset({id,hullId:hull.id,name:'Capsule <b>Aurora</b>',kind:'capsule',bodyId:'earth',orbit:{band:'low',inclination:51},interfaces:[orbitAssetPort('capsule')],status:'free',resources:{rendezvousDv:500,fuel:0,power:100},createdAbs:D});
state.activeFlights=[{id:'f2',kind:'logistics',facId:'lunar_base',name:'Supplies',launchAbs:D-2,arriveAbs:D+2,deferred:true}];
const L=worldThings(), get=k=>L.find(x=>x.id===k);
check('the pad, the craft, the flight and the planets are all in it',get('pad')&&get(craft.id)&&get('flight:f2')&&get('moon')&&get('saturn')&&get('sun'));
check('every thing is somewhere, and has a name',L.every(x=>x.name&&x.at(ocNow()).every(Number.isFinite)));
check('every thing has its own id',new Set(L.map(x=>x.id)).size===L.length);
{ const W=get('flight:f2').way, a=ocLen(W.at(W.from))/1000, b=ocLen(ocLess(W.at(W.till),worldMoon(W.till)))/1000; check('a flight to the Moon goes from the Earth to the Moon',a<7000&&b<2500,[a,b]); }
{ const x=get(craft.id), t=ocNow(), p=x.at(t), q=ocAt(craft.path||x.path,t-x.path.t).p; check('the map and the orbit screen agree where a craft is',ocLen(ocLess(p,q))<.01); }

{ state.orbitSec=OC_DAY-10; const d=absDay(), r=worldPass(3*OC_DAY); check('time stops when the company has something to say',modalOpen()?r===false&&absDay()===d+1:r===true,[r,absDay()-d]); hideModal(); $('modal').classList.add('hidden'); }

/* the screen */
{ const before=JSON.stringify(state); check('the map opens',openWorld()===true&&!!worldView); check('it starts at the Cape',worldView.id==='pad'); check('without 3D it is the flat map',worldView.gl||worldView.flat===true);
  worldPick(craft.id); worldShow(true); const h=worldInfo(worldView,ocNow()); check('a craft shows its height, and its speed in the display',h.includes('Height now')&&/\d m\/s|km\/h|mph/.test($('wvStateSpeed').textContent)&&!$('wvState').hidden); check('a craft can be flown from the map',h.includes('worldFlyTo(')); check('a name is made safe',!h.includes('<b>Aurora')&&!worldView.host.innerHTML.includes('<b>Aurora'));
  for(const x of worldView.things){ worldPick(x.id); const t=worldInfo(worldView,ocNow()); check('the panel for '+x.name+' has no broken figures',!/NaN|undefined|Infinity/.test(t),t.slice(0,300)); }
  worldPick('pad'); worldRate(99); check('the speed of time stays on the list',worldView.rate===WORLD_RATES.length-1); worldRate(-4); check('and at the other end',worldView.rate===0);
  check('looking changes nothing in the company',JSON.stringify(state)===before); check('it closes',closeWorld()===true&&!worldView); check('closing twice is harmless',closeWorld()===false); }
{ openWorld(craft.id); check('it opens on the thing asked for',worldView.id===craft.id); worldFlyTo(craft.id); check('flying a craft leaves the map for the orbit screen',!worldView&&!!orbView); closeOrbit(); check('closing that comes back to the map, at the craft',!!worldView&&worldView.id===craft.id); closeWorld(); openOrbit(craft.id); closeOrbit(); check('a craft opened from elsewhere does not open the map',!worldView); }
{ openWorld(craft.id); state.orbitAssets=state.orbitAssets.filter(a=>a.id!==craft.id); worldList(); check('a craft that is gone is let go of',worldView.id==='earth'); closeWorld(); }

/* the building */
{ const b=siteBuildings().find(x=>x.key==='track'); check('the Tracking building opens the map',b&&b.act==='openWorld()'); check('it stands at the Cape with the dishes',ISO_BUILDINGS.find(x=>x.key==='track').type==='dishes'); check('Orbital Ops keeps a building',!!ISO_BUILDINGS.find(x=>x.key==='infra')); const S=ISO_BUILDINGS; let hit=null; for(let i=0;i<S.length;i++) for(let j=i+1;j<S.length;j++) if(Math.abs(S[i].gx-S[j].gx)<(S[i].fw+S[j].fw)/2&&Math.abs(S[i].gy-S[j].gy)<(S[i].fd+S[j].fd)/2) hit=[S[i].key,S[j].key]; check('no two buildings stand in one another',!hit,hit); check('its light says what is up',/on the way|in orbit|live/.test(trackStatus()),trackStatus()); }
console.log(`${pass}/${total} checks passed`); if(pass!==total) process.exitCode=1;
}
