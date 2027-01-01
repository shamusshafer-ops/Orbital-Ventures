/* ---------- OV-X7d: heat, cold and pressure ----------
   How a lander of your own wears out where it stands. Its inside warms and cools with the ground and the air round it, and too hot, too cold or too much pressure wear it out bit by bit: 0 is new, 1 is the end of it.
   endure() is the only judge: the list of places, the panel of one that stands, the workshop and the end itself all read it. It steps through the days and nights of that very place, and there is no chance in it. Nothing of it is stored but when it landed.
   Heat in kWh, power in kWh a day, degrees C, bar. A lander has only what is on it: a part of the group Protection says what it does in its own fields:
     leak: what it leaves of the heat that passes the walls, where there is no air; leakAir: the same in thick air. sheds: kWh a day it radiates away, never in thick air. soaks: kWh it takes up before the inside gets hotter. warm: kWh a day it gives, always. holds_: bar. cools: kWh a day it pumps out, for END.pump kWh of power each.
   The missions' own landings (landing.js) are judged by the mission, and none of this touches them. */
const END={leak:.012,soak:.009,start:20,hot:70,cold:-40,heat:-20,sheds:.96,hold:3,crush:.0125,burn:40,freeze:1e4,thick:1,rust:120,pump:4,look:400,wake:.12}; // kWh a day for each degree; kWh to warm it by one; C it starts at, too hot, too cold, and what the heaters keep; kWh a day a bare hull radiates; bar a bare hull holds; wear an hour for each time that is passed; C over `hot` that end it in an hour, and C under `cold`; bar that count as thick air; days hot thick air leaves any lander; kWh of power to pump out one of heat; days looked ahead; how full the batteries must be to wake it
/* What a design brings. A crew's cabin is larger: more wall, and more to warm. */
function endureKit(design){
  const D=design||ROBOT_STOCK, crew=!landerRobot(D), k={leak:1,leakAir:1,sheds:END.sheds,soaks:0,warm:0,hold:END.hold,cools:0,own:0,big:crew?[1.5,3]:[1,1],use:0,stored:0,gen:0}; for(const p of D.parts){ const d=landerPart(D,p.def); if(!d) continue; for(let i=0;i<p.n;i++){ if(d.leak){ k.leak*=d.leak; k.leakAir*=d.leakAir; } k.sheds+=d.sheds||0; k.soaks+=d.soaks||0; k.warm+=d.warm||0; k.cools+=d.cools||0; if(d.holds_) k.hold=Math.max(k.hold,d.holds_*(crew?.1:1)); if(/^(rtg|reactor)$/.test(p.def)) k.own+=d.gen||0; } }
  const B=landerStay(D); return Object.assign(k,{use:B.use,stored:B.stored,gen:B.gen,crew});
}
/* Bar at a height in metres over the usual level, and how much cooler it is up there. Only Venus has air enough for it to matter. */
const END_AIR={venus:[15900,.0077],titan:[21000,.001]};
const groundBar=(b,high)=>{ const P=GROUND_HEAT[b][2], A=END_AIR[b]; return A?P*Math.exp(-(high||0)/A[0]):P; }, endureCooler=(b,high)=>END_AIR[b]?END_AIR[b][1]*(high||0):0;
function groundTemp(b,site,t,high){ const [day,night]=GROUND_HEAT[b], less=END_AIR[b]?endureCooler(b,high==null?groundHigh(b,site):high):0, sun=Math.sin(groundSun(b,site,t)*Math.PI/180); return (sun<=0?night:Math.max(night,(day+273)*Math.pow(sun,.25)-273))-less; }
/* Everything from second t on: {temp, bar, hours: Infinity when nothing ends it, why, S: how it is at the end, pts when `keep`: {t, in, wear, full: 0 to 1, asleep, run: the cooler}}. hurt: it came down hard. till: no farther than this second. */
function endure(b,site,t,design,o){
  o=o||{}; const K=o.kit||endureKit(design), high=groundHigh(b,site), P=groundBar(b,high), thick=P>=END.thick, far=ocLen(ocLess(worldBody('sun',t),worldBody(b,t)))/WORLD_AU, dim=(b==='venus'?.02:b==='titan'?.1:1)/(far*far), sunny=Math.max(0,K.gen-K.own), leak=END.leak*K.big[0]*(lakeDeep(b,site)>LAKE_TELL?LAKES[b].chill:1)/* liquid draws more heat than air */*(thick?K.leakAir*(1+P/92):K.leak), soak=END.soak*K.big[1], temp=groundTemp(b,site,t,high), pts=[], by={heat:0,cold:0,press:0,rust:0,hurt:0};
  const S={t,from:t,awake:0,in:END.start,wear:o.hurt?.5:0,full:K.stored,salt:0,asleep:false,run:0}, note=()=>{ if(o.keep) pts.push({t:S.t,awake:S.awake,in:S.in,wear:Math.min(1,S.wear),full:K.stored?S.full/K.stored:0,asleep:S.asleep,run:S.run}); }, out=(hours,why)=>({temp,bar:Math.round(P*(P>10?1:100))/(P>10?1:100),hours,why,S,pts}), end=o.till||t+END.look*OC_DAY; note();
  const worst=()=>{ const k=Object.keys(by).reduce((a,q)=>by[q]>by[a]?q:a); return by.press>by.heat*.2&&by.heat>by.press*.2?'the heat and the pressure':{heat:'the heat',cold:'the cold',press:'the pressure',rust:'the hot gas',hurt:'damage from its hard landing'}[k]; };
  while(S.t<end){
    const age=S.t-t; let dt=Math.min(end-S.t,age<2*OC_DAY?600:age<30*OC_DAY?3600*2:3600*6); if(S.in>END.hot-5&&dt>1800) dt=1800; const T=groundTemp(b,site,S.t,high), up=Math.max(0,Math.sin(groundSun(b,site,S.t)*Math.PI/180)), make=K.own+sunny*dim*Math.min(1,up*2);
    /* heat that comes in, kWh a day, and what is done about it */
    let q=leak*(T-S.in)+K.warm; if(!thick&&S.in>END.start) q-=K.sheds*Math.min(1,(S.in-END.start)/30); let need=S.asleep?0:K.use, chill=0; S.run=0;
    if(!S.asleep){ if(K.cools&&S.in>END.start&&q>0){ S.run=Math.min(K.cools,q+(S.in-END.start)*.05); need+=S.run*END.pump; q-=S.run; } if(S.in<=END.heat&&q<0){ chill=-q; need+=chill; q=0; } }
    const was=S.full; S.full=Math.min(K.stored,S.full+(make-need)*dt/OC_DAY); if(!S.asleep&&S.full<=0&&make<need){ if(S.run&&make+was*OC_DAY/dt>=need-S.run*END.pump&&make>=K.use){ q+=S.run; S.run=0; S.full=0; } /* the cooler stops first */ else { S.asleep=true; S.full=0; S.run=0; if(K.crew&&o.seats) return note(),out((S.t-t)/3600,chill>K.use*.3?'the cold':'its power running out'); if(!K.gen) return note(),out((S.t-t)/3600,chill>K.use*.3?'the cold':'its power running out'); /* nothing will ever fill them again */ } }
    else if(S.asleep&&K.stored&&S.full>=K.stored*END.wake&&make>0) S.asleep=false;
    /* the inside: toward where this would settle, so that long steps stay true */
    const rate=(leak+(!thick&&S.in>END.start?K.sheds/30:0))/soak, k=rate*dt/OC_DAY, dT=q/soak*(k>1e-6?(1-Math.exp(-k))/rate:dt/OC_DAY); if(dT>0&&S.in>=30&&S.salt<K.soaks){ S.salt=Math.min(K.soaks,S.salt+dT*soak); } else if(dT<0&&S.salt>0) S.salt=Math.max(0,S.salt+dT*soak); else S.in+=dT; if(chill&&S.in<END.heat) S.in=Math.max(S.in,END.heat);
    const h=dt/3600, add=(why,x)=>{ if(x>0){ S.wear+=x; by[why]+=x; } }; add('heat',Math.max(0,S.in-END.hot)/END.burn*h); add('cold',Math.max(0,END.cold-S.in)/END.freeze*h); add('press',Math.max(0,P/K.hold-1)*END.crush*h); if(thick&&T>200) add('rust',h/24/END.rust); if(o.hurt) add('hurt',h/24/60); S.t+=dt; if(!S.asleep) S.awake+=dt; if(S.wear>=1){ note(); return out((S.t-t)/3600,worst()); } note();
  }
  if(o.till) return out(Infinity,''); const w=S.wear-(o.hurt?.5:0); return w>.02?out((S.t-t)/3600*(1-(o.hurt?.5:0))/w,worst()):out(Infinity,'');
}
const groundLife=(b,site,t,design)=>endure(b,site,t,design);
/* The same for a crew: their air, water and power count too. The cabin is stocked for two. A hard landing breaks stores as well. */
function groundStay(b,site,t,design,seats,hurt){ const L=endure(b,site,t,design,{seats,hurt}); if(!seats) return L; const B=landerStay(design), h=Math.min(B.most,...Object.values(B.lasts).map(d=>d*2/Math.max(2,seats)))*24*(hurt?.5:1); return h<L.hours?Object.assign(L,{hours:h,why:'their supplies running out'}):L; }
const groundLasts=h=>h===Infinity?'years':h<3?`${Math.round(h*60)} minutes`:h<48?`${Math.round(h)} hours`:h<24*90?`${fI(Math.round(h/24))} days`:h<24*800?`${fI(Math.round(h/24/30))} months`:'years';

