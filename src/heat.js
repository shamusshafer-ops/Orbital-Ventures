/* ---------- OV-E2: heat on every part, and parts that come off one by one ----------
   What falls through the air is cut into pieces that hold together by themselves (heatPieces): solar wings, antenna, thrusters, port, tank, engine and the body that carries them. Each has its own metal, its own
   temperature and its own strength, and is heated, pushed and cooled by the air it meets (heatRun, called at every step of enFly). What gets too hot melts through, what is soft is torn away, and a tank with propellant
   in it bursts. A craft that has lost a piece is lighter and narrower and falls on as that.
   RULE: nothing here is drawn by lot, and air.js stays the only judge: it reads what heatRun() wrote down ({t, id, how}). heat-view.js draws it.
   What is lost stays lost: heatMarks() writes it into the craft (vehicleSnapshot.ship.lost), and the picture, the radio and the tanks go by that. */

/* Metals: J to warm a kg by a degree, °C where it gives way, J/kg that it takes in while it does. */
const HEAT_METAL={al:[900,580,3.9e5],steel:[540,1150,1.4e5],ti:[600,1350,2.2e5],nb:[290,1900,3e5],carbon:[1500,3200,9e6]};
/* A piece: name, is it more than one; metal; kg on each m² of skin; how squarely it meets the wind (1: always, .3: turning over and over); Pa that tears it off when cold; its share of the weight; does it come down to the ground. */
const HEAT_PIECES={
  wings:{name:'solar wings',many:true,metal:'al',skin:3.2,face:.34,bears:260,share:.07},
  mast:{name:'antenna',metal:'al',skin:3.6,face:.38,bears:420,share:.02},
  jets:{name:'thrusters',many:true,metal:'nb',skin:7,face:.42,bears:9000,share:.02},
  atoms:{name:'isotope generators',many:true,metal:'carbon',skin:22,face:.4,bears:1500,share:.07,whole:true},
  port:{name:'docking port',metal:'al',skin:13,face:.36,bears:12000,share:.04},
  tank:{name:'tank',metal:'al',skin:11,face:.30,bears:9000,share:.26,foam:2.2e6},
  eng:{name:'engine',metal:'nb',skin:24,face:.36,bears:14000,share:.17,whole:true},
  neck:{name:'ring between tank and body',metal:'al',skin:11,face:.30,bears:14000,share:.05},
  home:{name:'living quarters',metal:'al',skin:13,face:.30,bears:14000,share:.3},
  core:{name:'body',metal:'al',skin:13.5,face:.30,bears:16000,share:.35}};
const heatName=id=>HEAT_PIECES[id].name, HEAT_BURST=230, HEAT_WET=3e4; // °C at which a tank with propellant in it bursts; J/m² a degree that the propellant behind its skin takes in
/* Which piece a part of shipPlan() belongs to. */
const heatPieceOf=id=>id==='wings'||id==='mast'||id==='jets'||id==='port'||id==='atoms'?id:/^(dome|side|bottles|plate)/.test(id)?'tank':/^eng_/.test(id)?'eng':/^(neck|truss)/.test(id)?'neck':/^home/.test(id)?'home':'core';

