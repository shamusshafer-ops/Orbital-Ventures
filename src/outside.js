/* ---------- The outside of the rocket (OV-B2) ----------
   Fins, side tanks, braces, steering and staging motors, fixed to a stage at any height and angle.
   state.outside: null is the rocket as it always was; otherwise {parts:[{uid,def,st,a,y,n,k}]}: stage st (0 is the bottom), angle a in
   degrees, height y as a share of the stage's tank, n round the hull, k its size (1 fits the stage).
   RULE: outRead() is the only judge. The hangar's warnings, the odds on the bench and the flight all read it.
   RULE: hullTurns()/hullMeet() are shared with the lander workshop, and are what stations will use. They know nothing of rockets. */

/* --- shared: parts fixed round any upright hull --- */
const hullTurns=(a,n)=>Array.from({length:n},(_,i)=>(a+360*i/n)%360);
const hullTurn=(a,b)=>Math.abs(((a-b)%360+540)%360-180); // degrees between two angles
/* Do two pieces share the same patch of hull? {a: degrees, y, r: hull radius, w, h} */
const hullMeet=(m,q)=>hullTurn(m.a,q.a)*Math.PI/180*(m.r+q.r)/2<(m.w+q.w)/2*.92&&Math.abs(m.y-q.y)<(m.h+q.h)/2*.92;
const hullLean=as=>as.length?Math.hypot(as.reduce((s,a)=>s+Math.cos(a*Math.PI/180),0),as.reduce((s,a)=>s+Math.sin(a*Math.PI/180),0))/as.length:0; // 0 balanced, 1 all on one side

