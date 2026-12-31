/* ---------- OV-X7a: down to the ground, anywhere ----------
   A lander of your own design leaves a ship of yours and comes down on any solid world, wherever it is steered.
   GROUND says what a world is like for a landing: how it turns, its air, its named places. Pull and size come from FAR_MU and WORLD_SIZE.
   groundMove() is the only physics: place, speed, nose, throttle, air, ground. The autopilot (groundPilot) and the player's hands give it the same two orders, a way to point and a throttle. So a landing planned is the landing flown.
   A lander under way is a record in state.landers: {id, body, name, ship, design, k: what it can do, from: where it was last known, burns, site}. Its whole way down is worked out from `from` (groundWay), never stored. One that stands is in state.landed.
   Metres from the middle of the world, in a frame that does not turn; seconds; kilograms. No random numbers. */
const GROUND={ // pole: right ascension and declination of its north, degrees. turn: its first meridian on 1 January 2000, and degrees a day. Without them it keeps one face to its planet. air: kg a cubic metre at the ground, m in which that falls by e
  moon:{places:[['Sea of Tranquility',.67,23.47],['Descartes Highlands',-8.97,15.5],['Hadley Rille',26.13,3.63],['Copernicus Crater',9.80,-20.28],['Tycho Crater',-43.41,-11.66],['South Pole',-88,0],['Von Kármán Crater, far side',-45.5,177.6]]},
  mercury:{pole:[281.01,61.41],turn:[329.55,6.1385108],places:[['Caloris Basin',30.5,170.2],['Rachmaninoff Basin',27.6,57.6],['Kuiper Crater',-11.3,-31.2],['Near the north pole',82,30]]},
  venus:{pole:[272.76,67.16],turn:[160.2,-1.4813688],air:[65,15900],places:[['Beta Regio',25.3,-77.2],['Aphrodite Terra',-5.8,104.8],['Lakshmi Planum',68.6,-20.7],['Phoebe Regio',-6,-77.2],['Maxwell Montes, the highest on Venus',65.2,3.3]]},
  mars:{pole:[317.681,52.887],turn:[176.63,350.89198226],air:[.0158,11100],places:null}, // MARS_AT has them
  belt:{pole:[291.42,66.76],turn:[170.65,952.1532],places:[['Occator Crater',19.8,-120.7],['Ahuna Mons',-10.5,-43.8],['Kerwan Crater',-10.8,123.9]]},
  pluto:{pole:[132.99,-6.16],turn:[302.695,56.3625225],places:[['Sputnik Planitia',25,175],['Cthulhu Macula',-7,110],['Hayabusa Terra',40,-130],['Below Tenzing Montes, on the ice',-15.6,177.4],['Wright Mons',-21.4,173.2]]},
  io:{places:[['Colchis Regio',5,-160],['Beside Loki Patera',10,-52],['Beside Pele',-22,110]]}, europa:{places:[['Conamara Chaos',9.7,87.3],['Thera Macula',-46.7,178.8],['Annwn Regio',20,40]]},
  ganymede:{places:[['Galileo Regio',35.6,-137.6],['Uruk Sulcus',.8,-160.3],['Tros Crater',11.1,-27.3]]}, callisto:{places:[['Valhalla',14.7,-56],['Asgard',32.2,-139.9],['Doh Crater',30.6,-141.4]]},
  titan:{air:[5.4,21000],places:[['Huygens landing site',-10.6,-192.3],['Shangri-La',-10,-165],['Shore of Kraken Mare',58,-300],['Xanadu',-10,-100]]}, rhea:{places:[['Inktomi Crater',-14.1,-112.1],['Tirawa Basin',34.2,-151.7]]}, iapetus:{places:[['Equatorial ridge',0,-160],['Cassini Regio',-28,-92]]},
  titania:{places:[['Messina Chasmata',-33.3,-25],['Gertrude Crater',-15.8,72.9]]}, oberon:{places:[['Hamlet Crater',-46.1,44.4],['Mommur Chasma',-16.3,36.5]]}, triton:{places:[['Leviathan Patera',17,28.5],['Uhlanga Regio',-40,0],['Bubembe Regio',18,-25]]}, charon:{places:[['Vulcan Planitia',-13,-10],['Mordor Macula',75,0],['Serenity Chasma',20.7,11.7],['Caleuche Chasma, a very deep canyon',72.5,-118.2]]}};
const GROUND_ENGINES={light:{name:'Small descent engine',thrust:16,isp:305,mass:.08,cost:.3},standard:{name:'Descent engine',thrust:45,isp:311,mass:.18,cost:.7},heavy:{name:'AJ10 descent engine',thrust:100,isp:321,mass:.45,cost:1.1},methane:{name:'Three methane engines',thrust:300,isp:360,mass:.9,cost:2.4,needs:'methalox'}}, groundEngines=cur=>Object.entries(GROUND_ENGINES).filter(([k,e])=>k===cur||!e.needs||state.unlocked[e.needs]).map(([k,e])=>[k,e.name]); /* methane: what a crew needs to climb back up from Mars, as in NASA's plans */ // kN, s, t, $M
const GROUND_BASE=1.15, GROUND_CABIN=1.75, GROUND_BUS=.45, GROUND_GEAR=.22, GROUND_FLOOR=.1, GROUND_LIT=.92, GROUND_STOP=120, GROUND_FUEL=[.3,32], GROUND_WAIT=20, GROUND_BURNS=1.2e8, GROUND_TEAR=4000; // t of the lower half of a crew's lander and of its cabin, and of a robot lander, without tanks and engines; heat shield and parachute as a share of the rest; lowest throttle; how hard the autopilot plans to brake; m up where the braking ends; t; days it looks ahead for a cheap moment; what it bears without a shield; Pa that tear a parachute
const groundOk=b=>!!GROUND[b], groundR=b=>WORLD_SIZE[b]*1000, groundAir=b=>GROUND[b].air||null, groundG=b=>moonMu(b)/(groundR(b)*groundR(b)), groundName=b=>b==='moon'?'the Moon':MOONLETS[b]?moonletName(b):TRIP_TO[b].name;
const groundPlaces=b=>(b==='mars'?Object.values(MARS_AT).map(q=>[q.name,q.lat,q.lon]).concat(mapOf(b)?[['Olympus Mons, in the crater on top',18.4,-133.3]]:[]):GROUND[b].places).map(([name,lat,lon])=>({name,lat,lon:((lon+180)%360+360)%360-180}));

