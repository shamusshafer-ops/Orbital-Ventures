/* ---------- OV-B5: the station and base modules you build ----------
   A design is {body, parts:[{uid, def, on:'side'|'in', a, y, n}], mat?, name?}: a hull stood on its end, with parts on its skin and racks inside.
   Hulls and parts share their tables' shape with the satellites (craft.js), so placing, spacing and the workshop are the same code: bodyOf() and partOf().
   modMake(design) is the only judge of one module. It gives the same record a ready-made module has (stationModuleDef finds both), plus `gear`:
   the parts that wear, each with what it gives while it works. A module keeps the record it was built with, so later research does not improve it in orbit.
   stationFacts(fs) is the only judge of a whole outpost. The panel, the pay and every breakdown read it.
   fs.gear[i] holds the months left in each wearing part of module i. No campaign dice: gearLife() is seeded by the outpost, module and part. Tonnes, metres, kW, $M, months. */
const MOD_BODIES={
  hull_short:{name:'Short pressurized module',vol:10,r:()=>1.1,wide:1.1,h:3.5,span:[.25,3.25],top:0,topY:3.5,mass:2.7,cost:1.6,racks:4,room:6,ports:.0,look:'#cfd6dc',about:'Small and light. A first step on any rocket.'},
  hull_long:{name:'Long pressurized module',vol:75,r:()=>2.1,wide:2.1,h:7,span:[.35,6.65],top:0,topY:7,mass:8.2,cost:3,racks:12,room:12,look:'#cfd6dc',about:'The size most stations are made of. Four racks round, three deep.'},
  hull_wide:{name:'Converted-stage workshop',vol:230,r:()=>3.2,wide:3.2,h:8,span:[.4,7.6],top:0,topY:8,mass:14,cost:5.2,racks:28,room:16,look:'#dfe4e6',research:'heavy_booster',about:'A whole rocket stage fitted out as a home. Heavy.'},
  hull_soft:{name:'Expandable module',vol:150,r:()=>3.1,wide:3.1,h:6.4,span:[.7,5.7],top:0,topY:6.4,mass:5.2,cost:6,racks:21,squeeze:1.37,room:10,look:'#e6e2d6',research:'composite_isogrid_structures',about:'Woven walls that swell up in space. Very roomy for its weight.'},
  hull_node:{name:'Node module',vol:45,r:()=>2.1,wide:2.1,h:4.6,span:[.35,4.25],top:0,topY:4.6,mass:6,cost:3.4,racks:3,room:8,ports:3,look:'#9aa6b2',research:'station_keeping',where:'orbit',about:'Six doors. Gives the station three more places to build and two to visit.'},
  hull_truss:{name:'Open truss',vol:0,r:landBoxR(.7,.7,.7),wide:.98,h:9,span:[.3,8.7],top:0,topY:9,mass:2.4,cost:1.5,racks:0,room:16,look:'#c9b06b',about:'A bare girder for wings, coolers and tanks. Nobody can live in it.'},
  hull_dome:{name:'Surface dome',vol:120,r:y=>4,wide:4,h:3.4,span:[.4,1.5],top:0,topY:3.4,mass:9.5,cost:6.2,racks:24,room:14,look:'#c3cad1',where:'ground',about:'Wide and low, under a round roof. Only on the ground.'},
  hull_hut:{name:'Surface habitat',vol:55,r:landBoxR(2.4,2.4,2.4),wide:3.4,h:3.2,span:[.4,2.8],top:0,topY:3.2,mass:6.4,cost:3.2,racks:14,room:12,look:'#9aa6b0',where:'ground',about:'A box on legs with a big door. Only on the ground.'}};
/* What a part gives: berths, air (people whose breath it cleans), oxy (people it makes oxygen for), water, gen, hold (kW it carries through the dark), shed (kW of heat), grip (tonnes it holds steady),
   fed, train, wash, medic, cheer, quiet (people it feeds, keeps fit, washes, treats, amuses, gives a cabin), food (months of supplies for one person), sci, income, rep, fuel, cut (supplies saved), boats (seats home). use: kW. hands: crew it takes to run. months: how long one lasts. big: spare crates it takes. */
