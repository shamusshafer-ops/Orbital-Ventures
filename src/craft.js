/* ---------- OV-B3: the satellites and probes you build ----------
   A job asks for abilities, not for a weight. A design is {body, parts:[{uid, def, on:'side'|'top', a, y, n}], mat?, tested?}: `a` is degrees
   round the body, `y` metres up it (on top, metres from the middle), `n` copies stand evenly round it.
   state.crafts holds one design for each job, by craftKey(); none means the customer's own satellite, which flies exactly as it always has.
   state.craftNow is the design frozen with the rocket now loaded. state.craftUp is what is working up there.
   craftFacts() is the only judge: the workshop, the pay and the working life all read it, so a warning is never a guess.
   Chance comes only from craftLuck(), seeded by the rocket, never from the campaign's dice. Tonnes, metres, watts, $M, months. */
const CRAFT_BODIES={
  body_ball:{name:'Spherical bus',r:()=>.29,wide:.29,h:.58,span:[.17,.41],top:.12,topY:.56,mass:.012,cost:.08,shed:25,room:4,about:'A polished shell, half a metre across.'},
  body_drum:{name:'Spin-stabilized drum',r:()=>.55,wide:.55,h:.8,span:[.03,.77],top:.45,topY:.8,mass:.055,cost:.25,shed:110,room:14,about:'Meant to spin, which keeps it steady for nothing.',spin:.42},
  body_box:{name:'Box bus',r:landBoxR(.5,.5,.5),wide:.6,h:1.2,span:[.03,1.17],top:.5,topY:1.2,mass:.10,cost:.45,shed:170,room:22,about:'Flat sides that take almost anything.'},
  body_frame:{name:'Truss bus',r:()=>.8,wide:.8,h:1.5,span:[.05,1.45],top:.7,topY:1.5,mass:.13,cost:.8,shed:300,room:30,research:'balloon_tanks',about:'Struts with the works in the middle. Light for its size.'},
  body_big:{name:'Large bus',r:landBoxR(.95,.95,.95),wide:1.12,h:2.4,span:[.05,2.35],top:.95,topY:2.4,mass:.42,cost:2.2,shed:700,room:44,research:'heavy_booster',about:'Room for the biggest instruments. Needs a wide fairing.'}};