/* --- how it turns --- */
const _groundPoles={};
function groundPole(b){ return _groundPoles[b]||(_groundPoles[b]=GROUND[b].pole?(([a,d],k)=>[Math.cos(d*k)*Math.cos(a*k),Math.cos(d*k)*Math.sin(a*k),Math.sin(d*k)])(GROUND[b].pole,Math.PI/180):worldEq([0,0,1])); }
/* Radians a second, east for a plus. */
const groundSpin=b=>GROUND[b].turn?GROUND[b].turn[1]*Math.PI/180/OC_DAY:2*Math.PI/((b==='moon'?27.321661:WORLD_MOONS[b][2])*OC_DAY);
/* Ahead to its first meridian, to the east of that, to the north. */
function groundAxes(b,t){
  if(b==='moon') return moonAxes(t); const Z=groundPole(b), q=GROUND[b].turn; if(!q){ const X=ocTimes(ocUnit(moonletAt(b,t).p),-1); return [X,ocCross(Z,X),Z]; }
  const N=ocUnit([-Z[1],Z[0],0]), w=((q[0]+q[1]*(t/OC_DAY-21184.5))%360)*Math.PI/180, X=ocMix(ocTimes(N,Math.cos(w)),ocCross(Z,N),Math.sin(w)); return [X,ocCross(Z,X),Z];
}
/* The direction of a place from the middle, and the place below a direction. */
function groundDir(b,s,t){ const [X,Y,Z]=groundAxes(b,t), k=Math.PI/180, c=Math.cos(s.lat*k); return ocMix(ocMix(ocTimes(X,c*Math.cos(s.lon*k)),Y,c*Math.sin(s.lon*k)),Z,Math.sin(s.lat*k)); }
function groundUnder(b,p,t){ const [X,Y,Z]=groundAxes(b,t), u=ocUnit(p), k=180/Math.PI; return {lat:Math.asin(clampA(ocDot(u,Z),-1,1))*k,lon:Math.atan2(ocDot(u,Y),ocDot(u,X))*k}; }
/* How fast the ground, and the air over it, goes by at p. */
const groundWind=(b,p)=>ocTimes(ocCross(groundPole(b),p),groundSpin(b));
const groundSun=(b,s,t)=>Math.asin(clampA(ocDot(groundDir(b,s,t),ocUnit(ocLess(worldBody('sun',t),worldBody(b,t)))),-1,1))*180/Math.PI;
const groundSay=s=>`${Math.abs(s.lat).toFixed(1)}° ${s.lat<0?'S':'N'}, ${Math.abs(s.lon).toFixed(1)}° ${s.lon<0?'W':'E'}`;
/* The named place it is at, or the bare figures. */
function groundWhere(b,s){ let best=null; for(const q of groundPlaces(b)){ const a=Math.PI/180, d=Math.acos(clampA(Math.sin(q.lat*a)*Math.sin(s.lat*a)+Math.cos(q.lat*a)*Math.cos(s.lat*a)*Math.cos((q.lon-s.lon)*a),-1,1))*groundR(b); if(!best||d<best.d) best={d,name:q.name}; } return best.d<Math.min(4e4,groundR(b)*.05)?best.name:best.d<groundR(b)*.2?`${worldFar(best.d)} from ${best.name}`:groundSay(s); }

/* --- the lander --- */
/* What a design can do with so much fuel. f: {design, eng, prop, gear, up: {eng, prop} of an upper half that flies again, seats}. Kilograms, newtons. `up` is that half by itself; on the way down it is part of the weight. */
function groundCraft(f){
  const e=GROUND_ENGINES[f.eng]||GROUND_ENGINES.standard, d=f.design||ROBOT_STOCK, s=curSigma(), prop=f.prop+landerSum(d,'fuel'), crew=!landerRobot(d), x=f.up&&(GROUND_ENGINES[f.up.eng]||GROUND_ENGINES.light), top=x?(crew?GROUND_CABIN+.12*(f.seats||1):.12)*(f.gear?1.08:1)+x.mass+s/(1-s)*f.up.prop:0, dry=(crew?GROUND_BASE:GROUND_BUS)+e.mass+s/(1-s)*f.prop+landerKit(d,'dry')-landerKit(landerStockOf(d),'dry')+top+(x?f.up.prop:0), gear=f.gear?GROUND_GEAR*(dry+prop*.4):0, B=landerFacts(d,dry);
  return {dry:Math.round(dry*1000),fuel:Math.round(prop*1000),gear:Math.round(gear*1000),ve:e.isp*G0,thrust:e.thrust*1000,turn:Math.max(2,Math.min(...B.turn)),blind:B.blind,cost:e.cost+.02*f.prop+Math.max(0,landerKit(d,'cost'))+(f.gear?.8:0)+(x?x.cost+.02*f.up.prop+(crew?2.5:.4):0),...(x?{up:{dry:Math.round(top*1000),fuel:Math.round(f.up.prop*1000),gear:0,ve:x.isp*G0,thrust:x.thrust*1000,turn:Math.max(4,Math.min(...B.turn)),blind:0,beta:f.gear?2500:160}}:null)}; /* the slim cover for worlds with air is in the weight */
}
const groundMass=(K,S)=>K.dry+S.fuel+(S.gear?K.gear:0), groundDv=(K,S)=>K.ve*Math.log(groundMass(K,S)/(K.dry+(S.gear?K.gear:0)));
const groundCopy=S=>Object.assign({},S,{p:S.p.slice(),v:S.v.slice(),nose:S.nose.slice()},S.body?{body:JSON.parse(JSON.stringify(S.body))}:null);

