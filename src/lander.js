/* ---------- OV-B1: the lander you build ----------
   A design is a base, a cabin and parts fixed anywhere on them. state.lander is null for the stock lander, which flies exactly as it always
   has, or {base, cabin, parts:[{uid, def, on:'base'|'cabin'|'deck', a, y, n}]}: `a` is degrees round the hull from straight ahead towards the
   right, `y` is metres above the stock footpads (on the deck, metres from the middle), `n` is how many copies stand evenly round it.
   landerFacts() turns a design into what the landing obeys. It is used by the workshop and by the flight, so a warning is never a guess.
   Metres and tonnes. Meshes: tools/blender/landing/lander_kit.py. state.robot is the same for Lunar Sample Return's robot lander.
   Only a lander of its own is built this way, not direct ascent. `stay` is the days on the surface. */
const LANDER_BASES={
  base_oct:{name:'Box base',hull:6.5,dry:0,cost:0,legs:1,r:a=>2.12/Math.cos((((a+22.5)%45+45)%45-22.5)*Math.PI/180),about:'Foil over a stiff frame.'},
  base_drum:{name:'Drum base',hull:13,dry:-.10,cost:.15,legs:.92,r:()=>2.0,research:'alloy_tanks',about:'Welded round. 0.10 t lighter. Legs hold 8% less.'},
  base_truss:{name:'Open frame',hull:6.8,dry:-.28,cost:.5,legs:.8,r:()=>1.98,research:'balloon_tanks',about:'Bare struts and tanks. 0.28 t lighter. Legs hold 20% less.'},
  base_wide:{name:'Wide base',hull:9,dry:.3,cost:.8,legs:1.1,r:()=>2.72,research:'heavy_lift_infrastructure',about:'A third more room for parts and a wider stance. 0.3 t heavier.'},
  base_ring:{name:'Ring frame',hull:1.5,dry:-.55,cost:-.4,legs:1,r:()=>1.3,for:'robot',about:'Four tanks in a ring. Small and light.'}};
const landBoxR=(f,b,s)=>a=>{ const c=Math.cos(a*Math.PI/180), q=Math.sin(a*Math.PI/180); return Math.min((c>=0?f:b)/Math.max(1e-6,Math.abs(c)),s/Math.max(1e-6,Math.abs(q))); };
/* use: kWh a day. stores: days of oxygen, CO2 cleaning and water for the crew. stay: the longest it can be lived in, in days. */
const LANDER_CABINS={
  cabin_std:{name:'Closed cabin',hull:10,for:'crew',dry:0,cost:0,mid:3.15,port:[-.5,5.99],use:15,stores:3,stay:4,span:[3.35,5.3],deck:.95,top:5.76,r:landBoxR(1.72,1.98,1.38),about:'Supplies for 3 days. Too cramped for more than 4.'},
  cabin_open:{name:'Open deck',hull:1,for:'crew',dry:-1.1,cost:-1.0,mid:2.75,port:[0,5],use:14,stores:1.3,stay:1,risk:1.3,span:[3.3,3.85],deck:1.0,top:3.98,r:()=>1.58,research:'orbital_eva',about:'Crew stand in their suits. 1.1 t lighter, but one day at most and more risk to them.'},
  cabin_light:{name:'Light cabin',hull:8,for:'crew',dry:-.5,cost:1.4,mid:3.0,use:11,stores:2.4,stay:3,span:[3.35,4.6],deck:.8,top:5.4,r:()=>1.44,research:'composite_isogrid_structures',about:'0.5 t lighter and needs less power. Supplies for 2.4 days, 3 at most.'},
  cabin_long:{name:'Long-stay cabin',hull:14,for:'crew',dry:1.3,cost:3.2,mid:3.35,port:[-.2,6.08],use:18,stores:7,stay:14,roomy:true,span:[3.4,5.5],deck:1.0,top:6.0,r:landBoxR(1.85,1.85,1.42),research:'long_duration_hab',about:'Room to live for 14 days, supplies for 7. 1.3 t heavier.'},
  body_return:{name:'Return rocket',hull:1.4,for:'robot',dry:0,cost:0,mid:2.9,use:4,stay:14,span:[3.3,4.05],deck:0,top:5.0,r:()=>.95,about:'A small rocket that brings the sample home. Little room round it.'},
  body_deck:{name:'Instrument deck',hull:1.9,for:'robot',dry:.16,cost:.6,mid:2.95,use:7,stay:14,span:[3.2,3.9],deck:1.12,deckFrom:.85,top:3.98,r:()=>1.38,research:'planetary_science',about:'The same rocket on a deck with far more room for instruments.'}};