/* use and make in watts. work: how much of `gives`. aim: how steady it must be held. data: what it has to send. sticks: the chance one fails to unfold. out: how far it stands off, folded. months: how long it lasts. */
const CRAFT_PARTS={
  cells:{of:'plain',name:'Body-mounted solar cells',group:'Power',on:['side'],w:.34,h:.34,out:.02,mass:.003,cost:.03,make:9,about:'Solar cells glued to the skin. Nothing to go wrong.'},
  wing_small:{of:'plain',name:'Deployable solar panel',group:'Power',on:['side'],w:.42,h:.7,out:.09,mass:.012,cost:.14,make:55,sticks:.05,fold:true,about:'One hinged panel. It must swing open.'},
  wing_big:{of:'plain',name:'Three-panel solar array',group:'Power',on:['side'],w:.5,h:1.0,out:.16,mass:.04,cost:.5,make:210,sticks:.07,fold:true,research:'earth_observation',about:'Three panels hinged together.'},
  wing_roll:{of:'plain',name:'Roll-out solar array',group:'Power',on:['side'],w:.34,h:1.0,out:.18,mass:.05,cost:1.6,make:620,sticks:.04,fold:true,research:'high_power_sep',about:'Thin cells unrolled like a blind.'},
  rtg:{of:'plain',name:'Radioisotope generator',group:'Power',on:['side'],w:.34,h:.6,out:.4,mass:.04,cost:2.4,atom:95,warm:1,research:'planetary_science',about:'Warm plutonium. Works far from the Sun, and keeps the rest from freezing.'},
  battery:{of:'plain',name:'Silver-zinc battery',group:'Power',on:['side','top'],w:.3,h:.24,out:.16,mass:.014,cost:.04,hold:1.3,months:9,about:'Good for a few weeks alone. Wears out soon when charged again and again.'},
  battery_ni:{of:'plain',name:'Nickel-cadmium battery',group:'Power',on:['side','top'],w:.3,h:.24,out:.16,mass:.018,cost:.16,hold:1.0,months:40,research:'digital_computer',about:'Holds less, and stands years of charging.'},
  battery_li:{of:'plain',name:'Lithium-ion battery',group:'Power',on:['side','top'],w:.3,h:.24,out:.14,mass:.009,cost:.4,hold:2.2,months:96,research:'autonomous_navigation',about:'Light, and lasts.'},
  beacon:{of:'wire',name:'Radio beacon',group:'Payload',on:['side','top'],w:.16,h:.16,out:.1,mass:.004,cost:.05,use:1,gives:'beep',work:1,aim:0,data:.1,about:'It says: I am here.'},
  cam_tv:{of:'wire',name:'Vidicon TV camera',group:'Payload',on:['side','top'],w:.24,h:.24,out:.2,mass:.012,cost:.35,use:10,gives:'clouds',work:1,aim:.42,data:4,about:'Coarse pictures of the clouds below.'},
  cam_scan:{of:'wire',name:'Scanning radiometer',group:'Payload',on:['side','top'],w:.34,h:.3,out:.26,mass:.035,cost:1.1,use:24,gives:'clouds',work:2.4,aim:.6,data:9,research:'earth_observation',about:'Reads cloud, heat and sea, day and night.'},
  cam_map:{of:'wire',name:'Mapping camera',group:'Payload',on:['side','top'],w:.4,h:.44,out:.3,mass:.07,cost:1.3,use:26,gives:'detail',work:1,aim:.72,data:14,about:'Sees a road.'},
  cam_film:{of:'plain',name:'Film-return camera',group:'Payload',on:['side','top'],w:.5,h:.6,out:.42,mass:.19,cost:1.8,use:18,gives:'detail',work:2.4,aim:.72,data:.5,film:7,about:'Fine pictures, sent home in a capsule. When the film is gone, it is finished.'},
  scope:{of:'wire',name:'Reconnaissance telescope',group:'Payload',on:['top'],w:.8,h:.8,out:1.5,mass:.26,cost:5.2,use:55,gives:'detail',work:3.8,aim:.95,data:45,research:'high_gain_antenna',about:'Sees a car. It must be held very still.'},
  radar:{of:'wire',name:'Synthetic-aperture radar',group:'Payload',on:['side'],w:.7,h:1.0,out:.2,mass:.15,cost:3.6,use:330,gives:'detail',work:2.6,aim:.6,data:40,research:'redundant_avionics',about:'Sees through cloud and dark. Very hungry.'},
  heat_eye:{of:'wire',name:'Scanning infrared sensor',group:'Payload',on:['side','top'],w:.42,h:.42,out:.4,mass:.10,cost:3.2,use:42,gives:'heat',work:1,aim:.72,data:6,months:44,about:'Sees a rocket fire from very far off. Its cooler wears.'},
  heat_wide:{of:'wire',name:'Staring infrared sensor',group:'Payload',on:['top'],w:.9,h:.9,out:.9,mass:.24,cost:7.5,use:75,gives:'heat',work:2.2,aim:.9,data:14,months:80,research:'redundant_avionics',about:'Watches everything at once.'},
  relay:{of:'wire',name:'Microwave transponder',group:'Payload',on:['side','top'],w:.3,h:.3,out:.2,mass:.022,cost:.6,use:32,gives:'calls',work:1,aim:.42,data:3,about:'Hears a signal, and says it again louder.'},
  relay_big:{of:'wire',name:'Multi-channel transponder bank',group:'Payload',on:['side'],w:.5,h:.6,out:.24,mass:.08,cost:2.3,use:120,gives:'calls',work:4.4,aim:.72,data:12,research:'digital_computer',about:'Many calls at once.'},
  star_scope:{of:'wire',name:'Astronomical telescope',group:'Payload',on:['top'],w:.8,h:.8,out:1.7,mass:.14,cost:3.4,use:30,gives:'stars',work:1,aim:.75,data:8,about:'Looks up, not down.'},
  counter:{of:'wire',name:'Geiger counter',group:'Payload',on:['side','top'],w:.16,h:.2,out:.12,mass:.005,cost:.15,use:2,gives:'sci',work:.6,aim:0,data:.3,about:'Clicks when space is dangerous.'},
  magnet:{of:'wire',name:'Boom magnetometer',group:'Payload',on:['side'],w:.18,h:.3,out:.12,mass:.008,cost:.3,use:3,gives:'sci',work:.9,aim:0,data:.3,sticks:.03,fold:true,about:'A magnetic sensor on a long arm, away from the ship.'},
  spectro:{of:'wire',name:'Imaging spectrometer',group:'Payload',on:['side','top'],w:.26,h:.3,out:.26,mass:.02,cost:.9,use:10,gives:'sci',work:1.7,aim:.72,data:3,research:'planetary_science',about:'Reads what a world is made of by its colours.'},
  cam_probe:{of:'wire',name:'Planetary camera',group:'Payload',on:['side','top'],w:.26,h:.26,out:.3,mass:.018,cost:.8,use:12,gives:'sci',work:1.5,aim:.72,data:7,about:'The pictures everyone remembers.'},
  whip:{of:'plain',name:'Whip antennas',group:'Communications',on:['side','top'],w:.12,h:.12,out:.07,mass:.002,cost:.02,link:12,about:'Heard from any side, but faint.'},
  dish:{of:'plain',name:'High-gain dish antenna',group:'Communications',on:['side','top'],w:.6,h:.6,out:.32,mass:.014,cost:.3,link:110,aim:.6,about:'Loud in one direction. Must be pointed.'},
  dish_big:{of:'plain',name:'Deployable mesh antenna',group:'Communications',on:['top'],w:.9,h:.9,out:1.0,mass:.045,cost:1.5,link:900,aim:.72,sticks:.06,fold:true,research:'high_gain_antenna',about:'Opens like an umbrella. Louder still.'},
  laser:{of:'wire',name:'Laser communication terminal',group:'Communications',on:['side','top'],w:.3,h:.3,out:.3,mass:.03,cost:3,use:22,link:4200,aim:.9,research:'autonomous_navigation',about:'A thread of light. It must be aimed exactly.'},
  bars:{of:'plain',name:'Magnetorquer rods',group:'Attitude control',on:['side'],w:.12,h:.5,out:.05,mass:.006,cost:.05,steady:.55,low:true,about:'Lean on the Earth\'s magnetism. Only close to it.'},
  jets:{of:'plain',name:'Cold-gas thrusters',group:'Attitude control',on:['side'],w:.22,h:.22,out:.12,mass:.006,cost:.09,steady:.78,gas:4,jet:1,about:'Little puffs of gas. They run out.'},
  wheels:{of:'wire',name:'Reaction wheels',group:'Attitude control',on:['side','top'],w:.36,h:.36,out:.2,mass:.02,cost:.8,use:9,steady:.9,months:48,max:2,research:'digital_computer',about:'Spin a wheel one way and the craft turns the other. A second set takes over when the first wears out.'},
  star_eye:{of:'wire',name:'Star tracker',group:'Attitude control',on:['side','top'],w:.18,h:.22,out:.22,mass:.006,cost:.4,use:3,eye:.1,max:2,about:'Finds its way by the stars. Makes thrusters or wheels point more accurately.'},
  tank:{of:'frame',name:'Cold-gas tank',group:'Attitude control',on:['side'],w:.4,h:.4,out:.38,mass:.024,cost:.08,gas:16,about:'More gas for the thrusters, and to stay up.'},
  ion:{of:'wire',name:'Ion thruster',group:'Attitude control',on:['side'],w:.32,h:.32,out:.2,mass:.024,cost:1.9,use:40,thrift:4,research:'ion_propulsion',about:'Gas lasts four times as long.'},
  radiator:{of:'frame',name:'Thermal radiator',group:'Thermal and protection',on:['side'],w:.5,h:.6,out:.05,mass:.012,cost:.1,shed:170,about:'Throws heat into the dark.'},
  heater:{of:'plain',name:'Electric heaters',group:'Thermal and protection',on:['side'],w:.24,h:.2,out:.05,mass:.003,cost:.04,use:14,warm:1,about:'Keeps it from freezing, far from the Sun.'},
  blanket:{of:'plain',name:'Multi-layer insulation',group:'Thermal and protection',on:['side'],w:.5,h:.5,out:.04,mass:.004,cost:.06,warm:.5,about:'Keeps the warmth in.'},
  shield:{of:'frame',name:'Radiation shielding',group:'Thermal and protection',on:['side','top'],w:.4,h:.4,out:.06,mass:.05,cost:.12,guard:1,max:2,about:'Slows what kills electronics. It matters most in high orbits and beyond.'},
  spare:{of:'wire',name:'Redundant flight computer',group:'Thermal and protection',on:['side','top'],w:.3,h:.26,out:.18,mass:.018,cost:.6,use:3,spare:1,max:1,research:'digital_computer',about:'Takes over when the first one dies.'}};
