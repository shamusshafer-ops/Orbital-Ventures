/* ---------- OV-E5: meeting the water and the ground ----------
   The last second of a fall, and the minute after it. airFate() (air.js) says how fast a craft comes down; this file says on what, in which wind, and what becomes of it and of whoever is aboard.
   The capsule is a stiff body that can lean in the plane of the wind. On water each piece of it is lifted by what it pushes aside and held back by what it runs into; waves come under it, and the wind pulls in the parachutes until they are let go.
   On land it crushes what is under it, skids and may roll on its side. So it goes under, bobs, tips on its nose or stands, as its speed, the wind and the sea have it.
   RULE: meetOf(a,F,t0) is the only judge of a touchdown: the warning, the panel, the picture, a fall nobody watches and the end of a mission all read it. The same place and second always give the same weather. No chance in it.
   The wind and the waves are of the usual kind for a place and a day, not a forecast of the clouds that are drawn. Metres, seconds, kilograms. */
const MEET_STEP=1/200, MEET_LONG=45, MEET_WATER=[10.5,13], MEET_LAND=[7.5,11.5], MEET_BAGS=[11,13.01], MEET_LEAK=11.5, MEET_WEEKS=12, MEET_CUT=3.5, MEET_BALLOON=11, MEET_KEEL=.27; // s; s; m/s that hurt a crew and that kill, on water, on land, on land with air bags; m/s that open a seam; weeks off duty at the worst; s until the parachutes are let go; s until the balloons start to fill; where its weight is, as a share of its height
const MEET_COPTER=[200,600], MEET_SHIP=45, MEET_HEADDOWN=6; // km/h and km of the helicopters, km/h of the ships; hours a crew can hang head down in its straps
const bagKg=kg=>18+kg*.013, rightKg=kg=>10+kg*.006; // air bags under a capsule; the balloons that turn it upright

const MEET_PARTS={balloons:{name:'uprighting bags',meet:rightKg,about:'Turn a capsule upright again when a sea has turned it over.'},bags:{name:'Air bags',meet:bagKg,about:'Take the blow of the ground, for coming down on land.'}};

/* --- the weather at a place --- */
/* {wind: m/s, high: of the waves, from the bottom to the top, m, long: s from one to the next, dir: degrees from north that it blows toward}. */
function meetSky(at,t,wet){
  const d=Math.PI/180, day=t/OC_DAY, c=Math.cos(at.lat*d), x=c*Math.cos(at.lon*d)*6.1, y=c*Math.sin(at.lon*d)*6.1, z=Math.sin(at.lat*d)*6.1, w=(a,b,e,s,p)=>Math.sin(x*a+y*b+z*e+day*s+p), n=clampA(.5+.27*(w(1.3,.7,1.1,1.9,.4)+w(-.9,1.6,.5,2.7,2.1)*.7+w(2.3,-1.2,1.7,-1.3,4.2)*.5),0,1);
  const wind=Math.round((2+(wet?11:8)*Math.pow(n,1.3))*10)/10, high=wet?Math.round(Math.min(6,.021*wind*wind+.15)*10)/10:0; return {wind,high,long:wet?Math.round(Math.max(3,.62*wind+1.2)*10)/10:0,dir:Math.round(90+70*w(.8,.5,.9,.7,1.1))};
}
/* --- the land at a place --- */
/* give: how many m/s more it forgives than hard ground; trees and bushes on a hectare; tint: how far its own colour goes toward the last three numbers. */
const MEET_LANDS={forest:{name:'forest',give:0,trees:190,bush:60,grass:1},grass:{name:'grassland',give:0,trees:9,bush:22,grass:1},desert:{name:'sand and gravel',give:.5,trees:0,bush:16,grass:0},snow:{name:'snow',give:1.5,trees:4,bush:0,grass:0}};
let _meetPhoto=null;
/* The colour of the ground there on the photograph of the Earth, 0 to 255; null where it cannot be read. */
function meetTint(at){ try{ if(!_meetPhoto){ const t=cape3dEarthTex('earth',false), im=t&&t.image; if(!im||!(im.width||im.naturalWidth)) return null; const cv=document.createElement('canvas'); cv.width=1440; cv.height=720; const g=cv.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0,1440,720); const d=g.getImageData(0,0,1440,720).data; if(!d||!d.length) return null; _meetPhoto=d; } const i=(Math.min(719,Math.floor((90-at.lat)/180*720))*1440+Math.min(1439,Math.floor((at.lon+180)/360*1440)))*4, d=_meetPhoto; return [d[i],d[i+1],d[i+2]]; }catch(e){ return null; } }
/* What kind of land it is, by its colour, and how it lies. Which way it slopes and how steeply is invented, always the same for one place. {kind, name, give, lean: degrees, uphill downwind when above zero, tint} */
function meetGround(at,tint){
  const c=tint||meetTint(at)||(Math.abs(at.lat)>66?[235,238,242]:Math.abs(Math.abs(at.lat)-24)<8?[196,170,122]:[72,92,48]), [r,g,b]=c, light=(r+g+b)/3, k=light>175&&b>r*.85?'snow':r>g*1.08&&light>95?'desert':light<62&&g>=r*.95?'forest':'grass', n=(a,e,p)=>Math.sin(at.lat*a+at.lon*e+p), q=(n(7.1,11.3,.4)+n(17.9,-13.1,2.2)*.8+n(-29.3,31.7,1.1)*.6)/2.4;
  return Object.assign({kind:k,lean:Math.round(q*(k==='desert'?8:13)*10)/10,tint:c},MEET_LANDS[k]);
}
/* How high the land is x m downwind and y m across from where it came down. */
const meetHill=(G,x,y)=>{ if(!G) return 0; const t=Math.tan(G.lean*Math.PI/180); return t*55*Math.tanh(x/55)+.05*Math.sin(x*1.3+y*.4)*Math.sin(y*1.1+.7)+.9*Math.sin(x*.045+1)*Math.sin(y*.052)*Math.min(1,Math.hypot(x,y)/40); };