/* --- one that stands --- */
const _endured=new WeakMap();
/* How one in state.landed is at second t: {in, wear, full, asleep, run}, or null for one from before this was known. */
function endureNow(s,t){
  if(s.sec==null||s.gone) return null; let W=_endured.get(s); if(!W||W.high!==s.high) _endured.set(s,W={high:s.high,pts:endure(s.body,s.at,s.sec,s.design,{keep:true,hurt:s.hurt,seats:s.crew&&s.crew.seats}).pts}); const P=W.pts; let i=0, j=P.length-1; if(t>=P[j].t) return P[j]; while(j-i>1){ const m=i+j>>1; if(P[m].t<=t) i=m; else j=m; } const a=P[i], c=P[j], k=clampA((t-a.t)/Math.max(1,c.t-a.t),0,1), x=q=>a[q]+(c[q]-a[q])*k; return {t,in:x('in'),wear:x('wear'),full:x('full'),asleep:a.asleep,run:a.run,awake:x('awake')};
}
/* Seconds it has been awake by second t. After the days that were looked ahead it goes on as before. */
function endureAwake(s,t){ if(s.sec==null) return 0; const N=endureNow(s,t); if(!N) return 0; const all=N.t-s.sec; return t>N.t&&all>0?N.awake*(t-s.sec)/all:N.awake; }
const endureWear=w=>w<.005?'not at all':w<.25?'a little':w<.6?'worn':w<.85?'badly worn':'nearly gone';
/* For the panel. */
function endureRows(s,t,row){ const N=endureNow(s,t); if(!N) return ''; const P=Math.round(N.wear*100); return row('Inside it',`${Math.round(N.in)} °C`)+row('Wear',P<1?'none':`${P}%, ${endureWear(N.wear)}`)+(N.asleep?`<p class="shop-warn">Asleep: its batteries are empty${endureKit(s.design).gen?'. It wakes when there is light enough':''}.</p>`:N.run?row('Cooling machine','running'):''); }