const CRAFT_GROUPS=['Bus','Power','Payload','Communications','Attitude control','Thermal and protection'];
const CRAFT_GIVES={beep:'A signal',clouds:'Weather pictures',detail:'Sharp pictures',heat:'Infrared watch',calls:'Calls carried',stars:'Star pictures',sci:'Science'};
/* What each job asks for. far: how much harder it is to be heard. dark: the share of each day in shadow. rays: how hard on electronics. */
const CRAFT_JOBS={
  first_sat:{gives:'beep',need:1,months:.5,fee:.35,far:1,dark:.38,rays:1},
  space_telescope:{gives:'stars',need:1,months:15,fee:5.6,far:1,dark:.38,rays:1},
  sat_weather:{gives:'clouds',need:1,months:9,fee:1.9,far:1,dark:.38,rays:1},
  sat_comms:{gives:'calls',need:2,months:9,fee:3.6,far:3,dark:.12,rays:2,high:true},
  sat_imaging:{gives:'detail',need:1,months:9,fee:4.1,far:1,dark:.38,rays:1},
  net_weather:{gives:'clouds',need:2.2,months:12,fee:2.5,far:1,dark:.38,rays:1},
  net_comms:{gives:'calls',need:4,months:12,fee:6.2,far:3,dark:.12,rays:2,high:true},
  net_imaging:{gives:'detail',need:2.2,months:9,fee:7,far:1,dark:.38,rays:1},
  mil_recon:{gives:'detail',need:2,months:6,fee:4.6,far:1,dark:.38,rays:1},
  mil_warning:{gives:'heat',need:1.8,months:15,fee:10,far:4,dark:.1,rays:2.4,high:true},
  belt_survey:{gives:'sci',need:4,months:30,fee:20,far:70,dark:0,rays:1.3,sun:.11,deep:true},
  oort_precursor:{gives:'sci',need:3,months:186,fee:60,far:160,dark:0,rays:1.3,sun:0,deep:true}};
/* The probes you send for yourselves. */
const SUN_PROBES={
  moon:{name:'Moon Mapper',place:'the Moon',need:1.5,months:6,days:8,far:3,sun:1,sci:14,rep:16,pay:9,research:'deep_space',legs:[['Trans-Lunar Injection',3120],['Lunar Orbit Insertion',900]],blurb:'Go round the Moon and map all of it, the far side too.'},
  venus:{name:'Venus Flyby',place:'Venus',need:2,months:6,days:120,far:14,sun:1.9,sci:22,rep:22,pay:13,research:'planetary_science',legs:[['Trans-Venus Injection',3500]],blurb:'Look under the clouds as it goes past.'},
  mars:{name:'Mars Orbiter',place:'Mars',need:3,months:18,days:210,far:22,sun:.43,sci:32,rep:32,pay:20,research:'planetary_science',legs:[['Trans-Mars Injection',3600],['Mars Orbit Insertion',1400]],blurb:'Stay in orbit and photograph a whole world.'},
  jupiter:{name:'Jupiter Flyby',place:'Jupiter',need:4,months:26,days:640,far:80,sun:.037,rays:3,sci:48,rep:46,pay:28,research:'high_gain_antenna',legs:[['Trans-Jupiter Injection',6300]],blurb:'Past the giant and its moons, through the worst radiation there is.'},
  saturn:{name:'Saturn Orbiter',place:'Saturn',need:5,months:52,days:1250,far:120,sun:.011,rays:1.4,sci:70,rep:66,pay:42,research:'gravity_assist_planning',legs:[['Trans-Saturn Injection',7300],['Saturn Orbit Insertion',700]],blurb:'The rings, close up, for as long as it lasts.'}};
for(const [id,g] of Object.entries(SUN_PROBES)) CRAFT_JOBS['probe_'+id]={gives:'sci',need:g.need,months:g.months,fee:0,far:g.far,dark:0,rays:g.rays||1.3,sun:g.sun,deep:true};
const CRAFT_COVER={standard:1.0,heavy:1.62}, CRAFT_MAX=44, CRAFT_TEST=.16; // how wide "Design it for me" likes to stay; the unfolding test, as a share of the price
const CRAFT_BRAIN=[14,32,56,100]; // months the electronics last, by generation

