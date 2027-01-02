// OV-P3a: the rocket is a body that can tip over. It steers only with what it carries. Appended after harness.js + build/game.js.
let pass=0, fail=0; const check=(n,c,x)=>{ if(c) pass++; else{ fail++; console.log('FAIL:',n,x==null?'':JSON.stringify(x)); } }, near=(a,b,e)=>Math.abs(a-b)<=e;
const set=(id,st,parts,bo)=>{ newGame('engineer'); hideModal(); RESEARCH.forEach(r=>state.research[r.id]=true); for(const e in ENGINES) state.unlocked[e]=true; state.money=500; state.activeMission=id; state.stages=st.map(([eng,count,prop])=>({eng,count,prop,dia:1})); state.boosters=bo||{eng:null,count:0,prop:0}; state.build=null; state.outside=parts?{parts}:null; return curMission(); };
const spec=m=>flightPhysicsSpec(m,computeVehicle(),{}), P=(def,st,a,y,n,k)=>({uid:'t'+def+st+a,def,st,a,y,n,k:k||1}), rel=m=>effectiveReliability(m,computeVehicle(),null,false);

// ---------- the weight in it ----------
{ const m=set('reach_space',[['a4',1,8.8]]), p=spec(m), v=fmVehicleOf(p), B=p.body, a=fbMass(v,B,0,v.stages[0].prop,0,0,false,false), b=fbMass(v,B,0,v.stages[0].prop*.4,0,0,false,false), c=fbMass(v,B,0,0,0,0,false,false);
  check('it weighs what the hangar says',near(a.m,computeVehicle().liftoff*1000,a.m*.01),[a.m,computeVehicle().liftoff]); check('the balance point sinks as the tanks drain, then rises',b.h<a.h&&c.h>b.h,[a.h,b.h,c.h]); check('a full one is harder to turn',a.I>c.I&&a.I>a.R); check('it balances on its axis',Math.hypot(a.y,a.z)<.01);
  const q=set('reach_space',[['a4',1,8.8]],outStock(outLayout(m)).concat([P('tank_long',0,45,.6,1)])), s=spec(q), w=fbMass(fmVehicleOf(s),s.body,0,8800,0,0,false,false); check('one side tank pulls it off centre',Math.hypot(w.y,w.z)>.1); }

// ---------- physics ----------
{ const f=x=>Object.assign({},x), body={top:12,noseD:1.6,noseLen:4,load:{y:10,len:4},hulls:[{y0:1.5,H:6.5,D:1.6,foot:.5,eng:500,swing:0,roll:false}],parts:[],hold:450,boosters:null};
  const v=fmVehicleOf(spec(set('reach_space',[['a4',1,8.8]]))), go=(B,plan)=>fbFly(v,B,Object.assign({kick:0,every:.25,top:true},plan)); const bare=go(body); check('no fins and a fixed engine: it tips over and breaks',bare.end==='broke'&&bare.t<40,[bare.end,bare.t]);
  const held=go(Object.assign(f(body),{hulls:[Object.assign({},body.hulls[0],{swing:.1})]})); check('an engine that leans keeps it up',held.end==='top',held.end);
  const fins=[0,1,2,3].map(i=>({st:0,y:1,a:i*Math.PI/2,r:1.4,kg:40,fuel:0,push:0,jets:0,spin:false,fin:{slope:20,area:2,move:0}})), arrow=go(Object.assign(f(body),{parts:fins})); check('big fixed fins keep it straight without steering',arrow.end==='top'&&arrow.worst<200,[arrow.end,arrow.worst]);
  const same=[go(body),go(body)]; check('the same rocket flies the same way every time',same[0].t===same[1].t&&same[0].apex===same[1].apex); }
{ const m=set('first_sat',[['kerolox_mk1',6,160],['hyper_storable',1,14]]), p=spec(m), pt=orbitSolve(p), b=flyRecord(p,null); check('a sound rocket reaches the orbit the point model promised, or nearly',b.end==='orbit'&&b.trim<60&&b.margin>pt.margin-150&&b.margin<pt.margin+160,[pt.margin,b.margin,b.trim]);
  let up=true, nose=true; const Q=b.points; for(let i=1;i<Q.length;i++){ if(Q[i].t<=Q[i-1].t) up=false; if(Q[i].q>5000&&Q[i].off>.2) nose=false; } check('its record runs forward to the end',up&&near(Q[Q.length-1].t,b.t,1e-6)); check('and the nose stays in the wind while the air is thick',nose); }