/* The top of the water at x m downwind and y across, t s after contact. */
const meetWave=(W,x,y,t)=>{ if(!W.high) return 0; const A=W.high/2, k=4*Math.PI*Math.PI/(FM_G0*W.long*W.long), o=2*Math.PI/W.long; return A*(.68*Math.sin(k*x-o*t+.9)+.22*Math.sin(k*1.9*(x*.86+y*.5)-o*1.378*t+2.2)+.16*Math.sin(k*2.7*(x*.7-y*.7)-o*1.643*t)); };

/* --- the body --- */
/* What comes down, as a few pieces. R, r: how wide at the foot and at the top, H: how high. */
function meetBody(a,F){
  const B=F.body, whole=!!B.whole, C=SHIP_CAPS[clampA(B.seats||1,1,4)], R=whole?1.05:C[0], r=whole?.9:C[1], H=whole?4.2:C[2], kg=B.cap.kg, d=B.design||{}, Q=[], N=6, V=Math.PI*H/3*(R*R+R*r+r*r)*(whole?.75:.62); let sum=0;
  for(let i=0;i<N;i++){ const y=(i+.5)/N, q=R+(r-R)*y; for(const u of [-.8,-.4,0,.4,.8]){ const w=q*q*Math.sqrt(1-u*u); Q.push({x:u*q,y:y*H,w,h:H/N*.9,a:q*q*.5}); sum+=w; } } for(const p of Q) p.v=V*p.w/sum;
  return {whole,R,r,H,kg,Q,cg:H*(whole?.42:MEET_KEEL),I:kg*(3*R*R+H*H)/12,cloth:B.cap.mains,bags:!!d.bags,right:!whole&&d.right!==false};
}
/* From contact until it lies still. {pts: [{t, x, z: of the middle of its weight over the calm water or the ground, lean: radians, downwind, g}], peak: g, upside, side, righted: s, under: m the top of it was below the water} */
function meetFly(M){
  const b=M.b, W=M.sky, wet=M.wet, G=wet?null:M.land, m=b.kg, g=FM_G0, dt=MEET_STEP, pts=[], L=wet?MEET_LONG:16, torn=M.torn; let x=0, z=b.cg, vx=W.wind*.85, vz=-M.v, th=0, om=0, peak=0, soft=0, still=0, air=0, under=0, righted=-1, up=0;
  const bag=b.bags&&!wet?.7:0; if(bag) z+=bag;
  for(let n=0;n*dt<L;n++){ const t=n*dt, c=Math.cos(th), s=Math.sin(th); let fx=0, fz=-m*g, q=0; const push=(px,py,Fx,Fz)=>{ fx+=Fx; fz+=Fz; q+=py*Fx-px*Fz; }; /* q>0 leans it downwind */
    if(!torn&&t<MEET_CUT){ const v=W.wind-vx, k=.5*1.225*b.cloth*.3*(1-t/MEET_CUT)*v*Math.abs(v), px=(b.H-b.cg)*s, py=(b.H-b.cg)*c; push(px,py,k,Math.abs(k)*.35); }
    if(wet){ let top=-1e9; const one=(lx,ly,v,h,a)=>{ const ux=lx*c+(ly-b.cg)*s, uz=-lx*s+(ly-b.cg)*c, e=meetWave(W,x+ux,0,t), k0=clampA((e-(z+uz-h/2))/h,0,1); if(!k0) return; const k=k0*k0*(3-2*k0), wx=vx+om*uz, wz=vz-om*ux, V=Math.hypot(wx,wz); push(ux,uz,-k*(520*a*V*wx*.35+v*420*wx),1025*v*g*k-k*(520*a*V*wz*(wz<0?1:.5)+v*900*wz)); };
      for(const p of b.Q) one(p.x,p.y,p.v,p.h,p.a*.28*(p.y<b.H*.2?1:.35)); const over=Math.abs(th)>1.75; if(over&&righted<0&&t>4) up+=dt; if(b.right&&(air>0||up>MEET_BALLOON-4)){ air=Math.min(1,air+dt/7); for(const u of [-.55,0,.55]) one(u,b.H+.35,.62*air*(b.R/1.5),1,.1); if(!over&&righted<0&&air>.2) righted=t; }
      under=Math.max(under,meetWave(W,x,0,t)-(z+(b.H-b.cg)*c)); }
    else { const pt=(lx,ly,foot)=>{ const ux=lx*c+(ly-b.cg)*s, uz=-lx*s+(ly-b.cg)*c, hx=x+ux, tip=(meetHill(G,hx+.3,0)-meetHill(G,hx-.3,0))/.6, l=Math.hypot(1,tip), nx=tip/l, nz=1/l, deep=(meetHill(G,hx,0)-(z+uz))*nz+(foot?bag:0); if(deep<=0) return; const ax=vx+om*uz, az=vz-om*ux, wz=az*nz-ax*nx, wx=ax*nz+az*nx, load=foot&&bag?Math.min(m*g*4.2,m*26*deep*Math.exp(Math.max(0,deep-bag*.7)*9))*(wz>0?.35:1):Math.min(m*g*(foot?13:9),m*500*deep)*(wz>0?.12:1)+Math.max(0,-wz)*m*1.5, fr=Math.min(.55*load,Math.abs(wx)*m*14)*Math.sign(wx); push(ux,uz,-fr*nz-load*nx,load*nz-fr*nx); }; for(const u of [-1,0,1]) pt(u*b.R,0,true); pt(b.r,b.H); pt(-b.r,b.H); pt(b.R*.72,b.H*.45); pt(-b.R*.72,b.H*.45); }
    const felt=Math.hypot(fx,fz+m*g)/m/g; soft+=(felt-soft)*Math.min(1,dt/.02); if(t<3) peak=Math.max(peak,soft);
    vx+=fx/m*dt; vz+=fz/m*dt; om+=q/b.I*dt; om*=1-(wet?.5:.25)*dt; x+=vx*dt; z+=vz*dt; th+=om*dt; if(th>Math.PI) th-=2*Math.PI; else if(th<-Math.PI) th+=2*Math.PI;
    if(n%8===0) pts.push({t,x,z,lean:th,g:soft,air}); if(!wet){ still=Math.abs(vx)+Math.abs(vz)+Math.abs(om)<.06?still+dt:0; if(still>1) break; } }
  const e=pts[pts.length-1]; Object.assign(M,{pts,peak:Math.round(peak*10)/10,long:e.t,upside:wet&&!b.whole&&Math.abs(e.lean)>1.57,side:(!wet||b.whole)&&Math.abs(e.lean)>.7,righted,under,tipped:righted>=0||up>3}); return M;
}