const MOD_PARTS={
  m_bunk:{of:'plain',name:'Sleep station',group:'Crew accommodation',on:['in'],mass:0.36,cost:.1,berths:1,use:.15,about:'A place to sleep. Every person needs one.'},
  m_galley:{of:'plain',name:'Galley',group:'Crew accommodation',on:['in'],mass:0.72,cost:.18,fed:4,cheer:1,use:.4,about:'Hot food and a table for four.'},
  m_gym:{of:'plain',name:'Resistive exercise device',group:'Crew accommodation',on:['in'],mass:0.63,cost:.25,train:4,use:.2,about:'Keeps the bones and hearts of four strong.'},
  m_cabin:{of:'plain',name:'Private crew quarters',group:'Crew accommodation',on:['in'],mass:0.5,cost:.22,berths:1,quiet:1,use:.2,research:'long_duration_hab',about:'A bed with a door that shuts. One person can stay for years.'},
  m_wash:{of:'plain',name:'Waste and hygiene compartment',group:'Crew accommodation',on:['in'],mass:0.6,cost:.3,wash:4,use:.25,about:'A toilet, a basin and a wet cloth, for four.'},
  m_medic:{of:'wire',name:'Medical bay',group:'Crew accommodation',on:['in'],mass:0.7,cost:.6,medic:6,use:.2,research:'long_duration_hab',about:'A bed with straps and a doctor on the screen, for six.'},
  m_lounge:{of:'plain',name:'Wardroom',group:'Crew accommodation',on:['in'],mass:0.55,cost:.15,cheer:5,use:.15,about:'A seat, films and books. Somewhere to be that is not work.'},
  m_pantry:{of:'plain',name:'Food stowage rack',group:'Crew accommodation',on:['in'],mass:0.95,cost:.08,food:6,about:'Two more months of supplies for three people. The further from home, the better.'},
  m_shelter:{of:'frame',name:'Solar storm shelter',group:'Crew accommodation',on:['in'],mass:1.98,cost:.35,guard:.35,research:'rad_shielding',about:'Water-lined walls. Radiation wears everything in this module more slowly.'},
  m_scrub:{of:'wire',name:'CO₂ removal assembly',group:'Life support (ECLSS)',on:['in'],mass:0.63,cost:.4,air:3,use:.45,months:48,about:'Takes out what three people breathe out.'},
  m_scrub2:{of:'wire',name:'Closed-loop CO₂ recycler',group:'Life support (ECLSS)',on:['in'],mass:0.72,cost:.8,air:6,use:.7,months:66,research:'eclss_closed',about:'Cleans the air of six, and gives some of it back.',cut:.02},
  m_oxygen:{of:'wire',name:'Oxygen generation assembly',group:'Life support (ECLSS)',on:['in'],mass:0.72,cost:.45,oxy:4,use:1,months:54,about:'Splits water into air for four people.'},
  m_bottles:{of:'plain',name:'Reserve oxygen bottles',group:'Life support (ECLSS)',on:['in'],mass:1.08,cost:.1,reserve:1,about:'One more month to breathe when everything else has failed.'},
  m_water:{of:'wire',name:'Water recovery system',group:'Life support (ECLSS)',on:['in'],mass:0.81,cost:.5,water:4,use:.4,cut:.05,months:44,research:'eclss_partial',about:'Yesterday\'s water, clean again. Fewer supplies to send.'},
  m_garden:{of:'plain',name:'Plant growth chamber',group:'Life support (ECLSS)',on:['in'],mass:0.81,cost:.7,cut:.05,cheer:1,use:1.4,hands:.25,income:.1,months:70,research:'eclss_partial',about:'Salad under lamps. Saves supplies, and lifts spirits.'},
  m_lab:{of:'wire',name:'Experiment rack',group:'Payloads',on:['in'],mass:0.81,cost:1,sci:.42,rep:.05,income:.05,use:.9,hands:.32,about:'Experiments that need someone to watch them.'},
  m_factory:{of:'wire',name:'Materials processing rack',group:'Payloads',on:['in'],mass:1.08,cost:1.3,income:.13,use:1.6,hands:.25,research:'additive_manufacturing',about:'Makes what can only be made without weight. Hungry and hot.'},
  m_bench:{of:'plain',name:'Maintenance workbench',group:'Payloads',on:['in'],mass:0.9,cost:.4,mend:1,use:.3,about:'Regular care: everything aboard lasts a quarter longer.'},
  m_stores:{of:'frame',name:'Spares locker',group:'Payloads',on:['in'],mass:0.54,cost:.06,locker:4,about:'Room for four more crates of spares.'},
  m_batt:{of:'plain',name:'Nickel-hydrogen battery',group:'Power',on:['in'],mass:0.9,cost:.2,hold:5,months:40,about:'Carries the station through the dark.'},
  m_batt2:{of:'plain',name:'Lithium-ion battery',group:'Power',on:['in'],mass:0.54,cost:.5,hold:9,months:96,research:'autonomous_navigation',about:'Lighter, holds more, lasts longer.'},
  m_wing:{of:'plain',name:'Rigid solar array',group:'Power',on:['side'],w:.7,h:1.6,out:.3,mass:.25,cost:.3,gen:3,sun:true,months:110,about:'Slow to fade. Needs sunlight.'},
  m_wing2:{of:'plain',name:'Fold-out solar array',group:'Power',on:['side'],w:.9,h:2.2,out:.5,mass:.8,cost:.95,gen:9,sun:true,big:1,months:120,about:'Folds up like a paper fan for the ride.'},
  m_wing3:{of:'plain',name:'Roll-out solar array',group:'Power',on:['side'],w:.8,h:2.2,out:.5,mass:.45,cost:1.9,gen:14,sun:true,big:1,months:140,research:'high_power_sep',about:'Unrolls like a blind. Half the weight.'},
  m_reactor:{foot:true,of:'plain',name:'Surface fission reactor',group:'Power',on:['side'],w:2.2,h:2.4,out:2.6,mass:6.5,cost:8.4,gen:22,big:2,months:200,max:2,where:'ground',research:'surface_fission_power',about:'Steady power through any night.'},
  m_cool:{of:'wire',name:'Coolant pump',group:'Thermal and maintenance',on:['in'],mass:0.63,cost:.3,pump:9,use:.25,months:60,about:'Moves heat to the panels outside. Without it they do nothing.'},
  m_panel:{of:'frame',name:'Body-mounted radiator',group:'Thermal and maintenance',on:['side'],w:1.2,h:1.6,out:.12,mass:.22,cost:.2,shed:4.5,months:130,about:'Throws heat into the dark.'},
  m_panel2:{of:'frame',name:'Deployable radiator',group:'Thermal and maintenance',on:['side'],w:1,h:2.2,out:.4,mass:.6,cost:.7,shed:14,big:1,months:120,research:'orbital_eva',about:'A long folding panel that swings out.'},
  m_gyros:{of:'wire',name:'Control moment gyros',group:'Thermal and maintenance',on:['side'],w:1.1,h:1.1,out:.5,mass:.6,cost:.7,grip:55,use:.4,months:75,where:'orbit',about:'Heavy wheels that hold 55 tonnes of station steady.'},
  m_bumper:{of:'frame',name:'Whipple shield',group:'Thermal and maintenance',on:['side'],w:1.3,h:1.5,out:.18,mass:.35,cost:.18,plate:.12,about:'Stop flecks of metal and stone. Everything outside this module lasts longer.'},
  m_soil:{foot:true,of:'plain',name:'Regolith shielding bags',group:'Thermal and maintenance',on:['side'],w:1.5,h:.8,out:.6,mass:.05,cost:.05,plate:.12,guard:.08,where:'ground',about:'Filled on the spot. Shelter that costs almost nothing to send.'},
  m_dock:{of:'plain',name:'Docking port',group:'Outside',on:['side'],w:1.5,h:1.5,out:.7,mass:.5,cost:.6,visits:1,max:2,where:'orbit',about:'One more place for a visiting ship.'},
  m_lock:{of:'plain',name:'Airlock',group:'Outside',on:['side'],w:1.7,h:2,out:1.7,mass:1.6,cost:.9,eva:1,max:1,research:'orbital_eva',about:'The way out, to mend what is outside.'},
  m_arm:{of:'wire',name:'Robotic manipulator arm',group:'Outside',on:['side'],w:.8,h:.8,out:.7,mass:.9,cost:1.7,eva:1,use:.5,big:1,months:120,max:1,research:'autonomous_navigation',about:'Mends outside parts, and nobody has to go out.'},
  m_view:{of:'plain',name:'Cupola',group:'Outside',on:['side'],w:1.5,h:1.5,out:.7,mass:.8,cost:.8,cheer:4,rep:.35,max:1,research:'long_duration_hab',about:'Seven windows. The world talks about the pictures.'},
  m_dish:{of:'wire',name:'High-gain antenna',group:'Outside',on:['side'],w:1.4,h:1.4,out:.4,mass:.3,cost:.55,cheer:3,sci:.15,use:.3,months:110,max:2,about:'Sends the results home the same day, and lets the crew see their families.'},
  m_porch:{of:'frame',name:'External payload platform',group:'Outside',on:['side'],w:1.6,h:1.2,out:1.1,mass:.7,cost:1.1,sci:.8,rep:.1,use:.5,hands:.2,months:84,max:2,research:'orbital_eva',about:'Six experiments out in the open, where the vacuum is free.'},
  m_gas:{of:'frame',name:'External gas tanks',group:'Outside',on:['side'],w:1.2,h:1.7,out:.7,mass:.55,cost:.3,reserve:2,max:2,about:'Two more months to breathe if the air fails, and no room lost inside.'},
  m_jets:{of:'wire',name:'Reboost thruster pack',group:'Outside',on:['side'],w:1,h:1.1,out:.6,mass:.8,cost:.8,grip:25,cut:.03,use:.1,months:90,max:2,where:'orbit',about:'Holds 25 tonnes steady and lifts the orbit, so fewer supplies go on propellant.'},
  m_boat:{of:'plain',name:'Crew return vehicle',group:'Outside',on:['side'],w:1.9,h:2.2,out:2.4,mass:2.6,cost:3,boats:3,research:'crew_capsule',about:'Three seats home, always ready.'},
  m_tank:{of:'frame',name:'Propellant depot tank',group:'Outside',on:['side'],w:1.7,h:3,out:1.6,mass:3.6,cost:3.2,fuel:.4,income:.25,use:.9,hands:.4,research:'orbital_depot',about:'Stores and pumps propellant for ships that go further.'},
  m_isru:{foot:true,of:'plain',name:'Ice processing plant',group:'Outside',on:['side'],w:2.2,h:2.4,out:1.9,mass:6,cost:4.6,fuel:.65,income:.25,rep:.2,use:3.4,hands:.5,big:1,months:72,where:'ground',research:'lunar_isru',about:'Turns ice and thin air into propellant.'},
  m_rover:{foot:true,of:'plain',name:'Surface rover and ramp',group:'Outside',on:['side'],w:2.3,h:2,out:2.6,mass:3.4,cost:3,sci:1.1,rep:.35,income:.2,use:1.6,hands:.8,big:1,months:66,max:2,where:'ground',about:'Goes where the base cannot.'}};