const LANDER_LEG_DROP=2.3;
/* hull: m³ that no liquid gets into (lakes.js; for bases and cabins too). w, h: the hull it covers. out: how far its weight sits from the hull. power: kWh stored. gen, use: kWh a day. o2, co2, water: days for the crew. */
const LANDER_PARTS={
  leg_std:  {of:'frame',group:'Legs',name:'Cantilever landing leg',mass:.06,cost:.08,on:['base'],w:1.7,h:1.5,out:1,reach:1.98,holds:5,about:'Holds 5 t.'},
  leg_small:{of:'frame',group:'Legs',name:'Compact landing leg',mass:.015,cost:.03,on:['base'],w:.85,h:1.5,out:.7,reach:1.25,holds:2.2,about:'Holds 2.2 t. For a small robot.'},
  leg_heavy:{of:'frame',group:'Legs',name:'Twin-strut landing leg',mass:.13,cost:.12,on:['base'],w:1.7,h:1.5,out:1,reach:1.9,holds:9,about:'Holds 9 t. Survives a faster touchdown.'},
  leg_wide: {of:'frame',group:'Legs',name:'Wide-stance landing leg',mass:.11,cost:.3,on:['base'],w:1.7,h:1.5,out:1.5,reach:3.0,holds:5,research:'composite_isogrid_structures',about:'Reaches 1 m farther out, for slopes. Holds 5 t.'},
  leg_long: {of:'frame',group:'Legs',name:'Long-stroke landing leg',mass:.09,cost:.45,on:['base'],w:1.7,h:1.5,out:1,reach:2.05,holds:5,cushion:1.3,research:'precision_edl',about:'Holds 5 t and takes a touchdown 30% faster.'},
  leg_light:{of:'frame',group:'Legs',name:'Composite landing leg',mass:.03,cost:.25,on:['base'],w:1.7,h:1.5,out:.7,reach:1.1,holds:3.5,research:'advanced_composite_structures',about:'Half the weight. Holds 3.5 t, on a narrower stance.'},
  rcs_quad: {group:'RCS',name:'RCS thruster quad',mass:.045,cost:.12,on:['base','cabin'],w:.8,h:.7,out:.72,jet:1,about:'Turns the lander. The farther out from the middle, the better.'},
  rcs_pod:  {group:'RCS',name:'Flush RCS pod',mass:.02,cost:.06,on:['base','cabin'],w:.45,h:.55,out:.13,jet:.45,about:'Small and flush. Under half the push of a block.'},
  rcs_hot:  {group:'RCS',name:'High-thrust RCS quad',mass:.06,cost:.4,on:['base','cabin'],w:.95,h:.95,out:.78,jet:1.7,research:'chamber_pressure',about:'70% more push than a block, for a heavy lander.'},
  tank_side:{of:'frame',group:'Propellant',name:'Spherical propellant tank',hull:.5,mass:.06,fuel:.6,cost:.1,on:['base','cabin'],w:1.05,h:1.05,out:.52,about:'0.6 t more propellant, to hover for longer.'},
  tank_long:{of:'frame',group:'Propellant',name:'Slim propellant tank',hull:.5,mass:.07,fuel:.8,cost:.14,on:['base'],w:.72,h:1.45,out:.38,about:'0.8 t more propellant in a narrow space.'},
  tank_big: {of:'frame',group:'Propellant',name:'Large propellant tank',hull:1.2,mass:.11,fuel:1.6,cost:.35,on:['base'],w:1.35,h:1.5,out:.7,research:'alloy_tanks',about:'1.6 t more propellant. Fit them in pairs, or it pulls to one side.'},
  battery:  {group:'Power',name:'Silver-zinc battery',mass:.12,cost:.05,on:['base','cabin'],w:.68,h:.5,out:.16,power:36,about:'Stores 36 kWh.'},
  battery_li:{group:'Power',name:'Lithium-ion battery',mass:.07,cost:.4,on:['base','cabin'],w:.5,h:.4,out:.11,power:50,research:'flight_automation',about:'Stores 50 kWh. Smaller and lighter.'},
  fuel_cell:{group:'Power',name:'Hydrogen-oxygen fuel cell',mass:.16,cost:.3,on:['base'],w:.9,h:1,out:.2,power:75,research:'eclss_partial',about:'Stores 75 kWh as hydrogen and oxygen.'},
  solar:    {group:'Power',name:'Solar array wing',mass:.05,cost:.2,on:['base','cabin'],w:1.6,h:.7,out:1,gen:20,research:'earth_observation',about:'Makes 20 kWh a day. Light, but it sticks out.'},
  solar_big:{group:'Power',name:'Vertical solar array',mass:.08,cost:.9,on:['deck'],w:.55,h:1,out:0,gen:42,research:'high_power_sep',about:'Makes 42 kWh a day, from the roof.'},
  rtg:      {group:'Power',name:'Radioisotope generator',mass:.045,cost:2.2,on:['base','cabin'],w:.6,h:.7,out:.3,gen:9,research:'reactor_materials',about:'Makes 9 kWh a day for years, sun or no sun.'},
  reactor:  {group:'Power',name:'Fission reactor',mass:.42,cost:7,on:['base'],w:1.2,h:1.3,out:.45,gen:240,max:1,research:'surface_fission_power',about:'Makes 240 kWh a day. More than anything here can use.'},
  o2_bottle:{of:'frame',group:'Life support',name:'High-pressure oxygen bottles',for:'crew',mass:.028,cost:.04,on:['base','cabin'],w:.65,h:.9,out:.17,o2:3,about:'Oxygen for 3 more days.'},
  o2_cryo:  {group:'Life support',name:'Cryogenic oxygen tank',for:'crew',mass:.045,cost:.35,on:['base','cabin'],w:.72,h:.75,out:.36,o2:9,research:'cryo_upper',about:'Oxygen for 9 more days. A third of the weight per day.'},
  o2_maker: {group:'Life support',name:'Electrolysis oxygen generator',for:'crew',mass:.11,cost:1.4,on:['base','cabin'],w:.75,h:.95,out:.2,use:7,max:1,endless:['o2'],research:'eclss_closed',about:'Splits water into oxygen for as long as the water lasts. The water goes 20% sooner. Uses 7 kWh a day.'},
  co2_box:  {group:'Life support',name:'Lithium hydroxide canisters',for:'crew',mass:.018,cost:.03,on:['base','cabin'],w:.52,h:.42,out:.12,co2:3,about:'Clean the air for 3 more days, then they are used up.'},
  scrubber: {group:'Life support',name:'Regenerative CO₂ scrubber',for:'crew',mass:.055,cost:.5,on:['base','cabin'],w:.72,h:.75,out:.17,use:3,max:1,endless:['co2'],research:'eclss_partial',about:'Cleans the air for as long as it has power. Uses 3 kWh a day.'},
  water_tank:{of:'frame',group:'Life support',name:'Water tank',for:'crew',mass:.045,cost:.02,on:['base','cabin'],w:.8,h:.65,out:.2,water:3,about:'Water for 3 more days, to drink and to cool the suits.'},
  recycler: {group:'Life support',name:'Water recovery unit',for:'crew',mass:.08,cost:.7,on:['base','cabin'],w:.82,h:.66,out:.2,use:4,max:1,recycles:true,research:'eclss_partial',about:'Uses the water again. Better life support research recovers more of it. Uses 4 kWh a day.'},
  garden:   {group:'Life support',name:'Algae photobioreactor',for:'crew',mass:.2,cost:3,on:['base'],w:1.75,h:1.05,out:.48,use:10,max:1,endless:['o2','co2'],research:'closed_ecology',about:'Turns CO₂ back into oxygen, without end. Uses 10 kWh a day.'},
  airlock:  {of:'frame',group:'Life support',name:'Airlock',hull:1.1,for:'crew',mass:.17,cost:.8,on:['base'],w:1.05,h:1.55,out:.5,max:1,work:.05,research:'orbital_eva',about:'The cabin keeps its air when they go out: oxygen lasts 40% longer, and there is more time to work.'},
  room:     {group:'Life support',name:'Inflatable habitat',hull:2.6,for:'crew',mass:.24,cost:2.4,on:['base'],w:1.5,h:1.5,out:.8,max:1,use:3,roomy:true,research:'long_duration_hab',about:'Somewhere to sleep. Any closed cabin can then be lived in for 14 days.'},
  shelter:  {group:'Life support',name:'Solar storm shelter',for:'crew',mass:.16,cost:.6,on:['base'],w:1.5,h:1.15,out:.22,max:1,water:2,research:'radiation_countermeasures',about:'Water walls against a solar storm. Life support trouble is 15% less likely, and it adds 2 days of water.'},
  /* against heat, cold and pressure, on the ground of other worlds: endure.js */
  foil_wrap:{group:'Protection',name:'Multi-layer insulation',mass:.022,cost:.15,on:['base','cabin'],w:.7,h:.6,out:.06,max:2,leak:.5,leakAir:.95,research:'surface_thermal',about:'Many thin layers of foil. Halves the heat that comes in, or goes out, where there is no air. Of little use in thick air.'},
  packing:  {of:'frame',group:'Protection',name:'Foam insulation panels',mass:.075,cost:.3,on:['base','cabin'],w:.7,h:.6,out:.16,max:2,leak:.6,leakAir:.45,research:'deep_atmosphere',about:'Thick walls full of fine foam. Keep out more than half the heat of thick air.'},
  pellets:  {group:'Protection',name:'Radioisotope heater units',mass:.006,cost:.45,on:['base','cabin'],w:.3,h:.3,out:.08,max:4,warm:.35,research:'surface_thermal',about:'Bits of plutonium, always warm. Save the batteries through a long night. A burden where it is hot.'},
  radiator: {group:'Protection',name:'Louvered radiator',mass:.03,cost:.25,on:['base','cabin'],w:.7,h:.6,out:.2,max:4,sheds:1.6,research:'surface_thermal',about:'Shines heat away to the sky, and shuts itself when it is cold. Of no use in thick air.'},
  salt_block:{group:'Protection',name:'Phase-change heat sink',mass:.022,cost:.1,on:['base','cabin'],w:.42,h:.42,out:.13,max:4,soaks:.6,research:'surface_thermal',about:'A box of salt that melts and drinks up heat as it does. It buys hours, once.'},
  deep_shell:{of:'frame',group:'Protection',name:'Titanium pressure vessel',hull:.4,for:'robot',mass:.21,cost:1.6,on:['base'],w:1.05,h:1.05,out:.48,max:1,holds_:100,research:'deep_atmosphere',about:'A titanium ball with everything that matters inside. Holds 100 bar, more than Venus has. A bare hull bears 3.'},
  cooler:   {group:'Protection',name:'Stirling cooler',mass:.09,cost:3.4,on:['base','cabin'],w:.5,h:.55,out:.2,max:1,cools:2.2,research:'surface_cooling',about:'Pumps heat out, even into hotter air. For each kWh of heat it needs 4 of power, and only when it is hot.'},
  float:    {group:'Protection',name:'Foam-filled float',mass:.03,cost:.06,on:['base'],w:.96,h:1.08,out:.54,hull:.62,about:'Keeps a lander up in liquid, and upright. Each bears a third of a ton on the seas of Titan. Fits between the legs.'},
  radar:    {of:'wire',group:'Instruments',name:'Landing radar',mass:.02,cost:.1,on:['base'],w:.55,h:.4,out:.2,max:1,about:'Measures the height above the ground. Without one, height readings are 12 m out.'},
  camera:   {of:'wire',group:'Instruments',name:'Terrain-relative camera',mass:.03,cost:.4,on:['base','cabin'],w:.4,h:.4,out:.25,use:.5,max:1,research:'autonomous_navigation',about:'Finds a clear spot among rocks, so landing there can be soft.'},
  lidar:    {of:'wire',group:'Instruments',name:'Hazard-detection lidar',mass:.015,cost:1.3,on:['base','cabin'],w:.35,h:.35,out:.15,use:.5,max:1,research:'autonomous_operations',about:'Radar, terrain camera and lamp in one small box.'},
  dish:     {of:'wire',group:'Instruments',name:'High-gain antenna',mass:.02,cost:.05,on:['deck','cabin'],w:.6,h:.6,out:.1,max:1,about:'Pictures home. Without one the flight earns 8% less.'},
  lamp:     {of:'wire',group:'Instruments',name:'Landing floodlight',mass:.005,cost:.01,on:['base','cabin'],w:.3,h:.3,out:.15,max:1,about:'For the South Pole, where the ground is dark.'},
  ladder:   {of:'frame',group:'Surface work',name:'Egress ladder',for:'crew',mass:.02,cost:.01,on:['base'],w:.8,h:.3,out:.35,max:1,about:'The way down. Without one, nobody walks on the Moon.'},
  arm:      {of:'frame',group:'Surface work',name:'Soil sampling arm',for:'robot',mass:.02,cost:.1,on:['base'],w:.35,h:.35,out:.4,max:1,use:.5,digs:true,about:'Scoops up the soil. Without an arm or a drill there is nothing to bring home.'},
  science:  {of:'wire',group:'Surface work',name:'Surface experiments package',mass:.08,cost:.3,on:['base'],w:.75,h:.6,out:.24,use:2.5,work:.04,max:3,about:'4% more pay each, up to three. Uses 2.5 kWh a day.'},
  seismo:   {of:'wire',group:'Surface work',name:'Seismometer',mass:.03,cost:.2,on:['base','cabin'],w:.6,h:.45,out:.15,work:.03,max:1,about:'Listens for moonquakes. 3% more pay, on its own power.'},
  reflector:{group:'Surface work',name:'Laser retroreflector',mass:.015,cost:.1,on:['base','cabin'],w:.55,h:.55,out:.08,work:.02,max:1,about:'Measures the distance to Earth. 2% more pay.'},
  spectro:  {of:'wire',group:'Surface work',name:'X-ray spectrometer',mass:.015,cost:.4,on:['base','cabin','deck'],w:.42,h:.45,out:.15,use:1,work:.06,max:1,research:'planetary_science',about:'Reads what the rocks are made of. 6% more pay. Uses 1 kWh a day.'},
  drill:    {group:'Surface work',name:'Core sample drill',mass:.11,cost:.5,on:['base'],w:.45,h:1.3,out:.2,use:4.5,work:.06,max:1,digs:true,research:'sample_return_science',about:'6% more pay. Uses 4.5 kWh a day.'},
  minirover:{of:'wire',group:'Surface work',name:'Micro-rover',for:'robot',mass:.03,cost:.9,on:['base'],w:.75,h:.55,out:.18,use:1,work:.12,max:1,research:'autonomous_navigation',about:'Fetches better samples from farther off. 12% more pay. Uses 1 kWh a day.'},
  telescope:{group:'Surface work',name:'Ultraviolet telescope',mass:.12,cost:1.4,on:['deck'],w:.55,h:1,out:0,use:3,work:.08,max:1,research:'exoplanet_survey',about:'A clear sky with no air. 8% more pay. Uses 3 kWh a day.'},
  rover:    {group:'Surface work',name:'Folding crew rover',for:'crew',mass:.24,cost:1.2,on:['base'],w:1.55,h:.95,out:.2,use:4,work:.10,max:1,research:'planetary_science',about:'10% more pay. Heavy, on one side. Uses 4 kWh a day.'},
  buggy:    {group:'Surface work',name:'Long-range crew rover',for:'crew',mass:.34,cost:2.4,on:['base'],w:1.75,h:1.05,out:.24,use:7,work:.17,max:1,research:'advanced_composite_structures',about:'Drives the crew for miles. 17% more pay. Uses 7 kWh a day.'},
  flag:     {group:'Surface work',name:'Flag',for:'crew',mass:.004,cost:.01,on:['base','cabin'],w:.2,h:.5,out:.14,max:1,flag:2,about:'No use at all. 2 reputation if they plant it.'}};
