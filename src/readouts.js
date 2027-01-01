/* The readouts (OV-UI1): one window of figures for every flight, on the launch, the orbit screen and the world map alike.
   readFacts() is the only judge of what there is to read: a list of sections, each {id, title, head, note, rows: [[label, value, bad]]}. It only reads the flight, and leaves out what the game does not know.
   A section folds away, can have a window of its own, or can be left out altogether; any line can be pinned to the top. Windows are moved by their title bar and made bigger by their corner.
   "Arrange" does the same for the panels that were there already. The colours are sets of names in shell.html (body[data-read]). All of it is kept on this computer, never in the save. */
const READ_LOOKS={clear:'White on black',amber:'Amber',green:'Green',paper:'Dark on light',blue:'Blue, as before'}, READ_KEY='ov_readouts';
const READ_TITLES={target:'Other craft',path:'Path',weight:'Weight and fuel',engine:'Engine',stages:'Stages',temp:'Temperatures',air:'Air',gravity:'Gravity',place:'Place and light',world:'The world below'};
const READ_PANELS={launch:[['#flight3dReadout','Flight'],['#flightNav','Instruments'],['#flightHand','By hand']],orbit:[['.orb-left','The orbit'],['.orb-right','Controls'],['#orbState','Instruments'],['#orbMap','Map']],map:[['.wv-left','List'],['#wvSide','Details'],['#wvFoot','Instruments']]};
const READ_START={launch:[-272,12],orbit:[256,62],map:[220,62]}, READ_MIN=.7, READ_MAX=2.6; // where the window begins on each screen (below zero: from the right), and its limits in size
const readFresh=()=>({look:'clear',shut:false,size:1,at:{},open:{},out:{},hide:{},pins:[],panels:{}});
/* What was kept, with anything broken in it left out. */
function readKept(raw){
  const R=readFresh(); let o=null; try{ o=JSON.parse(raw||'null'); }catch(e){} if(!o||typeof o!=='object') return R; const n=x=>typeof x==='number'&&Number.isFinite(x), box=x=>x&&n(x.x)&&n(x.y)?{x:x.x,y:x.y,k:n(x.k)?Math.max(READ_MIN,Math.min(READ_MAX,x.k)):1}:null;
  if(READ_LOOKS[o.look]) R.look=o.look; R.shut=!!o.shut; for(const k of ['open','hide']) for(const s in o[k]||{}) if(READ_TITLES[s]&&o[k][s]) R[k][s]=true; for(const k of ['at','out','panels']) for(const s in o[k]||{}){ const b=box(o[k][s]); if(b&&(k!=='out'||READ_TITLES[s])) R[k][s]=b; } if(n(o.size)) R.size=Math.max(READ_MIN,Math.min(READ_MAX,o.size)); if(Array.isArray(o.pins)) R.pins=o.pins.filter(p=>typeof p==='string').slice(0,20); return R;
}
let readSet=readFresh(); try{ readSet=readKept(localStorage.getItem(READ_KEY)); }catch(e){}
const readKeep=()=>{ try{ localStorage.setItem(READ_KEY,JSON.stringify(readSet)); }catch(e){} };

/* --- in words --- */
const rdN=(x,d)=>(Number(x)||0).toLocaleString('en-US',{minimumFractionDigits:d||0,maximumFractionDigits:d||0}), rdT=kg=>kg<1000?rdN(kg)+' kg':rdN(kg/1000,kg<1e5?2:1)+' t', rdF=n=>n<1e6?rdN(n/1000,n<1e4?2:n<1e5?1:0)+' kN':rdN(n/1e6,2)+' MN', rdMs=v=>rdN(v)+' m/s', rdA=(x,d)=>rdN(x,d==null?2:d)+'°';
const rdC=k=>{ const c=Math.round(k-273.15); return (c<0?'−':'')+rdN(Math.abs(c))+' °C'; }, rdKm=m=>(m<0?'−':'')+(Math.abs(m)<1e7?rdN(Math.abs(m)/1000,Math.abs(m)<1e6?1:0)+' km':Math.abs(m)<1e9?rdN(Math.abs(m)/1000)+' km':rdN(Math.abs(m)/1e9,1)+' million km'), rdG=a=>rdN(a,a<1?3:2)+' m/s²';