/* --- the parts. Sizes are for a stage one metre across; a part grows with its stage. mass t, cost $M, tol kPa --- */
const OUT_PARTS={
  fin_plate:{of:'frame',name:'Flat-plate fin',group:'Fins',w:.06,h:.62,mass:.005,cost:.001,drag:.10,fin:[.62,.46,.42],tol:75,about:'Cut from plate. Cheap, but it shakes itself off a fast rocket.'},
  fin_swept:{of:'frame',name:'Swept fin',group:'Fins',w:.09,h:1.0,mass:.008,cost:.002,drag:.12,fin:[1,.5,.56],tol:130,about:'The fin of the first big rockets. Keeps the nose forward.'},
  fin_wedge:{of:'frame',name:'Wedge-section fin',group:'Fins',w:.14,h:.82,mass:.010,cost:.004,drag:.10,fin:[.82,.58,.46],tol:190,research:'sustainer',about:'Small and very stiff. For a hard, fast climb.'},
  fin_delta:{of:'frame',name:'Delta fin',group:'Fins',w:.08,h:1.5,mass:.014,cost:.005,drag:.17,fin:[1.5,.16,.82],tol:100,research:'heavy_booster',about:'The most grip for its weight. It dislikes high air pressure.'},
  fin_grid:{of:'frame',name:'Grid fin',group:'Fins',w:.5,h:.16,mass:.016,cost:.012,drag:.20,fin:[.5,.5,.50],move:1.2,tol:170,research:'propulsive_landing',about:'A steering lattice. Strong control, plenty of drag.'},
  fin_move:{of:'frame',name:'Rudder fin',group:'Steering',w:.09,h:.98,mass:.011,cost:.006,drag:.13,fin:[.86,.52,.50],move:1,tol:125,about:'A swept fin with a moving edge, as the V-2 had. It holds the rocket steady and turns it, while there is air.'},
  canard:{of:'frame',name:'Canard fin',group:'Steering',w:.2,h:.32,mass:.003,cost:.004,drag:.05,fin:[.28,.16,.34],move:1.3,tol:140,research:'flight_qualification',about:'Turns the rocket from the front, and makes it less steady.'},
  vernier:{name:'Vernier engine',group:'Steering',w:.24,h:.66,mass:.012,cost:.008,drag:.06,push:9,research:'sustainer',about:'A small engine that swivels. Works with or without air.'},
  gas_jets:{name:'Attitude thrusters',group:'Steering',w:.2,h:.3,mass:.0025,cost:.006,drag:.03,jets:true,research:'hypergolic',about:'Points a stage while its engine is off. Most use on the last stage, or on one that coasts.'},
  spin_motor:{name:'Spin motor',group:'Steering',w:.4,h:.12,mass:.003,cost:.002,drag:.02,spin:true,research:'solid_propellant',about:'Sets the stage spinning, so an uneven push evens out. Hard on a crew.'},
  tank_small:{of:'frame',name:'Side tank',group:'Tanks',w:.42,h:.9,mass:.010,cost:.004,drag:.26,fuel:.17,hold:.9,research:'alloy_tanks',about:'Feeds this stage. Put a second one opposite, or it pulls you over.'},
  tank_long:{of:'frame',name:'Long side tank',group:'Tanks',w:.42,h:2,mass:.022,cost:.007,drag:.28,fuel:.40,hold:1.1,research:'strapon_integration',about:'Twice the propellant for the same drag. On a big stage it needs braces.'},
  tank_ball:{of:'frame',name:'Spherical side tank',group:'Tanks',w:.46,h:.46,mass:.004,cost:.006,drag:.24,fuel:.045,hold:.5,research:'cryo_upper',about:'Small and light. Tops up an upper stage.'},
  brace:{of:'frame',name:'Attachment strut',group:'Strength',w:.6,h:.3,mass:.003,cost:.001,drag:.02,brace:.9,about:'Put it on a side tank or a strap-on booster. It shares the load.'},
  rib:{of:'frame',name:'Stringer',group:'Strength',w:.1,h:1.4,mass:.002,cost:.001,drag:.01,rib:true,research:'alloy_tanks',about:'Stiffens the tank wall. Six round a stage do the most.'},
  shroud:{of:'frame',name:'Engine fairing',group:'Strength',w:.52,h:1,mass:.008,cost:.003,drag:-.10,low:true,research:'heavy_booster',about:'Smooths the air round the engines. It must sit at the bottom.'},
  spring:{of:'frame',name:'Separation spring',group:'Staging',w:.14,h:.36,mass:.001,cost:.001,drag:.01,joint:.86,research:'vac_upper',about:'Pushes two stages apart. Fix it close to the joint.'},
  retro:{name:'Retro-rocket',group:'Staging',w:.14,h:.5,mass:.0022,cost:.003,drag:.02,joint:.74,side:'top',research:'solid_propellant',about:'Pulls the spent stage back. Goes near the top of a lower stage.'},
  ullage:{name:'Ullage motor',group:'Staging',w:.14,h:.6,mass:.0022,cost:.003,drag:.02,joint:.74,side:'low',research:'cryo_upper',about:'Pushes the propellant down so the next engine lights. Goes low on an upper stage.'},
  recorder:{of:'wire',name:'Flight data recorder',group:'Watching',w:.26,h:.4,mass:.0015,cost:.004,drag:.03,max:1,about:'If it fails, the readings are right at least 9 times in 10, not 3 in 4.'},
  camera:{of:'wire',name:'Staging film camera',group:'Watching',w:.14,h:.38,mass:.002,cost:.002,drag:.02,max:2,about:'If a stage, a booster or the hull fails, you see exactly why.'},
  aerial:{of:'wire',name:'Telemetry antenna',group:'Watching',w:.12,h:.4,mass:.001,cost:.001,drag:.02,max:4,about:'Two or more keep the ground in touch however it turns.'},
  /* --- later on --- */
  tank_drop:{of:'frame',name:'Drop tank',group:'Tanks',w:.42,h:1.7,mass:.013,cost:.010,drag:.27,fuel:.34,hold:1.5,drop:true,research:'composite_isogrid_structures',about:'Burns first, then falls away, so its empty weight is not carried on. Fit them evenly, or the last one swings you round.'},
  fin_shape:{of:'frame',name:'Morphing fin',group:'Fins',w:.09,h:1,mass:.009,cost:.03,drag:.06,fin:[1,.5,.56],move:1.1,tol:210,research:'advanced_composite_structures',about:'Bends its own skin to steer. Half the drag of a swept fin, and far stiffer.'},
  jets_smart:{of:'wire',name:'Autonomous attitude thrusters',group:'Steering',w:.2,h:.26,mass:.003,cost:.014,drag:.02,jets:.72,research:'autonomous_navigation',about:'Gas jets with their own star camera. They point the last stage better than any crew.'},
  guide:{of:'wire',name:'Triple-redundant computer',group:'Steering',w:.26,h:.3,mass:.006,cost:.03,drag:.02,guide:.87,max:1,research:'redundant_avionics',about:'Three computers that outvote a faulty one. Goes on the last stage, which flies all the way.'},
  atom:{of:'wire',name:'Cold-atom inertial sensor',group:'Steering',w:.3,h:.36,mass:.008,cost:.09,drag:.02,guide:.76,max:1,research:'quantum_navigation',about:'Knows where it is without looking out. Goes on the last stage, in place of a guidance box.'},
  leg:{of:'frame',name:'Landing leg',group:'Return',w:.3,h:1.1,mass:.014,cost:.012,drag:.08,leg:true,care:.2,research:'propulsive_landing',about:'Wider and softer than the legs in the recovery kit, so the booster wears less. Three at least, evenly round.'},
  brake:{of:'frame',name:'Air brake',group:'Return',w:.36,h:.46,mass:.009,cost:.008,drag:.04,care:.15,research:'precision_edl',about:'Opens on the way down and takes the speed off gently. Less heat, less wear.'},
  gauge:{of:'wire',name:'Strain gauges',group:'Return',w:.2,h:.5,mass:.002,cost:.01,drag:.01,care:.15,gauge:true,research:'rapid_inspection',about:'Feels every load. Shows which parts of a returned booster need work, and why a hull failed.'},
  tile:{of:'heat',name:'Ceramic heat tiles',group:'Return',w:.5,h:.6,mass:.008,cost:.02,drag:.01,care:.35,all:4,research:'reusable_upper_stage',about:'Takes the heat of coming home. Four round the bottom stage do the most.'},
};
const OUT_MAX=48, OUT_SIZES=[.5,1.6], OUT_TAIL=2.8, OUT_OVERHANG=.35, OUT_DRAG=.02, OUT_GUST=.07, OUT_SWIVEL=Math.sin(5*Math.PI/180);
const outOpen=d=>!d.research||!!(state.research&&state.research[d.research]);
const outNeeds=partNeeds, outMat=()=>partMat(state.outside&&state.outside.mat);
const outName=(d,n)=>{ const t=partLow(d.name); return n>1&&!/s$/.test(t)?t+'s':t; };