const MOD_GROUPS=['Hull','Crew accommodation','Life support (ECLSS)','Payloads','Power','Thermal and maintenance','Outside'];
const bodyOf=id=>CRAFT_BODIES[id]||MOD_BODIES[id], partOf=id=>CRAFT_PARTS[id]||MOD_PARTS[id];
/* Share of full sunlight, day and night together. */
const MOD_SUN={earth:1,moon:.5,mars:.42,callisto:.04,titan:.01};
const MOD_SCALE=.5; // units a metre in the station and base views
const modSolar=body=>{ const s=MOD_SUN[body]; return s==null?1:s; }, modGround=body=>!!body&&body!=='earth';
const modFits=(d,body)=>!d.where||d.where===(modGround(body)?'ground':'orbit');

/* --- one module --- */
const MOD_GIVES=['berths','air','oxy','water','gen','hold','shed','pump','grip','sci','income','rep','fuel','cut','boats','reserve','eva','mend','guard','plate','locker','visits','fed','train','quiet','wash','medic','cheer','food'];
const modParts=(d,k)=>d.parts.filter(p=>p.n>0&&MOD_PARTS[p.def]&&(!k||MOD_PARTS[p.def][k]));
const modRacks=d=>modParts(d).filter(p=>p.on==='in').reduce((n,p)=>n+p.n,0);
const modSum=(d,k)=>d.parts.reduce((n,p)=>n+((craftPart(d,p.def)||{})[k]||0)*p.n,0);
function modMake(d,name){
  const B=MOD_BODIES[d.body], M=PART_MATERIALS[partMat(d.mat)], S=k=>modSum(d,k), mass=round2(B.mass*M.mass+S('mass')*1.1), cost=round2(B.cost*partPrice(d.mat)+S('cost')*1.05);
  const gear=[], fixed={}; for(const p of d.parts){ const q=craftPart(d,p.def), gives={}; for(const k of MOD_GIVES) if(q[k]) gives[k]=q[k]; if(q.months) gear.push({part:p.def,name:q.name,n:p.n,months:q.months,out:p.on!=='in',big:q.big||1,sun:!!q.sun,gives}); else for(const k in gives) fixed[k]=(fixed[k]||0)+gives[k]*p.n; }
  const berths=S('berths'), sci=S('sci')+berths*.2, income=S('income')+berths*.14+Math.sqrt(S('gen'))*.11+(B.ports?.35:0)+S('visits')*.1, rep=S('rep')+berths*.12+(B.ports?.2:0), use=S('use')+(B.racks?.4:.1); fixed.sci=(fixed.sci||0)+berths*.2; fixed.income=income-gear.reduce((n,g)=>n+(g.gives.income||0)*g.n,0); fixed.rep=rep-gear.reduce((n,g)=>n+(g.gives.rep||0)*g.n,0);
  const labs=d.parts.filter(p=>p.def==='m_lab').reduce((n,p)=>n+p.n,0), is=[]; if(berths>=2) is.push('can_std'); if(berths>=4) is.push('hab_dome'); if(labs>=3) is.push('lab_mod'); if(S('gen')>=12) is.push('power_truss'); if(S('fuel')&&d.parts.some(p=>p.def==='m_tank')) is.push('depot_mod'); if(d.parts.some(p=>p.def==='m_isru')) is.push('isru_plant'); if(d.parts.some(p=>p.def==='m_reactor')) is.push('reactor_pad'); if(d.parts.some(p=>p.def==='m_rover')) is.push('rover_garage'); if(d.parts.filter(p=>p.def==='m_garden').reduce((n,p)=>n+p.n,0)>=3) is.push('greenhouse'); if(B.ports) is.push('node_hub');
  const where=B.where||(d.parts.map(p=>MOD_PARTS[p.def].where).find(Boolean))||null;
  return {name:name||d.name||B.name,short:B.name.split(' ').pop().slice(0,5).toUpperCase(),len:Math.round(B.h*24),dia:Math.round(B.wide*39),color:B.look,cost,buildMo:Math.max(3,Math.min(8,Math.round(2+mass/5))),
    stats:{mass,crew:berths,crewReq:Math.round(S('hands')),powerGenKw:round2(S('gen')),powerDrawKw:round2(use)},prod:{income:round2(income),fuel:round2(S('fuel')),rep:round2(rep),sci:round2(sci)},ports:B.ports||0,resupplyCut:round2(S('cut')),
    role:'Your own',blurb:`Your own design on a ${partLow(B.name)}.`,surface:where==='ground',orbit:where==='orbit',is,fixed,gear,use:round2(use),design:craftCopy(d)};
}
/* What wears in a ready-made module. Its figures are the table's own, so an outpost of these with nothing broken is what it always was. */
const g_=(part,n,gives,x)=>Object.assign({part,name:MOD_PARTS[part].name,n,months:MOD_PARTS[part].months,out:MOD_PARTS[part].on[0]!=='in',big:MOD_PARTS[part].big||1,sun:false,gives},x);
const MOD_STOCK_GEAR={
  can_std:{vol:75,fixed:{fed:4,train:4,wash:4,cheer:4,grip:70,eva:1,plate:.2},gear:[g_('m_scrub',1,{air:4}),g_('m_oxygen',1,{oxy:4}),g_('m_water',1,{water:4}),g_('m_cool',1,{shed:6}),g_('m_batt',1,{hold:6}),g_('m_wing',2,{gen:3})]},
  hab_dome:{vol:110,fixed:{fed:5,train:5,wash:5,cheer:5,eva:1,guard:.2},gear:[g_('m_scrub2',1,{air:5}),g_('m_oxygen',1,{oxy:5}),g_('m_water',1,{water:5}),g_('m_cool',1,{shed:7}),g_('m_batt',1,{hold:7}),g_('m_wing',2,{gen:2.5})]},
  lab_mod:{vol:45,fixed:{grip:17,hold:6},gear:[g_('m_cool',1,{shed:7})]},
  power_truss:{fixed:{grip:12},gear:[g_('m_wing2',2,{gen:8},{sun:true}),g_('m_batt',2,{hold:8}),g_('m_panel',1,{shed:2})]},
  node_hub:{vol:40,fixed:{grip:9,hold:1,shed:1},gear:[]},
  depot_mod:{fixed:{grip:20,hold:3},gear:[g_('m_cool',1,{shed:3})]},
  greenhouse:{vol:35,fixed:{grip:15,hold:5,shed:6},gear:[g_('m_garden',3,{cut:.05,share:1/3})]},
  isru_plant:{fixed:{hold:8,shed:9},gear:[g_('m_isru',1,{share:1})]},
  reactor_pad:{fixed:{hold:1,shed:1},gear:[g_('m_reactor',1,{gen:24})]},
  rover_garage:{vol:20,fixed:{hold:3,shed:4},gear:[g_('m_rover',1,{share:1})]}};