/* --- how hot --- */
/* Every figure is what a surface settles at if things stay as they are: thin skin soon, thick metal later. */
const RD_SB=5.670374e-8, RD_PAINT=[.3,.85], RD_TIP=.3, RD_SIDE=10, RD_SUN=1361, RD_AU=1.495978707e11; // white paint: sunlight taken in, heat given off; m, how round the tip is; m, how far back along the side
const RD_GLOW={earth:[239,.3],moon:[0,.12],mars:[125,.25],belt:[60,.09],jupiter:[13.6,.5],saturn:[4.6,.34],mercury:[2116,.07],venus:[160,.76],uranus:[.7,.3],neptune:[.7,.29],pluto:[.07,.6]}; // W/m² of warmth a world gives off, and how much sunlight it throws back. The Moon and Mercury have no air to spread it: worked out below
/* A skin that takes heat from the rushing air and glows it away. h: W for each m² and degree; hot: what the air would heat it to at most. */
function readSkin(h,hot,air){ let lo=Math.min(air,hot), hi=Math.max(air,hot); for(let i=0;i<50;i++){ const T=(lo+hi)/2; if(h*(hot-T)>RD_PAINT[1]*RD_SB*(T**4-air**4)) lo=T; else hi=T; } return (lo+hi)/2; }
/* The tip (Sutton and Graves) and the side (a flat plate with rough flow) in the air at a height in km, at a speed in m/s. Null where the air is too thin to say. */
function readHot(km,v){
  if(km>=100) return null; const a=fmAir(km*1000), T=a.a*a.a/(FM_GAMMA*FM_R), M=v/a.a, hot=r=>T*(1+r*.2*M*M), top=hot(1), side=hot(.89); if(v<30) return {air:T,tip:T,side:T,most:T};
  const q=EN_SUTTON*Math.sqrt(a.rho/RD_TIP)*v**3, film=(T+side)/2, mu=1.458e-6*Math.pow(film,1.5)/(film+110.4), rho=a.rho*T/film, st=.0287*Math.pow(Math.max(1,rho*v*RD_SIDE/mu),-.2)*1.15; return {air:T,tip:readSkin(q/Math.max(1,top-T)+2,top,T),side:readSkin(st*rho*v*1005,side,T),most:top};
}
/* In space: the side in the sun, the side to the world below, and a ship that turns slowly and warms evenly. sun: W/m²; day: how high the Sun stands over the ground below, -1 to 1; near: how much of the view that world fills. */
function readCold(b,sun,lit,day,near){
  const [take,give]=RD_PAINT, w=RD_GLOW[b]||[0,0], warm=b==='moon'||b==='mercury'?Math.max(5,(1-w[1])*sun*Math.max(0,day)):w[0], back=w[1]*sun*Math.max(0,day), heat=q=>Math.pow(Math.max(.01,q)/(give*RD_SB),.25), below=near*(give*warm+take*back); return {sunny:lit>.01?heat(take*sun*lit+below/2):null,below:heat(below),even:heat(take*sun*lit/4+below/2)};
}

/* --- the sections --- */
const readSec=(id,head,rows,note)=>({id,title:READ_TITLES[id],head,rows:rows.filter(Boolean),note:note||''});
function readGravity(mu,r,R,name,kg,v){ const g=mu/(r*r); return readSec('gravity',rdG(g),[['Here',rdG(g)],['Of what we weigh at home',rdN(g/FM_G0*100,1)+'%'],['On the ground',rdG(mu/(R*R))],kg?['The craft weighs here',rdF(kg*g)]:null,['To stay in a round orbit here',speedText(Math.sqrt(mu/r))],['To leave '+name+' from here',speedText(Math.sqrt(2*mu/r))],v!=null?['Short of leaving by',v>=Math.sqrt(2*mu/r)?'it is leaving':speedText(Math.sqrt(2*mu/r)-v)]:null]); }
function readAir(km,v,extra){ const a=fmAir(km*1000), f=flightAir(km), M=v/a.a, thin=!(a.rho>0); return readSec('air',thin?'none':airText(f.pa),[['Pressure',airText(f.pa)],['Density',thin?'none':a.rho>=.001?a.rho.toFixed(a.rho<.1?4:3)+' kg/m³':a.rho.toExponential(1).replace('e-','×10⁻').replace(/⁻(\d+)$/,(_,d)=>'⁻'+[...d].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''))+' kg/m³'],f.c==null?null:['Temperature',rdC(f.c+273.15)],km<86?['Speed of sound',speedText(a.a)]:null,km<86?['Mach number',M.toFixed(2)]:null,['Push of the air',airText(.5*a.rho*v*v).replace('vacuum','none')],...(extra||[])]); }
/* A path round any world, from place and speed (m, m/s). */
function readPath(mu,R,p,v,pole,body){
  const r=ocLen(p), V=ocLen(v), h=ocCross(p,v), H=ocLen(h), E=V*V/2-mu/r, a=-mu/(2*E), up=ocDot(p,v)/r, ev=ocLess(ocTimes(ocCross(v,h),1/mu),ocTimes(p,1/r)), e=ocLen(ev), n=ocUnit(h), near=H*H/mu/(1+e), closed=E<0, far=a*(1+e), lap=closed?2*Math.PI*Math.sqrt(a*a*a/mu):0, D=180/Math.PI;
  let node=ocCross(pole,n); const flat=ocLen(node)<1e-6, X=ocUnit(ocLess([1,0,0],ocTimes(pole,pole[0]))), Y=ocCross(pole,X), turn=(q,x,y)=>(Math.atan2(ocDot(q,y),ocDot(q,x))*D+360)%360; node=flat?X:ocUnit(node); const side=ocCross(n,node), eU=e>1e-5?ocUnit(ev):node, nu=turn(p,eU,ocCross(n,eU));
  let toNear=null, toFar=null; if(closed){ const x=nu/D, ec=2*Math.atan2(Math.sqrt(1-e)*Math.sin(x/2),Math.sqrt(1+e)*Math.cos(x/2)), M=((ec-e*Math.sin(ec))/(2*Math.PI)+1)%1; toNear=(1-M)*lap; toFar=((1.5-M)%1)*lap; }
  const deep=near<R;
  return {closed,near:near-R,far:closed?far-R:Infinity,lap,e,tilt:Math.acos(clampA(ocDot(n,pole),-1,1))*D,rows:[['Speed',speedText(V)],['Climbing',(up<-.5?'−':'')+speedText(Math.abs(up))],['Height',rdKm(r-R)],['Highest point',closed?rdKm(far-R):'it is leaving'],closed?['Time to it',orbTime(toFar)]:null,closed?['Speed there',speedText(H/far)]:null,['Lowest point',deep?rdKm(near-R)+', in the ground':rdKm(near-R),deep],closed&&!deep?['Time to it',orbTime(toNear)]:null,['Speed at the lowest point',deep?'':speedText(H/near)],closed?['One lap',orbTime(lap)]:null,['Out of round',e.toFixed(4)],closed?['Half its length',rdKm(a)]:null,['Tilt',rdA(Math.acos(clampA(ocDot(n,pole),-1,1))*D)],flat?null:['Crosses the equator at',rdA(turn(node,X,Y),1)],e>1e-4&&!flat?['Lowest point, past that',rdA(turn(eU,node,side),1)]:null,e>1e-4?['Now, past the lowest point',rdA(nu,1)]:null].filter(x=>x&&x[1]!=='')};
}