/* --- the hull they are fixed to --- */
/* From a hangar layout: one entry a stage, bottom first. {y0, H, D, solid} */
function outHulls(layout){
  const col=layout.items.filter(t=>t.kind!=='booster'), out=[]; let cur=null; const close=()=>{ if(cur) out.push(cur); cur=null; };
  for(const t of col.slice().reverse()){ if(t.kind==='ring') close(); else if(t.kind==='tank'||t.kind==='solid'){ const y=t.y+(t.kind==='solid'?t.bell*2:0), top=t.y+t.h-(t.shoulder||0); if(!cur) cur={y0:y,H:top-y,D:t.D,solid:t.kind==='solid'}; else { cur.H=top-cur.y0; cur.D=Math.min(cur.D,t.D); } } } close(); return out;
}
let _outLay=null;
/* The flown design in metres, for mission m. */
function outLayout(m){
  const dress={transferProp:(rideStage(m)||{prop:0}).prop,transferEng:(rideStage(m)||{}).eng||'',crewed:!!(m&&m.crew>0),fairing:!(m&&m.crew>0)&&curParts().fairing!=='none',cover:coverDrawn(m),tower:towerFitted()}, sig=benchDesignSig()+JSON.stringify(dress), live=state.build&&state.build.parts&&state.build.parts.length&&buildDesignSig(state.build)===benchDesignSig()?state.build:null, key=sig+(live?JSON.stringify(live.parts.map(p=>[p.defId,p._diaOverride])):'');
  if(_outLay&&_outLay.key===key) return _outLay.l; const g=benchClone(live||stateDesignToBuild(state)); if(!g) return null; benchSyncPayloadRoot(g,dress.crewed); const l=hangarLayout(g,dress); l.hulls=outHulls(l); _outLay={key,l}; return l;
}
/* The old small rockets were always drawn with four fins, and flew with them. Taking those off is a change; leaving them is not. */
function outStock(layout){ const low=layout.items.some(t=>t.fins); return low?[{uid:'s1',def:'fin_swept',st:0,a:0,y:0,n:4,k:outTailSize(layout)}]:[]; }
/* The size of those fins: enough to balance the nose. A short rocket under a tall nose needs the most. */
function outTailSize(l){ const H=l.hulls||(l.hulls=outHulls(l)), h=H[0], last=H[H.length-1]; if(!h) return 1; const head=last.y0+last.H, len=l.height-head, cg=h.y0+(H.length>1?(head-h.y0)*.42:h.H*.42), up=2*Math.PI/4*last.D**2*(l.height-Math.max(last.D,Math.min(len,last.D*3))*.55-cg);
  for(let k=1;k<OUT_TAIL;k+=.05){ const o=outHang(h,k), y=h.y0+OUT_PARTS.fin_swept.h*h.D*k/2-o; if(2*FIN_FLAT(OUT_PARTS.fin_swept.fin,k)*Math.PI/4*h.D**2*.34*(cg-y)>up*1.1) return Math.round(k*100)/100; } return OUT_TAIL; } // two thirds of their grip is gone at five times the speed of sound, and they must still hold it when the engine stops