const modGearOf=md=>md?md.design?md:MOD_STOCK_GEAR[md.id]||{fixed:{},gear:[]}:{fixed:{},gear:[]};
/* What one module earns as it now is. */
function modNow(fs,i){ const md=stationModuleDef(facilityModuleList(fs)[i]), G=modGearOf(md), out={income:0,fuel:0,rep:0,sci:0}; if(!md||refitBusy(fs,i)) return out; if(!md.design){ const k=modShare(fs,i,G); for(const q in out) out[q]=(md.prod[q]||0)*k; return out; } for(const q in out){ out[q]=G.fixed[q]||0; G.gear.forEach((g,k)=>{ out[q]+=(g.gives[q]||0)*gearUp(fs,i,k,g.n); }); } return out; }
/* Does this module do the work of that ready-made one? */
function modIs(id,kind){ if(id===kind) return true; const md=stationModuleDef(id); return !!(md&&md.is&&md.is.includes(kind)); }
const modCount=(list,kind)=>list.filter(id=>modIs(id,kind)).length, modHas=(list,kind)=>list.some(id=>modIs(id,kind));

/* --- your own designs --- */
let _modTry=null; // the design being asked about in the workshop, known as own_try
const ownModules=()=>state.ownModules||{};
const ownModuleDef=id=>id==='own_try'?_modTry:ownModules()[id]||null;
/* Every module there is to put on an outpost at this place. */
const modShelf=()=>STATION_MODULES.concat(Object.values(ownModules()));
const ownBuilt=id=>Object.values(state.facilities||{}).some(f=>(f.moduleList||[]).includes(id))||(state.buildQueue||[]).concat(state.hangar||[]).some(o=>o&&(o.moduleId===id||(o.spec&&o.spec.mission&&o.spec.mission.deliverModule||{}).modId===id))||(state.contractOffers||[]).some(o=>o.deliverModule&&o.deliverModule.modId===id)||(state.activeFlights||[]).some(f=>JSON.stringify(f.ctx&&f.ctx.m&&f.ctx.m.deliverModule||null).includes(`"${id}"`));
/* Save a design. One that has been built or ordered stays as it was, and the change becomes a new one. */
function modKeep(d,name,id){
  if(id&&(!ownModuleDef(id)||ownBuilt(id))) id=null; const n=(name||'').trim().slice(0,28)||MOD_BODIES[d.body].name, taken=t=>Object.values(ownModules()).some(q=>q.name===t&&q.id!==id); let as=n; for(let i=2;taken(as);i++) as=`${n} ${i}`;
  id=id||'own_'+(state.modSeq=(state.modSeq||0)+1); state.ownModules=Object.assign({},ownModules(),{[id]:Object.assign({id},modMake(d,as),{born:absDay()})}); return id;
}
function modForget(id){ if(!ownModuleDef(id)||ownBuilt(id)) return false; state.ownModules=Object.assign({},ownModules()); delete state.ownModules[id]; return true; }