/* --- what it does --- */
/* How long until somebody is there, in hours, from so many km away. */
const meetWait=km=>{ km=Math.abs(km||0); return km<=MEET_COPTER[1]?.3+km/MEET_COPTER[0]:.3+(km-MEET_COPTER[1]*.5)/MEET_SHIP; };
const meetHours=h=>h<1?`${Math.max(5,Math.round(h*12)*5)} minutes`:h<36?`${Math.round(h)} hour${Math.round(h)===1?'':'s'}`:`${(h/24).toFixed(1)} days`;
/* The touchdown of a craft with parachutes: F as airFate() gave it, t0 the second it went in. miss: km from whoever fetches it. Null when it does not come down that way.
   {wet, sky, v, pts, peak, upside, side, righted, dead, hurt: weeks off duty, leaks, sinks, ok, story, wait: hours} */
function meetOf(a,F,t0,miss){
  if(!F||!F.body.home||F.E.end!=='water'||!/^(down|hard)$/.test(F.kind)) return null; const km=Math.abs(miss||0), at=homeSpot(F,t0), wet=airWet(at), key=[Math.round(t0),Math.round(km/5),wet,!!a.crewId].join(); if(F.meet&&F.meet.key===key) return F.meet;
  return F.meet=meetMade({a,F,v:F.E.touch,wet,sky:meetSky(at,t0+F.E.t,wet),land:wet?null:meetGround(at),crew:!!a.crewId,km,torn:F.E.mainsAt<0||F.E.tornAt>=0,key});
}
function meetMade(M){
  M.b=meetBody(M.a,M.F); if(M.v<30) meetFly(M); else Object.assign(M,{pts:null,peak:Math.round(M.v*M.v/(2*FM_G0*(M.wet?.9:.35))),long:0,upside:false,side:false,righted:-1}); return meetJudge(M);
}
const meetWeeks=(v,lo,hi)=>Math.max(1,Math.round(1+Math.pow((v-lo)/(hi-lo),1.5)*(MEET_WEEKS-1)));
function meetJudge(M){
  const give=M.land?M.land.give:0, [lo,hi]=M.wet?MEET_WATER:(M.b.bags?MEET_BAGS:MEET_LAND).map((x,i)=>Math.min(i?13.01:99,x+give)), v=Math.hypot(M.v,M.wet?0:M.sky.wind*.22), ms=x=>`${x.toFixed(1)} m/s`, what=M.wet?'the water':'the ground'; M.felt=v; M.dead=M.crew&&v>hi; M.hurt=!M.crew||M.dead||v<=lo?0:meetWeeks(v,lo,hi);
  M.leaks=M.wet&&M.v>MEET_LEAK; M.wait=meetWait(M.km); M.sinks=M.leaks&&(M.upside||M.wait>1); M.why=''; if(M.hurt) M.why=`hit ${what} at ${ms(M.v)}`; if(M.crew&&!M.dead&&M.upside&&M.wait>MEET_HEADDOWN){ M.hurt=Math.max(M.hurt,4); M.why=M.why||'hung head down for hours'; }
  M.ok=!M.dead&&v<=hi; M.story=M.ok?'':M.F.kind==='hard'?M.F.story:`it came down on land at ${ms(M.v)}. Under ${ms(MEET_LAND[1])} a crew lives through that; retrorockets, air bags or larger parachutes would have helped.`; return M;
}
/* Before it happens: a line for the warning and the panel. */
function meetSay(M){
  if(!M) return ''; if(!M.ok) return `It would be lost: ${M.story}`; const o=[]; if(M.hurt) o.push(`the crew is hurt: ${M.hurt} week${M.hurt===1?'':'s'} off duty`); if(M.sinks) o.push('it leaks and sinks'); else if(M.leaks) o.push('it leaks'); if(M.upside) o.push('it floats upside down'); else if(M.tipped&&M.righted>=0) o.push('it turns over, and its uprighting bags turn it back'); return o.join(', ');
}
const meetLandText=G=>`${G.name}${Math.abs(G.lean)>=4?`, sloping ${Math.round(Math.abs(G.lean))}°`:''}`, meetSkyText=M=>`${M.wet?'Sea':M.land?meetLandText(M.land).replace(/^./,c=>c.toUpperCase()):'Land'}, wind ${M.sky.wind.toFixed(0)} m/s${M.wet?`, waves ${M.sky.high.toFixed(1)} m`:''}`;
/* After it: what the record says. */
function meetTold(M){
  const L=[]; if(M.wet) L.push(`It hit the sea with ${M.peak.toFixed(0)} g, in waves of ${M.sky.high.toFixed(1)} m${M.under>.25?', went under and came up again':''}${M.side?', and floats on its side':''}.`); else L.push(`It came down on ${M.land?M.land.name:'land'} with ${M.peak.toFixed(0)} g${M.b.bags?' on its air bags':''}${M.side?', and rolled on its side':''}.`);
  if(M.righted>=0) L.push('It turned upside down, and its uprighting bags turned it upright.'); else if(M.upside) L.push('It floated upside down until divers came.'); if(M.sinks) L.push(M.crew?'A seam had opened. The crew got out into the raft, and the capsule sank.':'A seam had opened, and it sank.'); else if(M.leaks) L.push('A seam had opened, but the divers got a float round it in time.');
  if(M.hurt) L.push(`The crew ${M.why}: ${M.hurt} week${M.hurt===1?'':'s'} off duty.`); if(M.km>60) L.push(`${M.wet?M.km>MEET_COPTER[1]?'The ships were':'The helicopters were':'The search party was'} there after ${meetHours(M.wait)}.`); return L.join(' ');
}