const outHang=(hull,k)=>Math.max(OUT_OVERHANG*hull.D*k,Math.min(.85*hull.D*k,hull.y0-.1)); // how far a tail fin reaches below the tank, beside the engine
const outSpan=(hull,def,k)=>{ const d=OUT_PARTS[def], h=d.h*hull.D*k/2, o=hull.first?d.fin?outHang(hull,k):d.low?OUT_OVERHANG*hull.D*k:0:0; return h-o>hull.H-h?(o?[h-o,h-o]:[hull.H/2,hull.H/2]):[h-o,hull.H-h]; }; // metres above the foot of the tank
/* Every single piece in metres: {p,d,s,a,y,Y,r,x,z}. Y is above the pad, (x,z) where its weight sits. */
function outSpread(parts,hulls,mat=outMat()){
  const out=[]; for(const p of parts){ const d=partMade(OUT_PARTS,p.def,mat), H=hulls[p.st]; if(!d||!H) continue; H.first=p.st===0; const [lo,hi]=outSpan(H,p.def,p.k), y=clampA(p.y*H.H,lo,hi), s=H.D*p.k, r=H.D/2, q=r+(d.fuel?.23:d.fin?.2:.06)*s; for(const a of hullTurns(p.a,p.n)) out.push({p,d,s,a,y,Y:H.y0+y,r,x:q*Math.cos(a*Math.PI/180),z:q*Math.sin(a*Math.PI/180),w:d.w*s,h:d.h*s}); } return out;
}
const FIN_FLAT=(f,k)=>{ const [root,tip,span]=f, s=span*k; return 8*s*s/(1+Math.sqrt(1+(2*span/(root+tip))**2))*(1+.5/(s+.5)); }; // how hard one fin turns the air, for a hull of diameter 1, after Barrowman
const outMass=q=>q.d.mass*q.s*q.s, outFuel=q=>q.d.fuel?q.d.fuel*q.s**3:0, outShell=q=>outMass(q)+outFuel(q)*.05*q.d.light; // t, empty
/* What the parts add to each stage, over the rocket as it always was: {dry, prop, cost, drag, drop}. `drop` is the share of dry and prop that leaves early. Null while nothing has been changed. */
let _outAdd=null;
function outStages(){
  if(!state.outside) return null; const m=curMission(), l=outLayout(m); if(!l) return null; const key=l, made=partWire()+partMaking(); if(_outAdd&&_outAdd.key===key&&_outAdd.made===made&&_outAdd.parts===state.outside) return _outAdd.v;
  const wide=Math.max(.1,...l.hulls.map(h=>h.D)), v=l.hulls.map(()=>({dry:0,prop:0,cost:0,drag:0,drop:null})), add=(list,f,mat)=>{ for(const q of outSpread(list,l.hulls,mat)){ const t=v[q.p.st]; t.dry+=f*outShell(q); t.prop+=f*outFuel(q); if(q.d.drop){ t.drop=t.drop||{dry:0,prop:0}; t.drop.dry+=outShell(q); t.drop.prop+=outFuel(q); } t.cost+=f*q.d.cost*Math.pow(q.s,1.5); t.drag+=f*q.d.drag*(q.s/wide)**2; } };
  add(state.outside.parts,1); add(outStock(l),-1,'metal'); _outAdd={key,made,parts:state.outside,v}; return v;
}
const outStage=i=>{ const v=outStages(); return v&&v[i]||null; };
const outCost=()=>(outStages()||[]).reduce((n,t,i)=>n+t.cost+fuelPrice((state.stages[i]||{}).eng,t.prop),0);
const outProp=()=>(outStages()||[]).reduce((n,t)=>n+t.prop,0);
const outDrag=f=>{ const v=outStages(); return v?clampA(f+OUT_DRAG*v.reduce((n,t)=>n+t.drag,0),0,.15):f; };