/* --- one step --- */
/* u: {nose: where to point, thr: 0 to 1}. S: {t, p, v, nose, fuel, gear: the shield is on, chute: 0 none, 1 open, thr, over: how it ended}. */
function groundMove(b,K,S,u,h){
  if(S.over) return S; if(S.body) return touchMove(b,K,S,u,h); const R=groundR(b), mu=moonMu(b), A=groundAir(b), most=K.turn*Math.PI/180*h, c=clampA(ocDot(S.nose,u.nose),-1,1), left=Math.acos(c);
  if(left<=most+1e-6) S.nose=u.nose.slice(); else { let side=ocMix(u.nose,S.nose,-c); if(ocLen(side)<1e-6) side=ocCross(S.nose,Math.abs(S.nose[2])<.9?[0,0,1]:[1,0,0]); S.nose=ocUnit(ocMix(ocTimes(S.nose,Math.cos(most)),ocUnit(side),Math.sin(most))); }
  let thr=u.thr>0?clampA(u.thr,GROUND_FLOOR,1):0, burn=thr*K.thrust/K.ve*h; if(burn>S.fuel){ thr*=burn>0?S.fuel/burn:0; burn=S.fuel; } const m=groundMass(K,S)-burn/2, p=ocMix(S.p,S.v,h/2), r=ocLen(p); let a=ocTimes(p,-mu/(r*r*r));
  if(thr) a=ocMix(a,S.nose,thr*K.thrust/m);
  if(A&&r-R<A[1]*16){ const w=ocLess(S.v,groundWind(b,p)), v=ocLen(w), rho=A[0]*Math.exp(-Math.max(0,r-R)/A[1]), beta=S.chute?9:S.gear?100:K.beta||160, d=rho*v/2/beta; S.heat=v*v*v*Math.sqrt(rho); if(!S.gear&&S.heat>GROUND_BURNS) return Object.assign(S,{over:{grade:'burned'}}); if(S.chute&&rho*v*v/2>GROUND_TEAR){ S.chute=0; S.torn=true; } a=ocMix(a,w,-(1-Math.exp(-d*h))/h); }
  S.v=ocMix(S.v,a,h); S.p=ocMix(p,S.v,h/2); S.fuel=Math.max(0,S.fuel-burn); S.thr=thr; S.t+=h; const high=ocLen(S.p)-R; if(high<=(groundRough(b)?reliefTop(b):0)){ if(S.top&&(ocDot(ocLess(S.v,groundWind(b,S.p)),S.p)>0||groundOver(b,S.p,S.t)>0)) return S; if(touchNow(b,K,S)) groundTouch(b,K,S); } return S;
}
/* Something of it meets the ground. Too fast, and that is the end of it. If not, touch.js has it from here until it lies still. `top` is an upper half, which has no legs. `wait`: only where it comes down is asked, not how. */
function groundTouch(b,K,S){
  const up=ocUnit(S.p), w=ocLess(S.v,groundWind(b,S.p)), down=Math.max(0,-ocDot(w,up)), side=ocLen(ocMix(w,up,-ocDot(w,up))), at=groundUnder(b,S.p,S.t); if(down<TOUCH_FAST&&side<TOUCH_FAST&&!S.top&&!S.wait){ touchBegin(b,K,S); return; }
  const high=groundHigh(b,at); S.p=ocTimes(up,groundR(b)+high); S.v=groundWind(b,S.p); S.thr=0; S.over={grade:down<TOUCH_FAST&&side<TOUCH_FAST?'soft':'crash',why:S.fuel>0&&side>200?'it flew into the ground':'it came down too fast',v:Math.round(down*100)/100,h:Math.round(side*100)/100,tilt:Math.round(Math.acos(clampA(ocDot(S.nose,up),-1,1))*1800/Math.PI)/10,at,high:Math.round(high*100)/100};
}

/* --- the autopilot --- */
/* Braking straight against its motion at throttle k from S: how high it stands still. */
function groundStops(b,K,S,k){
  const R=groundR(b), mu=moonMu(b), r0=ocLen(S.p), up=ocTimes(S.p,1/r0), wind=groundWind(b,S.p), w=ocLess(S.v,wind), extra=ocLen(ocMix(S.v,up,-ocDot(S.v,up)))-ocLen(ocMix(w,up,-ocDot(w,up))); let h=r0-R, v=ocLen(w), dip=v>.01?Math.asin(clampA(-ocDot(w,up)/v,-1,1)):Math.PI/2, m=groundMass(K,S), T=k*K.thrust, n=0;
  while(v>2&&n++<900){ const a=T/m, dt=Math.max(.04,Math.min(6,v/a/45)), r=R+h, x=v*Math.cos(dip)+extra, g=mu/(r*r)-x*x/r, was=v; v+=(g*Math.sin(dip)-a)*dt; dip+=g/Math.max(1,was)*Math.cos(dip)*dt; if(dip>Math.PI/2) dip=Math.PI/2; h-=(was+Math.max(0,v))/2*Math.sin(dip)*dt; m-=T/K.ve*dt; if(h<-R*.02-2e4||m<K.dry*.5) return -1e6; if(a<g&&dip>1.5&&v>was) return -1e6; } return h-(S.base||0); /* over the ground it is to land on */
}
/* The throttle that makes it stand still `GROUND_STOP` up, or 2 when full is not enough. */
function groundNeeds(b,K,S,was){ if(was>.1&&was<.97){ /* it changes slowly: look near the last answer first */ let lo=was*.97, hi=was*1.03; if(groundStops(b,K,S,hi)>GROUND_STOP&&groundStops(b,K,S,lo)<=GROUND_STOP){ for(let i=0;i<6;i++){ const m=(lo+hi)/2; if(groundStops(b,K,S,m)>GROUND_STOP) hi=m; else lo=m; } return hi; } }
  if(groundStops(b,K,S,1)<GROUND_STOP) return 2; let lo=GROUND_FLOOR*.5, hi=1; if(groundStops(b,K,S,lo)>GROUND_STOP) return 0; for(let i=0;i<11;i++){ const m=(lo+hi)/2; if(groundStops(b,K,S,m)>GROUND_STOP) hi=m; else lo=m; } return hi; }