/* --- in the company --- */
const crewHurtUntil=sr=>sr&&sr.hurtUntil>absDay()?sr.hurtUntil:0;
/* Somebody is off duty for so many weeks. */
function crewHurt(id,weeks,why){ const sr=staffRecord(id), p=personById(id); if(!sr||!(weeks>0)) return; sr.hurtUntil=Math.max(sr.hurtUntil||0,absDay()+weeks*7); sr.hurtWhy=why; log('bad',`${p?p.name:'An astronaut'} ${why} and is off duty until ${dayToDate(sr.hurtUntil)}.`); recordEvent('flight','bad',`${p?p.name:'An astronaut'} ${why} on coming home: ${weeks} week${weeks===1?'':'s'} off duty.`,[aboutPerson(id)]); }
/* Bringing them back from far off: ships and aircraft at sea for longer, in $M. */
const meetCost=M=>M&&M.km>150?round2(Math.min(.9,.04+M.km*.00016)):0;
function meetPay(M,name){ const c=meetCost(M); if(!(c>0)) return 0; state.money-=c; bookCash(-c,'other',`Fetching ${name}, ${fI(Math.round(M.km))} km away`); log('note',`Fetching ${name} from ${fI(Math.round(M.km))} km away cost ${fM(c)}.`); return c; }
/* Everything that follows for the company, once. crew: who was aboard, when they live. */
function meetBook(M,name,crew){ if(!M||!M.ok) return; meetPay(M,name); if(M.hurt) for(const id of crew||[]) crewHurt(id,M.hurt,M.why); }
/* A mission's own way home, when nobody flew it: it comes down in the sea by the ships. Says what it is for the crew. */
function meetMission(ctx,m,ops){
  if(ops.home&&!ops.home.auto) return ops.home.meet||null; const d=ctx.capsule; if(!d||!ctx.crewed) return null; const r=capsuleRead(m,d,m.profile?null:handPhysics(ctx)||handPhysicsFor(ctx)); if(!r||r.doom||!(r.touch>MEET_WATER[0])) return null; const [lo,hi]=MEET_WATER; return {ok:true,km:0,hurt:meetWeeks(r.touch,lo,hi),why:`hit the water at ${r.touch.toFixed(1)} m/s`};
}