/* --- whose satellite? --- */
function craftKey(m){ if(!m) return null; const k=m.probe?'probe_'+m.probe:m.service?m.service.contractId:m.proc?null:m.id; return k&&CRAFT_JOBS[k]?k:null; }
/* Customers expect more as the years go by: a tenth more for each era. */
const CRAFT_ASKS=.1, craftJob=m=>{ const j=CRAFT_JOBS[craftKey(m)]; return j?m.service?Object.assign({},j,{need:round2(j.need*(1+CRAFT_ASKS*eraIndex(currentEra())))}):j:null; };
/* The design that flies on this mission, or null for the customer's own. */
function craftOf(m){ const k=craftKey(m); if(!k) return null; const now=state.craftNow; return now&&now.key===k?now.design:(state.crafts||{})[k]||null; }
const craftCopy=d=>JSON.parse(JSON.stringify(d));
function craftKeep(m,d){ const k=craftKey(m); if(!k) return; state.crafts=Object.assign({},state.crafts); if(d) state.crafts[k]=craftCopy(d); else delete state.crafts[k]; if(state.craftNow&&state.craftNow.key===k) state.craftNow=null; }
const craftSpec=m=>{ const k=craftKey(m); return k?{key:k,design:craftOf(m)}:null; }; // frozen with an order

/* --- where things are --- */
const craftPart=(d,id)=>partMade(CRAFT_PARTS[id]?CRAFT_PARTS:MOD_PARTS,id,d.mat), craftOpen=t=>partKnown(t.research);
const craftSum=(d,k)=>d.parts.reduce((n,p)=>n+((craftPart(d,p.def)||{})[k]||0)*p.n,0);
const craftHas=(d,k)=>d.parts.filter(p=>p.n>0&&partOf(p.def)[k]);
function craftSpread(d){ const B=bodyOf(d.body), out=[]; for(const p of d.parts) if(p.on!=='in') for(const a of hullTurns(p.a,p.n)) out.push({p,d:partOf(p.def),a,r:p.on==='top'?p.y:B.r(a),y:p.y}); return out; }
function craftSpan(d,def,on){ const B=bodyOf(d.body), P=partOf(def); if(on==='in') return [0,0]; if(P.foot) return [P.h/2,P.h/2]; if(on==='top') return [0,Math.max(0,B.top-P.w*.25)]; const [a,b]=B.span, h=P.h/2; return a+h>b-h?[(a+b)/2,(a+b)/2]:[a+h,b-h]; }
function craftRefuses(d,p){
  const D=partOf(p.def), B=bodyOf(d.body); if(!D) return 'There is no such part.'; if(!craftOpen(D)) return partNeeds(D); if(!D.on.includes(p.on)) return `${D.name}: goes on the ${D.on.join(' or the ')}.`;
  if(B.racks!==undefined){ const no=modRefuses(d,p,D,B); if(no||p.on==='in') return no; } if(p.on==='top'?D.w>B.wide*2.1:D.h>B.h*1.06||D.w>B.wide*1.75) return `Too big for this body: ${partLow(D.name)}.`; const [lo,hi]=craftSpan(d,p.def,p.on); if(p.y<lo-.01||p.y>hi+.01) return 'There is no body there.';
  const others=d.parts.filter(q=>q.uid!==p.uid), n=others.filter(q=>q.on!=='in').reduce((s,q)=>s+q.n,0)+p.n; if(n>B.room) return `A ${partLow(B.name)} carries ${B.room} parts ${B.racks!==undefined?'outside ':''}at most.`; if(D.max&&others.filter(q=>q.def===p.def).reduce((s,q)=>s+q.n,0)+p.n>D.max) return `${D.max} at most: ${partLow(D.name)}.`;
  const mine=craftSpread(Object.assign({},d,{parts:[p]})), rest=craftSpread(Object.assign({},d,{parts:others}));
  for(let i=0;i<mine.length;i++) for(const q of rest.concat(mine.slice(i+1))){ const m=mine[i]; if(q.p.on!==p.on) continue; if(p.on==='top'){ const f=x=>[x.r*Math.cos(x.a*Math.PI/180),x.r*Math.sin(x.a*Math.PI/180)], [x,z]=f(m), [u,v]=f(q); if(Math.hypot(x-u,z-v)<(m.d.w+q.d.w)/2*.94) return `In the way: ${partLow(q.d.name)}.`; } else if(hullMeet({a:m.a,y:m.y,r:m.r,w:m.d.w,h:m.d.h},{a:q.a,y:q.y,r:q.r,w:q.d.w,h:q.d.h})) return `In the way: ${partLow(q.d.name)}.`; }
  return null;
}
/* Wires and brackets add a quarter to the parts. A high orbit takes a motor as heavy as the craft itself, and a little more. */
const CRAFT_LIFT=2.1, craftMass=(d,job)=>round4((CRAFT_BODIES[d.body].mass*PART_MATERIALS[partMat(d.mat)].mass+craftSum(d,'mass')*1.25)*(job&&job.high?CRAFT_LIFT:1));
const craftPrice=d=>(CRAFT_BODIES[d.body].cost*partPrice(d.mat)+craftSum(d,'cost'))*(d.tested?1+CRAFT_TEST:1);
const round4=x=>Math.round(x*1e4)/1e4;