/* A burn in space that is not finished: {t, dv, left}. */
/* The last 200 m. It looks for the most level spot near by, goes over to it, and comes down slower the lower it is. */
const GROUND_SEEK=70;
function groundFinal(b,K,S,A,{up,w,a,g}){
  if(S.gear||S.chute){ S.gear=false; S.chute=0; } const over=groundOver(b,S.p,S.t); if(!A.pad&&S.pad) A.pad={lat:S.pad.lat,lon:S.pad.lon,high:groundHigh(b,S.pad)}; /* the spot was chosen (spot.js) */ if(!A.pad&&groundRough(b)){ const s=groundUnder(b,S.p,S.t), q=groundLevel(b,s,Math.min(GROUND_SEEK,Math.max(8,over*.7)),2*touchShape(K,S).reach); A.pad={lat:q.lat,lon:q.lon,high:groundHigh(b,q)}; }
  let go=[0,0,0], far=0, high=over+K.blind; if(A.pad){ high=Math.min(over,ocLen(S.p)-groundR(b)-A.pad.high)+K.blind; const p=ocLess(ocTimes(groundDir(b,A.pad,S.t),ocLen(S.p)),S.p), d=ocMix(p,up,-ocDot(p,up)); far=ocLen(d); if(far>.2&&high>5) go=ocTimes(d,Math.min(6,Math.sqrt(.5*far),far*.22)/far); }
  const room=far>5?Math.max(.01,high-14-Math.min(20,far*.4)):high, vd=high<2?.7:far>5&&room<1?0:Math.min(Math.sqrt(.7*Math.max(.1,a-g)*room),.12*room+.6)+(far>5?0:.4), fall=-ocDot(w,up), side=ocLess(ocMix(w,up,fall),go), want=ocMix(ocTimes(up,g+clampA((fall-vd)*1.2,-g*.9,a)),side,-.7), lean=high<12?.06:.45, x=ocLen(ocMix(want,up,-ocDot(want,up))), y=Math.max(.05,ocDot(want,up)), k=x>y*lean?y*lean/x:1, nose=ocUnit(ocMix(ocTimes(up,y),ocMix(want,up,-ocDot(want,up)),k)), thr=y/Math.max(.5,ocDot(S.nose,up))/a; return {nose,thr:thr>=GROUND_FLOOR?Math.min(1,thr):fall>vd||ocLen(side)>.8&&fall>-.5?GROUND_FLOOR:0,say:'final'};
}
/* What it orders now. A: its memory {burns, lit, need, at}. */
function groundPilot(b,K,S,A){
  const R=groundR(b), up=ocUnit(S.p), high=ocLen(S.p)-R-(S.base||0)+K.blind, w=ocLess(S.v,groundWind(b,S.p)), v=ocLen(w), back=v>.5?ocTimes(w,-1/v):up, a=K.thrust/groundMass(K,S), air=groundAir(b), g=moonMu(b)/Math.pow(ocLen(S.p),2);
  const B=A.burns[0]; if(B){ const left=B.left==null?B.dv:B.left, n=ocLen(left), dir=ocUnit(left), aimed=ocDot(S.nose,dir)>.9995; if(n<.02||B.lit&&ocDot(left,B.dv)<=0){ A.burns.shift(); return {nose:back,thr:0,say:'coast'}; } if(S.t<B.t-n/a/2) return {nose:S.t>B.t-n/a/2-90?dir:back,thr:0,say:'coast'}; if(!aimed) return {nose:dir,thr:0,say:'burn'}; B.lit=true; return {nose:dir,thr:Math.min(1,Math.max(GROUND_FLOOR,n/a/.5)),say:'burn',burn:B}; }
  if(!A.final&&(A.lit||S.chute||!air)&&high<GROUND_STOP*1.6&&(v<3.5||high<25||air&&v<14)) A.final=true; if(S.body) return {nose:S.body.t<4?up:S.nose,thr:0,say:'touch'}; /* contact: engine off */
  if(A.final) return groundFinal(b,K,S,A,{up,w,a,g});
  if(air&&!A.lit&&!S.chute&&!S.torn&&S.gear&&v<450&&high<air[1]*1.1&&Math.sqrt(2*100*g/air[0])>40){ S.chute=1; S.open=S.t; }
  if(A.at==null||S.t-A.at>=(A.lit?clampA(v/a/70,.5,6):1)||A.need==null){ A.at=S.t; const seen=K.blind?Object.assign({},S,{p:ocTimes(up,ocLen(S.p)+K.blind)}):S; A.need=!A.lit&&(high>groundR(b)*.6||high>3*v*v/a+600||air&&(a<g*1.1||!S.chute&&v>250&&(S.gear||S.heat>GROUND_BURNS*.2)&&!((S.base||0)>6500&&air[0]<1&&high<v*v/1.7/(a-g))) /* on high land there is too little air left to slow it down */)?0:!A.lit&&!air&&ocDot(S.v,up)<=0&&groundStops(b,K,seen,GROUND_LIT-.001)>GROUND_STOP?.25:groundNeeds(b,K,seen,A.lit?A.need:0); } /* .25: not yet, and that is all it has to know */
  if(!A.lit&&A.need>=(air&&S.chute?.55:GROUND_LIT)&&!(S.chute&&A.need>GROUND_LIT)&&high<groundR(b)*.6) { /* too fast for the engine alone: it stays under its parachute */ A.lit=true; A.since=S.t; if(S.gear){ S.gear=false; S.chute=0; } }
  if(!A.lit&&!air&&high<groundR(b)*.12&&A.need>.3&&ocDot(S.v,up)>0){ A.lit=true; A.since=S.t; } /* past its low point: now or never */
  if(A.lit&&A.need<GROUND_FLOOR*.6) return {nose:back,thr:0,say:'brake'}; return A.lit?{nose:back,thr:clampA(A.need,GROUND_FLOOR,1),say:'brake'}:{nose:back,thr:0,say:high<(air?air[1]*13:groundR(b)*.05)?air?S.chute?'chute':'air':'fall':'fall'};
}
const groundDone=(B,S,u,K)=>{ if(B&&u.burn===B&&S.thr) B.left=ocMix(B.left||B.dv,S.nose,-S.thr*K.thrust/groundMass(K,S)*S.h); };
/* How long the next step may be. */
function groundPace(b,S,thr){ if(S.body) return .05; const R=groundR(b), z=ocLen(S.p)-R, h=groundRough(b)&&z<Math.max(RELIEF_TOP*2,reliefTop(b)+4000)?Math.max(0,groundOver(b,S.p,S.t)):z, v=ocLen(ocLess(S.v,groundWind(b,S.p))), air=groundAir(b); return h<60?.05:air&&!thr&&v<150&&h>2500?2:h<2000?Math.min(.2,Math.max(.05,h/Math.max(20,v)/8)):thr?.25:air&&h<air[1]*16?.5:1; }
/* Nothing to do for a while: free flight, all at once. Seconds it may skip. */
function groundIdle(b,K,S,A){
  const R=groundR(b), air=groundAir(b), a=K.thrust/groundMass(K,S), v=ocLen(S.v), B=A.burns[0], floor=R+(air?air[1]*16:groundRough(b)?reliefTop(b):0), s={t:S.t,b,p:S.p,v:S.v}, o=moonShape(s); let on=B?B.t-ocLen(B.dv)/a/2-120-S.t:1e9; if(o.near<floor){ if(ocLen(S.p)<=floor) return 0; let q=o.since(floor,-1)-o.now; if(q<0) q=Number.isFinite(o.lap)?q+o.lap:Infinity; on=Math.min(on,q); } else if(!B&&(air||o.near>R*1.12)) return Infinity;
  if(!B&&!air){ /* the nearer to the braking, the shorter the look away */ const high=ocLen(S.p)-R-(S.base||0); if(high<GROUND_STOP*4||groundRough(b)&&ocLen(S.p)-R<reliefTop(b)) return 0; const far=high>3*v*v/a+600, less=k=>groundStops(b,K,S,k)>GROUND_STOP; on=Math.min(on,far?120:!less(.82)?0:!less(.7)?3:!less(.5)?12:!less(.3)?45:120,Math.max(0,high-400)/Math.max(1,v)*.5); }
  return on;
}
/* The whole way from S on with these burns: {pts: samples, end, out, fuel, why}. Free flight between two samples is worked out when asked. */
function groundFly(b,K,from,burns,quick,brief){ /* brief: only to where it would stop over the ground, wherever that is: high land elsewhere must not mislead a first try */
  const S=groundCopy(from), A={burns:(burns||[]).map(q=>({t:q.t,dv:q.dv.slice()})),lit:!!S.lit,final:!!S.last,past:0,vr:0}, pts=[], put=(say,free)=>pts.push({t:S.t,p:S.p.slice(),v:S.v.slice(),nose:S.nose.slice(),thr:S.thr||0,fuel:S.fuel,gear:!!S.gear,chute:S.chute?S.t-(S.open||S.t)+.01:0,heat:S.heat||0,say,free,...(S.way?{way:S.way.slice()}:null)}); let n=0, last=-1; const end=from.t+120*OC_DAY;
  while(!S.over&&n++<90000&&S.t<end){
    if(!A.burns.length&&!A.lit){ const vr=ocDot(S.v,S.p); if(vr>0&&A.vr<0&&++A.past>(groundAir(b)?6:1)) return {pts,end:S.t,out:null,why:'orbit',S}; A.vr=vr; } /* past its low point twice: it is not coming down */
    const idle=A.lit||A.final?0:groundIdle(b,K,S,A); if(idle===Infinity) return {pts,end:S.t,out:null,why:'orbit',S}; if(idle>2){ S.thr=0; S.heat=0; put('fall',true); const q=moonOn({t:S.t,b,p:S.p,v:S.v},S.t+idle); S.t+=idle; S.p=q.p; S.v=q.v; { const w=ocLess(S.v,groundWind(b,S.p)); S.nose=ocTimes(ocUnit(w),-1); } last=-1; continue; }
    const u=groundPilot(b,K,S,A), h=groundPace(b,S,u.thr); if(brief&&A.final) return {pts,end:S.t+60,out:{grade:'soft',at:groundUnder(b,S.p,S.t)},S,brake:A.start,dry:false}; if(!quick&&(last<0||S.t-last>=(ocLen(S.p)-groundR(b)<300?.1:.5))){ put(u.say); last=S.t; } S.h=h; groundMove(b,K,S,u,h); groundDone(u.burn,S,u,K); if(A.lit&&A.start==null) A.start=S.t; if(S.fuel<=0&&A.dry==null) A.dry=S.t; }
  put('ground'); return {pts,end:S.t,out:S.over||{grade:'crash',why:'it never came down',at:groundUnder(b,S.p,S.t),high:ocLen(S.p)-groundR(b)},S,brake:A.start,dry:A.dry!=null};
}
/* Standing at a place, high m over the ball, leaning as it does. */
/* A lander from before the measured maps is put down on the ground as it is now. */
function groundSettle(saved){ for(const s of saved.landed||[]) if(s.ground&&mapOf(s.body)){ const h=groundHigh(s.body,s.at); if(Math.abs((s.high||0)-h)>40){ s.high=h; delete s.rest; } } }
function groundStood(b,at,high,rest,t){ const p=ocTimes(groundDir(b,at,t),groundR(b)+(high||0)); return Object.assign({t,p,v:groundWind(b,p)},groundRest(b,at,rest,t)); }
/* Where it is on that way at second t. */
function groundAt_(W,b,t){
  const P=W.pts; if(t>=W.end&&W.out&&W.out.grade!=='met') { const q=P[P.length-1]; return Object.assign({},q,groundStood(b,W.out.at||groundUnder(b,q.p,q.t),W.out.high,W.out.rest,t),{say:'ground'}); } let lo=0, hi=P.length-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(P[m].t<=t) lo=m; else hi=m; } const A=P[lo], B=P[hi]; if(A.say==='ground'){ return Object.assign({},A,groundStood(b,groundUnder(b,A.p,A.t),ocLen(A.p)-groundR(b),A.rest,t)); } if(A.free||t>B.t||hi===lo){ const q=moonOn({t:A.t,b,p:A.p,v:A.v},Math.max(t,A.t)), x=B.t-t; return Object.assign({},A,{t,p:q.p,v:q.v,nose:x<60&&B!==A?ocUnit(ocMix(ocTimes(ocUnit(ocLess(q.v,groundWind(b,q.p))),-1),B.nose,1e-6)):ocTimes(ocUnit(q.v),-1),thr:0,say:'fall'}); }
  const f=clampA((t-A.t)/Math.max(1e-6,B.t-A.t),0,1), mix=k=>ocMix(ocTimes(A[k],1-f),B[k],f); return Object.assign({},A,{t,p:mix('p'),v:mix('v'),nose:ocUnit(mix('nose')),...(B.way?{way:A.way?ocUnit(mix('way')):B.way}:null),fuel:A.fuel+(B.fuel-A.fuel)*f,heat:A.heat+(B.heat-A.heat)*f});
}