/* The pieces of a craft, or of the part of it that lies behind the heat shield (rest). [{id, i: which parts of the plan, y, kg, area: m² it turns to the wind, edge: m, how round it is, T, left: J/m² until it has melted, metal…}] */
function heatPieces(a,kg,rest){
  const fuel=Math.max(0,a.resources.fuel||0)*1000, known=/capsule|pod|tug/.test(a.kind), p=known?shipPlan(shipOf(a),a.kind):null, out=[], cut=p?p.parts.findIndex(q=>q[0]==='shield_1'):-1, parts=p?rest&&cut>0?p.parts.slice(0,cut):p.parts:[['core',-1.2,1.1,2.4]];
  parts.forEach((q,i)=>{ const id=p?heatPieceOf(q[0]):'core', w=q[2], h=Math.abs(q[3]||1); let b=out.find(x=>x.id===id); if(!b) out.push(b=Object.assign({id,i:[],y:q[1],area:0,edge:.5,lo:1e9,hi:-1e9},HEAT_PIECES[id])); b.i.push(i);
    const A=id==='wings'?6.3*h*.72*h*.5:id==='mast'?.5*h*h:id==='jets'?.25*h:id==='atoms'?.35*h:id==='port'?.45:id==='eng'?1.5*h*h:/^(dome|plate|stripe|posts)/.test(q[0])?.25*Math.PI*w*w:.5*Math.PI*w*Math.min(6,/^(work|home|side|neck|truss)/.test(q[0])?h:q[0]==='bottles'?w:2.3); b.area+=A; b.edge=Math.max(b.edge,id==='wings'||id==='mast'?.5:id==='jets'?.3:w*.8); b.lo=Math.min(b.lo,q[1]); b.hi=Math.max(b.hi,q[1]+(id==='wings'?0:Math.min(6,h))); });
  const steel=p&&p.look&&p.look.go&&shipFuel(p.look.go.eng).skin==='steel', bottles=parts.some(q=>q[0]==='bottles'), all=out.reduce((s,b)=>s+b.share,0), dry=Math.max(200,kg-(out.some(b=>b.id==='tank')?fuel:0));
  for(const b of out){ if(b.id==='tank'){ if(bottles) Object.assign(b,{metal:'ti',whole:true,foam:0}); else if(steel) Object.assign(b,{metal:'steel',skin:8,foam:0}); else if(!parts.some(q=>/foam/.test(q[0]))) b.foam=3e5; b.fuel=fuel; } b.kg=dry*b.share/all+(b.fuel||0); const M=HEAT_METAL[b.metal]; b.T=20; b.c=M[0]*b.skin+(b.fuel>0?HEAT_WET:0); b.most=M[1]; b.left=M[2]*b.skin+(b.foam||0); b.foam=b.foam||0; }
  return out;
}
/* One step of H seconds in air that heats a nose of `nose` m with L.heat W/m² and pushes with L.q Pa. Takes what gives way out of B.pieces, writes it into B.off and makes the craft lighter and narrower. True: the body itself is gone. */
function heatRun(B,L,H,t){
  const cap=B.cap, go=(b,how)=>{ b.gone=true; B.off.push({t,id:b.id,how,T:Math.round(b.T),alt:L.alt,kg:b.kg,area:b.area}); cap.kg=Math.max(80,cap.kg-b.kg); cap.area=Math.max(.3,cap.area-b.area); }; let hot=null, end=false;
  for(const b of B.pieces){ if(b.gone) continue; const soft=clampA(1-Math.pow(Math.max(0,b.T-60)/b.most,2)*.9,.05,1); // W/m² on it, less what it glows away
    let q=L.heat*Math.sqrt(cap.nose/b.edge)*b.face-.8*5.67e-8*(Math.pow(b.T+273,4)-7.4e9); if(q>0&&b.foam>0){ b.foam-=q*H*.8; q*=.2; } // foam burns away first
    if(q>0&&b.T>=b.most) b.left-=q*H; else b.T=Math.min(b.most,Math.max(-60,b.T+q*H/b.c)); if(!hot||b.T>hot.T) hot=b;
    if(b.fuel>0&&b.T>HEAT_BURST){ go(b,'burst'); B.burstAt=t; } else if(b.left<=0) go(b,'heat'); else if(L.q*b.face*2.4>b.bears*soft) go(b,'push'); }
  const has=id=>B.pieces.some(b=>b.id===id&&!b.gone), had=id=>B.pieces.some(b=>b.id===id), free=id=>{ const b=B.pieces.find(x=>x.id===id&&!x.gone); if(b) go(b,'loose'); };
  if(B.root){ for(const [id,list] of B.tied) if(had(id)&&!has(id)) list.forEach(free); end=!has(B.root); } /* a dropped stage: stage-fall.js */ else { if(had('tank')&&!has('tank')){ free('eng'); free('neck'); } if(B.burstAt!=null&&t-B.burstAt>1.5) end=true; // a tank that bursts takes the rest with it
  if(!has('core')) end=true; else if(had('home')&&!has('home')&&!has('neck')) free('tank'); }
  if(t-(B.noted==null?-9:B.noted)>=1||end){ B.noted=t; B.heat.push({t,T:B.pieces.map(b=>b.gone?null:b.T)}); } if(end) for(const b of B.pieces) if(!b.gone) go(b,'end'); return end;
}
/* How hot each piece is at second t of a fall: [{id, T}], and the hottest. */
function heatAt(F,t){
  const B=F.body, N=B.heat||[]; if(!N.length) return {list:[],hot:null}; let lo=0, hi=N.length-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(N[m].t<=t) lo=m; else hi=m; } const a=N[lo], b=N[hi], f=clampA(b.t>a.t?(t-a.t)/(b.t-a.t):0,0,1);
  const list=B.pieces.map((q,i)=>{ const o=B.off.find(x=>x.id===q.id), T=a.T[i]==null?null:b.T[i]==null?a.T[i]:a.T[i]+(b.T[i]-a.T[i])*f; return {id:q.id,T:o&&o.t<=t?null:T}; }).filter(x=>x.T!=null); return {list,hot:list.reduce((m,x)=>!m||x.T>m.T?x:m,null)};
}
/* In a list: "its solar wings, its antenna and its engine". */
const heatList=ids=>{ const n=ids.map(id=>'its '+heatName(id)); return n.length<2?n.join(''):n.slice(0,-1).join(', ')+' and '+n[n.length-1]; };
const heatOff=(F,how)=>(F.body.off||[]).filter(x=>how?x.how===how:x.how!=='end');
/* One thing that happened, for the line on the screen. */
function heatSay(x){ const n=heatName(x.id), N=n[0].toUpperCase()+n.slice(1), many=HEAT_PIECES[x.id].many; return x.how==='burst'?'The propellant boiled and the tank has burst.':x.how==='heat'?`The ${n} ${many?'have':'has'} melted through.`:x.how==='push'?`The air tore the ${n} off.`:x.how==='loose'?`${N} ${many?'have':'has'} come loose.`:'It is breaking up.'; }