/* --- what it can do: the only judge --- */
function craftFacts(d,job){
  const B=CRAFT_BODIES[d.body], sun=job.sun==null?1:job.sun, on=k=>craftHas(d,k), gen=PART_ELECTRONICS[partWire()], f={mass:craftMass(d,job),cost:craftPrice(d)};
  /* power: cells wait out the shadow on a battery, and only some of those on the skin of a body face the Sun */
  f.cells=craftSum(d,'make')*sun*(1-job.dark); f.make=f.cells+craftSum(d,'atom'); f.use=2+craftSum(d,'use'); f.hold=craftSum(d,'hold'); f.power=f.make>0?Math.min(1,f.make/f.use):0;
  const night=f.use*job.dark*1.5/1000, dim=f.make>0&&job.dark>0&&craftSum(d,'atom')<f.use&&f.hold<night; if(dim) f.power*=1-job.dark; f.dim=dim; const alone=f.make<=0; if(alone) f.power=f.hold>0?1:0;
  /* steadiness */
  const gas=craftSum(d,'gas')*(on('thrift').length?4:1), jets=on('jet').length>0; f.steady=Math.max(B.spin||.3,...on('steady').filter(p=>!CRAFT_PARTS[p.def].low||!job.high&&!job.deep).map(p=>CRAFT_PARTS[p.def].steady)); if(on('eye').length&&f.steady>=.75) f.steady=Math.min(1,f.steady+.1);
  const held=D=>D.aim?Math.min(1,Math.pow(f.steady/D.aim,2)):1;
  /* the radio */
  f.data=on('gives').reduce((n,p)=>n+CRAFT_PARTS[p.def].data*p.n,0); f.link=on('link').reduce((n,p)=>{ const D=craftPart(d,p.def), k=held(D); return Math.max(n,k<.85&&D.aim?D.link*.05:D.link); },0)*(1+(gen.good-1)*3)*(job.deep?1+.25*Math.min(2,Math.max(0,trackingStationCount()-1)):1); /* more ground stations hear fainter ones */ f.sent=f.data?Math.min(1,f.link*2.2/(f.data*job.far)):1;
  /* what comes of it */
  f.gives={}; for(const p of on('gives')){ const D=craftPart(d,p.def); f.gives[D.gives]=(f.gives[D.gives]||0)+D.work*held(D)*(D.gives==='sci'?p.n>1?1+.25*(p.n-1):1:p.n); } const raw=f.gives[job.gives]||0; f.raw=raw; f.have=raw*f.power*f.sent; f.ratio=f.have/job.need;
  f.work=Math.min(1,f.ratio); f.plus=f.ratio>1?Math.min(.5,(Math.min(2.2,f.ratio)-1)*.42):0; f.pay=f.ratio<.35?0:.4+.6*f.work;
  /* heat */
  f.shed=B.shed+craftSum(d,'shed'); f.hot=f.use/f.shed; f.warm=craftSum(d,'warm'); f.cold=sun<.5&&f.warm<1;
  /* how long it lasts: whatever gives out first */
  const L=[], guard=1+.45*craftSum(d,'guard'), spareN=on('spare').length?1.7:1, wear=(k,v,text)=>{ if(Number.isFinite(v)) L.push({k,months:v,text}); };
  if(alone) wear('battery',f.hold?f.hold*1000/f.use/730:0,'the battery ran flat'); else if(job.dark>0&&craftSum(d,'atom')<f.use){ const b=on('hold').map(p=>CRAFT_PARTS[p.def].months), k=night?f.hold/night:9; if(b.length) wear('battery',Math.min(...b)*clampA(.45+.2*k,.5,1.7)*(d.tested?1.05:1),'the battery wore out'); }
  if(f.cells>0) wear('cells',(job.rays>1.8?64:130)*clampA(f.make/f.use,.7,1.8),'the solar cells degraded');
  if(jets) wear('gas',gas*(on('steady').some(p=>CRAFT_PARTS[p.def].months)?2.4:1)*(job.deep?2.5:1),'the attitude-control gas ran out');
  if(!job.high&&!job.deep&&!(jets&&gas>=16)) wear('air',30+Math.min(20,f.mass*40),'its orbit decayed');
  const wh=on('steady').filter(p=>CRAFT_PARTS[p.def].months); if(wh.length&&!jets) wear('wheels',48*(wh.reduce((n,p)=>n+p.n,0)>1?1.8:1),'the reaction wheels wore out');
  wear('brain',CRAFT_BRAIN[partWire()]*spareN*Math.min(1.7,guard/Math.pow(job.rays,.6)),'radiation killed the electronics');
  for(const p of on('gives')){ const D=CRAFT_PARTS[p.def]; if(D.gives!==job.gives) continue; if(D.film) wear('film',D.film*p.n,'the film ran out'); else if(D.months) wear('cooler',D.months*(p.n>1?1.4:1),'the cryocooler wore out'); }
  let life=L.length?Math.min(...L.map(x=>x.months)):0; f.first=L.find(x=>x.months===life)||{k:'none',months:0,text:'it had no power'}; if(f.hot>1) life/=Math.pow(f.hot,2); if(f.cold) life*=.25; if(f.hot>1&&f.hot>1.02) f.first={k:'hot',text:'it overheated'}; if(f.cold) f.first={k:'cold',text:'it froze'};
  f.life=life; f.causes=L.sort((a,b)=>a.months-b.months); f.wide=B.wide+Math.max(0,...d.parts.filter(p=>p.on==='side').map(p=>CRAFT_PARTS[p.def].out)); f.tall=B.topY+Math.max(0,...d.parts.filter(p=>p.on==='top').map(p=>CRAFT_PARTS[p.def].out));
  return f;
}
/* Folding parts, and what may happen to each. */
const craftSticks=(d,p)=>(CRAFT_PARTS[p.def].sticks||0)*(d.tested?.35:1);
const craftCover=m=>m&&!m.crew&&!m.stand?curParts().fairing:'standard';
function craftBare(d,f,cover){ return cover==='none'; } // not covered on the way up
const craftOdds=(d,bare)=>1-d.parts.reduce((n,p)=>n*Math.pow(1-craftSticks(d,p)-(bare&&CRAFT_PARTS[p.def].fold?.2:0),p.n),1);
/* What went wrong on the way up: one copy lost for each unlucky draw. */
function craftLuck(d,seed,bare){
  let h=2166136261; for(const c of String(seed)) h=Math.imul(h^c.charCodeAt(0),16777619)>>>0; const rnd=mulberry(h), lost=[]; for(const p of d.parts) for(let i=0;i<p.n;i++){ const s=craftSticks(d,p)+(bare&&CRAFT_PARTS[p.def].fold?.2:0); if(s&&rnd()<s) lost.push(p.uid); } return {lost,span:.9+.25*rnd()};
}
const craftWithout=(d,lost)=>Object.assign({},d,{parts:d.parts.map(p=>Object.assign({},p,{n:p.n-lost.filter(u=>u===p.uid).length})).filter(p=>p.n>0)});