const LANDER_STOCK={base:'base_oct',cabin:'cabin_std',parts:[
  {uid:'s1',def:'leg_std',on:'base',a:0,y:2.3,n:4},{uid:'s2',def:'rcs_quad',on:'cabin',a:45,y:4.35,n:4},{uid:'s3',def:'ladder',on:'base',a:0,y:2.9,n:1},
  {uid:'s4',def:'radar',on:'base',a:225,y:1.75,n:1},{uid:'s5',def:'battery',on:'base',a:135,y:2.6,n:1},{uid:'s6',def:'dish',on:'deck',a:315,y:.8,n:1}]};
const ROBOT_STOCK={base:'base_ring',cabin:'body_return',parts:[
  {uid:'s1',def:'leg_small',on:'base',a:0,y:2.3,n:4},{uid:'s2',def:'rcs_pod',on:'cabin',a:45,y:3.65,n:4},{uid:'s3',def:'arm',on:'base',a:45,y:2.6,n:1},
  {uid:'s4',def:'radar',on:'base',a:225,y:1.75,n:1},{uid:'s5',def:'battery',on:'base',a:135,y:2.4,n:1},{uid:'s6',def:'dish',on:'cabin',a:0,y:3.65,n:1}]};
const LANDER_DAYS=2, ROBOT_DAYS=4, LANDER_SPARE=1.15; // how long a stay is unless you say otherwise; how much longer than the stay supplies should last
const LANDER_MAX=40, LANDER_BLIND=12, LANDER_LIVE=.55, LANDER_LEGROOM=1.4, LANDER_SWIVEL=1.5; // parts; metres; a moving lander tips well before a still one would; how much stronger than the weight legs should be; degrees the engine can swivel
const landerCopy=d=>JSON.parse(JSON.stringify(d||LANDER_STOCK));
const landerRobot=d=>!!(d&&LANDER_CABINS[d.cabin].for==='robot'), landerStockOf=d=>landerRobot(d)?ROBOT_STOCK:LANDER_STOCK, landerFits=(d,design)=>!d.for||(d.for==='robot')===landerRobot(design);
const landerFlown=m=>!!(m&&(m.id==='luna_landing'||m.id==='sample_return')&&(m.modules||[]).includes('lander')); // the missions a design flies on
/* The design a flight takes. A crew flight with none takes the stock lander and the old rules (null); a robot always has one. */
const landerOf=(m,design)=>{ if(!landerFlown(m)) return null; const bot=m.id==='sample_return', d=design===undefined?bot?state.robot:state.lander:design; return d&&landerRobot(d)===bot?d:bot?ROBOT_STOCK:null; };
const landerMission=bot=>{ const id=bot?'sample_return':'luna_landing'; if(!(landerShop&&landerShop.own)) return missionWithArch(id); /* for a ship with no mission: judged as the Moon jobs fly it, whatever way those are set to go */ const way=(missionArchList(id)||[]).find(a=>(a.modules||[]).includes('lander')&&(a.profile||[]).some(l=>l.by==='descent')); if(!way) return missionWithArch(id); const A=state.architectures, was=A&&A[id]; try{ (state.architectures=A||{})[id]=way.id; return missionWithArch(id); }finally{ if(!A) delete state.architectures; else if(was===undefined) delete A[id]; else A[id]=was; } };
const landerOpen=d=>!d.research||!!state.research[d.research];