/* --- the whole outpost --- */
function facBody(fs){ if(fs&&fs.body) return fs.body; const id=Object.keys(state.facilities||{}).find(k=>state.facilities[k]===fs), def=id&&facilityById(id); return def?def.body:'earth'; }
/* How many of a wearing part still work. Without a record (a drawing board) all do. */
const gearUp=(fs,i,k,n)=>{ const g=fs.gear&&fs.gear[i]; if(!g||g.id!==(fs.moduleList||[])[i]||!g.parts[k]) return n; return g.parts[k].filter(c=>c.left>0).length; };
const modShare=(fs,i,g)=>g.gear.reduce((s,x,k)=>x.gives.share?s-x.gives.share*(x.n-gearUp(fs,i,k,x.n)):s,1);
function stationFacts(fs,body){
  body=body||facBody(fs); const list=facilityModuleList(fs), sun=modSolar(body), F={list,body,mass:0,draw:0,berths:0,hands:0,vol:0,refuge:0,outside:0}; for(const k of MOD_GIVES) F[k]=0;
  list.forEach((id,i)=>{ const md=stationModuleDef(id); if(!md) return; const G=modGearOf(md), s=md.stats; F.mass+=s.mass||0; F.draw+=s.powerDrawKw||0; F.berths+=s.crew||0; F.hands+=s.crewReq||0; F.vol+=modRoom(md); F.refuge=Math.max(F.refuge,G.fixed.guard||0); for(const k in G.fixed) if(k!=='berths'&&k in F) F[k]+=G.fixed[k];
    G.gear.forEach((g,k)=>{ if(g.out) F.outside+=g.n; const up=gearUp(fs,i,k,g.n); for(const q in g.gives) if(q in F) F[q]+=g.gives[q]*up*(q==='gen'&&g.sun?sun:1); }); });
  /* a cooling pump of your own can only move what its panels can throw off, and the panels only what the pumps bring */
  const own=list.some(id=>{ const md=stationModuleDef(id); return md&&md.design; }); if(own&&(F.pump||F.shed)){ let st=0, sh=0; list.forEach((id,i)=>{ const md=stationModuleDef(id); if(!md) return; const G=modGearOf(md); let s=G.fixed.shed||0; G.gear.forEach((g,k)=>{ s+=(g.gives.shed||0)*gearUp(fs,i,k,g.n); }); if(md.design) sh+=s; else st+=s; }); F.shed=st+Math.min(sh,F.pump); }
  const ops=stationOps(fs); F.people=fs.empty?0:ops.crewManaged?stationCrewCount(fs):F.berths; F.net=F.gen-F.draw; F.dark=F.hold+.01<F.draw; F.heat=F.draw/Math.max(.1,F.shed); F.held=body!=='earth'||F.grip+.01>=F.mass; F.lit=F.gen>=F.draw*.3; F.breath=F.lit?Math.floor(Math.min(F.air,F.oxy)+1e-6):0;
  F.seats=Math.max(0,F.boats-(fs.boatsUsed||0))+(fs.boats||0)+ops.dockedVisitors.filter(v=>v&&(v.actor&&v.actor.kind==='capsule'||(v.crewIds||[]).length)).length*3; F.limits=stayLimits(F); F.stay=F.limits.length?F.limits[0].months:STAY_MAX; F.up=fs.empty?0:crewMonths(fs); F.fit=stayFit(F.stay,F.up,F.people); F.reserve=2+Math.min(6,F.reserve); F.crates=4+F.locker;
  /* what it all does to the work: too hot, too dark at night, or drifting */
  F.work=(F.heat>1.001?Math.max(.4,1/F.heat):1)*(F.dark?.8:1)*(F.held?1:.85)*F.fit*(fs.empty?0:1); return F;
}
/* Why the work is slowed or anyone is in danger, worst first. */
function stationWarnings(fs,body){
  const F=stationFacts(fs,body), W=[], w=(bad,text)=>W.push({bad,text}), n1=x=>Math.round(x*10)/10; if(fs.empty) w(true,`Nobody is aboard: ${fs.empty.why}.`);
  if(F.people>F.breath) w(true,!F.lit?'There is too little power to run the air.':`There is clean air for ${F.breath}, and ${F.people} aboard. ${F.air<F.people?'It needs a scrubber.':'It needs an oxygen generator.'}`); if(F.people&&F.seats<F.people) w(false,F.seats?`Lifeboat seats for ${F.seats} of ${F.people}.`:'No lifeboat. If the air fails, nobody gets home.');
  if(F.net<-.05) w(true,`Short of power: ${n1(F.gen)} of ${n1(F.draw)} kW. Everything runs at 60%.`); if(F.dark) w(false,`The batteries carry ${n1(F.hold)} of ${n1(F.draw)} kW through the dark.`); if(F.heat>1.001) w(true,`It runs hot: ${n1(F.draw)} kW made, ${n1(F.shed)} lost. Everything wears faster.`);
  if(F.people&&F.outside&&!F.eva) w(false,'No airlock or robot arm, so what breaks outside stays broken.'); if(!F.held) w(false,`Too heavy to hold steady: ${Math.round(F.mass)} tonnes, and gyros for ${Math.round(F.grip)}.`); if(F.people&&F.up>F.stay) w(F.fit<.8,`Someone has been here ${craftMonths(F.up)}, and after ${craftMonths(F.stay)} ${F.limits[0].why}. Work is down to ${Math.round(F.fit*100)}%.`); else if(F.people&&crewTour(fs)>F.stay) w(false,`Crews stay ${craftMonths(crewTour(fs))}, but after ${craftMonths(F.stay)} ${F.limits[0].why}.`); return W.sort((a,b)=>b.bad-a.bad);
}