/* --- to a place that was chosen --- */
/* How deep its low point must lie, m from the middle, so that it comes down as it should: just above the braking for a weak engine, under the ground for a strong one or where there is air. */
function groundDip(b,K,S,far){
  const R=groundR(b), mu=moonMu(b), air=groundAir(b); if(air) return R-2.5*air[1]; const flat=R*.988, ends=r=>{ const v=Math.sqrt(mu*(2/r-2/(r+far))); return groundStops(b,K,Object.assign({},S,{p:[r,0,0],v:ocMix([0,v,0],groundWind(b,[r,0,0]),0)}),GROUND_LIT); };
  if(ends(R+3000)>GROUND_STOP) return flat; let lo=3000, hi=Math.min(far-R,R*.6)*.85; if(ends(R+hi)<GROUND_STOP) return null; for(let i=0;i<16;i++){ const m=(lo+hi)/2; if(ends(R+m)>GROUND_STOP) hi=m; else lo=m; } return R+hi*.985;
}
/* From an orbit (orb(t): where the ship is) to a place: {site, burns, cost: {turn, drop, brake}, all, left, start, land, W, out, miss} or {site, bad}. */
function groundPlan(b,K,ship,now,site,wait){
  if(!groundRough(b)) return groundPlan_(b,K,ship,now,site,wait,0); const high=groundHigh(b,site); let O=null, no=null; for(const over of (mapOf(b)?[0,250,800,1700,3500,7000]:[0,250,800,1700])){ O=groundPlan_(b,K,ship,now,site,wait,high+over); if(O.bad) no=no||O; else if(no&&!/soft|hard/.test(O.out.grade)&&!groundHills(O)) return no; /* over the hills, but not alive */ if(O.bad?!O.hills:!groundHills(O)) break; } return O; /* hills in the way, or no way past them at all: stop higher up, and come down from there */
}
const groundHills=W=>!!W.out&&W.out.grade==='crash'&&!W.dry&&/into the ground|too fast/.test(W.out.why||'');
/* For one that comes down wherever it is: how high the ground will be there. It is written down in `from`, and the way that belongs to it comes back. */
function groundBase(b,K,from,burns){
  if(!groundRough(b)) return groundFly(b,K,from,burns); let W=null; for(const over of (mapOf(b)?[0,250,800,1700,3500,7000]:[0,250,800,1700])){ from.base=over; for(let i=0;i<4;i++){ W=groundFly(b,K,from,burns); if(!W.out||!W.out.at||!groundHills(W)) return W; const base=groundHigh(b,W.out.at)+over; if(Math.abs(base-from.base)<5) break; from.base=base; } } return W; /* another height is another place, so the first that works is good */
}
function groundPlan_(b,K,ship,now,site,wait,base){
  const s0=ship(now), orb=t=>moonOn({t:now,b,p:s0.p,v:s0.v},t); /* on its own it keeps the orbit it left the ship in */
  const R=groundR(b), craft=t=>{ const s=orb(t); return {t,p:s.p,v:s.v,nose:ocTimes(ocUnit(s.v),-1),fuel:K.fuel,gear:K.gear>0,chute:0,base}; }, o=moonShape(Object.assign({b},orb(now))), bad=x=>({site,bad:x}); if(!Number.isFinite(o.lap)) return bad('The ship is not in orbit.');
  const thick=groundAir(b)&&Math.sqrt(200*groundG(b)/groundAir(b)[0])<12; /* the air alone slows it to a walk */
  if(K.thrust/groundMass(K,craft(now))<groundG(b)*(thick?.4:1.15)) return bad('The engine is too weak to hold it up there.'); const first=now+900, turn=2*Math.PI/Math.abs(groundSpin(b)), span=Math.min(turn*1.05,(wait||GROUND_WAIT)*OC_DAY), dip=groundDip(b,K,craft(now),o.far); if(!dip) return bad('The engine is too weak to stop it from this orbit.');
  const drop=s=>{ const x=moonTo(Object.assign({b},s),dip); return x&&{dv:ocLess(x.s.v,s.v),cost:x.cost}; };
  if(o.far>o.near*1.5) return groundLong(b,K,orb,craft,now,site,dip,o);
  /* one trial shows how far past its low point it comes down, and how long that takes */
  let hit=false; const trial=(tb,axis,ang,brief)=>{ const burns=[]; let s=null; if(axis&&Math.abs(ang)>1e-6){ const q=orb(axis.t), v=farRoll(q.v,ocUnit(q.p),ang); burns.push({t:axis.t,dv:ocLess(v,q.v)}); s=moonOn({t:axis.t,b,p:q.p,v},tb); } else s=orb(tb); const d=drop(s); if(!d) return null; burns.push({t:tb,dv:d.dv}); const from=craft(Math.min(burns[0].t-60,now)<now?now:now), W=groundFly(b,K,from,burns,true,brief); if(groundHills(W)) hit=true; return {W,burns,s,n:ocUnit(ocCross(s.p,s.v)),drop:d.cost,turn:burns.length>1?ocLen(burns[0].dv):0}; };
  const T0=trial(first+o.lap*.5,null,0,mapOf(b)&&base!=null); if(T0&&T0.W.dry) return bad('The lander has too little fuel to land there.'); if(!T0||!T0.W.out) return bad('No way down was found from this orbit.'); const lead=T0.W.end-T0.W.S.t+T0.W.end-(first+o.lap*.5); // seconds from the burn to the ground
  /* when the place comes nearest to the plane of the orbit, soon and cheaply */
  const cross=t=>{ const s=orb(t), n=ocUnit(ocCross(s.p,s.v)); return Math.asin(clampA(ocDot(n,groundDir(b,site,t)),-1,1)); }, v0=ocLen(orb(now).v), step=Math.max(o.lap/8,span/400), cand=[]; let was=cross(first+lead); for(let t=first+lead;t<first+lead+span;t+=step){ const c=cross(t), near=t===first+lead||(c>0)!==(was>0)||Math.abs(c)<.01; cand.push({t,c,w:Math.abs(c)*v0+(t-now)/OC_DAY*3+(near?0:.01)}); was=c; } cand.sort((x,y)=>x.w-y.w); const dear=2*v0*Math.sin(Math.abs(cand[0].c)/2); if(dear>1500) return bad(`Its orbit would have to be turned over that place, for about ${fI(Math.round(dear/10)*10)} m/s. From an orbit nearer to it that costs little.`);
  let best=null, tries=0, dry=false; const used=[]; for(const c of cand){ if(tries>=3) break; if(used.some(t=>Math.abs(t-c.t)<o.lap*.9)) continue; used.push(c.t); tries++; const x=groundAimAt(b,K,orb,trial,site,c.t,lead,o,first); if(x&&x.dry&&!x.W) dry=true; else if(x&&(!best||x.all+(x.start-now)/OC_DAY*3<best.all+(best.start-now)/OC_DAY*3)) best=x; }
  if(!best) return Object.assign(bad(dry?'The lander has too little fuel for that.':'No way down to that place was found from this orbit.'),{hills:!dry&&hit&&!!mapOf(b)}); best.left=best.W.S.fuel>0?K.ve*Math.log((K.dry+best.W.S.fuel)/K.dry):0; best.have=best.left+best.all; best.cost={turn:best.turn,drop:best.drop,brake:Math.max(0,best.spent-best.turn-best.drop)}; return Object.assign(best,{site,base:craft(now).base});
}
/* From a long orbit it only ever comes down near the low point. So it first makes its laps a little longer or shorter, until the place has turned under it; then it tilts its path far out, where that is cheap, and goes down from the top. */
function groundLong(b,K,orb,craft,now,site,dip,o){
  const mu=moonMu(b), spin=groundSpin(b), bad=x=>({site,bad:x}), from=craft(now), pole=groundPole(b), no='This long orbit never passes low over that place. From a rounder orbit it would.'; if(Math.abs(spin)*o.lap<.5) return bad(no); let t0=now-o.now; while(t0<now+900) t0+=o.lap;
  const lapV=lap=>{ const a=Math.cbrt(mu*Math.pow(lap/(2*Math.PI),2)); return Math.sqrt(mu*(2/o.near-1/a)); }, flat=(w,n)=>ocUnit(ocMix(w,n,-ocDot(w,n))), ang=(u,w,n)=>Math.atan2(ocDot(ocCross(u,w),n),ocDot(u,w)), top=ocLen(orb(t0).v);
  const fly=(lap,m,tilt)=>{ const p=orb(t0), burns=[], q={t:t0,b,p:p.p,v:ocTimes(p.v,lapV(lap)/top)}; if(!(moonShape(q).far<FAR_PULL[b]*.5)||moonShape(q).near<groundR(b)+5e4) return null; burns.push({t:t0,dv:ocLess(q.v,p.v)}); const up=t0+(m-.5)*lap; let s=q; if(tilt){ const a=moonOn(q,tilt.t(lap,m)), v=farRoll(a.v,ocUnit(a.p),tilt.a); burns.push({t:a.t,dv:ocLess(v,a.v)}); s={t:a.t,b,p:a.p,v}; } const a=moonOn(s,up), x=moonTo({t:up,b,p:a.p,v:a.v},dip); if(!x) return null; burns.push({t:up,dv:ocLess(x.s.v,a.v)}); const W=groundFly(b,K,from,burns,true); return W.out&&W.out.at?{W,burns,n:ocUnit(ocCross(s.p,s.v)),turn:burns.slice(0,-1).reduce((c,B)=>c+ocLen(B.dv),0),drop:x.cost}:null; };
  const T=fly(o.lap,1); if(!T) return bad('No way down was found from this orbit.'); const n=moonShape(orb(now)).n, E=ocUnit(T.W.S.p), D=t=>groundDir(b,site,t), rate=spin*ocDot(n,pole), off=ang(flat(D(T.W.end),n),flat(E,n),n); if(Math.abs(rate)*o.lap<.5) return bad(no);
  let pick=null; for(let m=2;m<=7;m++) for(let j=-1;j<=m+2;j++){ /* the place has to turn by `off` more, and any number of times round */ const lap=o.lap+((off+2*Math.PI*j)/rate-(m-1)*o.lap)/m; if(!(lap>o.lap*.55&&lap<o.lap*1.7)) continue; const dv=Math.abs(lapV(lap)-top), w=dv+m*o.lap/OC_DAY*3; if(!pick||w<pick.w) pick={w,m,lap}; } if(!pick) return bad(no);
  /* where a tilt moves the low point most for its price */
  const c0=Math.asin(clampA(ocDot(n,D(T.W.end+pick.m*pick.lap-o.lap)),-1,1)); let far=null; for(let f=-.49;f<.47;f+=.02){ const q=moonOn({t:t0,b,p:orb(t0).p,v:ocTimes(orb(t0).v,lapV(pick.lap)/top)},t0+f*pick.lap), k=ocDot(ocCross(ocUnit(q.p),n),E), y=Math.sin(c0)/k, a=Math.abs(y)<.92?Math.asin(y):null, w=a==null?0:ocLen(ocCross(q.p,q.v))/ocLen(q.p)*2*Math.abs(Math.sin(a/2))+(Math.abs(k)<.1?1e4:0); if(a!=null&&(!far||w<far.w)) far={w,f,k,a}; } if(!far) return bad('That place lies too far from the path of the ship.'); let lap=pick.lap, tilt={a:-far.a,t:(l,m)=>t0+(m-1+far.f)*l}, best=null;
  for(let i=0;i<9;i++){ const X=fly(lap,pick.m,Math.abs(tilt.a)>1e-6?tilt:null); if(!X) break; const d=D(X.W.end), e=ocUnit(X.W.S.p), miss=Math.acos(clampA(ocDot(e,d),-1,1))*groundR(b), spent=X.turn+X.drop+groundSpent(K,X); if(!best||miss<best.miss) best={burns:X.burns,W:X.W,turn:X.turn,drop:X.drop,spent,all:spent,start:X.burns[0].t,land:X.W.end,out:X.W.out,miss,dry:X.W.dry}; if(miss<150) break; lap+=clampA(ang(flat(d,X.n),flat(e,X.n),X.n)/rate/pick.m,-o.lap*.1,o.lap*.1); const a=Math.asin(clampA(ocDot(X.n,d),-1,1))-Math.asin(clampA(ocDot(X.n,e),-1,1)); tilt.a+=clampA(-a/far.k/Math.max(.3,Math.cos(tilt.a)),-.25,.25); }
  if(!best||best.miss>2e4) return bad('No way down to that place was found from this orbit.'); best.left=best.W.S.fuel>0?K.ve*Math.log((K.dry+best.W.S.fuel)/K.dry):0; best.have=best.left+best.all; best.cost={turn:best.turn,drop:best.drop,brake:Math.max(0,best.spent-best.turn-best.drop)}; return Object.assign(best,{site,base:craft(now).base});
}
function groundAimAt(b,K,orb,trial,site,near,lead,o,first){
  const D=t=>groundDir(b,site,t), ang=(u,w,n)=>Math.atan2(ocDot(ocCross(u,w),n),ocDot(u,w)); let tb=near-lead, best=null;
  /* the burn that comes down under the right meridian of the orbit */
  const s0=orb(Math.max(first,tb)), n0=ocUnit(ocCross(s0.p,s0.v)), side=Math.asin(clampA(ocDot(n0,D(near)),-1,1)); let tilt=0, axis=null; const T=trial(Math.max(first+(Math.abs(side)>.0005?o.lap:0),tb)); if(!T||!T.W.out) return null; let dry=false; tb=T.burns[T.burns.length-1].t; const flat=(w,n)=>ocUnit(ocMix(w,n,-ocDot(w,n)));
  const slide=(X,n)=>{ const E=ocUnit(X.W.S.p), g=ang(flat(E,n),flat(D(X.W.end),n),n), s=orb(tb), r=ocLen(s.p), rate=ocLen(ocCross(s.p,s.v))/(r*r); return g/Math.max(1e-9,rate-groundSpin(b)*ocDot(n,groundPole(b))); };
  { let d=slide(T,n0); while(tb+d<first+(Math.abs(side)>.0005?o.lap*.8:0)) d+=o.lap; tb+=d; }
  if(Math.abs(side)>1e-5){ /* turn the plane where it crosses the line at right angles to the place, a while before */ const u=ocUnit(ocCross(n0,flat(D(near),n0))); let q=null; for(const w of [u,ocTimes(u,-1)]){ for(let i=0;i<48;i++){ const t=tb-90-i*o.lap*1.02/48; if(t<first-600) break; const e=Math.abs(ang(ocUnit(orb(t).p),w,n0)); if(e<.12){ let lo=t-o.lap/40, hi=t+o.lap/40; for(let k=0;k<24;k++){ const m1=lo+(hi-lo)/3, m2=hi-(hi-lo)/3; if(Math.abs(ang(ocUnit(orb(m1).p),w,n0))<Math.abs(ang(ocUnit(orb(m2).p),w,n0))) hi=m2; else lo=m1; } const x=(lo+hi)/2, v=ocLen(orb(x).v); if(x<tb-120&&(!q||v<q.v)) q={t:x,v}; break; } } } if(!q) return null; axis={t:q.t}; const p=ocUnit(orb(q.t).p); tilt=Math.asin(clampA(-ocDot(n0,D(near))/Math.max(.2,Math.abs(ocDot(ocCross(p,n0),D(near)))),-1,1))*Math.sign(ocDot(ocCross(p,n0),D(near))||1); }
  const tb0=tb, tilt0=tilt; for(const twice of mapOf(b)?[true,false]:[false]){ tb=tb0; tilt=tilt0; let was=null; for(let i=0;i<(twice?12:9);i++){ const rough=twice&&i<3, X=trial(tb,axis,tilt,rough); /* the first tries come down elsewhere, on higher or lower land */ if(!X||!X.W.out) break; if(X.W.dry){ dry=true; break; } const E=ocUnit(X.W.S.p), d=D(X.W.end), miss=Math.acos(clampA(ocDot(E,d),-1,1))*groundR(b), m0=K.dry+K.fuel+K.gear, spent=X.turn+X.drop+(X.W.S.fuel>=0?groundSpent(K,X):0); if(!rough&&(!best||miss<best.miss)) best={burns:X.burns,W:X.W,turn:X.turn,drop:X.drop,spent,all:spent,start:X.burns[0].t,land:X.W.end,out:X.W.out,miss,dry:X.W.dry}; if(miss<150){ if(!rough) break; i=2; }
    const dt=slide(X,X.n), off=Math.asin(clampA(ocDot(X.n,d),-1,1))-Math.asin(clampA(ocDot(X.n,E),-1,1)); if(axis){ const p=ocUnit(orb(axis.t).p), k=ocDot(ocCross(p,X.n),d); if(Math.abs(k)>.15) tilt+=clampA(-off/k,-.4,.4); } tb+=clampA(dt,-o.lap/3,o.lap/3); if(axis&&tb<axis.t+60||tb<first-600) break; if(was!=null&&miss>was*1.5&&i>(twice?6:4)) break; was=miss; } if(best&&best.miss<400) break; dry=dry&&!best; }
  return best&&best.miss<Math.max(4000,groundR(b)*.004)?best:dry?{dry:true}:null;
}
/* m/s that the braking took: what the tanks lost after the burns in space. */
function groundSpent(K,X){ const all=K.ve*Math.log((K.dry+K.gear+K.fuel)/(K.dry+K.gear+Math.max(0,X.W.S.fuel))); return Math.max(0,all-X.turn-X.drop); }