/* --- where things are --- */
/* Every single part: [{p, d, a, x, y, z, r}], x ahead, y up, z right. (x, z) is where its weight sits. */
function landerSpread(design){
  const B=LANDER_BASES[design.base], K=LANDER_CABINS[design.cabin], out=[];
  for(const p of design.parts){ const d=landerPart(design,p.def); if(!d) continue; for(const a of hullTurns(p.a,p.n)){ const t=a*Math.PI/180, r=p.on==='deck'?p.y:(p.on==='cabin'?K:B).r(a), q=p.on==='deck'?r:r+d.out; out.push({p,d,a,r,x:q*Math.cos(t),z:q*Math.sin(t),y:p.on==='deck'?K.top+.4:p.y}); } }
  return out;
}
/* Two parts may not share the same piece of hull. The ladder runs down a leg, so it may. */
function landerClash(design,p,skip){
  const mine=landerSpread(Object.assign({},design,{parts:[p]})), rest=landerSpread(design).filter(q=>q.p.uid!==(skip||p.uid));
  for(let i=0;i<mine.length;i++) for(const q of rest.concat(mine.slice(i+1))){ const m=mine[i]; if(q.p.on!==p.on||m.p.def==='ladder'||q.p.def==='ladder') continue;
    if(p.on==='deck'){ const f=x=>[x.r*Math.cos(x.a*Math.PI/180),x.r*Math.sin(x.a*Math.PI/180)], [ax,az]=f(m), [bx,bz]=f(q); if(Math.hypot(ax-bx,az-bz)<(m.d.w+q.d.w)/2) return q.d.name; continue; }
    if(hullMeet({a:m.a,y:m.y,r:m.r,w:m.d.w,h:m.d.h},{a:q.a,y:q.y,r:q.r,w:q.d.w,h:q.d.h})) return q.d.name; }
  return null;
}
function landerSpan(design,def,on){ const h=LANDER_PARTS[def].h/2; if(on==='deck') return [LANDER_CABINS[design.cabin].deckFrom||0,LANDER_CABINS[design.cabin].deck]; if(LANDER_PARTS[def].reach) return [1.75,2.75]; const [a,b]=on==='cabin'?LANDER_CABINS[design.cabin].span:[1.45,3.05]; return a+h>b-h?[(a+b)/2,(a+b)/2]:[a+h,b-h]; }
/* Why this part cannot go here, or null. */
function landerRefuses(design,p){
  const d=LANDER_PARTS[p.def]; if(!d) return 'There is no such part.'; if(!landerOpen(d)) return `Needs ${(RESEARCH.find(r=>r.id===d.research)||{}).name||d.research} research.`; if(!landerFits(d,design)) return `${d.name}: only for a ${d.for==='crew'?'lander with a crew':'robot lander'}.`; if(p.on==='deck'&&!LANDER_CABINS[design.cabin].deck) return 'There is no roof to fix it to.'; if(!d.on.includes(p.on)) return `${d.name}: goes on the ${d.on.join(' or the ')}.`;
  const [lo,hi]=p.def==='ladder'?[2.9,2.9]:landerSpan(design,p.def,p.on); if(p.y<lo-.01||p.y>hi+.01) return 'There is no hull there.';
  if(design.parts.filter(q=>q.uid!==p.uid).reduce((n,q)=>n+q.n,0)+p.n>LANDER_MAX) return `A lander carries ${LANDER_MAX} parts at most.`; if(d.max&&design.parts.filter(q=>q.def===p.def&&q.uid!==p.uid).reduce((n,q)=>n+q.n,0)+p.n>d.max) return `${d.max} at most: ${partLow(d.name)}.`;
  const hit=landerClash(design,p); return hit?`In the way: ${hit.toLowerCase()}.`:null;
}

