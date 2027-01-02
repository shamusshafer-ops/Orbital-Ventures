/* ---------- OV-F3: what the small jets burn ----------
   One row for each propellant of the reaction control system (RCS) of a capsule, a ship of your own or a lander. rcs.js draws the gas; this file says what it weighs, costs and does in time.
   isp: s in vacuum, as delivered by real thrusters. tank: kg of tank and pressurant for each kg of propellant. fit: kg of thrusters, valves and lines for each tonne of craft, sized to push it at RCS_FULL. cost: $M for a set.
   n, kg, unit: a real thruster of this kind: its thrust in N, its mass, its name. rho: kg a cubic metre. keeps: days until it has decomposed too far to steer a capsule through the air. needs: research. gas: a row of RCS_GAS.
   Sources: L3Harris data sheets (MR-106L 228 to 236 s, R-4D-11 311 s), NASA's survey of green monopropellants 2020 (235 to 250 s, 1,400 kg/m³), space1.com (Mercury's 24 lbf thruster, 0.42 kg), AIAA Aerospace America 2018 (a Soyuz may stay about 200 days, because its peroxide decomposes), ESA CSID 2023 (tanks of a hydrazine, peroxide and ASCENT system).
   Estimated: the Isp of peroxide (between the 190 s in theory for 98% and what 90% gives in short pulses), the tank of nitrogen, `fit` and the prices.
   RULE: a choice that is not made is the standard set, RCS_STOCK, whose mass is already in the craft: it must weigh and cost what it always did. */
const RCS_FUELS={
  n2:   {name:'Cold gas (nitrogen)',short:'GN₂',isp:73,tank:1.2,fit:1.5,cost:.04,rho:270,n:7.5,kg:.25,unit:'MMU thruster',gas:'cold',about:'Nitrogen at high pressure, let out through a valve. Nothing burns, nothing is toxic, and it is very heavy for what it gives.'},
  htp:  {name:'Hydrogen peroxide (90%)',short:'HTP',isp:155,tank:.19,fit:2.5,cost:.10,rho:1390,n:107,kg:.42,unit:'Mercury 24 lbf thruster',gas:'steam',keeps:195,fade:.0025,needs:'peroxide_engines',about:'Breaks up into steam and oxygen on a silver catalyst. Simple and proven early, but it slowly decomposes in its tank.'},
  n2h4: {name:'Hydrazine monopropellant',short:'N₂H₄',isp:230,tank:.20,fit:2.5,cost:.16,rho:1010,n:22,kg:.6,unit:'Aerojet MR-106',gas:'mono',toxic:true,needs:'hydrazine_catalyst',about:'One tank and one valve: a catalyst breaks it up into hot gas. Keeps for decades. Toxic.'},
  mmh:  {name:'MMH/N₂O₄ bipropellant',short:'MMH/NTO',isp:311,tank:.22,fit:7,cost:.30,rho:1190,n:490,kg:3.6,unit:'Marquardt R-4D',gas:'hyper',toxic:true,hypergolic:true,needs:'nitrogen_tetroxide',about:'Hypergolic, with the highest Isp of them all. Two tanks and twice the valves, so it pays when there is much to do. Toxic.'},
  green:{name:'Green monopropellant (ASCENT)',short:'ASCENT',isp:245,tank:.163,fit:3,cost:.22,rho:1400,n:22,kg:1.1,unit:'Aerojet GR-22',gas:'green',needs:'green_monoprop',about:'A salt called HAN dissolved in water and fuel. Denser and a little better than hydrazine, and it can be loaded without protective suits.'}
};
const RCS_STOCK='mmh', RCS_CAPSULE=25, RCS_LANDER=40, RCS_DV=[10,800]; // m/s that a capsule's own set is good for, and a lander's; what a ship of your own may have
const rcsFuel=id=>RCS_FUELS[id]||RCS_FUELS[RCS_STOCK], rcsOpen=id=>!!RCS_FUELS[id]&&(!RCS_FUELS[id].needs||!!state.research[RCS_FUELS[id].needs]);
/* The mass of a set, in kg, that gives dv m/s to a craft of t tonnes without it. */
function rcsKit(id,dv,t){ const q=rcsFuel(id), prop=1000*t*(Math.exp(dv/(q.isp*FM_G0))-1)/(1-Math.min(.8,q.tank*(Math.exp(dv/(q.isp*FM_G0))-1))), tank=prop*q.tank, fit=t*q.fit; return {prop,tank,fit,all:prop+tank+fit}; } // its own tanks have to be moved too
/* Against the standard set that the craft is reckoned with: kg and $M, either way. */
const rcsOver=(id,dv,t,stockDv)=>id?rcsKit(id,dv,t).all-rcsKit(RCS_STOCK,stockDv==null?dv:stockDv,t).all:0, rcsPrice=id=>id?rcsFuel(id).cost-RCS_FUELS[RCS_STOCK].cost:0;
/* The best that is known for so many m/s: the lightest. */
const rcsBest=(dv,t)=>Object.keys(RCS_FUELS).filter(rcsOpen).reduce((a,b)=>rcsKit(b,dv,t).all<rcsKit(a,dv,t).all?b:a);
/* Peroxide that has stood too long cannot turn a capsule any more: it comes home without steering by lift. */
const rcsStale=(d,days)=>d&&d.lift&&d.gas&&rcsFuel(d.gas).keeps&&days>rcsFuel(d.gas).keeps?Object.assign({},d,{stale:true}):d;
/* The drop-down, and a line under it. none: the words for the standard set, where that may be chosen. */
function rcsPickHTML(at,call,o){
  o=o||{}; const L=Object.entries(RCS_FUELS).filter(([k])=>k===at||rcsOpen(k)).map(([k,q])=>[k,`${q.name}, ${q.isp} s`,{about:q.about}]), q=at&&RCS_FUELS[at], shut=Object.entries(RCS_FUELS).filter(([k,x])=>!rcsOpen(k)&&x.needs).map(([k,x])=>(RESEARCH.find(r=>r.id===x.needs)||{}).name);
  return pickHTML((o.none?[['',o.none]]:[]).concat(L),at||'',call,{label:'RCS propellant',row:true,id:o.id,info:'rcs',off:!!o.off})+(q?`<p class="dim" data-info="rcs:${at}">${q.about}${o.more?' '+o.more:''}</p>`:'')+(shut.length?`<p class="dim">More with: ${[...new Set(shut)].map(esc).join(', ')}.</p>`:'');
}
/* What a day in space does to it. */
function rcsDay(R){ const q=R&&R.rcs&&RCS_FUELS[R.rcs]; if(q&&q.fade&&R.rendezvousDv>0) R.rendezvousDv*=1-q.fade; }