/* A launch, or the way home, in the film. */
function readLaunch(s){
  if(!s) return []; const phase=s.phase, out=[], P=s.vehicle&&s.vehicle.physics;
  if(phase==='reentry'){
    let r=null; try{ r=cape3dReentryProfile(s); }catch(e){} if(!r||r.lost) return []; const km=Math.max(0,r.altitudeKm), v=r.speedMps||0, a=fmAir(km*1000), T=a.a*a.a/(FM_GAMMA*FM_R);
    out.push(readSec('path',infoKm(km),[['Height',infoKm(km)],['Speed',speedText(v)],r.splash?null:['Slowing at',rdN(r.g,1)+' g'],r.toGoKm>=1?['Still to go',infoKm(r.toGoKm)]:null,['Time in the air',flightTimeText(r.t)]]),readSec('temp',r.drogue>0||r.splash?rdC(T):rdC(r.shieldC+273.15),[r.drogue>0||r.splash?null:['Heat shield',rdC(r.shieldC+273.15),r.shieldC>2000],km<100?['Air outside',rdC(T)]:null]),readAir(km,v),readGravity(FM_MU,FM_RE+km*1000,FM_RE,'the Earth',0,null)); return out;
  }
  if(!P||!/^(pad|ascent|suborbital|orbit)$/.test(phase)||s.effects&&s.effects.ascentFailure) return []; const orbit=phase==='orbit'; let q=null, plan=null; try{ q=cape3dLaunchProfile(s); plan=q&&q.trajectory||cape3dTrajectoryPlan(P,{isOrbital:!!(s.isOrbital||s.isCislunar),reqDv:s.reqDv||0}); }catch(e){} if(!plan||!q&&!orbit) return [];
  const o=orbit?flightOrbitTelemetry(s):null; if(orbit&&!o.visible) return []; const km=orbit?cape3dOrbitProfile(s).altitude:Math.max(0,q.altitudeKm||0), v=orbit?o.velocity:phase==='pad'?0:q.speedMps||0, r=FM_RE+km*1000, d=flightTanksAt(plan,P,phase==='pad'?0:orbit||q.coast?1e9:q.t), g=FM_MU/(r*r);
  const F=orbit?{ap:o.apoapsis,pe:o.periapsis}:phase==='pad'?null:flightPathNow(s,q); out.push(readSec('path',infoKm(km),[['Height',infoKm(km)],[orbit||q.coast?'Speed':'Speed through the air',speedText(q&&q.coast?q.coast.orbitMps:v)],F?['Highest point',infoKm(F.ap)]:null,F&&F.toAp!=null?['Time to it',flightTimeText(F.toAp)]:null,F?['Lowest point',infoKm(F.pe)]:null,F&&F.pe>0&&F.period?['One lap',flightTimeText(F.period)]:null,orbit?['Tilt',rdA(o.inclination,1)]:null,orbit?null:['Along the ground',infoKm(Math.max(0,q.downrangeKm||0))],orbit||phase==='pad'?null:['Nose above level',rdA(90+(q.pitch||0)*180/Math.PI,1)],orbit||!(v>5)||q.pathUp==null?null:['Path above level',rdA(q.pathUp*180/Math.PI,1)]]));
  let kg=0; if(d){
    const veh=plan._tanks||fmVehicleOf(P), st=veh.stages[d.stage], B=d.boosting?veh.boosters:null, top=d.rows.length-(veh.boosters?1:0)-1-d.stage, row=d.rows[top], live=phase==='pad'?1:P&&q&&q.trajectory&&q.trajectory.live?(d.level==null?1:d.level):flightLevelAt(plan,q&&q.t||0), pr=fmAir(km*1000).p, k=pr>=FM_P0?0:1-pr/FM_P0, on=d.on&&!orbit&&!(q&&q.coast)||phase==='pad'; kg=d.mass; const prop=d.left+(B?d.bl:0);
    const push=(e,lv)=>Math.max(0,e.thrustSL+(e.thrustVac-e.thrustSL)*k-(1-lv)*e.thrustVac), isp=e=>e.ispSL+(e.ispVac-e.ispSL)*k, Fm=push(st,live), Fb=B?push(B,1):0, all=Fm+Fb, flow=st.thrustVac?(st.thrustSL+(st.thrustVac-st.thrustSL)*k)/(isp(st)*FM_G0)*live:0, fb=B?Fb/(isp(B)*FM_G0):0, name=(ENGINES[P.stages[d.stage].engine]||{}).name, what='Stage '+(d.stage+1);
    out.push(readSec('weight',rdT(kg),[['Whole rocket now',rdT(kg)],['With '+(B?'these tanks':'this stage')+' empty',rdT(kg-prop)],['Fuel left in '+(B?'them':'it'),rdT(prop)],P.liftoff?['At lift-off',rdT(P.liftoff*1000)]:null,[what+', full',rdT(st.dry+st.prop)],[what+', empty',rdT(st.dry)],B?['Boosters, full',rdT(B.dry+B.prop)]:null,B?['Boosters, empty',rdT(B.dry)]:null,['Payload',rdT((P.payload-(P.fairingMass||0))*1000)],P.fairingMass?[P.lid==='tower'?'Escape tower':'Cover',rdT(P.fairingMass*1000)]:null,['Speed still in the tanks',rdMs(d.dv)]]));
    out.push(readSec('engine',on?(all/(kg*g)).toFixed(2)+' × weight':'off',[name?['Engine',(P.stages[d.stage].count>1?P.stages[d.stage].count+' × ':'')+name]:null,['Now',on?'burning':'off'],on?['Thrust',rdF(all)]:null,['Full thrust in space',rdF(st.thrustVac+(B?B.thrustVac:0))],on?['Thrust to weight',(all/(kg*g)).toFixed(2),all<kg*g&&km<5]:null,on?['Speeding up by the engine',rdN(all/kg/FM_G0,2)+' g']:null,on?['Most at the end of this burn',rdN(st.thrustVac*live/Math.max(1,(B?kg-B.dry-B.prop:kg)-d.left)/FM_G0,1)+' g']:null,['Specific impulse here',rdN(isp(st))+' s'],on?['Fuel burnt',rdN(flow+fb,flow+fb<100?1:0)+' kg/s']:null,on&&flow?['This stage burns for',flightTimeText(d.left/flow)]:null,on&&fb?['Boosters burn for',flightTimeText(d.bl/fb)]:null,['Throttle',Math.round(live*100)+'%']]));
    out.push(readSec('stages',rdMs(d.dv),[...d.rows.map(x=>[x.name,x.gone?'gone':`${rdMs(x.dv)}, ${Math.round(x.part*100)}% full`]),['All together',rdMs(d.dv)]]));
  }
  const H=orbit||q.coast?null:readHot(km,v); if(H) out.push(readSec('temp',rdC(H.tip),[['Tip of the nose',rdC(H.tip),H.tip>1100],['Side of the hull',rdC(H.side),H.side>450],['Air outside',rdC(H.air)],['Air stopped against it',rdC(H.most)]],'What thin skin settles at. Thick metal warms more slowly. Red is hot enough to weaken it.'));
  out.push(readAir(km,v,orbit||q.coast||!(plan.maxQKpa>0)?[]:[['Hardest push of this climb',rdN(plan.maxQKpa,1)+' kPa']]),readGravity(FM_MU,r,FM_RE,'the Earth',kg,null)); return out;
}