/* --- weight and cost, over the stock lander --- */
const landerPart=(design,id)=>partMade(LANDER_PARTS,id,design.mat); // as it can be built today (part-tech.js)
const landerSum=(design,k)=>design.parts.reduce((n,p)=>n+((landerPart(design,p.def)||{})[k]||0)*p.n,0);
/* The structure under the parts, base and cabin walls: [t, $M]. Its material is the design's too. */
const LANDER_SHELL={crew:[1,.7],robot:[.2,.25]};
const landerShell=(design,k)=>{ const M=PART_MATERIALS[partMat(design.mat)], [t,c]=LANDER_SHELL[landerRobot(design)?'robot':'crew']; return k==='dry'?t*(M.mass-1):k==='cost'?c*(partPrice(design.mat)-1):0; };
const landerRcs=(design,k)=>{ const t=landerRobot(design)?1.5:8; return k==='dry'?rcsOver(design.gas,RCS_LANDER,t)/1000:k==='cost'?rcsPrice(design.gas):0; }; // OV-F3
const landerKit=(design,k)=>landerRcs(design,k)+landerSum(design,k==='dry'?'mass':k)+landerShell(design,k)+(k==='fuel'?0:LANDER_BASES[design.base][k]+LANDER_CABINS[design.cabin][k]);
function landerExtra(m,design){ const L=landerOf(m,design), S=landerStockOf(L); return L?{dry:landerKit(L,'dry')-landerKit(S,'dry'),fuel:landerSum(L,'fuel'),cost:landerKit(L,'cost')-landerKit(S,'cost')}:{dry:0,fuel:0,cost:0}; }