/* What reaches the ground of a craft that broke up: the engine and whatever else is made for more heat than that. Flown on from where it came off. [{id, touch}] */
function heatGround(F){
  if(F.grounded) return F.grounded; const out=[]; for(const x of F.body.off||[]){ const b=F.body.pieces.find(q=>q.id===x.id); if(!b||!b.whole||out.some(o=>o.id===x.id)) continue; const q=airAt(F,Math.min(x.t,F.E.t)), r=ocLen(q.p), u=ocUnit(q.p), n=ocUnit(ocCross(F.s.p,F.s.v)), vr=ocDot(q.v,u), vh=ocLen(ocLess(q.v,ocTimes(u,vr)));
    const M=HEAT_METAL[b.metal]; let T=x.T, left=M[2]*b.skin, gone=false; const cap={kg:b.kg,area:b.area,width:b.edge*2,nose:b.edge,lift:0,feel:0,free:true,each:(L,H)=>{ const e=L.heat*b.face-.8*5.67e-8*Math.pow(T+273,4); if(e>0&&T>=M[1]) left-=e*H; else T=Math.min(M[1],Math.max(-60,T+e*H/(M[0]*b.skin))); return gone=left<=0; }}; const E=enFly(cap,{r,vr,vh,w:FM_SPIN*n[2]}); if(!gone&&E.end==='water') out.push({id:x.id,touch:E.touch}); }
  return F.grounded=out;
}

/* --- what is lost stays lost --- */
/* After a pass through the air that it came out of: no wings, no antenna, no engine, and nothing in a tank that is gone. `drop`: everything behind the heat shield was thrown off. */
function heatMarks(a,F){
  const off=heatOff(F).map(x=>x.id), drop=F.body.home&&!F.body.whole; if(!off.length&&!drop) return false; const snap=a.vehicleSnapshot=Object.assign({},a.vehicleSnapshot), S=snap.ship||(/capsule|pod|tug/.test(a.kind)?{crew:a.kind==='capsule'?airSeats(a):0,days:3,cap:null,go:null,body:DEFAULT_LIVERY.body,accent:DEFAULT_LIVERY.accent}:null), lost=[...new Set([...(S&&S.lost||[]),...off,...(drop?['rest']:[])])], R=a.resources; if(S) snap.ship=Object.assign({},S,{lost});
  if(drop||off.includes('tank')||off.includes('eng')) R.fuel=0; if(drop||off.includes('tank')) R.tank=0; if(drop||off.includes('jets')) R.rendezvousDv=0; if(R.dry) R.dry=Math.max(.1,R.dry-F.body.off.reduce((s,x)=>s+x.kg/1000,0)); return true;
}
const heatLost=a=>(shipOf(a)||{}).lost||[];
/* In words, for the facts beside the ball. */
function heatDamage(a){ const L=heatLost(a); return !L.length?'':L.includes('rest')?'only the capsule is left: no engine, no tanks, no thrusters':L.map(heatName).join(', ')+' gone'; }