/* --- what they do --- */
/* The grip of one fin across its own face, after Barrowman, for a hull of diameter 1. The hull between the fins helps. */
const finGrip=(f,k)=>{ const [root,tip,span]=f, s=span*k; return 20*s*s/(1+Math.sqrt(1+(2*span/(root+tip))**2))*(1+.5/(s+.5)); };
/* How much sooner a fin of this size shakes than one of size 1. */
const outBig=(p,tail)=>Math.pow(p.p.st||p.p.def!=='fin_swept'?p.p.k:Math.max(Math.min(1,p.p.k),p.p.k/tail),1.2);
/* The forces on one arrangement. `stages` are the masses, `q` the greatest air pressure in kPa. */
function outForces(parts,l,v,m,q,mat){
  const H=l.hulls, all=outSpread(parts,H,mat), S=v.sm, D=H[0].D, top=l.height, ref=Math.PI*D*D/4, crew=!!(m&&m.crew>0), bm=v.boosters, bst=l.items.find(t=>t.kind==='booster');
  const own=i=>all.filter(p=>p.p.st===i), noseY=top-Math.min(top*.25,H[H.length-1].D*1.6);
  const stage=i=>{ // from this stage up, when it lights: mass, height of its balance point above its engine, sideways offset
    let M=0,My=0,X=0,Z=0; const put=(k,y,x,z)=>{ M+=k; My+=k*y; X+=k*(x||0); Z+=k*(z||0); }, burn=i?1:.6, add=outStages()||[];
    for(let j=i;j<H.length;j++){ const h=H[j], a=add[j]||{dry:0,prop:0}, p=own(j), st=S[j]; if(!st) continue; put(Math.max(.01,st.dry-a.dry),h.y0+h.H*.35); put(Math.max(.01,st.prop-a.prop)*(j===i?burn:1),h.y0+h.H*.5); for(const e of p) put(outShell(e)+outFuel(e)*(j===i?burn:1),e.Y,e.x,e.z); }
    put(v.payload||.05,(H[H.length-1].y0+H[H.length-1].H+top)/2); if(!i&&bm&&bst) put(bm.dry+bm.propTotal*.6,bst.y+bst.h*.5); return {M,y:My/M,off:Math.hypot(X,Z)/M,foot:H[i].y0};
  };
  const runs=H.map((h,i)=>{
    const g=stage(i), st=S[i], n=(state.stages[i]||{}).count||1; if(!st) return null; const T=(i?st.eng.thrustVac:st.eng.thrustSL)*n*thrustMult()+(!i&&bm?bm.eng.thrustSL*bm.count:0), arm=Math.max(.5,g.y-g.foot), parts=own(i), swing=st.eng.solid?.4:1;
    let hold=T*OUT_SWIVEL*swing*arm, need=0, margin=null; for(const p of parts) if(p.d.push) hold+=p.d.push*p.s*p.s*Math.abs(g.y-p.Y)*.8;
    const spun=parts.filter(p=>p.d.spin), spin=spun.length>1&&hullLean(spun.map(p=>p.a))>-1; need+=T*g.off*(spin?.4:1);
    if(!i){ // the air: the nose turns it over, the fins hold it straight. Fins on one line only hold one way
      let lift=2, turn=2*noseY, worst=null; for(const way of [0,90]){ let N=2, My=2*noseY; for(const p of all) if(p.d.fin){ const c=finGrip(p.d.fin,p.p.k)*(H[p.p.st].D/D)**2*Math.sin((p.a-way)*Math.PI/180)**2; N+=c; My+=c*p.Y; } const c=My/N; if(worst==null||c>worst){ worst=c; lift=N; turn=My; } }
      margin=(g.y-worst)/D; const push=q*ref*OUT_GUST*(turn-lift*g.y); need+=push>0?push:margin>5?-push*.5*(1-5/margin):0; for(const p of all) if(p.d.move) hold+=q*ref*finGrip(p.d.fin,p.p.k)*(H[p.p.st].D/D)**2*.09*p.d.move*Math.abs(g.y-p.Y); }
    return {r:need/Math.max(.01,hold),off:g.off,margin,spin,spun,crew};
  }).filter(Boolean);
  return {all,runs};
}
const outEase=r=>1+14*Math.max(0,r-.3)**2;
let _outRead=null;
/* The verdict. {doom:{sub,part,story,text}|null, haz:{sub:mult}, blame:{sub:text}, warn:[{bad,text}], margin, steer, watch} or null for the rocket as it always was. */
function outRead(m){
  if(!state.outside||!m) return null; const key=[benchDesignSig(),m.id,m._arch&&m._arch.id,JSON.stringify(curParts()),JSON.stringify(state.transfer),JSON.stringify(state.outside),JSON.stringify(state.capsule||0),Object.keys(state.research||{}).length,state.engineOut,state.cutoff,state.recovery,JSON.stringify(state.landBy||0)].join('|'); if(_outRead&&_outRead.key===key) return _outRead.v;
  const l=outLayout(m), v=computeVehicle(); if(!l||!l.hulls.length||l.hulls.length!==v.sm.length) return null; const q=vehicleMaxQ(m,v), qe=Math.min(q,110), qs=Math.min(q,85), parts=state.outside.parts, now=outForces(parts,l,v,m,qs), was=outForces(outStock(l),l,v,m,qs,'metal'), H=l.hulls, last=H.length-1;
  const haz={}, blame={}, warn=[], dooms=[], worse=(sub,k,why)=>{ haz[sub]=(haz[sub]||1)*k; if(k>1.15&&why&&(!blame[sub]||k>blame[sub].k)) blame[sub]={k,why}; }, bad=(sub,part,text,story)=>{ warn.push({bad:true,text}); dooms.push({sub,part,text,story}); }, note=text=>warn.push({bad:false,text});
  const stageWord=i=>H.length===1?'the rocket':`stage ${i+1}`, Stage=i=>stageWord(i).replace(/^./,c=>c.toUpperCase());
  { const s=steerRead(m); if(s&&s.doom) bad(s.doom.sub,s.doom.part,s.doom.text,s.doom.story); }
  /* staying straight */
  now.runs.forEach((r,i)=>{ const o=was.runs[i], sub=i?'separation':'structures', heavy=r.off>H[i].D*.02, k=clampA(outEase(Math.min(1.2,r.r))/outEase(Math.min(1.2,o.r)),.6,4); // whether it tips over is for the flight itself to say (steering.js); this is the strain of holding it
    if(heavy&&k>1.01){ worse(sub,k,`The uneven load on ${stageWord(i)} had it steering hard all the way.`); if(k>1.2) note(`${Stage(i)} is lopsided by ${Math.round(r.off*100)} cm. Holding it straight strains the hull.`); }
    if(r.spun.length){ if(r.spun.length<2||hullLean(r.spun.map(p=>p.a))>.3) note(`The spin motors on ${stageWord(i)} need partners opposite.`); if(r.crew) { worse('avionics',1.4,'The spin made the crew too dizzy to help.'); note('Spin motors and a crew do not mix.'); } else if(r.spin) worse('avionics',.9); } });
  /* fins that shake loose */
  const seen=new Set(), tail=Math.max(1,...outStock(l).map(p=>p.k)); for(const p of now.all) if(p.d.tol&&!seen.has(p.p.uid)){ seen.add(p.p.uid); const big=outBig(p,tail), r=qe*big/p.d.tol, n=outName(p.d,p.p.n), lim=Math.round(p.d.tol/big); if(r>1.3) bad('structures','a '+outName(p.d,1),`The ${n} shake loose at ${lim} kPa of air pressure. This climb reaches ${Math.round(q)}. Use a stiffer fin, or a smaller one.`,`a ${outName(p.d,1)} shook itself off as the air pressure peaked, and the rocket tumbled.`); else if(r>.95){ worse('structures',1+8*(r-.95)/.35,`A ${outName(p.d,1)} had been shaking near its limit.`); note(`The ${n} are near their limit: good for ${lim} kPa, and this climb reaches ${Math.round(q)}.`); } }
  /* side tanks on their mounts */
  const pull=Math.max(1.5,v.twr*1.6), done=new Set(); for(const p of now.all) if(p.d.fuel&&!done.has(p.p.uid)){ done.add(p.p.uid); let r=0; for(const t of now.all.filter(e=>e.p===p.p)){ const b=now.all.filter(e=>e.d.brace&&e.p.st===t.p.st&&hullTurn(e.a,t.a)<12&&Math.abs(e.y-t.y)<t.h/2), G=Math.pow(t.s,2.4); r=Math.max(r,(outFuel(t)+outShell(t))*pull/(t.d.hold*G+b.reduce((n,e)=>n+e.d.brace*Math.pow(e.s,2.4),0))); }
    const n=outName(p.d,1); if(r>1.25) bad('structures','a '+n,`${Stage(p.p.st)}: the ${outName(p.d,2)} pull ${Math.round(r*100)}% of what their mounts can take. They will tear off. Add braces, or make them smaller.`,`a ${n} tore off its mount as the rocket gathered speed, and took the hull with it.`); else if(r>.9){ worse('structures',1+8*(r-.9)/.35,`A ${n} had been straining at its mount.`); note(`${Stage(p.p.st)}: the ${outName(p.d,2)} pull ${Math.round(r*100)}% of what their mounts can take. A brace would help.`); } }
  /* braces on the strap-on boosters, and ribs */
  const bn=boostersFitted()?state.boosters.count:0; if(bn){ const got=hullTurns(0,bn).filter(a=>now.all.some(e=>e.d.brace&&e.p.st===0&&hullTurn(e.a,a)<20)).length; if(got) worse('boosters',1-.3*got/bn); }
  H.forEach((h,i)=>{ const n=now.all.filter(e=>e.d.rib&&e.p.st===i); if(n.length) worse('structures',1-.2*Math.min(1,n.length/6)*n[0].d.strong/H.length); });
  /* coming apart */
  const at=e=>e.y/H[e.p.st].H, joints=[]; for(let j=0;j<last;j++){ const by={}; for(const e of now.all) if(e.d.joint){ const below=e.p.st===j&&at(e)>.5&&e.d.side!=='low', above=e.p.st===j+1&&at(e)<.5&&e.d.side!=='top'; if(below||above){ (by[e.p.def]=by[e.p.def]||[]).push(e); e.used=true; } }
    let k=1; for(const [id,list] of Object.entries(by)){ const n=outName(OUT_PARTS[id],2); if(list.length<2||hullLean(list.map(e=>e.a))>.3){ k*=15; blame.separation={k:15,why:`The ${n} pushed on one side only, and the stages struck each other.`}; note(`The ${n} between stages ${j+1} and ${j+2} push on one side. They will tip the stages into each other. Space them evenly.`); } else k*=OUT_PARTS[id].joint; }
    for(const e of now.all) if(e.d.side==='top'&&e.p.st===j){ const hit=now.all.find(t=>t.p.st===j+1&&at(t)<.45&&(t.d.fuel||t.d.fin)&&hullTurn(t.a,e.a)<14); if(hit){ k*=8; blame.separation={k:8,why:`A braking motor fired onto the ${outName(hit.d,1)} above it.`}; note(`A braking motor on stage ${j+1} fires straight onto the ${outName(hit.d,1)} above it. Turn one of them.`); break; } } joints.push(k); }
  /* tanks that fall away */
  for(let i=0;i<H.length;i++){ const t=now.all.filter(e=>e.d.drop&&e.p.st===i); if(!t.length) continue; const sub=last?'separation':'structures'; if(t.length<2||hullLean(t.map(e=>e.a))>.3){ worse(sub,12,'The drop tanks let go on one side only, and swung the rocket round.'); note(`The drop tanks on ${stageWord(i)} let go on one side. That will swing it round. Space them evenly.`); } else worse(sub,1.12,'A drop tank did not fall clear.'); }
  if(joints.length) worse('separation',joints.reduce((a,b)=>a+b,0)/joints.length); const idle=new Set(now.all.filter(e=>e.d.joint&&!e.used).map(e=>e.p.def)); for(const id of idle) note(last?`${OUT_PARTS[id].name}: not where it can help. ${OUT_PARTS[id].side==='top'?'It goes near the top of a lower stage.':OUT_PARTS[id].side==='low'?'It goes low on an upper stage.':'Fix it close to a joint between stages.'}`:`${OUT_PARTS[id].name}: a rocket with one stage never comes apart, so it does nothing.`);
  /* pointing */
  const jets=now.all.filter(e=>e.d.jets); if(jets.length){ const top=jets.filter(e=>e.p.st===last); if(top.length>1) worse('avionics',top.some(e=>e.d.jets===true)?.84:top[0].d.jets); else note('Attitude thrusters help in pairs, on the top stage.'); } if(now.all.filter(e=>e.d.push).length>1) worse('avionics',.92); if(now.all.filter(e=>e.def==='aerial'||e.p.def==='aerial').length>1) worse('avionics',.95);
  const box=now.all.filter(e=>e.d.guide), aloft=box.filter(e=>e.p.st===last); if(aloft.length) worse('avionics',1-(1-Math.min(...aloft.map(e=>e.d.guide)))*PART_ELECTRONICS[partWire()].good); if(box.length>aloft.length) note('Guidance goes on the last stage. Lower down it is dropped with the stage under it.'); else if(box.length>1) note('One guidance unit does the work. The other is only weight.');
  /* coming home */
  const back=outReturn(state.outside); if(back.fitted){ if(!recoveryActive(m)) note('This rocket is not set to come back, so the parts for its return do nothing. Turn recovery on at the bench.'); else { if(back.topple&&backBy()==='legs') note('The landing legs are too few or uneven. The booster will fall over when it lands, and you will lose it.'); if(back.high) note('Only the bottom stage comes back. Parts for the return do nothing higher up.'); } }
  if(now.all.some(e=>e.d.low&&(e.p.st||at(e)>.5))) note('Engine fairings only help at the very bottom.');
  const out={doom:dooms[0]||null,haz,blame,warn,margin:now.runs[0].margin,steer:now.runs[0].r,steerWas:was.runs[0].r,marginWas:was.runs[0].margin,off:Math.max(...now.runs.map(r=>r.off)),q,back,watch:{recorder:now.all.some(e=>e.p.def==='recorder'),camera:now.all.some(e=>e.p.def==='camera'||e.d.gauge)}}; _outRead={key,v:out}; return out;
}
const outHaz=(sub,m)=>{ if(!state.outside) return 1; const r=outRead(m); return r&&r.haz[sub]||1; };
const outDoom=m=>{ const s=steerRead(m); if(s&&s.doom) return s.doom; if(!state.outside) return null; const r=outRead(m); return r&&r.doom; };
/* How far the readings of a failed flight can be trusted: .75 without instruments. */
const outTrust=(m,sub,was)=>{ const r=state.outside&&outRead(m); return !r?was:r.watch.camera&&/^(structures|separation|boosters)$/.test(sub)?1:r.watch.recorder?[.9,.92,.95,.98][partWire()]:was; };
/* What a returning booster gains from its own parts: `care` is the share of a flight's wear it is spared. Reads only the design, so a rocket in the yard keeps its answer. */
function outReturn(design){
  const all=(design&&design.parts||[]).filter(p=>OUT_PARTS[p.def]&&OUT_PARTS[p.def].care), low=all.filter(p=>p.st===0), by={}; for(const p of low) by[p.def]=(by[p.def]||[]).concat(hullTurns(p.a,p.n));
  const care=Object.entries(by).reduce((n,[id,as])=>n+OUT_PARTS[id].care*Math.min(1,as.length/(OUT_PARTS[id].all||(OUT_PARTS[id].leg?3:2))),0), legs=by.leg||[], topple=legs.length>0&&(legs.length<3||hullLean(legs)>.3); return {fitted:all.length>0,high:all.length>low.length,care:topple?0:Math.min(.85,care),topple};
}
/* Name the part in the story of a failure it caused, or probably caused. */
function outTell(out,m){
  const s=out&&out.subsystem&&out.kind!=='success'?steerRead(m):null, fell=d=>{ const got=/ The escape system pulled the crew clear\.$/.exec(out.story||''); return Object.assign({},out,{certain:d.part,story:d.story+(got?got[0]:'')},d.t!=null?{certainAt:d.t}:null); }; if(s&&s.doom&&s.doom.sub===out.subsystem) return Object.assign(fell(s.doom),{steer:true}); // a pilot may do better, or worse
  const r=state.outside&&out&&out.subsystem&&out.kind!=='success'?outRead(m):null; if(!r) return out;
  if(r.doom&&r.doom.sub===out.subsystem) return fell(r.doom);
  const b=r.blame[out.subsystem]; return b&&r.haz[out.subsystem]>=1.5?Object.assign({},out,{story:`${out.story||''} ${b.why}`.trim()}):out;
}