/* --- in the workshop --- */
/* A place that says something about each world: near the equator, an hour or so after sunrise. */
const _endureSpots={};
function endureSpot(b,t){ const key=b+Math.floor(t/OC_DAY); if(_endureSpots[key]) return _endureSpots[key]; let best=null; for(let lon=-180;lon<180;lon+=3){ const s={lat:8,lon}, h=groundSun(b,s,t), rises=groundSun(b,s,t+Math.abs(groundSpin(b)?20/(Math.abs(groundSpin(b))*180/Math.PI):3600))>h, w=Math.abs(h-15)+(rises?0:60); if(!best||w<best.w) best={w,s}; } return _endureSpots[key]=best.s; }
const END_WORLDS=['moon','mercury','venus','mars','belt','io','europa','titan','triton','pluto'];
const _endureTable={key:'',L:null};
function endureTable(design,t){ const key=JSON.stringify([design.base,design.cabin,design.mat,design.stay,design.parts.map(p=>p.def+p.n).sort(),partWire(),Math.floor(t/OC_DAY)]); if(_endureTable.key===key) return _endureTable.L; const kit=endureKit(design); _endureTable.key=key; return _endureTable.L=END_WORLDS.map(b=>Object.assign({b},endure(b,endureSpot(b,t),t,design,{kit,seats:kit.crew?2:0}))); }
/* What helps most against the end it now meets, one part after another, until it lasts `days` or nothing more helps. A part must be known, and have room. A cooling machine does nothing without power and thick walls, so that whole set is tried as well. */
const END_TRY=['foil_wrap','packing','pellets','radiator','salt_block','deep_shell','cooler','rtg','battery_li','battery','solar'], END_SETS=[[],['deep_shell','packing','packing','cooler','rtg','rtg'],['deep_shell','packing','packing','cooler','reactor']];
function endureGuard(design,b,t,days){
  const site=endureSpot(b,t), lasts=d=>endure(b,site,t,d).hours, can=(d,id)=>LANDER_PARTS[id]&&landerOpen(LANDER_PARTS[id])&&landerPut(d,id,1), tries=END_SETS.map(set=>{ let d=landerCopy(design); const added=[]; for(const id of set){ if(id!=='rtg'&&d.parts.some(p=>p.def===id)&&id!=='packing') continue; if(!can(d,id)) return null; added.push(id); } let now=lasts(d);
    for(let i=0;i<12&&now<days*24;i++){ let best=null; for(const id of END_TRY){ const e=landerCopy(d); if(!can(e,id)) continue; const h=lasts(e), w=(Math.min(h,days*24)/now-1)/Math.pow(landerPart(e,id).mass,.25); if(h>now*1.02&&(!best||w>best.w)) best={w,e,h,id}; } if(!best) break; d=best.e; now=best.h; added.push(best.id); } return {d,hours:now,added}; }).filter(Boolean);
  return tries.reduce((a,x)=>Math.min(x.hours,days*24)>Math.min(a.hours,days*24)*1.1?x:a);
}
let _endureFor='venus';
function endureHTML(design,t){
  const L=endureTable(design,t), end=24*60, w=h=>h===Infinity?100:clampA(100*Math.log(1+h*2)/Math.log(1+end*2),2,100); return `<h3>How long it lasts</h3><div class="life">${L.map(x=>`<div class="life-row${x.hours<6?' bad':x.hours<72?' thin':''}" title="${esc(x.why?`Then ${x.why} ${/its power/.test(x.why)?'stops it':'ends it'}.`:'Nothing there ends it.')}"><span>${esc(groundName(x.b).replace(/^the /,'The '))}</span><i><b style="width:${w(x.hours).toFixed(0)}%"></b></i><em>${groundLasts(x.hours)}</em></div>`).join('')}<p>${esc(`By its end it would send home about ${END_WORLDS.filter(b=>b==='moon'||b==='venus'||b==='mars').map(b=>`${findSay(findEst(b,endureSpot(b,t),design,design&&!landerRobot(design)?2:0,L.find(x=>x.b===b)))} science from ${groundName(b)}`).join(', ').replace(/, ([^,]*)$/,' and $1')}. Instruments and tools for the surface raise that.`)}</p><p>${esc(lakeShopSay(design||ROBOT_STOCK))}</p><p>${esc((x=>`Landed in the morning, near the equator. On Venus: ${groundLasts(x.hours)}${x.why?`, then ${x.why} ${/its power/.test(x.why)?'stops':'ends'} it`:''}. High ground there is cooler.`)(L.find(x=>x.b==='venus')))}</p></div>
  <div class="shop-fly"><select aria-label="World" onchange="_endureFor=this.value">${END_WORLDS.map(b=>`<option value="${b}" ${b===_endureFor?'selected':''}>${esc(groundName(b).replace(/^the /,'The '))}</option>`).join('')}</select><button type="button" class="btn ghost" onclick="shopGuard()">Protect it for this world</button></div>`;
}
function shopGuard(){ const S=landerShop; if(!S) return false; const G=endureGuard(S.design,_endureFor,ocNow(),180), n={}; for(const id of G.added) n[id]=(n[id]||0)+1; if(!G.added.length){ shopSay(G.hours>=180*24?'It lasts there as it is.':'Nothing you know of helps there. Research more, or make room.'); return false; } return shopKeep(G.d,`Protected for ${groundName(_endureFor)}: ${groundLasts(G.hours)} now.`); }