/* --- wear, spares and repair --- */
const SPARE_COST=.16, SPARE_KEEP=3, GEAR_TOLD=3, BOAT_COST=4;
function gearLife(months,seed){ let h=2166136261; for(const c of seed) h=Math.imul(h^c.charCodeAt(0),16777619)>>>0; h=Math.imul(h^h>>>15,2246822519)>>>0; return Math.round(months*(.7+.6*((h>>>8)%1000)/1000)*10)/10; }
/* Give every module its record, and drop those of modules that are gone. */
function gearKeep(fid){
  const fs=facilityState(fid), list=facilityModuleList(fs), was=Array.isArray(fs.gear)?fs.gear:[]; fs.gear=list.map((id,i)=>{ const g=was[i]; if(g&&g.id===id) return g; const G=modGearOf(stationModuleDef(id)); return {id,parts:G.gear.map((x,k)=>Array.from({length:x.n},(_,c)=>({left:gearLife(x.months,[fid,i,id,k,c,fs.since||0].join('|')),told:0})))}; }); if(fs.spares==null) fs.spares=SPARE_KEEP; if(fs.keepSpares==null) fs.keepSpares=SPARE_KEEP; return fs.gear;
}
/* Everything that wears, soonest first. */
function gearList(fid){ const fs=facilityState(fid), out=[]; gearKeep(fid).forEach((g,i)=>{ const md=stationModuleDef(g.id), G=modGearOf(md); g.parts.forEach((copies,k)=>copies.forEach((c,j)=>out.push({i,k,j,c,left:c.left,name:G.gear[k].name,part:G.gear[k].part,big:G.gear[k].big,out:G.gear[k].out,where:md.name,vital:!!(G.gear[k].gives.air||G.gear[k].gives.oxy||G.gear[k].gives.gen)}))); }); return out.sort((a,b)=>a.left-b.left); }
const spareCost=(fid,n)=>round2(SPARE_COST*n*bodyResupplyMult(facilityById(fid).body)*eraCostMult());
const sparesComing=fs=>(fs.sparesDue||[]).reduce((n,s)=>n+s.n,0);
function buySpares(fid,n,own){
  if(!own&&!guardOrdinaryAction('Station spares')) return false; const fs=facilityState(fid), def=facilityById(fid); if(!fs||!def) return false; gearKeep(fid); n=Math.min(n,sparesRoom(fid)); const cost=spareCost(fid,Math.max(1,n)); if(n<1||state.money<cost) return false;
  state.money=round2(state.money-cost); bookCash(-cost,'supply',`${def.name} spares`,fid); (fs.sparesDue=fs.sparesDue||[]).push({abs:absDay()+Math.max(20,logiTransitDays(def.body)),n}); if(!own){ log('note',`${def.name}: ${n} crate${n===1?'':'s'} of spares on the way (−${fM(cost)}).`); render(); } return true;
}
function keepSpares(fid,n){ const fs=facilityState(fid); if(!fs||!guardOrdinaryAction('Station spares')) return; gearKeep(fid); fs.keepSpares=Math.max(0,Math.min(stationFacts(fs).crates,n)); render(); }
/* Why this part cannot be mended now, or ''. */
function mendWhy(fid,g){ const fs=facilityState(fid), F=stationFacts(fs,facilityById(fid).body); return fs.empty||F.people<1?'Nobody is aboard to do it.':(fs.spares||0)<g.big?`Needs ${g.big} crate${g.big===1?'':'s'} of spares, and there ${(fs.spares||0)===1?'is 1':`are ${fs.spares||0}`}.`:g.out&&!F.eva?'It is outside, and there is no airlock or arm.':''; }
function mendGear(fid,g,own){ if(mendWhy(fid,g)) return false; const fs=facilityState(fid), G=modGearOf(stationModuleDef(fs.gear[g.i].id)).gear[g.k]; fs.spares-=g.big; fs.mends=(fs.mends||0)+1; Object.assign(fs.gear[g.i].parts[g.k][g.j],{left:gearLife(G.months,[fid,g.i,g.k,g.j,'m',fs.mends].join('|')),told:0}); if(!own) log('ok',`${facilityById(fid).name}: ${partLow(g.name)} replaced.`); return true; }
function mendNow(fid,i,k,j){ if(!guardOrdinaryAction('Station repair')) return; const g=gearList(fid).find(x=>x.i===i&&x.k===k&&x.j===j), why=g?mendWhy(fid,g):'Nothing to mend.'; if(why){ announceAction(why); return; } mendGear(fid,g); render(); }
function sendBoat(fid){ if(!guardOrdinaryAction('Crew return vehicle')) return false; const fs=facilityState(fid), def=facilityById(fid), cost=boatCost(fid); if(!fs||state.money<cost||!partKnown('crew_capsule')) return false; state.money=round2(state.money-cost); bookCash(-cost,'supply',`${def.name} lifeboat`,fid); fs.boats=(fs.boats||0)+3; log('ok',`${def.name}: a lifeboat with three seats stands ready (−${fM(cost)}).`); render(); return true; }
const boatCost=fid=>round2(BOAT_COST*bodyResupplyMult(facilityById(fid).body)*eraCostMult());
/* The crew goes home if it can. Whoever has no seat dies. */
function crewLeaves(fid,why){
  const fs=facilityState(fid), def=facilityById(fid), F=stationFacts(fs,def.body), ids=stationCrewIds(fs).slice(), n=F.people, home=Math.min(n,F.seats), dead=n-home; fs.empty={abs:absDay(),why}; fs.thin=0; fs.boatsUsed=F.boats; fs.boats=0; const ops=stationOps(fs), named=ids.slice(home); ops.crewIds=[];
  for(const id of named) loseCrewMember(id,`${def.name}`,`Lost at ${def.name}: ${why}.`); if(dead){ state.crewLost=(state.crewLost||0)+dead; state.rep=Math.max(0,state.rep-10*dead); state.publicSupport=clampA(publicSupport()-6*dead,SUPPORT_MIN,SUPPORT_MAX); } else state.rep=Math.max(0,state.rep-4);
  const text=dead?`${dead} ${dead===1?'person':'people'} died at ${def.name}, because ${why}.${home?` ${home} got home in the lifeboat.`:' There was no way home.'}`:`The crew left ${def.name} in the lifeboat, because ${why}. Everyone is home safe.`; log('bad',text); recordEvent('site','bad',text,[aboutSite(fid)]); if(typeof pushFrontPage==='function') pushFrontPage(dead?'disaster':'milestone',def.icon,dead?`Deaths at ${def.name}`:`${def.name} abandoned to save its crew`,text);
}
/* One named person who did not come home. */
function loseCrewMember(id,place,story){ const p=personById(id); state.staff=(state.staff||[]).filter(s=>s.id!==id); if(p){ addMemorial(id,p.name,place,story); spawnReplacementFor(id); } if(state.assignedAstronaut===id) state.assignedAstronaut=null; }
const returnCost=fid=>round2(2.5*bodyResupplyMult(facilityById(fid).body)*eraCostMult());
function crewReturns(fid){ // a repair crew brings what it needs to breathe
  if(!guardOrdinaryAction('Sending a crew')) return false; const fs=facilityState(fid), def=facilityById(fid); if(!fs||!fs.empty||fs.restart) return false; const down=gearList(fid).filter(g=>g.vital&&g.left<=0), cost=round2(returnCost(fid)+spareCost(fid,Math.max(1,down.reduce((n,g)=>n+g.big,0)))); if(state.money<cost) return false;
  state.money=round2(state.money-cost); bookCash(-cost,'supply',`${def.name}, a new crew`,fid);
  if(lineFar(fid)){ fs.restart=absDay()+restartDays(fid); fs.lineWas=true; log('note',`${def.name}: a repair crew is on its way (−${fM(cost)}). It lands ${dayToDate(fs.restart)}, and supplies follow it.`); render(); return true; } // OV-C7.3
  crewAboard(fid,down); log('ok',`${def.name}: ${stationOps(fs).crewManaged?'it is safe again, and ready for the crew you assign':'people are aboard again'} (−${fM(cost)}). ${down.length?'They mended what keeps them alive first.':''}`); render(); return true;
}
function crewAboard(fid,down){
  const fs=facilityState(fid); for(const g of down){ fs.mends=(fs.mends||0)+1; Object.assign(fs.gear[g.i].parts[g.k][g.j],{left:gearLife(modGearOf(stationModuleDef(fs.gear[g.i].id)).gear[g.k].months,[fid,g.i,g.k,g.j,'m',fs.mends].join('|')),told:0}); } fs.empty=null; fs.supply=Math.max(fs.supply||0,3);
}
const returnPrice=fid=>round2(returnCost(fid)+spareCost(fid,Math.max(1,gearList(fid).filter(g=>g.vital&&g.left<=0).reduce((n,g)=>n+g.big,0))));
/* Once a month: spares arrive, things wear, the crew mends what it can, and what it cannot is told in time. */
function gearTick(fid){
  const fs=facilityState(fid), def=facilityById(fid); gearKeep(fid); const due=(fs.sparesDue||[]).filter(s=>s.abs<=absDay()); if(due.length){ fs.spares+=due.reduce((n,s)=>n+s.n,0); fs.sparesDue=fs.sparesDue.filter(s=>s.abs>absDay()); }
  const F=stationFacts(fs,def.body), hazard=hazardDecayMult(def.body), hot=F.heat>1.001?1+Math.min(1,F.heat-1):1, care=F.mend&&!fs.empty?.8:1;
  for(const g of gearList(fid)){ const G=modGearOf(stationModuleDef(fs.gear[g.i].id)), x=G.fixed, rate=(1+(hazard-1)*(1-Math.min(.7,x.guard||0)))*hot*care*(g.out?1-Math.min(.45,x.plate||0):1); if(g.c.left<=0) continue; g.c.left=Math.max(0,Math.round((g.c.left-rate)*100)/100); g.left=g.c.left;
    if(g.left<=GEAR_TOLD&&!g.c.told){ g.c.told=1; if(fs.selfMend===false||mendWhy(fid,g)) log('note',`${def.name}: the ${partLow(g.name)} in the ${g.where} is wearing out. About ${craftMonths(g.left)} left.`); }
    if(fs.selfMend!==false&&g.left<=1&&mendGear(fid,g,true)) continue; if(g.left<=0) log('bad',`${def.name}: the ${partLow(g.name)} in the ${g.where} has failed. ${mendWhy(fid,g)}`); }
  if(fs.selfMend!==false) for(const g of gearList(fid)) if(g.left<=0) mendGear(fid,g,true); sparesMonth(fid);
  const N=stationFacts(fs,def.body); if(!N.people||N.people<=N.breath){ if(fs.thin) log('ok',`${def.name}: the air is good again.`); fs.thin=0; return; } fs.thin=(fs.thin||0)+1; const left=N.reserve-fs.thin, why=!N.lit?'the power failed and the air with it':N.air<N.people?'the air could no longer be cleaned':'the oxygen ran out';
  if(left<0) crewLeaves(fid,why); else log('bad',`${def.name}: ${stationWarnings(fs,def.body)[0].text} Bottled air for ${left<1?'less than a month':craftMonths(left)}. ${N.seats>=N.people?'The lifeboat is ready.':N.seats?`Lifeboat seats for only ${N.seats}.`:'There is no lifeboat.'}`);
}