/* --- what the design does --- */
function landerHull(P){ // the ground the feet enclose
  P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]); const half=Q=>{ const h=[]; for(const p of Q){ while(h.length>1&&(h[h.length-1][0]-h[h.length-2][0])*(p[1]-h[h.length-2][1])-(h[h.length-1][1]-h[h.length-2][1])*(p[0]-h[h.length-2][0])<=1e-9) h.pop(); h.push(p); } h.pop(); return h; }; return half(P).concat(half(P.slice().reverse()));
}
/* How long everything lasts, in days. `lasts` holds oxygen, CO2 cleaning, water and power; a robot needs only power. `real` is the stay it gets. */
const LANDER_SUPPLIES={o2:'Oxygen',co2:'Clean air',water:'Water',power:'Power'};
function landerStay(design){
  const K=LANDER_CABINS[design.cabin], robot=landerRobot(design), D=design.parts.map(p=>[landerPart(design,p.def)||{},p.n]), sum=k=>D.reduce((n,[d,c])=>n+(d[k]||0)*c,0), any=f=>D.some(([d])=>f(d)), endless=k=>any(d=>d.endless&&d.endless.includes(k)), round=x=>x===Infinity?x:Math.round(x*10)/10;
  const roomy=!!K.roomy||any(d=>d.roomy)&&K.stay>1, most=robot?K.stay:roomy?14:K.stay, stay=clampA(design.stay||(robot?ROBOT_DAYS:LANDER_DAYS),1,most), use=K.use*(.6+.4*PART_ELECTRONICS[partWire()].use)+sum('use'), stored=sum('power'), gen=sum('gen'), lasts={};
  if(!robot){ const back=any(d=>d.recycles)?Math.min(.95,.6+lsRecoveryBonus()):0; lasts.o2=endless('o2')?Infinity:round((K.stores+sum('o2'))*(any(d=>d.id==='airlock')?1.4:1)); lasts.co2=endless('co2')?Infinity:round(K.stores+sum('co2')); lasts.water=round((K.stores+sum('water'))/(1-back)*(any(d=>d.id==='o2_maker')?.8:1)); if(any(d=>d.id==='o2_maker')&&!any(d=>d.id==='garden')) lasts.o2=lasts.water; }
  lasts.power=!stored&&!gen?0:gen>=use?Infinity:round(stored/(use-gen)); const first=Object.keys(lasts).reduce((a,k)=>lasts[k]<lasts[a]?k:a), short=lasts[first];
  return {robot,stay,most,roomy,lasts,first,real:Math.min(stay,short),spare:short/stay,use,stored,gen,sources:D.reduce((n,[d,c])=>n+(d.power||d.gen?c:0),0)};
}
/* A short stay pays less and a long one more; tired people in a small cabin gain less from it. */
const landerStayPay=l=>l.real<1?.4+.45*l.real:l.robot?1:l.real<=2?.7+.15*l.real:1+.02*(Math.min(l.real,4)-2)+Math.max(0,l.real-4)*(l.roomy?.02:.008);
/* `mass` is the whole lander at touchdown, in tonnes. */
function landerFacts(design,mass){
  const all=landerSpread(design), B=LANDER_BASES[design.base], K=LANDER_CABINS[design.cabin], deg=180/Math.PI, M=Math.max(mass,1), own=all.reduce((n,q)=>n+q.d.mass,0), core=Math.max(.5,M-own);
  const at=k=>all.reduce((n,q)=>n+q.d.mass*q[k],k==='y'?core*K.mid:0)/(core+own), com=[at('x'),at('y'),at('z')];
  /* full side tanks pull while there is fuel in them */
  const fuel=landerSum(design,'fuel'), pull=k=>all.reduce((n,q)=>n+(q.d.mass+(q.d.fuel||0)*.5)*q[k],0)/(M+fuel*.5), off=[pull('x'),pull('z')], trim=v=>{ const t=Math.atan(v/1.75)*deg; return Math.sign(t)*Math.max(0,Math.abs(t)-LANDER_SWIVEL); };
  const feet=all.filter(q=>q.d.reach).map(q=>{ const r=q.r+q.d.reach, t=q.a/deg; return [r*Math.cos(t),r*Math.sin(t),q.p.y-LANDER_LEG_DROP]; }), low=feet.length?Math.min(...feet.map(f=>f[2])):1.4, high=feet.length?Math.max(...feet.map(f=>f[2])):1.4;
  const hull=feet.length>2?landerHull(feet):[]; let edge=hull.length>2?Infinity:-1; for(let i=0;i<hull.length&&hull.length>2;i++){ const p=hull[i], q=hull[(i+1)%hull.length], l=Math.hypot(q[0]-p[0],q[1]-p[1]); edge=Math.min(edge,((q[0]-p[0])*(com[2]-p[1])-(q[1]-p[1])*(com[0]-p[0]))/l); }
  const crooked=feet.length>2?Math.atan((high-low)/4)*deg:0, tip=edge>0?Math.max(0,Math.atan(edge/Math.max(.5,com[1]-low))*deg*LANDER_LIVE-crooked):0;
  const holds=all.reduce((n,q)=>n+(q.d.holds||0),0)*B.legs, k=clampA(holds/M/LANDER_LEGROOM,.2,1.4), jets=all.filter(q=>q.d.jet), turn=ax=>1.5+18.5*Math.min(1.5,jets.reduce((n,q)=>n+q.d.jet*Math.abs(q[ax]-com[ax==='x'?0:2]),0)/7.47*Math.sqrt((landerRobot(design)?24:14)/M));
  const has=id=>all.some(q=>q.p.def===id), live=landerStay(design), eye=has('lidar'), extra=Math.min(all.reduce((n,q)=>n+(q.d.work||0),0),live.real*(live.robot?.07:.16)), legs=all.filter(q=>q.d.holds), cushion=legs.length?legs.reduce((n,q)=>n+(q.d.cushion||1),0)/legs.length:1;
  return Object.assign(live,{com,feet,low,edge,crooked,tip,holds,mass:M,soft:3*k*cushion,hard:6*k*cushion,bias:[trim(off[0]),trim(off[1])],off,turn:[turn('x'),turn('z')],jets:jets.reduce((n,q)=>n+(live.robot||q.d.jet>=1?1:.5),0),
    blind:has('radar')||eye?0:LANDER_BLIND,bell:.48-low<.15,camera:has('camera')||eye,lamp:has('lamp')||eye,ladder:live.robot?all.some(q=>q.d.digs):has('ladder'),dish:has('dish'),flag:all.reduce((n,q)=>n+(q.d.flag||0),0),
    work:(1+extra)*landerStayPay(live)*(has('dish')?1:.92)});
}
const landDays=n=>n===Infinity?'no limit':`${Number.isInteger(n)?n:n.toFixed(1)} day${n===1?'':'s'}`;
const landSlope=(place,zone)=>({plain:3,rim:8,rocks:11}[zone]||11)+(place==='descartes'?2:0); // degrees the ground leans
/* How a built lander meets the ground. The stock lander keeps the older rule in landingStep. */
function landerTouch(b,place,zone,v,h,tilt){
  const lean=tilt+landSlope(place,zone)+h*3; let grade, why='';
  if(lean>b.tip){ grade='crash'; why=b.feet.length<3?'it had too few legs to stand on':'it tipped over on the slope'; }
  else if(v>b.hard||h>3||tilt>18){ grade='crash'; why=v>b.hard&&v<=6?'the legs gave way under the weight':''; }
  else if(v<=b.soft&&h<=1.5&&tilt<=8) grade='soft'; else { grade='hard'; why=v>b.soft&&v<=3?'the legs buckled under the weight':''; }
  if(grade==='soft'&&b.bell){ grade='hard'; why='the engine nozzle struck the ground'; } if(grade==='soft'&&zone==='rocks'&&!b.camera) grade='hard';
  const dark=place==='pole'&&!b.lamp; return {grade,why,work:b.ladder?round2(b.work*(dark?.85:1)):0,flag:grade!=='crash'&&b.ladder?b.flag:0,own:[!b.ladder?b.robot?'It had nothing to dig with, so no sample came home.':'There was no ladder, so nobody set foot on the Moon.':'',b.real<b.stay-.05?`${LANDER_SUPPLIES[b.first]} ran out after ${landDays(b.real)}, so ${b.robot?'the work stopped':'they left'} early.`:'',!b.dish?'With no dish, no pictures came home.':'',dark?'With no lamp, work in the polar dark was slow.':''].filter(Boolean)};
}
/* Failure odds: few thrusters leave nothing in hand, a second power source does, and an open deck is no shelter. */
function landerHazardMult(sub,m){
  const L=landerOf(m); if(!L) return 1; if(sub==='deep_propulsion'){ const j=landerSum(L,'jet')&&L.parts.reduce((n,p)=>n+(LANDER_PARTS[p.def].jet>=1?1:LANDER_PARTS[p.def].jet?landerRobot(L)?1:.5:0)*p.n,0); return j<4?1.3:j>=6?.92:1; }
  if(sub==='life_support'&&!landerRobot(L)){ const l=landerStay(L), any=id=>L.parts.some(p=>p.def===id); return (LANDER_CABINS[L.cabin].risk||1)*(l.sources?l.sources>1?.94:1:1.5)*(l.spare<1?1.3:l.spare<LANDER_SPARE?1.12:l.spare>=2?.88:1)*(any('shelter')?.85:1); } return 1;
}