/* --- warnings, worst first --- */
const craftMonths=n=>n<1.5?`${Math.max(0,Math.round(n*4.3))} weeks`:n<30?`${Math.round(n)} months`:`${(n/12).toFixed(1)} years`;
function craftWarnings(d,job,cover){
  const f=craftFacts(d,job), W=[], w=(bad,text)=>W.push({bad,text}), what=CRAFT_GIVES[job.gives].toLowerCase(), aims=craftHas(d,'gives').filter(p=>(CRAFT_PARTS[p.def].aim||0)>f.steady+.001);
  if(!f.raw) w(true,`Nothing aboard gives what the job is for: ${what}.`); if(f.make<=0&&!f.hold) w(true,'It has no power at all.'); else if(f.make<=0) w(f.life<job.months,`It lives on its battery: ${craftMonths(f.life)}.`); else if(f.make<f.use) w(f.power<.7,`Not enough power: ${Math.round(f.make)} of ${Math.round(f.use)} watts. Everything runs slower.`);
  if(f.dim) w(true,'It goes dead in the Earth\'s shadow. It needs more battery.'); if(aims.length) w(f.steady<.7*CRAFT_PARTS[aims[0].def].aim,`Pointing not accurate enough for: ${partLow(CRAFT_PARTS[aims[0].def].name)}.`); if(f.data&&!f.link) w(true,'It has no radio, so nobody will hear it.'); else if(f.sent<1&&f.ratio<1.05) w(f.sent<.6,`The radio can send only ${Math.round(f.sent*100)}% of what it sees from there.`);
  if(f.raw&&f.ratio<.985) w(f.ratio<.35,f.ratio<.35?`Far short of what they asked for. They will not take it.`:`It does ${Math.round(f.ratio*100)}% of what they asked for, and pays less.`); if(f.hot>1) w(true,`It runs hot: ${Math.round(f.use)} watts, and it can lose ${Math.round(f.shed)}.`); if(f.cold) w(true,'It will freeze so far from the Sun. It needs heaters or a radioisotope generator.');
  if(f.life<job.months&&f.make>0) w(true,`It lasts about ${craftMonths(f.life)}, and the job needs ${craftMonths(job.months)}: ${f.first.text.replace(/ (ran|wore|faded|killed|dragged|overheated|froze)/,(t,v)=>' '+({ran:'runs',wore:'wears',faded:'fade',killed:'kills',dragged:'drags',overheated:'overheats',froze:'freezes'})[v])}.`);
  if(cover){ if(cover==='none') w(craftHas(d,'fold').length>0,'No payload fairing: the wind may tear off anything that deploys.'); }
  const odds=craftOdds(d,cover?craftBare(d,f,cover):false); if(odds>.005) w(false,`${Math.round(odds*100)}% chance that something fails to deploy.${d.tested?'':' A test on the ground cuts that.'}`); return W.sort((a,b)=>b.bad-a.bad);
}