/* A ship of your own: free.rcs {gas, dv}, or null for the standard set. */
const freeRcs=m=>isFree(m)&&m.free.rcs||null, freeRcsDv=m=>freeRcs(m)?freeRcs(m).dv:m.free.go?FREE_JETS:FREE_OWN;
const freeRcsMass=f=>(f.seats?capStockKg(f.seats)/1000+.5:FREE_POD)+(f.go?inSpaceDry(f.go)+f.go.prop:0)+groundFreight(f.land); // t, with full tanks
function freeRcsOver(f){ const r=f.rcs; if(!r) return 0; const kg=rcsOver(r.gas,r.dv,freeRcsMass(f),f.go?FREE_JETS:FREE_OWN)/1000; return f.seats&&!f.go?Math.max(0,kg):kg; } // the capsule alone has nothing to take it from
/* The first set of a new ship: the standard one once it is known, before that the best there is, with less to spend. */
function freeRcsNew(f){ if(rcsOpen(RCS_STOCK)) return null; const dv=f.go?FREE_JETS:150; return {gas:rcsBest(dv,freeRcsMass(f)),dv}; }
const freeGas=g=>freeChange('rcs',g);
function freeRcsHTML(m,off,slide){
  const f=m.free, r=f.rcs, at=r?r.gas:RCS_STOCK, dv=freeRcsDv(m), S=rcsKit(at,dv,freeRcsMass(f)), q=rcsFuel(at);
  return rcsPickHTML(at,'freeGas(this.value)',{id:'free_rcs',off:!!off,more:q.keeps?`It loses about ${Math.round((1-Math.pow(1-q.fade,30))*100)}% a month.`:''})+slide('rcsdv','RCS Δv',RCS_DV,10,dv,'m/s')+`<p class="dim">${fI(Math.round(S.prop))} kg of propellant, ${fI(Math.round(S.tank+S.fit))} kg of tanks and thrusters. For docking, attitude control and small maneuvers${f.go?'':'; this ship has no other engine'}.</p>`;
}