/* --- on the bench --- */
/* The lander as this very flight would bring it to the last kilometre, from the mission's own sums. A leg that falls short is
   listed in env.short and counts as just enough, so the rest can still be judged. */
function landerBenchEnv(design){
  const bot=landerRobot(design), slot=bot?'robot':'lander', was=state[slot], plan=state.activeMission; try{
    state[slot]=design?landerCopy(design):null; state.activeMission=bot?'sample_return':'luna_landing'; const m=asFlown(landerMission(bot)), sim=simulateMission(m), short=sim.legs.filter(l=>!l.pass).map(l=>({name:l.name,has:Math.round(l.cap),needs:Math.round(l.dv)})), legs=sim.legs.map(l=>Object.assign({},l,{pass:true,cap:Math.max(l.cap,l.dv)}));
    const env=landingEnvFrom({m,sim:Object.assign({},sim,{legs})},{}); if(!env) return null; env.short=landerShop&&landerShop.own?[]:short; if(design&&!env.build) env.build=Object.assign(landerFacts(design,env.m0-env.prop),{design:landerCopy(design)}); return env;
  }finally{ state[slot]=was; state.activeMission=plan; }
}
/* The least fuel that still brings this lander down and back up, with 8% to spare. */
function landerFuel(design){
  const bot=landerRobot(design), slot=bot?'robot':'lander', was=[state[slot],state.descent,state.ascent]; try{
    state[slot]=landerCopy(design); state.descent=Object.assign({},state.descent); state.ascent=Object.assign({},state.ascent); const m=asFlown(landerMission(bot)), fit=(key,re,max)=>{ for(let p=.5;p<=max;p+=.5){ state[key].prop=p; const l=simulateMission(m).legs.find(q=>re.test(q.name)); if(l&&(l.isru||l.cap>=l.dv*1.08)) return p; } return max; };
    const up=fit('ascent',/^Ascent to Lunar Orbit/,30); return {up,down:fit('descent',/^Powered Descent/,50)};
  }finally{ [state[slot],state.descent,state.ascent]=was; }
}
/* Everything worth knowing before it flies: {bad:true} will hurt the flight, otherwise it is only a cost. */
function landerWarnings(design,env){
  const b=env.build, out=[], add=(bad,text)=>out.push({bad,text}), n=b.feet.length, f=x=>x.toFixed(1), side=(v,p,q)=>v>0?p:q;
  if(n<3) add(true,`${n?`Only ${n} leg${n>1?'s':''}`:'No legs'}. It needs three to stand.`); else if(b.edge<=0) add(true,'The weight is outside the feet. It will fall over.'); else if(b.tip<14) add(true,`It tips over at ${Math.round(b.tip)}° in all. Even the plains slope 3 to 5°.`); else if(b.tip<21) add(false,`It tips over at ${Math.round(b.tip)}° in all. The bonus spots slope 8 to 10° before any lean or drift of yours.`);
  if(n>2&&b.crooked>1) add(b.crooked>4,`The feet are not level: it stands ${Math.round(b.crooked)}° crooked.`); if(n&&b.soft<2.75) add(b.soft<1.7,`The legs are weak for its weight: they hold ${f(b.holds)} t and it weighs ${f(b.mass)} t. Touch down below ${f(b.soft)} m/s, not 3.0.`); if(n&&b.bell) add(true,'The engine nozzle hangs too low and will strike the ground. Fix the legs lower down.');
  const bias=Math.hypot(...b.bias); if(bias>.3) add(bias>3,`Lopsided: the weight is ${Math.round(Math.hypot(...b.off)*100)} cm off centre, towards the ${Math.abs(b.off[0])>Math.abs(b.off[1])?side(b.off[0],'front','back'):side(b.off[1],'right','left')}. It drifts whenever the engine burns.`);
  const slow=Math.min(...b.turn); if(slow<(b.robot?8:11)) add(slow<(b.robot?4:6),`It turns only ${Math.round(slow)}° a second ${b.turn[0]<b.turn[1]?'forward and back':'side to side'}. The stock lander does ${b.robot?Math.round(Math.min(...landerFacts(ROBOT_STOCK,b.mass).turn)):20}.`); if(b.jets<4) add(false,'Fewer than four thruster blocks. One failure costs more: propulsion trouble is 30% more likely.');
  if(b.blind) add(true,'No landing radar. Height readings are 12 m out, for you and the autopilot.'); if(!b.ladder) add(true,b.robot?'No arm or drill. It has nothing to bring home, and the flight is only a partial success.':'No ladder. Nobody walks on the Moon, and the flight is only a partial success.');
  if(!b.lasts.power) add(true,'No power on the surface.'); else if(b.real<b.stay) add(b.real<b.stay*.6,`${LANDER_SUPPLIES[b.first]} runs out after ${landDays(b.real)} of ${b.stay}. ${b.robot?'Its work stops there.':'They will have to leave early.'}`); else if(b.spare<LANDER_SPARE&&!b.robot) add(false,`${LANDER_SUPPLIES[b.first]} lasts ${landDays(b.lasts[b.first])} for a stay of ${b.stay}. With so little spare, life support trouble is 12% more likely.`);
  const load=design.parts.reduce((n,p)=>n+((LANDER_PARTS[p.def]||{}).work||0)*p.n,0), most=b.real*(b.robot?.07:.16); if(load>most+.005) add(false,`More to do than ${landDays(b.real)} allows. ${Math.round((load-most)*100)}% of pay goes unearned: stay longer or carry less.`);
  if(!b.dish) add(false,'No high-gain antenna. The flight earns 8% less.'); if(!b.lamp) add(false,'No floodlight. Work at the South Pole earns 15% less.');
  if((env.short||[]).length) add(true,`The rocket cannot fly this yet. ${env.short.map(l=>`${l.name}: ${l.has.toLocaleString('en-US')} of ${l.needs.toLocaleString('en-US')} m/s`).join('. ')}.`);
  const hover=landHover(env,landingStart(env)), left=landSeconds(env,landingStart(env)); if(hover>=1) add(true,'The engine is too weak to hold it up.'); else if(left<60) add(left<35,`Only ${Math.round(left)} s of hover for the last kilometre.`); return out;
}
/* The autopilot flies it at all four places. */
const landerTrials=env=>Object.keys(LAND_PLACES).map(place=>({place,done:landingFly(Object.assign({},env,{place}),[[0,'auto','plain']]).done}));