/* --- design it for me --- */
const craftUid=d=>{ let i=1; while(d.parts.some(p=>p.uid==='p'+i)) i++; return 'p'+i; };
function craftRoom(d,def,n){
  const D=partOf(def), B=bodyOf(d.body); if(D.on[0]==='in'){ const p={uid:'new',def,on:'in',a:0,y:0,n}; return craftRefuses(d,p)?null:p; } let best=null, score=Infinity; for(const on of D.on){ const [lo,hi]=craftSpan(d,def,on), ys=on==='top'?[0,hi/2,hi]:B.racks!==undefined?[0,.25,.5,.75,1].map(k=>lo+(hi-lo)*k):[(lo+hi)/2,hi,lo]; for(const y of ys) for(let a=0;a<360/n;a+=15){ const p={uid:'new',def,on,a,y:Math.round(y*100)/100,n}; if(craftRefuses(d,p)) continue; const lean=n>1||on==='top'?p.y*.1:hullLean(craftSpread(d).filter(q=>q.p.on==='side').map(q=>q.a).concat([a])), s=lean+(on===D.on[0]?0:.05)+a/9000; if(s<score-1e-9){ score=s; best=p; } } } return best;
}
function craftPut(d,def,n){ if(!craftOpen(partOf(def))) return false; const p=craftRoom(d,def,n||1); if(!p) return false; d.parts.push(Object.assign(p,{uid:craftUid(d)})); return true; }
/* The cheapest sound craft for this job from what research allows. */
function craftDesign(job,cover){
  const open=k=>Object.keys(CRAFT_PARTS).filter(id=>CRAFT_PARTS[id][k]&&craftOpen(CRAFT_PARTS[id])), tries=[], mat=partBestMat();
  for(const body of Object.keys(CRAFT_BODIES).filter(b=>craftOpen(CRAFT_BODIES[b]))) for(const eye of open('gives').filter(id=>CRAFT_PARTS[id].gives===job.gives)){
    const d={body,parts:[],tested:true,...(mat==='metal'?null:{mat})}; if(!craftPut(d,eye)) continue; const facts=()=>craftFacts(d,job), more=open('gives').filter(id=>CRAFT_PARTS[id].gives===job.gives);
    const needAim=Math.max(CRAFT_PARTS[eye].aim||0,job.far>20?.72:0); if(needAim>facts().steady) for(const s of ['bars','jets','wheels']){ if(!craftOpen(CRAFT_PARTS[s])) continue; if(s==='bars'&&(job.high||job.deep||needAim>.55)) continue; if(craftPut(d,s,s==='wheels'?1:s==='bars'?1:4)){ if(facts().steady>=needAim-.1) break; } } if(facts().steady<needAim) craftPut(d,'star_eye');
    for(let i=0;i<8&&facts().raw<job.need*.999;i++){ const next=job.gives==='sci'?more.filter(id=>!d.parts.some(p=>p.def===id)&&(CRAFT_PARTS[id].aim||0)<=facts().steady+.001).sort((a,b)=>CRAFT_PARTS[b].work-CRAFT_PARTS[a].work)[0]||eye:eye; if(!craftPut(d,next)) break; }
    { const kept=d.parts.slice(); let top=null; for(const r of open('link').sort((a,b)=>CRAFT_PARTS[a].cost-CRAFT_PARTS[b].cost)){ if((CRAFT_PARTS[r].aim||0)>facts().steady+.001) continue; d.parts=kept.slice(); if(!craftPut(d,r)) continue; const s=facts().sent; if(!top||s>top.s) top={s,parts:d.parts}; if(s>=1) break; } if(top) d.parts=top.parts; } // the cheapest radio that is loud enough
    if(job.sun!=null&&job.sun<.5&&facts().warm<1) craftPut(d,craftOpen(CRAFT_PARTS.rtg)?'rtg':'heater'); if(job.months>CRAFT_BRAIN[partWire()]*.9/Math.pow(job.rays,.6)){ craftPut(d,'spare'); if(facts().life<job.months*1.1) craftPut(d,'shield'); if(facts().life<job.months*1.1) craftPut(d,'shield'); }
    const long=job.months>2, cells=job.sun!=null&&job.sun<.2?['rtg']:['cells','wing_small','wing_big','wing_roll'].filter(id=>craftOpen(CRAFT_PARTS[id])), cell=batteryOf=>craftOpen(CRAFT_PARTS.battery_li)?'battery_li':craftOpen(CRAFT_PARTS.battery_ni)&&job.months>5?'battery_ni':'battery';
    if(!long) craftPut(d,cell()); else for(let i=0;i<9&&facts().make<facts().use*1.12;i++){ const gap=(facts().use*1.12-facts().make)/((1-job.dark)*(job.sun==null?1:job.sun)), pick=cells[0]==='rtg'?'rtg':cells.find(id=>CRAFT_PARTS[id].make*(id==='cells'?6:2)>=gap)||cells[cells.length-1]; if(!craftPut(d,pick,pick==='rtg'?1:pick==='cells'?6:2)&&!craftPut(d,pick,1)&&!cells.some(id=>craftPut(d,id,2))) break; }
    for(let i=0;i<4&&long&&job.dark>0&&(facts().dim||facts().first.k==='battery'&&facts().life<job.months*1.15);i++) if(!craftPut(d,cell())) break; for(let i=0;i<4&&facts().hot>.97;i++) if(!craftPut(d,'radiator')) break; for(let i=0;i<4&&facts().first.k==='gas'&&facts().life<job.months*1.25;i++) if(!craftPut(d,'tank',1)) break; if(facts().first.k==='wheels'&&facts().life<job.months*1.1) craftPut(d,'wheels'); if(facts().first.k==='film'&&facts().life<job.months) craftPut(d,eye);
    const f=facts(), bad=craftWarnings(d,job,'heavy').filter(w=>w.bad).length; tries.push({d,s:bad*1000+Math.max(0,1-f.ratio)*400+f.cost+f.mass*4+(f.wide>CRAFT_COVER[cover||'standard']?3:0)});
  }
  return tries.length?tries.sort((a,b)=>a.s-b.s)[0].d:{body:'body_drum',parts:[]};
}

/* --- on the rocket --- */
/* What the rocket has to lift for this mission: your craft, or the customer's. */
const craftLoad=(m,theirs)=>{ const d=craftOf(m); return d?craftMass(d,craftJob(m)):theirs; };
const craftCost=m=>{ const d=craftOf(m); return d?craftPrice(d):0; };
const craftFee=(m,f)=>round2(craftJob(m).fee*eraCostMult()*(f?f.work*(1+f.plus):1));