/* --- fixing them on --- */
const outIsStock=(parts,l)=>{ const f=x=>JSON.stringify(x.map(p=>[p.def,p.st,p.a,Math.round(outYs(p,l)*100),p.n,p.k]).sort()); return f(parts)===f(outStock(l)); };
const outYs=(p,l)=>{ const h=Object.assign(l.hulls[p.st],{first:p.st===0}), [lo,hi]=outSpan(h,p.def,p.k); return clampA(p.y*h.H,lo,hi)/h.H; };
const outUid=parts=>{ let i=1; while(parts.some(p=>p.uid==='o'+i)) i++; return 'o'+i; };
/* Why this part cannot go here, or null. */
function outRefuses(parts,p,hulls){
  const d=OUT_PARTS[p.def], H=hulls[p.st]; if(!d) return 'There is no such part.'; if(!outOpen(d)) return outNeeds(d); if(!H) return 'There is no stage there.'; if(d.fuel&&H.solid) return 'A solid rocket has no use for a side tank.'; if(d.h*H.D*p.k>H.H*1.02+(d.fin&&p.st===0?outHang(H,p.k):d.fin||d.low?OUT_OVERHANG*H.D*p.k:0)) return `Too long for this stage: ${partLow(d.name)}. Make it smaller.`;
  const rest=parts.filter(q=>q.uid!==p.uid); if(rest.reduce((n,q)=>n+q.n,0)+p.n>OUT_MAX) return `A rocket carries ${OUT_MAX} of these at most.`; if(d.max&&rest.filter(q=>q.def===p.def).reduce((n,q)=>n+q.n,0)+p.n>d.max) return `${d.max} at most: ${partLow(d.name)}.`;
  const mine=outSpread([p],hulls), all=outSpread(rest,hulls); for(let i=0;i<mine.length;i++){ const m=mine[i]; for(const q of all.concat(mine.slice(i+1))) if(q.p.st===p.st&&!(m.d.brace&&q.d.fuel||q.d.brace&&m.d.fuel)&&hullMeet(m,q)) return `In the way: ${partLow(q.d.name)}.`; if(boostersFitted()&&p.st===0&&!d.brace) for(const a of hullTurns(0,state.boosters.count)) if(hullTurn(a,m.a)<(d.fuel?28:16)) return 'In the way: strap-on booster.'; } return null;
}
/* A free place for it, as well balanced as possible, or null. */
function outRoom(parts,def,n,hulls,st){
  const d=OUT_PARTS[def], last=hulls.length-1, stages=st!=null?[st]:d.side==='low'||d.jets||d.guide?[last]:[0], tops=d.fin&&def!=='canard'||d.low||d.leg?[0]:d.care&&d.of==='frame'?[1,.75]:d.side==='top'||def==='canard'?[1]:d.side==='low'?[0]:d.joint?[1,0]:[.5,.75,.25,1,0];
  for(const s of stages) for(const y of tops) for(let a=0;a<360/n;a+=15){ const p={uid:'new',def,st:s,a,y,n,k:1}; if(def==='brace'){ const t=parts.find(q=>q.st===s&&OUT_PARTS[q.def].fuel); if(t) Object.assign(p,{a:t.a%(360/n),n:t.n,k:t.k,y:t.y+(y-.5)*.3}); } p.y=outYs(p,{hulls}); if(!outRefuses(parts,p,hulls)) return p; } return null;
}
/* A sound set for what is known today. */
function outDesign(){
  const l=outLayout(curMission()); if(!l) return []; const H=l.hulls, last=H.length-1, out=[], put=(def,n,st)=>{ if(!outOpen(OUT_PARTS[def])) return; const p=outRoom(out,def,n,H,st); if(p){ p.uid=outUid(out); out.push(p); } };
  if(outStock(l).length) put(outOpen(OUT_PARTS.fin_move)?'fin_move':'fin_swept',4,0); put('rib',6,0); for(let i=0;i<last;i++){ put('retro',4,i); put('ullage',4,i+1); } if(last) put(outOpen(OUT_PARTS.jets_smart)?'jets_smart':'gas_jets',2,last); if(outOpen(OUT_PARTS.atom)) put('atom',1,last); else put('guide',1,last); if(recoveryActive(curMission())){ put('leg',4,0); put('brake',2,0); put('tile',4,0); } put('recorder',1,last); put('camera',1,0); if(boostersFitted()&&state.boosters.count<=8){ const p={uid:outUid(out),def:'brace',st:0,a:0,y:.5,n:state.boosters.count,k:1}; if(!outRefuses(out,p,H)) out.push(p); } return out;
}