/* --- racks and what fits --- */
/* Where the nth rack stands: rings of four in a can, a circle in a dome, two rows in a hut. */
function modRackAt(body,n){ const B=MOD_BODIES[body]; if(body==='hull_dome'){ const out=n<14; return {a:out?n*360/14:(n-14)*36,r:out?3.4:1.7,y:.05}; } if(body==='hull_hut'){ const far=n%2, k=Math.floor(n/2); return {a:far?270:90,x:-1.98+k*.66,z:far?-2.25:2.25,y:.42}; } const per=/wide|soft/.test(body)?7:4, ring=Math.floor(n/per); return {a:(n%per)*360/per+(per===4?45:0),r:body==='hull_soft'?2.15:B.wide-.12,y:body==='hull_short'?.95:body==='hull_soft'?.95+ring*1.65:body==='hull_node'?1.4:.65+ring*1.8}; }
/* What a hull says before the usual checks for room. */
function modRefuses(d,p,D,B){
  if(B.where&&D.where&&B.where!==D.where) return `${D.name}: ${D.where==='orbit'?'only works in orbit':'only works on the ground'}.`; const n=d.parts.filter(q=>q.uid!==p.uid&&q.on==='in').reduce((s,q)=>s+q.n,0)+p.n;
  if(p.on==='in') return B.racks?n>B.racks?`Full inside: a ${partLow(B.name)} has room for ${B.racks} racks.`:null:`Nothing goes inside: ${partLow(B.name)}.`;
  if(d.parts.some(q=>q.uid!==p.uid&&D.where&&MOD_PARTS[q.def].where&&MOD_PARTS[q.def].where!==D.where)) return 'Something aboard only works '+(D.where==='orbit'?'on the ground.':'in orbit.'); return hullTurns(p.a,p.n).some(a=>modDoor(d.body,{a,y:p.y,w:D.w,h:D.h}))?'That would block a door.':null;
}
/* Doors on the sides of a can, where the next module docks: nothing may stand in front of them. */
const modDoor=(body,q)=>/long|wide|soft|node/.test(body)&&(()=>{ const B=MOD_BODIES[body], a=((q.a%90)+90)%90, off=Math.min(a,90-a)*Math.PI/180*B.wide; return off<.72+q.w/2&&Math.abs(q.y-B.h/2)<.72+q.h/2; })();