/* --- it arrives --- */
/* Called once, when a flight is settled. Judges the craft as it now is, sets the pay and says why. */
function craftArrives(m,outcome,ops,tx,hullId){
  const s=tx&&tx.spec&&tx.spec.craft, d=s?s.key===craftKey(m)?s.design:null:craftOf(m); state.craftNow=null; if(!d||outcome.kind!=='success') return {outcome,ops,craft:null};
  const job=craftJob(m), cover=(tx&&tx.spec&&tx.spec.parts||curParts()).fairing||'standard', luck=craftLuck(d,`${hullId||''}|${m.id}|${absDay()}`,craftBare(d,craftFacts(d,job),cover)), now=craftWithout(d,luck.lost), f=craftFacts(now,job), was=craftFacts(d,job);
  const names=[...new Set(luck.lost.map(u=>partLow(CRAFT_PARTS[d.parts.find(p=>p.uid===u).def].name)))], stuck=names.length?` Failed to deploy: ${names.join(', ')}.`:'', craft={d,now,f,was,luck,names,stuck,job}; ops=Object.assign({},ops,{payoutMult:(ops.payoutMult==null?1:ops.payoutMult)*Math.max(f.pay,.4)});
  if(f.pay<=0||f.life<=0){ const why=!f.raw?`it carried nothing that gives ${CRAFT_GIVES[job.gives].toLowerCase()}`:f.power<.35?'it had too little power':f.sent<.35?'its radio was too weak':'it did far less than was asked'; craft.useless=why; outcome=Object.assign({},outcome,{kind:'partial',story:`${m.probe?'The probe got there':'The satellite reached its orbit'}, but ${why}.${stuck}`}); }
  return {outcome,ops,craft};
}
/* After the pay for the flight: the fee for the craft itself, and its place on the list of what is working. */
function craftDelivered(m,c){
  if(!c||c.useless) return 0; const {f,d,luck,job}=c, fee=craftFee(m,f), id='c'+(state.craftSeq=(state.craftSeq||0)+1), life=Math.max(.3,f.life*luck.span), days=m.profile?(m.days||0)/DAYS_PER_MONTH:0;
  if(fee>0){ state.money=round2(state.money+fee); bookCash(fee,'payout',`${m.name}, your satellite`); }
  const rec={id,key:craftKey(m),name:m.name,design:craftCopy(d),lost:luck.lost,born:absDay(),need:Math.max(.5,job.months-days),life:Math.max(.5,life-days),why:f.first.text,fee,work:round2(f.work),sci:job.gives==='sci'?round2(Math.min(2,.25*f.have)):job.gives==='stars'?0:0,over:null,told:0}; (state.craftUp=state.craftUp||[]).unshift(rec); if(state.craftUp.length>40) state.craftUp.length=40;
  log('ok',`${m.name}: your own ${m.probe||m.profile?'probe':'satellite'} is working${f.ratio>=1?`, at ${Math.round(f.ratio*100)}% of what was asked`:`, at only ${Math.round(f.ratio*100)}% of what was asked`}.${fee>0?` +${fM(fee)} for building it.`:''}${c.stuck}`); return fee;
}
/* Each month: warn, then the end, for a real reason. Dying early costs part of the fee and some standing; lasting well past the promise earns some. */
function craftTick(){
  for(const c of state.craftUp||[]){ if(c.over) continue; const age=(absDay()-c.born)/DAYS_PER_MONTH, left=c.life-age, probe=/^probe_|belt|oort/.test(c.key); if(c.sci) state.science=round2((state.science||0)+c.sci);
    if(age>=c.life){ c.over={abs:absDay(),age:round2(age)}; const short=1-age/c.need; if(short>.04&&!probe){ const back=round2(Math.min(c.fee*short,Math.max(0,state.money)*.25)); state.money=round2(state.money-back); if(back>0) bookCash(-back,'broken',`${c.name}, failed early`); state.rep=Math.max(0,state.rep-3); log('bad',`${c.name}: your satellite is dead after ${craftMonths(age)}, because ${c.why}. It was meant to last ${craftMonths(c.need)}. ${back>0?`They took back ${fM(back)}. `:''}−3 rep.`); recordEvent('customer','bad',`${c.name}: the satellite you built died early, because ${c.why}.`,[]); } else log('note',`${c.name}: your ${probe?'probe':'satellite'} has stopped after ${craftMonths(age)}, because ${c.why}.`); continue; }
    if(c.told<1&&left<Math.max(1.5,c.life*.15)){ c.told=1; log('note',`${c.name}: your ${probe?'probe':'satellite'} is failing. About ${craftMonths(left)} left.`); }
    if(!c.proud&&age>=c.need*1.5){ c.proud=true; state.rep+=2; log('ok',`${c.name}: still working after ${craftMonths(age)}, half as long again as promised. +2 rep.`); } }
}

/* --- probes of your own --- */
const probePast=goal=>(state.probes||{})[goal]||0;
/* Why this probe cannot be planned yet, or ''. */
const probeNeeds=goal=>{ const r=['deep_space',SUN_PROBES[goal].research].find(id=>!partKnown(id)); return r?partNeeds({research:r}):TRACKING_NETWORK_LIVE&&trackingStationCount()<1?'Needs a tracking station.':''; }, probeOpen=goal=>!probeNeeds(goal);
function sendProbe(goal){
  if(!guardOrdinaryAction('Planning a probe')) return false; const g=SUN_PROBES[goal]; if(!g) return false; if(!probeOpen(goal)){ announceAction(`${g.name}: ${probeNeeds(goal)}`); return false; } const waiting=(state.contractOffers||[]).find(o=>o.probe===goal); if(waiting){ selectMission(waiting.id); return waiting; }
  const k=Math.pow(.5,probePast(goal)), id='pb_'+(state.probeSeq=(state.probeSeq||0)+1), sunlight=g.sun, offer={id,proc:true,probe:goal,crew:0,days:g.days,minRep:0,payout:round2(g.pay*eraCostMult()*k),rep:Math.max(1,Math.round(g.rep*k)),name:g.name,modules:['lv','transfer'],cargo:0,
    destination:{id:goal,name:g.place,kind:goal==='moon'?'moon':'planet',environment:{solarFlux:sunlight,radiation:g.rays?4:goal==='moon'?2:3}},profile:[{name:'Ascent to LEO',dv:9400,by:'lv'},...g.legs.map(([name,dv])=>({name,dv,by:'transfer'}))],blurb:`${g.blurb} Your own probe. Universities pay part of it.${k<1?' You have been before, so it is worth less.':''}`};
  (state.contractOffers=state.contractOffers||[]).push(offer); if(!(state.crafts||{})['probe_'+goal]) craftKeep(offer,craftDesign(craftJob(offer),'standard')); selectMission(id); return offer;
}
function dropProbe(goal){ if(!guardOrdinaryAction('Planning a probe')) return; const o=(state.contractOffers||[]).find(x=>x.probe===goal); if(!o||buildQueueList().concat(hangarList()).some(r=>r.missionId===o.id)) return; state.contractOffers=state.contractOffers.filter(x=>x!==o); if(state.activeMission===o.id) autoAdvanceMission(); render(); }
function probeArrived(m){ if(!m.probe) return; const g=SUN_PROBES[m.probe], sci=Math.round(g.sci*Math.pow(.5,probePast(m.probe))*sciYieldMult()); state.probes=Object.assign({},state.probes,{[m.probe]:probePast(m.probe)+1}); state.science=round2((state.science||0)+sci); log('ok',`${g.name}: the first pictures of ${g.place} are in. +${sci} science.`); }