/* A craft in space, on the orbit screen or the map. S and x are those of status.js. V: the map, when it is that. */
const readPole=b=>b==='earth'?[0,0,1]:b==='mars'?MARS_POLE:worldEq([0,0,1]);
function readSpace(S,x,V){
  if(!S) return []; const out=[], b=S.b, t=S.t, name=STATE_OF[b], mu=moonMu(b), R=b==='earth'?FM_RE:WORLD_SIZE[b]*1000, r=ocLen(S.p), D=180/Math.PI, W=x.way, P=x.kind!=='lander'&&W&&W.moon, own=x.rec&&isOwn(x.rec)?ownCraft(x.rec):null, a=x.asset||own, orb=_orb&&_orb.id===x.id&&!V?_orb:null, hand=V&&V.hand&&V.hand.rec===x.rec?V.hand:null;
  if(orb&&orb.target){ const o=ocThing(orb.target); if(o){ const q=ocThingAt(o,t), dp=ocLess(q.p,S.p), dv=ocLess(q.v,S.v), away=ocLen(dp), close=-ocDot(dp,dv)/Math.max(1,away); out.push(readSec('target',orbGap(away),[['Name',o.name],['Away',orbGap(away)],['Speed between you',orbMs(ocLen(dv))],[close>=0?'Closing at':'Drawing apart at',orbMs(Math.abs(close))],['Tilted apart',rdA(Math.acos(clampA(ocDot(ocUnit(ocCross(S.p,S.v)),ocUnit(ocCross(q.p,q.v))),-1,1))*D)]])); } }
  if(S.ground) out.push(readSec('path','standing',[['Now','standing on the ground']])); else if(x.kind==='lander') out.push(readSec('path',rdKm(x.ground?Math.max(0,groundOver(b,S.p,t)):r-R),[['Height',rdKm(x.ground?Math.max(0,groundOver(b,S.p,t)):r-R)],['Speed',speedText(S.speed)],[S.climb<0?'Sinking':'Climbing',speedText(Math.abs(S.climb))]])); else { const k=readPath(mu,R,S.p,S.v,readPole(b),b); out.push(readSec('path',rdKm(r-R),k.rows)); }
  let kg=0; if(a&&a.kind!=='satellite'){
    const dry=ocDry(a)*1000, ve=ocVe(a), dv=P&&P.fuel!=null?P.fuel:ocLeft(a), fuel=own&&P&&P.fuel!=null?dry*(Math.exp(Math.max(0,P.fuel-Math.max(0,a.resources.rendezvousDv))/ve)-1):Math.max(0,a.resources.fuel)*1000, E=ENGINES[a.resources.eng], push=orb?(orb.gentle?OC_GENTLE:OC_PUSH):hand?hand.push:0; kg=dry+fuel;
    out.push(readSec('weight',rdT(kg),[['Whole craft now',rdT(kg)],['Empty',rdT(dry)],['Fuel left',rdT(fuel)],a.resources.tank?['Tanks hold',rdT(a.resources.tank*1000)]:null,a.resources.tank?['Full',Math.round(fuel/(a.resources.tank*10))+'%']:null,['Weight now over empty',(kg/dry).toFixed(2)],['Speed still in the tanks',rdMs(dv),dv<1],a.resources.rendezvousDv>0?['Of that, for docking',rdMs(a.resources.rendezvousDv)]:null]));
    out.push(readSec('engine',S.fire?'burning':'off',[E?['Engine',E.name]:null,['Now',S.fire?'burning':'off'],['Specific impulse',rdN(ve/FM_G0)+' s'],['Exhaust leaves at',rdMs(ve)],push?['It speeds up by',rdG(push)]:null,push?['A full tank burns for',orbTime(dv/push)]:null]));
  } else if(P&&P.fuel!=null) out.push(readSec('weight',rdMs(P.fuel),[['Speed still in the tanks',rdMs(P.fuel),P.fuel<1]]));
  if(b!=='sun'){
    const at=x.at(t), sunAway=ocLen(ocLess(worldBody('sun',t),at)), sun=RD_SUN*(RD_AU/sunAway)**2, lit=stateLit(at,b,t), toSun=ocUnit(ocLess(worldBody('sun',t),at)), day=ocDot(ocUnit(S.p),toSun), C=readCold(b,sun,lit,day,Math.min(1,(R/r)**2)), white='White paint, once it has settled. It lags behind when the light changes.';
    if(!S.ground&&!(x.kind==='lander'&&b==='mars')) out.push(readSec('temp',C.sunny!=null?rdC(C.sunny)+' in the sun':'in the shadow',[C.sunny!=null?['Side in the sun',rdC(C.sunny)]:null,r<R*20?['Side to '+name,rdC(C.below)]:null,['Turning slowly',rdC(C.even)],['Sunlight',lit>.01?rdN(sun*lit)+' W/m²':'none']],white));
    if(b==='earth'&&r-R<1e6) out.push(readAir((r-R)/1000,S.speed));
    out.push(readGravity(mu,r,R,name,kg,S.ground||x.kind==='lander'?null:S.speed)); let u=null; if(b==='earth') u=worldUnder(S.p,t); else if(b==='moon'||b==='mars'){ const A=b==='moon'?moonAxes(t):marsAxes(t), n=ocUnit(S.p); u={lat:Math.asin(clampA(ocDot(n,A[2]),-1,1))*D,lon:Math.atan2(ocDot(n,A[1]),ocDot(n,A[0]))*D}; }
    out.push(readSec('place',u?`${Math.abs(u.lat).toFixed(0)}° ${u.lat<0?'S':'N'}, ${Math.abs(u.lon).toFixed(0)}° ${u.lon<0?'W':'E'}`:lit>.5?'in the sun':'in the shadow',[u?['Over',`${Math.abs(u.lat).toFixed(2)}° ${u.lat<0?'S':'N'}, ${Math.abs(u.lon).toFixed(2)}° ${u.lon<0?'W':'E'}`]:null,['On the ground there',iceShades(b,at,t,true)>.5?'dark, for good':day>.1?'day':day>-.1?'twilight':'night'],['The Sun stands',rdN(Math.abs(Math.asin(clampA(day,-1,1))*D))+'° '+(day<0?'below':'up')+' there'],['Here',lit>.99?'in the sun':lit>.01?'at the edge of the shadow':'in the shadow'],['Most of the light it can lose',r>R?rdN(2*Math.asin(Math.min(1,R/r))/(2*Math.PI)*100)+'% of a round lap':'half'],['To the Sun',rdKm(sunAway)],b==='earth'?null:['To the Earth',rdKm(ocLen(at)-FM_RE)],b==='earth'?null:['A radio call takes',orbTime(ocLen(at)/299792458)]]));
  } else out.push(readGravity(mu,r,R,name,kg,null));
  out.push(readSec('world',name,[['Across',rdN(R*2/1000)+' km'],[/^(sun|jupiter|saturn|uranus|neptune)$/.test(b)?'Gravity at its edge':'Gravity on the ground',rdG(mu/(R*R))],['To leave it from there',speedText(Math.sqrt(2*mu/R))],['Air',{earth:'101.3 kPa at the sea',mars:'about 0.6 kPa',moon:'none',belt:'none',mercury:'none',venus:'about 9,300 kPa',pluto:'about 1 Pa'}[b]||'no ground under it']])); return out;
}
/* Which flight screen is up, or ''. */
const readScreen=()=>worldView?'map':orbView&&_orb?'orbit':animState&&animState.presentation3d&&flight3dOwnsFrame()?'launch':'';
function readFacts(where){
  try{ if(where==='map'){ const V=worldView, S=V.pull?null:craftState(V,V.at,ocNow()); return readSpace(S,V.at,V); } if(where==='orbit'){ const q=orbState(_orb); return readSpace(q.S,q.x,null); } if(where==='launch') return readLaunch(animState.presentation3d); }catch(e){ if(!readFacts.told){ readFacts.told=true; try{ console.error('readouts: '+(e&&e.stack||e)); }catch(_){} } } return [];
}