// ---------- a hand on the stick (OV-P3b builds on this) ----------
{ const p=spec(set('first_sat',[['kerolox_mk1',6,160],['hyper_storable',1,14]])), v=fmVehicleOf(p), f=fbFlight(v,p.body,{kick:0,orbit:185000}); while(f.t<12) f.step({hand:true}); const a=f.L.X.slice(); while(f.t<15) f.step({hand:true,pitch:1}); const turned=Math.acos(Math.min(1,a[0]*f.L.X[0]+a[1]*f.L.X[1]+a[2]*f.L.X[2])); check('it turns when asked',turned>.03,turned); while(f.t<18) f.step({hand:true}); const c=f.L.X.slice(); while(f.t<21) f.step({hand:true}); check('and holds when let go',Math.acos(Math.min(1,c[0]*f.L.X[0]+c[1]*f.L.X[1]+c[2]*f.L.X[2]))<.01); }

// ---------- only what it carries can steer it ----------
{ const m=set('reach_space',[['solid_castor',1,8]]), r=steerRead(m); check('a plain solid has nothing to steer with, and the hangar says so',r.doom&&/nothing to steer with/.test(r.doom.text)&&steerWith(m,0)==='nothing'&&/shop-warn bad/.test(outWarnHTML(m))&&/Make it steerable/.test(outWarnHTML(m)),r.doom); check('it is sure to fail',rel(m)<=.01);
  const o=resolveFlight(m,computeVehicle(),null,false); check('and does, as told',o.kind==='loss'&&/nothing to steer with/.test(o.story),o.story); const fix=steerFix(m); check('fins or motors can save it',fix&&fix.parts.length>0,fix); check('trying leaves no trace',state.outside===null);
  if(fix){ check('one press puts them on',steerFixApply()===true&&!steerRead(curMission()).doom&&steerWith(m,0)!=='nothing'&&rel(m)>.2,rel(m)); benchUndo(); check('and undo takes them off',!state.outside,state.outside); } }
{ const a=set('reach_space',[['a4',1,4.4]]); check('the V-2 is sound as it comes',!steerRead(a).doom&&!/Make it steerable/.test(outWarnHTML(a))&&/its engine/.test(steerWith(a,0))); const b=set('reach_space',[['a4',1,4.4]],[]), d=steerRead(b).doom; check('without its fins it is not',d&&d.part==='the balance of the rocket'&&d.t>5,d);
  const c=set('first_flight',[['a4',1,4.4]],[P('fin_swept',0,0,0,4,1.6)]); state.cutoff=null; check('a stop is judged too',steerRead(c)!==null); }
{ let bad=0, dead=0; for(let n=2.4;n<=14;n+=.8){ const m=set('first_flight',[['a4',1,+n.toFixed(1)]]), v=computeVehicle(), L=cutoffLimits(m,v); if(steerRead(m)&&steerRead(m).doom) bad++; if(L&&L.ok) for(const k of [0,.4,.8]) if(flyRecord(Object.assign({},flightPhysicsSpec(m,v,{}),{cutoff:L.min+(L.burn-L.min)*k}),subGoal(m)).end!=='ground') dead++; } check('a stock V-2 of any size holds its course',bad===0,bad); check('and lives through any engine stop',dead===0,dead); }
{ const m=set('reach_space',[['a4',1,4.4]]), P1=flightPlanFor(m,computeVehicle()), end=P1.points[P1.points.length-1]; check('it comes down nose first, not gliding backwards',end.off<.2&&P1.impactTime<600,[end.off,P1.impactTime]); }

// ---------- the designer ----------
for(const id of ['first_flight','first_sat']){ const m=set(id,[['a4',1,2.4]]), d=rocketDesign(m,'value'); check(id+': the designer’s rocket holds its course',d.ok&&(()=>{ state.stages=d.stages; state.boosters=d.boosters; state.outside=d.outside||null; const r=steerRead(m); return r&&!r.doom&&near(computeVehicle().totalDv,d.dv,1); })(),d.why||d.stages); }
console.log(`steering: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