/* --- design it for me: one for each purpose --- */
const MOD_AIMS={core:'The first module',home:'A home for the crew',lab:'Science',power:'Power and cooling',factory:'Money',garden:'Food and water',depot:'Fuel',outside:'Port and crew return vehicle'};
function modDesign(aim,body){
  const ground=modGround(body), ok=id=>craftOpen(MOD_PARTS[id])&&modFits(MOD_PARTS[id],body), mat=partBestMat(), hull=aim==='power'?ground&&ok('m_reactor')?'hull_hut':'hull_truss':(aim==='home'||aim==='core')&&ground?'hull_dome':aim==='depot'?'hull_truss':'hull_long', d={body:hull,parts:[],...(mat==='metal'?null:{mat})};
  const put=(id,n)=>ok(id)&&(craftPut(d,id,n)||n>1&&craftPut(d,id,1)), sum=k=>modSum(d,k)*(k==='gen'?modSolar(body):1), scrub=ok('m_scrub2')?'m_scrub2':'m_scrub', batt=ok('m_batt2')?'m_batt2':'m_batt';
  if(aim==='home'){ put(ok('m_cabin')?'m_cabin':'m_bunk',4); put(scrub,scrub==='m_scrub2'?1:2); put('m_oxygen',1); put('m_water',1); put('m_galley',1); put('m_gym',1); put('m_wash',1); put('m_medic',1); put('m_lounge',1); if(ground) put('m_lock',1); } if(aim==='core') modCoreParts(d,body,put,scrub); if(aim==='lab'){ put('m_lab',6); put('m_bench',1); } if(aim==='factory') put('m_factory',7); if(aim==='garden'){ put('m_garden',5); put('m_water',2); }
  if(aim==='power'){ if(ground&&ok('m_reactor')) put('m_reactor',1); else { const w=ok('m_wing3')?'m_wing3':'m_wing2'; put(w,2); put(w,2); } } if(aim==='depot'){ if(ground&&ok('m_isru')) put('m_isru',2); else put('m_tank',2); } if(aim==='outside'){ put('m_boat',1); if(!ground) put('m_dock',1); if(ok('m_arm')) put('m_arm',1); else put('m_lock',1); put('m_view',1); put('m_stores',1); }
  const racks=MOD_BODIES[hull].racks>0; for(let i=0;i<8;i++){ const f=modMake(d), need=f.use, room=MOD_BODIES[hull].racks-modRacks(d); let did=false;
    if(racks&&sum('hold')<need&&room>0) did=put(batt,1)||did; if(racks&&Math.min(sum('pump'),sum('shed'))<need){ if(sum('pump')<need&&room>1) did=put('m_cool',1)||did; if(sum('shed')<need) did=(need>9&&put('m_panel2',1))||put('m_panel',2)||did; } if(sum('gen')<need&&aim!=='power'&&(!ground||modSolar(body)>.2)) did=put(need/modSolar(body)>9?'m_wing2':'m_wing',2)||did; if(!ground&&sum('grip')<f.stats.mass) did=put('m_gyros',1)||did; if(!did) break; }
  if(aim==='power'){ put('m_panel',2); if(!ground) put('m_gyros',1); } put(ground?'m_soil':'m_bumper',2); return d;
}
/* What one module does not bring with it, for the workshop: what the rest of the outpost must give. */
function modNotes(d,body,fs,at){
  const m=modMake(d), W=[], w=(bad,text)=>W.push({bad,text}), alone=k=>modSum(d,k)*(k==='gen'?modSolar(body):1), n1=x=>Math.round(x*10)/10, pump=Math.min(alone('pump'),alone('shed')); for(const p of d.parts) if(!modFits(MOD_PARTS[p.def],body)) w(true,`${MOD_PARTS[p.def].name}: ${modGround(body)?'only works in orbit':'only works on the ground'}.`); if(!modFits(MOD_BODIES[d.body],body)) w(true,`${MOD_BODIES[d.body].name}: ${modGround(body)?'only for orbit':'only for the ground'}.`);
  if(alone('shed')&&!alone('pump')&&m.use>1) w(false,'Its radiators need a coolant pump to bring them the heat.'); if(alone('pump')&&!alone('shed')) w(false,'Its coolant pump has no radiators to send the heat to.');
  if(!fs||!fs.moduleList) return W; const then=()=>at==null?modAdded(fs,m):modSwapped(fs,at,m), next=stationFacts(then(),body), now=stationFacts(fs,body); if(next.hands>next.berths) w(true,`It takes ${next.hands} people to run everything, and there are bunks for ${next.berths}.`); for(const x of stationWarnings(then(),body)) if(!stationWarnings(fs,body).some(y=>y.text===x.text)) W.push({bad:x.bad,text:(at==null?'With this docked: ':'With this done: ')+x.text}); return W.sort((a,b)=>b.bad-a.bad);
}
/* The outpost as it would be with this module: a copy, for asking. */
function modAdded(fs,m){ const c=Object.assign({},fs,{moduleList:facilityModuleList(fs).concat('own_try'),body:facBody(fs)}); _modTry=m; return c; }