/* --- on the screen --- */
let _rd={menu:false,arrange:false,drag:null,last:0};
const rdBtn=(act,arg,text,title,more)=>`<button type="button" data-rd="${act}" data-arg="${esc(arg||'')}" title="${esc(title||'')}" aria-label="${esc(title||text)}" ${more||''}>${text}</button>`;
const rdRow=(id,[k,v,bad],i,pin)=>`<div class="rd-row${bad?' bad':''}"><button type="button" data-rd="pin" data-arg="${esc(id+'|'+i)}" title="${pin?'Take this line off the top':'Keep this line at the top'}">${esc(k)}</button><b>${esc(v)}</b></div>`;
/* Two lines of a section may have one name ("Time to it"): the second one counts as its own. */
const readNames=s=>{ const n={}; return s.rows.map(r=>{ n[r[0]]=(n[r[0]]||0)+1; return r[0]+(n[r[0]]>1?'~'+n[r[0]]:''); }); };
function readBody(s){ const names=readNames(s); return s.rows.map((r,i)=>rdRow(s.id,r,names[i])).join('')+(s.note?`<p>${esc(s.note)}</p>`:''); }
/* A pinned line tells where it comes from only when its own name would not. */
function readPinned(L){ const out=[]; for(const p of readSet.pins){ const [id,name]=p.split('|'), s=L.find(x=>x.id===id); if(!s) continue; const names=readNames(s), i=names.indexOf(name); if(i<0) continue; const r=s.rows[i], k=/^(Time to it|Speed there|Now|Here|Empty|Full)$/.test(r[0])?(i&&/^(Time to it|Speed there)$/.test(r[0])?s.rows.slice(0,i).reverse().find(x=>/point$/.test(x[0]))[0]+', '+r[0].toLowerCase().replace('time to it','in').replace('speed there','speed'):s.title+', '+r[0].toLowerCase()):r[0]; out.push(rdRow(id,[k,r[1],r[2]],name,true)); } return out.join(''); }
function readMenu(L){
  return `<div class="rd-menu"><h4>Colours</h4><div class="rd-looks">${Object.entries(READ_LOOKS).map(([k,n])=>`<button type="button" data-rd="look" data-arg="${k}" class="rd-look" data-read="${k}" aria-pressed="${readSet.look===k}"><i>123</i> ${n}</button>`).join('')}</div><h4>What to show</h4><div class="rd-ticks">${Object.entries(READ_TITLES).map(([k,n])=>`<label><input type="checkbox" data-rd-tick="${k}" ${readSet.hide[k]?'':'checked'}> ${n}</label>`).join('')}</div><p>Press the name of a line to keep it at the top.</p><div class="rd-acts">${rdBtn('arrange','','Move the other panels','Move and resize the other panels')}${rdBtn('reset','','Put everything back','Every window and panel where it began')}</div></div>`;
}
function readHTML(L){
  const S=readSet, seen=L.filter(s=>!S.hide[s.id]), main=seen.filter(s=>!S.out[s.id]), pins=readPinned(L), bar=(id,title,more)=>`<div class="rd-bar" data-rd-move="${id}"><strong>${esc(title)}</strong>${more}</div>`, size=id=>rdBtn('small',id,'A−','Smaller')+rdBtn('big',id,'A+','Bigger'), grip=id=>`<i class="rd-grip" data-rd-size="${id}" title="Drag to make it bigger or smaller"></i>`;
  const win=[`<section class="rd-win" data-win="main">${bar('main','Readouts',S.shut?rdBtn('shut','','▾','Open the readouts'):size('main')+rdBtn('menu','','Choose','Colours, and what to show',`aria-pressed="${_rd.menu}"`)+rdBtn('shut','','▴','Fold the readouts away'))}${S.shut?'':`${_rd.menu?readMenu(L):''}${pins?`<div class="rd-pins">${pins}</div>`:''}${main.map(s=>`<div class="rd-sec"><div class="rd-head"><button type="button" data-rd="open" data-arg="${s.id}" aria-expanded="${!!S.open[s.id]}"><i>${S.open[s.id]?'▾':'▸'}</i>${s.title}<em>${S.open[s.id]?'':esc(s.head)}</em></button>${rdBtn('out',s.id,'⧉','Give it a window of its own')}</div>${S.open[s.id]?`<div class="rd-rows">${readBody(s)}</div>`:''}</div>`).join('')||'<p>Nothing to read here. Pick a craft in space.</p>'}${grip('main')}`}</section>`];
  for(const s of seen) if(S.out[s.id]) win.push(`<section class="rd-win" data-win="${s.id}">${bar(s.id,s.title,size(s.id)+rdBtn('in',s.id,'×','Put it back with the others'))}<div class="rd-rows">${readBody(s)}</div>${grip(s.id)}</section>`); return win.join('');
}
/* Only the figures change from one moment to the next, so only they are written: a button must not vanish under the finger. */
function readDraw(force){
  if(typeof document==='undefined'||!document.body) return; const where=readScreen(); let h=$('readouts'); if(!where){ if(h&&!h.hidden){ h.hidden=true; _rd.arrange=_rd.menu=false; readArrange(''); } return; }
  if(!h||!h.isConnected&&h.isConnected!==undefined){ h=document.createElement('div'); h.id='readouts'; h.setAttribute('role','region'); h.setAttribute('aria-label','Readouts'); document.body.appendChild(h); readHands(h); } h.hidden=false; if(_rd.where!==where){ _rd.where=where; force=true; }
  const L=readFacts(where), html=readHTML(L), shape=html.replace(/<b>[^<]*<\/b>/g,'<b></b>').replace(/<em>[^<]*<\/em>/g,'<em></em>').replace(/ bad"/g,'"'); if(force||_rd.shape!==shape||!h.querySelectorAll){ _rd.shape=shape; h.innerHTML=html; readSettle(h); }
  else { const T=document.createElement('template'); T.innerHTML=html; const put=q=>{ const A=h.querySelectorAll(q), B=T.content?T.content.querySelectorAll(q):[]; for(let i=0;i<B.length&&i<A.length;i++){ if(A[i].textContent!==B[i].textContent) A[i].textContent=B[i].textContent; if(q==='.rd-row b'){ const p=A[i].parentNode, o=B[i].parentNode; if(p.className!==o.className) p.className=o.className; } } }; put('.rd-row b'); put('.rd-head em'); }
  readArrange(where);
}
const rdZoom=()=>(typeof uiScale==='number'?uiScale:100)/100, rdRoom=()=>({w:innerWidth/rdZoom(),h:innerHeight/rdZoom()});
/* Where a window stands: kept for each screen, always with its title bar in reach. */
function readSpot(id){ const S=readSet, w=_rd.where, room=rdRoom(), b=id==='main'?S.at[w]:S.out[id]; let x=b?b.x:READ_START[w][0], y=b?b.y:READ_START[w][1]; if(!b&&x<0) x=room.w+x; if(!b&&w==='launch') y+=44; const k=id==='main'?S.size:b.k; return {x:clampA(x,0,Math.max(0,room.w-90)),y:clampA(y,0,Math.max(0,room.h-34)),k}; }
function readSettle(h){ if(!h.querySelectorAll) return; for(const e of h.querySelectorAll('.rd-win')){ const p=readSpot(e.dataset.win); e.style.left=p.x+'px'; e.style.top=p.y+'px'; e.style.fontSize=(13*p.k).toFixed(2)+'px'; const free=e.dataset.win==='main'&&!readSet.at[_rd.where]?_rd.where==='launch'?58:180:8; e.style.maxHeight=Math.max(120,rdRoom().h-p.y-free)+'px'; /* until it is moved it stays off what is at the foot */ } }
function readSize(id,k){ k=Math.round(clampA(k,READ_MIN,READ_MAX)*100)/100; if(id==='main') readSet.size=k; else if(readSet.out[id]) readSet.out[id].k=k; return k; }
function readMove(id,x,y){ if(id==='main') readSet.at[_rd.where]={x,y,k:1}; else if(readSet.out[id]) Object.assign(readSet.out[id],{x,y}); }
function readLook(k){ if(!READ_LOOKS[k]) k='clear'; readSet.look=k; if(document.body&&document.body.setAttribute) document.body.setAttribute('data-read',k); }
/* Everything a press can do. */
function readDo(act,arg){
  const S=readSet; if(act==='shut'){ S.shut=!S.shut; _rd.menu=false; } else if(act==='menu') _rd.menu=!_rd.menu; else if(act==='open'){ if(S.open[arg]) delete S.open[arg]; else S.open[arg]=true; } else if(act==='out'){ const n=Object.keys(S.out).length, p=readSpot('main'); S.out[arg]=(w=>({x:p.x+w*2+10>rdRoom().w?p.x-w-10:p.x+w+10,y:p.y+n*40,k:S.size}))(260*p.k); } else if(act==='in') delete S.out[arg]; else if(act==='small'||act==='big') readSize(arg,readSpot(arg).k*(act==='big'?1.15:1/1.15)); else if(act==='look') readLook(arg);
  else if(act==='pin'){ const i=S.pins.indexOf(arg); if(i<0) S.pins.push(arg); else S.pins.splice(i,1); } else if(act==='tick'){ if(S.hide[arg]) delete S.hide[arg]; else S.hide[arg]=true; } else if(act==='arrange'){ _rd.arrange=!_rd.arrange; _rd.menu=false; } else if(act==='reset'){ const look=S.look; readSet=readFresh(); readSet.look=look; _rd.arrange=_rd.menu=false; } else return false; readKeep(); readDraw(true); return true;
}
function readHands(h){
  if(!h.addEventListener) return; h.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-rd]'); if(b){ readDo(b.dataset.rd,b.dataset.arg); if(e.detail&&document.activeElement&&document.activeElement.blur) document.activeElement.blur(); } }); h.addEventListener('change',e=>{ const k=e.target.dataset&&e.target.dataset.rdTick; if(k) readDo('tick',k); });
  h.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
  h.addEventListener('pointerdown',e=>{
    const q=s=>e.target.closest&&e.target.closest(s); if(e.button||q('button,input,label')) return; const move=q('[data-rd-move]'), size=q('[data-rd-size]'), pm=q('[data-panel]'); if(!move&&!size&&!pm) return; e.preventDefault(); const z=rdZoom(), D=_rd.drag={x:e.clientX/z,y:e.clientY/z}; try{ h.setPointerCapture(e.pointerId); }catch(_){}
    if(pm){ const el=document.querySelector(pm.dataset.panel), r=el.getBoundingClientRect(), b=readSet.panels[pm.dataset.panel]||{x:0,y:0,k:1}; Object.assign(D,{panel:pm.dataset.panel,grow:!!q('.rd-grip'),b:Object.assign({},b),left:r.left/z,top:r.top/z,w:r.width/z,h:r.height/z}); } else { D.id=(move||size).dataset.rdMove||(move||size).dataset.rdSize; D.grow=!!size; D.p=readSpot(D.id); const w=(move||size).closest('.rd-win'); D.w=w.offsetWidth; D.el=w; }
  });
  h.addEventListener('pointermove',e=>{
    const D=_rd.drag; if(!D) return; const z=rdZoom(), dx=e.clientX/z-D.x, dy=e.clientY/z-D.y, room=rdRoom();
    if(D.panel){ const b=readSet.panels[D.panel]=Object.assign({},D.b); if(D.grow){ { const a=dx/D.w, c=dy/D.h; b.k=clampA(D.b.k*(1+(Math.abs(a)>Math.abs(c)?a:c)),READ_MIN,READ_MAX); } /* whichever way it was pulled the most */ readPanel(D.panel,b); const r=document.querySelector(D.panel).getBoundingClientRect(); b.x+=D.left-r.left/z; b.y+=D.top-r.top/z; } else { b.x+=clampA(dx,60-D.left-D.w,room.w-60-D.left); b.y+=clampA(dy,-D.top,room.h-40-D.top); } readPanel(D.panel,b); readArrange(_rd.where); return; }
    if(D.grow) readSize(D.id,D.p.k*(D.w+dx)/D.w); else readMove(D.id,clampA(D.p.x+dx,0,Math.max(0,room.w-90)),clampA(D.p.y+dy,0,Math.max(0,room.h-34))); readSettle(h);
  });
  for(const k of ['pointerup','pointercancel']) h.addEventListener(k,()=>{ if(_rd.drag){ _rd.drag=null; readKeep(); } });
}
/* The panels that were there before: moved and sized from outside, so nothing in them has to know. */
function readPanel(q,b){ const e=document.querySelector&&document.querySelector(q); if(!e||!e.style) return null; const big=e.classList&&e.classList.contains('big'), want=!b||big?'':[b.x.toFixed(1),b.y.toFixed(1),b.k.toFixed(3)].join(); if((e._rd||'')!==want){ e._rd=want; e.style.translate=want?`${b.x.toFixed(1)}px ${b.y.toFixed(1)}px`:''; e.style.scale=want?b.k.toFixed(3):''; } return e; }
function readArrange(where){
  if(!where){ return; } const h=$('readouts'), z=rdZoom(); for(const [q] of READ_PANELS[where]) readPanel(q,readSet.panels[q]); if(!h||!h.querySelectorAll) return; for(const o of h.querySelectorAll('[data-panel],.rd-done')) if(!_rd.arrange) o.remove(); if(!_rd.arrange) return;
  for(const [q,name] of READ_PANELS[where]){ const e=document.querySelector(q), r=e&&e.getBoundingClientRect(); let o=h.querySelector(`[data-panel="${q}"]`); if(!r||!r.width||e.hidden){ if(o) o.remove(); continue; } if(!o){ o=document.createElement('div'); o.className='rd-frame'; o.dataset.panel=q; o.innerHTML=`<span>${name}</span><i class="rd-grip"></i>`; h.appendChild(o); } Object.assign(o.style,{left:r.left/z+'px',top:r.top/z+'px',width:r.width/z+'px',height:r.height/z+'px'}); }
  if(!h.querySelector('.rd-done')){ const d=document.createElement('div'); d.className='rd-done'; d.innerHTML='<span>Drag a panel to move it, or its corner to resize it.</span>'+rdBtn('arrange','','Done','Done'); h.appendChild(d); }
}
function readStart(){ readLook(readSet.look); const tick=setInterval(()=>{ if(!_rd.drag) readDraw(); },200); if(tick&&tick.unref) tick.unref(); /* a test run must be able to end */ window.addEventListener('resize',()=>{ const h=$('readouts'); if(h&&!h.hidden) readSettle(h); }); }