/* --- how it is down there --- */
/* Degrees C under a high Sun and in the dark, bar. Where there is thick air, the same everywhere. */
const GROUND_HEAT={moon:[120,-170,0],mercury:[430,-180,0],venus:[465,465,92],mars:[5,-95,.006],belt:[-40,-140,0],pluto:[-223,-233,0],io:[-143,-183,0],europa:[-141,-220,0],ganymede:[-117,-190,0],callisto:[-108,-190,0],titan:[-179,-179,1.5],rhea:[-174,-220,0],iapetus:[-143,-173,0],titania:[-184,-210,0],oberon:[-184,-210,0],triton:[-235,-237,0],charon:[-220,-250,0]};
const GROUND_HOT=130, GROUND_WARM=-20, GROUND_COOK=900, GROUND_CHILL=.012; // C a lander bears for good; C its inside must stay above; degree-hours it lasts above 50 C when it is hotter than that; kWh a day for each degree of heating
function groundTemp(b,site,t){ const [day,night]=GROUND_HEAT[b], sun=Math.sin(groundSun(b,site,t)*Math.PI/180); return sun<=0?night:Math.max(night,(day+273)*Math.pow(sun,.25)-273); }
/* How long it works there from second t on: {temp, bar, hours: Infinity when nothing stops it, why}. It is stepped through its days and nights: the Sun, the cold, its batteries. */
function groundLife(b,site,t,design){
  const B=landerStay(design||ROBOT_STOCK), P=GROUND_HEAT[b][2], own=(design||ROBOT_STOCK).parts.reduce((n,p)=>n+(/^(rtg|reactor)$/.test(p.def)?(landerPart(design||ROBOT_STOCK,p.def)||{}).gen||0:0)*p.n,0), sunny=Math.max(0,B.gen-own), far=ocLen(ocLess(worldBody('sun',t),worldBody(b,t)))/WORLD_AU, dim=(b==='venus'?.02:b==='titan'?.1:1)/(far*far), temp=groundTemp(b,site,t); let full=B.stored, hot=0, q=t; const out=(why)=>({temp,bar:P,hours:(q-t)/3600,why});
  while(q<t+400*OC_DAY){ const dt=q-t<OC_DAY?600:q-t<20*OC_DAY?3600*3:OC_DAY/2, T=groundTemp(b,site,q), up=Math.max(0,Math.sin(groundSun(b,site,q)*Math.PI/180)); if(T>GROUND_HOT||P>10){ hot+=dt/3600*(T-50)*(1+P/92)/GROUND_COOK; if(hot>=1) return out(P>10?'the heat and the pressure':'the heat'); } const chill=Math.max(0,GROUND_WARM-T)*GROUND_CHILL; full=Math.min(B.stored,full+(own+sunny*dim*Math.min(1,up*2)-B.use-chill)*dt/OC_DAY); if(full<0) return out(chill>B.use*.3?'the cold':'its power running out'); q+=dt; }
  return {temp,bar:P,hours:Infinity,why:''};
}
/* The same for a crew: their air, water and power count too. The cabin is stocked for two. */
function groundStay(b,site,t,design,seats){ const L=groundLife(b,site,t,design); if(!seats) return L; const B=landerStay(design), h=Math.min(B.most,...Object.values(B.lasts).map(d=>d*2/Math.max(2,seats)))*24; return h<L.hours?Object.assign(L,{hours:h,why:'their supplies running out'}):L; }
const groundLasts=h=>h===Infinity?'years':h<3?`${Math.round(h*60)} minutes`:h<48?`${Math.round(h)} hours`:h<24*90?`${fI(Math.round(h/24))} days`:`${fI(Math.round(h/24/30))} months`;
