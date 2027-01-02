/* ---------- The hangar: the Engineering bench as a 3D hall (2026-12-24, OV-H1 to OV-H3) ----------
   The current design stands in it at true scale. It sits in the bench page and can fill the screen. The hall
   is always the one for the current game year: HANGAR_HALLS are the buildings, HANGAR_FITTINGS arrive one at a time between them, and the
   roof always clears the biggest rocket you have built. One scene unit is one metre.
   RULE: this file only reads the game and never draws a random number. Changes to the rocket are made in hangar-build.js,
   through the bench's own rules. */
const HANGAR_HALLS=[
  {from:1942,name:'Workshop',            w:20, d:26, h:15, look:'timber',  crew:4},
  {from:1950,name:'Steel hangar',        w:30, d:36, h:22, look:'iron',    crew:6},
  {from:1958,name:'Assembly hall',       w:42, d:48, h:32, look:'plate',   crew:9},
  {from:1965,name:'High bay',            w:58, d:64, h:48, look:'frame',   crew:13},
  {from:1981,name:'Integration building',w:66, d:74, h:56, look:'grey',    crew:14},
  {from:2004,name:'Clean hall',          w:76, d:86, h:62, look:'white',   crew:12},
  {from:2032,name:'Automated hall',      w:88, d:98, h:72, look:'auto',    crew:8},
  {from:2080,name:'Shipyard',            w:110,d:120,h:92, look:'yard',    crew:8},
];
const HANGAR_LOOKS={
  timber:{wall:0x8a6a48,frame:0x5d4228,floor:0x77695a,light:0xffd9a0,sky:0xb9cbd6,joint:0,  deck:0x9a7448,accent:0xb5522f,coat:[0x6b5a3e,0x4d5a68,0x8a8272]},
  iron:  {wall:0x7f8a86,frame:0x4a5a55,floor:0x8b8a84,light:0xffe6bd,sky:0xb5cad8,joint:5,  deck:0x8d8f8a,accent:0xd8a52c,coat:[0x5a6a80,0x8a8272,0xd8d4c8]},
  plate: {wall:0x9fb0ae,frame:0x5c7378,floor:0x9a9b96,light:0xfff0d2,sky:0xb0cbdc,joint:6,  deck:0xa6adad,accent:0xe0ad24,coat:[0xe9e9e2,0x5b78a0,0xe9e9e2]},
  frame: {wall:0x8c979c,frame:0x3d5468,floor:0x8d9294,light:0xfff2da,sky:0xa9c8dc,joint:8,  deck:0xd6dad8,accent:0xf0b71c,coat:[0xf2f2ee,0xf2f2ee,0x4f78ac]},
  grey:  {wall:0xa9afb2,frame:0x66727a,floor:0x9ea3a5,light:0xf4f5ea,sky:0xa9c8dc,joint:8,  deck:0xdfe2e0,accent:0xf0b71c,coat:[0xf2f2ee,0x4f78ac,0xf2f2ee]},
  white: {wall:0xdfe4e7,frame:0xb4bfc6,floor:0xc9cfd3,light:0xffffff,sky:0xa6cbe4,joint:10, deck:0xeef1f2,accent:0x2b7fc4,coat:[0x23292f,0x23292f,0xf2f2ee]},
  auto:  {wall:0xcdd6dc,frame:0x7d8d99,floor:0xaeb8bf,light:0xeaf6ff,sky:0x9cc4e2,joint:12, deck:0xe6ecef,accent:0xf07a2a,coat:[0x23292f,0xf07a2a,0xf2f2ee]},
  yard:  {wall:0x71808d,frame:0x3b4a58,floor:0x7e8b96,light:0xd8efff,sky:0x86b2d6,joint:12, deck:0xb9c6cf,accent:0x39c2d8,coat:[0x23292f,0x39c2d8,0xf2f2ee]},
};
// What the hall has gained, by year. `to` is when it is cleared away for something better.
const HANGAR_FITTINGS=[
  {id:'benches',  from:1942,name:'Workbenches and a drafting table'},
  {id:'crates',   from:1942,to:1962,name:'Crates and fuel drums'},
  {id:'hoist',    from:1942,to:1950,name:'Chain hoist'},
  {id:'ladder',   from:1942,to:1953,name:'Timber ladder stand'},
  {id:'gas',      from:1946,to:1975,name:'Welding bay'},
  {id:'crane',    from:1950,name:'Bridge crane'},
  {id:'scaffold', from:1953,to:1965,name:'Steel scaffold'},
  {id:'spare',    from:1955,name:'Tank cradle'},
  {id:'racks',    from:1957,to:1986,name:'Checkout racks'},
  {id:'capsule',  from:1961,name:'White room'},
  {id:'tower',    from:1963,name:'Service tower'},
  {id:'decks',    from:1965,name:'Wrap-round platforms'},
  {id:'plinth',   from:1967,name:'Mobile launch platform'},
  {id:'crane2',   from:1972,name:'Second bridge crane'},
  {id:'offices',  from:1978,name:'Glass-fronted offices'},
  {id:'decks2',   from:1981,name:'More platform levels'},
  {id:'desks',    from:1986,name:'Computer desks'},
  {id:'lifts',    from:1995,name:'Scissor lifts'},
  {id:'screen',   from:2008,name:'Status wall'},
  {id:'arms',     from:2032,name:'Assembly robots'},
  {id:'carts',    from:2042,name:'Self-driving carts'},
  {id:'ring',     from:2060,name:'Inspection ring'},
];
function hangarYear(){ return state.year||1942; }
function hangarFittings(year){ return HANGAR_FITTINGS.filter(f=>f.from<=year&&!(f.to<=year)); }
// Pure: everything about the building, from a year and the rockets it has to hold.
function hangarPlan(year,heights){
  let i=0; HANGAR_HALLS.forEach((h,k)=>{ if(year>=h.from) i=k; });
  const hall=HANGAR_HALLS[i], next=HANGAR_HALLS[i+1], tallest=Math.max(0,...(heights||[]));
  // Extended in three steps over its life, half-way to the size of the hall that replaces it.
  const part=next?Math.min(3,Math.floor((year-hall.from)/(next.from-hall.from)*4))/6:0, grow=k=>hall[k]+(next?(next[k]-hall[k])*part:0);
  const h=Math.max(grow('h'),tallest*1.28+5), fittings=hangarFittings(year);
  return {year,index:i,name:hall.name,look:hall.look,crew:hall.crew,h,w:Math.max(grow('w'),h*.8),d:Math.max(grow('d'),h*.95),fittings,
    latest:fittings.reduce((a,f)=>!a||f.from>a.from?f:a,null)};
}
function hangarNow(room){ // room: metres the roof must clear when something is held up
  const build=benchBuild(), layout=outDress(hangarLayout(build,hangarDress())), built=(Array.isArray(state.hangar)?state.hangar:[]).map(r=>r&&r.spec).filter(s=>s&&Array.isArray(s.stages)&&s.stages.length);
  return {build,layout,height:layout.height,plan:hangarPlan(hangarYear(),[layout.height,room||0,...built.map(hangarRocketHeight)])};
}

/* ---- drawing ---- */
let hangar=null;
function hangarCanvasTexture(w,h,draw,rx,ry){
  const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const c=cv.getContext('2d'); if(!c) return null; draw(c,w,h);
  const t=new THREE.CanvasTexture(cv); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rx,ry); t.anisotropy=8; if('colorSpace' in t) t.colorSpace=THREE.SRGBColorSpace; return t;
}
function hangarNoise(n){ const x=Math.sin(n*127.1+11.7)*43758.5453; return x-Math.floor(x); }
function hangarWallTexture(look,w,h){
  const shade=(c,a,x,y,ww,hh)=>{ c.fillStyle=a<0?`rgba(0,0,0,${-a})`:`rgba(255,255,255,${a})`; c.fillRect(x,y,ww,hh); };
  const draw={
    timber:(c,W,H)=>{ for(let i=0;i<8;i++){ shade(c,(hangarNoise(i)-.6)*.35,i*W/8,0,W/8,H); shade(c,-.45,i*W/8,0,3,H); for(let k=0;k<9;k++) shade(c,-.07,i*W/8+hangarNoise(i*9+k)*W/8,0,2,H); } },
    iron:(c,W,H)=>{ for(let i=0;i<16;i++){ shade(c,-.2,i*W/16,0,W/40,H); shade(c,.14,i*W/16+W/32,0,W/50,H); } shade(c,-.25,0,H-4,W,4); for(let k=0;k<7;k++) shade(c,-.05,hangarNoise(k)*W,0,8,H); },
    plate:(c,W,H)=>{ for(let i=0;i<8;i++) shade(c,-.1,i*W/8,0,W/40,H); shade(c,-.3,0,H-5,W,5); shade(c,-.2,0,0,4,H); },
  }[look]||((c,W,H)=>{ shade(c,-.22,0,0,3,H); shade(c,-.22,0,H-3,W,3); shade(c,.08,3,0,3,H); if(look==='frame') for(let k=0;k<5;k++) shade(c,-.06,0,k*H/5,W,3); });
  const size={timber:4,iron:6,plate:8,frame:9}[look]||8;
  return hangarCanvasTexture(256,256,(c,W,H)=>{ c.fillStyle='#fff'; c.fillRect(0,0,W,H); draw(c,W,H); },Math.max(1,Math.round(w/size)),Math.max(1,Math.round(h/size)));
}
function hangarFloorTexture(L,w,d){
  const step=L.joint||4;
  return hangarCanvasTexture(512,512,(c,W,H)=>{ c.fillStyle='#fff'; c.fillRect(0,0,W,H);
    for(let i=0;i<260;i++){ const a=hangarNoise(i+5)*.07; c.fillStyle=i%2?`rgba(0,0,0,${a})`:`rgba(255,255,255,${a})`; c.beginPath(); c.arc(hangarNoise(i*3)*W,hangarNoise(i*7)*H,6+hangarNoise(i)*46,0,7); c.fill(); }
    if(L.joint){ c.fillStyle='rgba(0,0,0,.28)'; for(const k of [0,W/2]){ c.fillRect(k,0,2,H); c.fillRect(0,k,W,2); } }
    else for(let i=0;i<8;i++){ c.fillStyle='rgba(0,0,0,.32)'; c.fillRect(0,i*H/8,W,2); c.fillStyle=`rgba(0,0,0,${hangarNoise(i+40)*.16})`; c.fillRect(0,i*H/8,W,H/8); } },w/(step*2),d/(step*2));
}
function hangarStrut(b,m,x0,y0,z0,x1,y1,z1,t){
  const a=new THREE.Vector3(x0,y0,z0), e=new THREE.Vector3(x1,y1,z1), len=a.distanceTo(e), g=new THREE.BoxGeometry(t,len,t), q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),e.clone().sub(a).normalize());
  g.applyQuaternion(q); b.add(g,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
}
// A braced lattice box: towers, scaffolds and crane girders are all this.
function hangarLattice(b,m,x,y,z,w,h,d,bay,t){
  const X=[x-w/2,x+w/2], Z=[z-d/2,z+d/2], n=Math.max(1,Math.round(h/bay)), s=h/n;
  for(const px of X) for(const pz of Z) b.box(t,h,t,m,px,y+h/2,pz);
  for(let i=0;i<=n;i++){ const yy=y+i*s; for(const pz of Z) b.box(w,t*.8,t*.8,m,x,yy,pz); for(const px of X) b.box(t*.8,t*.8,d,m,px,yy,z);
    if(i<n){ const f=i%2; for(const pz of Z) hangarStrut(b,m,X[f],yy,pz,X[1-f],yy+s,pz,t*.6); for(const px of X) hangarStrut(b,m,px,yy,Z[f],px,yy+s,Z[1-f],t*.6); } }
}
function hangarRail(b,m,x0,z0,x1,z1,y){ hangarStrut(b,m,x0,y+1.1,z0,x1,y+1.1,z1,.06); hangarStrut(b,m,x0,y+.55,z0,x1,y+.55,z1,.04); const n=Math.max(1,Math.round(Math.hypot(x1-x0,z1-z0)/2)); for(let i=0;i<=n;i++) b.box(.05,1.1,.05,m,x0+(x1-x0)*i/n,y+.55,z0+(z1-z0)*i/n); }
function hangarPerson(b,M,x,y,z,yaw,i){
  const coat=M.coats[i%M.coats.length], c=Math.cos(yaw), s=Math.sin(yaw), at=(dx,dz)=>[x+dx*c+dz*s,z-dx*s+dz*c];
  for(const q of [-.1,.1]){ const [px,pz]=at(q,0); b.box(.15,.82,.17,M.dark,px,y+.41,pz,yaw); }
  b.box(.44,.66,.25,coat,x,y+1.14,z,yaw); for(const q of [-.28,.28]){ const [px,pz]=at(q,i%3?.02:.14); b.box(.11,.6,.13,coat,px,y+(i%3?1.13:1.26),pz,yaw); }
  b.sphere(.13,M.skin[i%M.skin.length],x,y+1.62,z); if(M.hat) b.cyl(.15,.1,M.hat,x,y+1.74,z,10,.11);
}
// One work deck: a slab with a round bite for the rocket. side is -1 (left) or 1 (right).
function hangarDeck(b,M,side,y,r,reach,z0,z1){
  const g=new THREE.Shape(), a=Math.asin(Math.min(.98,Math.max(.2,(z1)/r)));
  g.moveTo(side*reach,z0); g.lineTo(side*reach,z1); const n=14, top=Math.min(z1,r*.72), bot=Math.max(z0,-r*.98); g.lineTo(side*Math.sqrt(Math.max(0,r*r-top*top)),z1);
  for(let i=0;i<=n;i++){ const zz=top+(bot-top)*i/n; g.lineTo(side*Math.sqrt(Math.max(.01,r*r-zz*zz)),zz); }
  g.lineTo(side*Math.sqrt(Math.max(.01,r*r-bot*bot)),z0); g.closePath();
  const e=new THREE.ExtrudeGeometry(g,{depth:.3,bevelEnabled:false}); e.rotateX(Math.PI/2); b.add(e,M.deck,0,y,0);
  const xi=side*Math.sqrt(Math.max(0,r*r-top*top)); hangarRail(b,M.accent,side*reach,z1,xi,z1,y); b.box(Math.abs(side*reach-xi),.32,.08,M.accent,(side*reach+xi)/2,y-.16,z1+.04);
}
const HANGAR_BUILD={
  benches(c){ const {b,M,W,Zb}=c; for(let i=0;i<3;i++){ const z=Zb+5+i*4.2,x=-W/2+1.6; b.box(1.1,.1,3,M.wood,x,.95,z); for(const q of [-1.35,1.35]) b.box(.9,.9,.12,M.wood,x,.45,z+q); b.box(.35,.3,.4,M.dark,x,1.15,z-.7); b.box(.3,.16,.9,M.steel,x+.1,1.08,z+.5); b.box(.08,1.3,2.8,M.dark,x-.55,2.1,z); for(let k=0;k<5;k++) b.box(.06,.5,.08,M.steel,x-.48,2.1,z-1.1+k*.55); }
    const x=W/2-3.2,z=Zb+8; b.add(new THREE.BoxGeometry(1.8,.07,1.2),M.white,x,1.12,z,.5,.38); b.box(1.5,1,.1,M.wood,x,.5,z,.5); },
  crates(c){ const {b,M,W,Zb}=c; [[0,0,1.5],[1.8,.3,1.2],[.5,1.8,1],[.2,.1,1]].forEach(([dx,dz,s],i)=>{ const y=i===3?1.5:0; b.box(s,s,s,M.wood,W/2-3-dx,y+s/2,Zb+2.2+dz,i*.2); b.box(s*1.02,s*.1,s*1.02,M.dark,W/2-3-dx,y+s*.5,Zb+2.2+dz,i*.2); }); for(let i=0;i<5;i++) b.cyl(.32,.95,i%2?M.accent:M.paint,W/2-1.2,.48,Zb+5+i*.75,14); },
  hoist(c){ const {b,M,T,R,H}=c, y=Math.min(H-1.2,T+c.base+1.6), x=R+2.6; for(const s of [-1,1]) for(const z of [-1.4,1.4]) hangarStrut(b,M.wood,s*(x+.6),0,z*1.5,s*x,y,z*.2,.28); b.box(x*2+.8,.42,.34,M.wood,0,y,0); b.cyl(.28,.5,M.dark,0,y-.45,0,12); for(const q of [-.12,.12]) b.cyl(.025,1.1,M.steel,q,y-1.1,0,5); },
  ladder(c){ const {b,M,R,T}=c, h=Math.min(9,T*.62), x=R+1.5; for(const q of [-.35,.35]){ hangarStrut(b,M.wood,x+1.6,0,q+1,x,h,q+1,.12); hangarStrut(b,M.wood,x-.2,0,q+1,x,h,q+1,.1); } for(let i=1;i<h/.42;i++) b.box(.09,.06,.7,M.wood,x+1.6*(1-i*.42/h),i*.42,1); b.box(1,.08,1,M.wood,x-.1,h,1); },
  gas(c){ const {b,M,W,Zb}=c, x=-W/2+2.2, z=c.Zf*.35; for(let i=0;i<4;i++){ b.cyl(.15,1.5,i%2?M.paint:M.accent,x+i*.36,.75,z,10); b.cyl(.06,.2,M.steel,x+i*.36,1.6,z,8); } b.box(1.9,.08,.6,M.dark,x+.55,.04,z); b.box(1.6,.8,.9,M.steel,x+.6,.5,z+2.2); b.box(.06,2,2.4,M.accent,x+2.6,1,z+1.4); },
  crane(c){ hangarCrane(c,-.6,c.H*.87,true); }, crane2(c){ hangarCrane(c,c.Zb*.62,c.H*.87,false); },
  scaffold(c){ const {b,M,R,T}=c, h=c.base+T*.86; for(const s of [-1,1]){ const x=s*(R+2.3); hangarLattice(b,M.steel,x,0,-.6,2.4,h,3.4,2.4,.11); for(let y=2.4*2;y<h;y+=4.8) b.box(2.5,.1,3.5,M.wood,x,y,-.6); } },
  spare(c){ const {b,M,W,Zf}=c, r=Math.max(.9,Math.min(4,c.R*.8)), L=r*4.6, x=-W/2+r+3.2, z=Zf*.42; b.cyl(r,L,M.white,x,r+.9,z,28,r,Math.PI/2); b.cyl(r*1.01,L*.08,M.accent,x,r+.9,z-L*.3,28,r*1.01,Math.PI/2); const g=new THREE.SphereGeometry(r*.99,24,12); g.scale(1,1,.45); b.add(g,M.steel,x,r+.9,z+L/2); for(const q of [-.3,.3]) b.box(r*1.9,r*.75+.9,.5,M.paint,x,(r*.75+.9)/2,z+q*L); },
  racks(c){ const {b,M,W,Zb}=c, n=Math.min(9,Math.floor(W/6)+2); for(let i=0;i<n;i++){ const x=W/2-1.2,z=Zb+13+i*1.05; if(z>c.Zf-2) break; b.box(.8,2,.95,M.paint,x,1,z); b.box(.06,.5,.7,M.dark,x-.41,1.5,z); for(let k=0;k<3;k++) b.box(.06,.07,.07,k%2?M.lamp:M.accent,x-.42,1.02-k*.2,z-.2+k*.2); } },
  capsule(c){ const {b,M,W,Zb}=c, x=W/2-5.5, z=c.Zf*.36; b.box(6,.15,6,M.white,x,.08,z); for(const px of [-3,3]) for(const pz of [-3,3]) b.box(.12,4.6,.12,M.steel,x+px,2.3,z+pz); b.box(6,.12,6,M.white,x,4.6,z); b.box(6,4.4,.06,M.white,x,2.3,z-3); b.box(.06,4.4,6,M.white,x+3,2.3,z); b.cyl(1.7,2.5,M.steel,x,2.1,z,24,.5); b.cyl(1.75,.6,M.dark,x,.6,z,24); b.box(5,.06,.3,M.lamp,x,4.48,z); },
  tower(c){ const {b,M,R,T,H}=c, h=Math.min(H-3,c.base+T*1.06), w=Math.max(3,R*1.7), z=-R-w*.5-Math.max(1.2,R*.5), step=Math.max(3,h/14); hangarLattice(b,M.orange,0,0,z,w,h,w,step,Math.max(.16,w*.045)); for(let y=step;y<h;y+=step) b.box(w*.96,.1,w*.96,M.grate,0,y,z);
    for(const f of [.32,.62,.9]){ const y=c.base+T*f, r=c.radiusAt(f); hangarLattice2(b,M.orange,w*.3,y,z+w*.5,-r-.15,Math.max(.7,w*.16)); } },
  decks(c){ hangarDecks(c,[.22,.5,.78]); }, decks2(c){ hangarDecks(c,[.36,.64,.92]); },
  plinth(){}, // drawn with the stand, in hangarStand()
  offices(c){ const {b,M,W,H,Zb,D}=c, n=Math.min(5,Math.max(1,Math.floor(H/16))), L=D*.42; for(let i=0;i<n;i++){ const y=6+i*4.4, z=Zb+D*.26; b.box(2.6,3.6,L,M.white,-W/2+1.3,y+1.8,z); b.box(.08,1.7,L*.96,M.glow,-W/2+2.62,y+2,z); for(let k=0;k<=L/3;k++) b.box(.1,1.8,.12,M.dark,-W/2+2.66,y+2,z-L/2+k*3); b.box(1.1,.12,L,M.grate,-W/2+3.15,y,z); hangarRail(b,M.accent,-W/2+3.7,z-L/2,-W/2+3.7,z+L/2,y); } },
  desks(c){ const {b,M,W,Zb}=c; for(let i=0;i<7;i++){ const x=W/2-2.4, z=Zb+12+i*2.2; if(z>c.Zf-2) break; b.box(.85,.06,1.8,M.white,x,.76,z); for(const q of [-.8,.8]) b.box(.7,.74,.05,M.steel,x,.37,z+q); for(const q of [-.38,.38]){ b.box(.05,.4,.62,M.dark,x+.1,1.08,z+q); b.box(.02,.34,.56,M.screen,x+.065,1.08,z+q); } b.box(.45,.08,.45,M.dark,x-.9,.5,z); b.box(.06,.5,.42,M.dark,x-1.1,.8,z); } },
  lifts(c){ const {b,M,R,W}=c; [[-1,R*1.1+5,4.5],[1,R*1.3+7,7]].forEach(([s,z,h],i)=>{ const x=s*(R+4+i*1.5); if(Math.abs(x)>W/2-3) return; b.box(1.3,.6,2.6,M.accent,x,.55,z); for(const q of [-1,1]) for(const p of [-.6,.6]) b.cyl(.27,.2,M.dark,x+p,.27,z+q*.9,12,.27,0,Math.PI/2); const n=Math.round(h/1.3); for(let k=0;k<n;k++) for(const p of [-.5,.5]){ hangarStrut(b,M.steel,x+p,.85+k*h/n,z-1,x+p,.85+(k+1)*h/n,z+1,.09); hangarStrut(b,M.steel,x+p,.85+k*h/n,z+1,x+p,.85+(k+1)*h/n,z-1,.09); } b.box(1.4,.12,2.8,M.deck,x,h+.9,z); for(const p of [-.7,.7]) hangarRail(b,M.accent,x+p,z-1.4,x+p,z+1.4,h+.95); hangarPerson(b,M,x,h+.96,z,s*-1.2,i+1); }); },
  screen(c){ const {b,M,W,H,Zb}=c, w=Math.min(18,W*.24), h=w*.42, x=-W*.29, y=Math.min(H*.3,14); b.box(w+.5,h+.5,.3,M.dark,x,y,Zb+.5); b.box(w,h,.05,M.screen,x,y,Zb+.68); for(let i=0;i<5;i++) b.box(w*(.25+hangarNoise(i+2)*.55),h*.07,.04,i===1?M.accent:M.glow,x-w*.08,y+h*(.32-i*.16),Zb+.73); },
  arms(c){ const {b,M,R,T}=c, n=4, s=Math.max(1,Math.min(3.4,R*.7)); for(let i=0;i<n;i++){ const a=Math.PI*(.16+.68*(i%2))+ (i>1?.22:0), side=i<2?1:-1, r=R+s*2.8, x=side*Math.abs(Math.cos(a*.5))*r, z=(i%2?1:.2)*s*1.6+s, dir=-side; b.cyl(s*.62,s*.5,M.dark,x,s*.25,z,18); b.cyl(s*.42,s*.8,M.accent,x,s*.85,z,16); const y1=s*1.2, x2=x+side*s*.7, y2=y1+s*2.1, x3=x2+dir*s*2.2, y3=y2+s*(i%2?.9:.2); hangarStrut(b,M.accent,x,y1,z,x2,y2,z,s*.34); b.sphere(s*.3,M.dark,x2,y2,z); hangarStrut(b,M.accent,x2,y2,z,x3,y3,z,s*.26); b.sphere(s*.2,M.dark,x3,y3,z); hangarStrut(b,M.steel,x3,y3,z,x3+dir*s*.5,y3-s*.4,z-s*.2,s*.12); } },
  carts(c){ const {b,M,R,W,Zf}=c; for(let i=0;i<3;i++){ const x=(i-1)*W*.24+R*.3, z=Zf*(.55+.14*(i%2)); b.box(1.8,.45,3,M.white,x,.4,z,i*.35); b.box(1.86,.1,3.06,M.glow,x,.3,z,i*.35); if(i!==1) b.box(1.2,.9,1.3,M.steel,x,1.08,z,i*.35); } },
  ring(c){ const {b,M,R,T}=c; for(const f of [.44,.72]){ const y=c.base+T*f; for(const [rr,t,m] of [[R*1.5+1,.3,M.white],[R*1.5+.62,.1,M.glow]]){ const g=new THREE.TorusGeometry(rr,t,10,56); g.rotateX(Math.PI/2); b.add(g,m,0,y,0); } } },
};
// A boxed access arm from the tower to the hull, along z.
function hangarLattice2(b,m,x,y,z0,z1,s){ const n=Math.max(2,Math.round(Math.abs(z1-z0)/s)); for(const px of [-s/2,s/2]) for(const py of [0,s]) hangarStrut(b,m,x+px,y+py,z0,x+px,y+py,z1,.1); for(let i=0;i<n;i++){ const a=z0+(z1-z0)*i/n, e=z0+(z1-z0)*(i+1)/n; for(const px of [-s/2,s/2]) hangarStrut(b,m,x+px,y+(i%2?s:0),a,x+px,y+(i%2?0:s),e,.07); } }
function hangarDecks(c,levels){ const {b,M,R,W,T}=c, reach=Math.min(W/2-1,Math.max(R*2.4,R+6)); for(const f of levels) for(const side of [-1,1]){ const y=c.base+T*f, r=c.radiusAt(f)+.45, z1=Math.max(1.2,r*.55), z0=-Math.max(4,R*1.5); hangarDeck(b,M,side,y,r,reach,z0,z1); hangarPerson(b,M,side*(r+1.6),y,z1-.8,-side*1.3,Math.round(f*50)+side);
    if(f===levels[0]){ const h=c.base+T*.94; for(const z of [z0+.3,z1-.3]) b.box(Math.max(.3,R*.09),h,Math.max(.3,R*.09),M.frame,side*(reach-.2),h/2,z); for(let y2=0;y2<h-4;y2+=Math.max(4,h/9)) hangarStrut(b,M.frame,side*(reach-.2),y2,z0+.3,side*(reach-.2),y2+Math.max(4,h/9),z1-.3,.2); } } }
function hangarCrane(c,z,y,hook){
  const {b,M,W,Zb,Zf,T,H}=c, g=Math.max(.7,W*.022); for(const s of [-1,1]) b.box(g*.5,g*.8,Zf-Zb-1,M.frame,s*(W/2-g*1.3),y-g*1.1,(Zf+Zb)/2);
  for(const q of [-1,1]) b.box(W-g*2,g*1.1,g*.5,M.accent,0,y,z+q*g*1.1); for(const s of [-1,1]) b.box(g*.9,g,g*3.4,M.accent,s*(W/2-g*1.3),y-g*.3,z);
  const x=hook?0:W*.2; b.box(g*2.2,g,g*2.6,M.dark,x,y+g*.9,z); const end=hook?Math.max(c.base+T+1.2,y-H*.12):y-H*.16; if(end<y-1){ for(const q of [-.2,.2]) b.box(.06,y-end,.06,M.dark,x+q*g,(y+end)/2,z); b.box(g*.8,g*.8,g*.5,M.accent,x,end,z); const h=new THREE.TorusGeometry(g*.28,g*.08,8,16,4.4); b.add(h,M.steel,x,end-g*.65,z); }
}
function hangarDrawStand(c,group){ group.children.slice().forEach(m=>{ m.geometry.dispose(); group.remove(m); }); const keep=c.b; c.b=cape3dBatch(); hangarStand(c); c.b.flush(group); c.b=keep; }
function hangarStand(c){
  const {b,M,R}=c, y=c.base;
  if(c.has('plinth')&&c.T>30){ const s=R*3.4+4; b.box(s,y*.62,s,M.grate,0,y*.61,0); b.box(s+.1,y*.07,s+.1,M.accent,0,y*.8,0); for(const px of [-1,1]) for(const pz of [-1,1]) b.box(R*.7,y*.3,R*.7,M.dark,px*s*.38,y*.15,pz*s*.38); for(const s2 of [-1,1]) hangarRail(b,M.accent,s2*s/2,-s/2,s2*s/2,s/2,y*.92); for(let i=0;i<4;i++){ const a=i*Math.PI/2+.78; b.box(R*.24,y*.14,R*.24,M.steel,Math.cos(a)*R*.94,y*.97,Math.sin(a)*R*.94); } }
  else { for(let i=0;i<4;i++){ const a=i*Math.PI/2+.78; hangarStrut(b,M.accent,Math.cos(a)*R*1.5,0,Math.sin(a)*R*1.5,Math.cos(a)*R*.92,y,Math.sin(a)*R*.92,Math.max(.12,R*.13)); hangarStrut(b,M.accent,Math.cos(a)*R*1.3,y*.35,Math.sin(a)*R*1.3,Math.cos(a+Math.PI/2)*R*1.3,y*.35,Math.sin(a+Math.PI/2)*R*1.3,Math.max(.08,R*.08)); } const g=new THREE.TorusGeometry(R*.95,Math.max(.08,R*.08),8,30); g.rotateX(Math.PI/2); b.add(g,M.accent,0,y,0); }
}
function hangarShell(scene,c){
  const {b,M,L,W,H,D,Zb,Zf}=c, look=c.plan.look, face=(w,h,x,y,z,ry,rx,mat)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat); m.position.set(x,y,z); m.rotation.set(rx||0,ry||0,0); m.receiveShadow=true; scene.add(m); return m; };
  const wall=(w,h)=>new THREE.MeshStandardMaterial({color:L.wall,map:hangarWallTexture(look,w,h),roughness:.86,metalness:.04});
  const zm=(Zb+Zf)/2; // walls are one-sided: from outside you look straight in
  face(W,H,0,H/2,Zb,0,0,wall(W,H)); face(D,H,-W/2,H/2,zm,Math.PI/2,0,wall(D,H)); face(D,H,W/2,H/2,zm,-Math.PI/2,0,wall(D,H));
  face(W,D,0,H,zm,0,Math.PI/2,new THREE.MeshStandardMaterial({color:L.wall,roughness:.95})).receiveShadow=false;
  const shiny=c.plan.index>=5; face(W,D,0,0,zm,0,-Math.PI/2,new THREE.MeshStandardMaterial({color:L.floor,map:hangarFloorTexture(L,W,D),roughness:shiny?.42:.88,metalness:shiny?.08:0}));
  face(W*60,W*60,0,-.12,0,0,-Math.PI/2,new THREE.MeshStandardMaterial({color:0x7c8a5e,roughness:1})).receiveShadow=false; face(W*1.6,D*3,0,-.04,Zf+D*1.5,0,-Math.PI/2,new THREE.MeshStandardMaterial({color:0x8f9490,roughness:1})); // the apron, through the open doors
  const n=Math.max(4,Math.round(D/Math.max(7,D/11))), t=Math.max(.3,W*.014); // columns, roof trusses, lamps
  for(let i=0;i<=n;i++){ const z=Zb+.4+(D-.8)*i/n; for(const s of [-1,1]) b.box(t*.8,H,t,M.frame,s*(W/2-t*.4),H/2,z);
    const y=H-.3, k=Math.max(4,Math.round(W/5)), dy=Math.max(1,H*.055); b.box(W,t*.6,t*.6,M.frame,0,y,z); b.box(W,t*.6,t*.6,M.frame,0,y-dy,z); for(let j=0;j<k;j++) hangarStrut(b,M.frame,-W/2+j*W/k,y-(j%2?0:dy),z,-W/2+(j+1)*W/k,y-(j%2?dy:0),z,t*.4);
    if(i<n){ const zz=z+D/n/2, m=c.plan.index<2?2:4; for(let j=0;j<m;j++){ const x=-W/2+W*(j+.5)/m; if(c.plan.index<3){ b.cyl(.03,dy+.8,M.dark,x,y-dy/2-.4,zz,4); b.cyl(.55,.35,M.dark,x,y-dy-.8,zz,14,.15); b.cyl(.42,.05,M.lamp,x,y-dy-1,zz,14); } else b.box(W/m*.55,.12,.4,M.lamp,x,y-dy-.3,zz); } } }
  const m=Math.max(3,Math.round(W/Math.max(8,W/9))); for(let i=0;i<=m;i++) b.box(t,H,t*.8,M.frame,-W/2+W*i/m,H/2,Zb+t*.4);
  if(look==='frame'||look==='grey'||look==='yard'){ const step=W/m, rows=Math.round(H/step); for(let r=0;r<rows;r++) for(let i=0;i<m;i++){ const x=-W/2+i*step, y=r*H/rows; b.box(step,t*.7,t*.6,M.frame,x+step/2,y+H/rows,Zb+t*.4); if((i+r)%2) hangarStrut(b,M.frame,x,y,Zb+t*.4,x+step,y+H/rows,Zb+t*.4,t*.5); else hangarStrut(b,M.frame,x+step,y,Zb+t*.4,x,y+H/rows,Zb+t*.4,t*.5); } }
  if(c.plan.index<3){ const wy=H*.62, wh=Math.max(1.6,H*.13); for(const s of [-1,1]) for(let i=0;i<n;i++) b.box(.08,wh,D/n*.6,M.glow,s*(W/2-.05),wy,Zb+.4+(D-.8)*(i+.5)/n); for(let i=0;i<m;i++) b.box(W/m*.6,wh,.08,M.glow,-W/2+W*(i+.5)/m,wy,Zb+.06); }
  for(const s of [-1,1]) b.box(t*1.4,H,t*1.4,M.accent,s*(W/2+t*.6),H/2,Zf); b.box(W+t*4,t*1.4,t*1.4,M.accent,0,H+t*.6,Zf); // the doorway; its door has rolled up out of sight
  if(c.plan.index>=1){ const q=R=>{ for(const s of [-1,1]) b.box(.16,.03,Zf-Zb-6,M.accent,s*R,.02,zm+1); }; q(Math.min(W/2-5.5,c.R*2.6+6)); const g=new THREE.RingGeometry(c.R*2.1+1,c.R*2.1+1.25,56); g.rotateX(-Math.PI/2); b.add(g,M.accent,0,.03,0); }
}
function hangarCrew(c){
  const n=c.plan.crew, r=c.R*1.6+1.6; for(let i=0;i<n;i++){ const a=(i+.35)*2.39996, d=r+hangarNoise(i+3)*Math.min(c.W*.24,12), x=Math.sin(a)*d, z=Math.max(c.Zb+3,Math.cos(a)*d+1.5); if(Math.abs(x)<c.W/2-4&&z<c.Zf-2) hangarPerson(c.b,c.M,x,0,z,Math.atan2(-x,-z)+(hangarNoise(i)-.5),i); }
}
const HANGAR_CLOSE_GEAR=['hoist','ladder','scaffold','tower','decks','decks2','lifts','arms','ring','carts']; // rolled back while you build
function buildHangarScene(now,clear){
  const {height,plan,layout}=now, L=HANGAR_LOOKS[plan.look], scene=new THREE.Scene(); scene.background=new THREE.Color(L.sky);
  const wide=layout.R, base=Math.max(.9,Math.min(9,height*.075)), paint=hangarRocketPaint(), rig=hangarRocketGroup(layout,paint); rig.position.y=base; scene.add(rig);
  const mat=(color,r,m)=>new THREE.MeshStandardMaterial({color,roughness:r==null?.75:r,metalness:m||0}), glow=(color,i)=>new THREE.MeshStandardMaterial({color:0x000000,emissive:color,emissiveIntensity:i,roughness:1});
  const M={frame:mat(L.frame,.7,.15),wood:mat(0x94703f,.9),dark:mat(0x2a2f34,.7,.1),steel:mat(0xa8b0b5,.45,.25),paint:mat(0x5d7a70,.7),white:mat(0xe9ecea,.6),accent:mat(L.accent,.6,.05),orange:mat(plan.index>=5?L.frame:0xc4502a,.65,.05),grate:mat(0x7d868b,.8,.1),deck:mat(L.deck,.75),lamp:glow(L.light,1),glow:glow(plan.index<3?0xdcecf5:L.light,.9),screen:glow(0x1c5a80,1),coats:L.coat.map(x=>mat(x,.9)),skin:[0xc99a78,0x7a5238,0xe0b594].map(x=>mat(x,.8)),hat:plan.index>=2?mat(plan.index>=5?0xffffff:0xf0e6c0,.5):null};
  const Zb=-Math.max(plan.d*.36,wide*3+4), c={b:cape3dBatch(),M,L,plan,W:plan.w,H:plan.h,Zb,Zf:Zb+plan.d,D:plan.d,T:height,R:wide,base,has:id=>plan.fittings.some(f=>f.id===id),
    radiusAt:f=>{ const y=f*height, t=layout.items.find(x=>x.kind!=='booster'&&y>=x.y&&y<=x.y+x.h); return f<.2?wide:Math.max(.4,t?Math.max(t.r0,t.r1):wide); }};
  const things=c.b; c.b=cape3dBatch(); hangarShell(scene,c); c.b.flush(scene,false); c.b=things; // the frame casts no shadow, or the roof would stripe the rocket
  plan.fittings.forEach(f=>{ if(!clear||!HANGAR_CLOSE_GEAR.includes(f.id)) HANGAR_BUILD[f.id](c); }); hangarCrew(c); c.b.flush(scene); scene.traverse(o=>{ if(o.material&&[M.glow,M.lamp,M.screen].includes(o.material)) o.receiveShadow=o.castShadow=false; });
  const S=Math.max(plan.w,plan.h), old=plan.index<3; scene.add(new THREE.HemisphereLight(0xffffff,0x9a948a,old?1.6:2.1));
  const key=new THREE.DirectionalLight(L.light,old?1.7:1.6); key.position.set(-S*.35,plan.h*.95,S*.75); key.target.position.set(0,height*.4,0); key.castShadow=true; const sc=key.shadow.camera; sc.left=sc.bottom=-S*.8; sc.right=sc.top=S*.8; sc.near=1; sc.far=S*3; key.shadow.mapSize.set(2048,2048); key.shadow.bias=-.0006; key.shadow.normalBias=.04; scene.add(key,key.target);
  const rim=new THREE.DirectionalLight(0xbfdcf5,.7); rim.position.set(S*.6,plan.h*.7,-S*.2); scene.add(rim);
  const stand=new THREE.Group(); scene.add(stand); hangarDrawStand(c,stand);
  return {scene,rig,stand,paint,layout,plan,ctx:c};
}
/* ---- camera ---- */
// The part of the window the side panels cover, so the rocket stands in the middle of what is left.
function hangarInsets(){ const h=hangar, w=id=>{ const e=$(id); return e&&!e.hidden?e.offsetWidth+14:0; }; return h.mode==='build'?{l:Math.max(w('hangarParts'),w('hangarCards')),r:h.full||outTab()?w('hangarInfo'):0}:{l:0,r:0}; }
function hangarViews(c,aspect){
  const t=Math.tan(25*Math.PI/180), fit=(h,w)=>Math.max(h/2/t,w/2/t/Math.max(.5,aspect||1.6));
  return {hall:{yaw:.34,pitch:.1,dist:fit(c.H*1.02,c.W*1.05)+c.R,ty:c.H*.46}, rocket:{yaw:.36,pitch:.05,dist:fit((c.T+c.base)*1.16,c.R*4)+c.R,ty:(c.T+c.base)*.52}, engines:{yaw:.5,pitch:.02,dist:c.R*3.4+3,ty:c.base+c.R*.5}};
}
// The eye stays off the floor, under the roof and between the walls. The doors are open, so it may back out of the front.
function hangarEye(v,c){
  const cp=Math.cos(v.pitch); let x=v.dist*cp*Math.sin(v.yaw), y=v.ty+v.dist*Math.sin(v.pitch), z=v.dist*cp*Math.cos(v.yaw);
  const s=Math.min(1,(c.W/2-1.2)/Math.max(.01,Math.abs(x)),z<0?(c.Zb+1.2)/z:1); if(z<c.Zf){ x*=s; z*=s; } // behind the door line the walls hold it in
  if(z>c.Zf){ const gap=Math.abs(x)*c.Zf/z, open=c.W*.34; if(gap>open) x*=open/gap; } // outside, always look in through the doorway
  return {x,y:Math.max(1.1,Math.min(z<c.Zf?c.H-1.5:c.H*1.5,y)),z};
}
function hangarLimit(v,c){ v.pitch=Math.max(-.6,Math.min(1.15,v.pitch)); v.dist=Math.max(c.R*1.5+1,Math.min(c.H*2.6,v.dist)); v.ty=Math.max(.6,Math.min(c.H*.92,v.ty)); return v; }
function hangarDraw(){
  const h=hangar; if(!h||!h.renderer) return; h.raf=0; hangarSize(); const c=h.ctx, v=h.view, w=h.want; let moving=false;
  for(const k of ['yaw','pitch','dist','ty']){ const d=w[k]-v[k]; if(Math.abs(d)>(k==='dist'||k==='ty'?.01:.0008)&&!reducedMotion()&&animEnabled){ v[k]+=d*.16; moving=true; } else v[k]=w[k]; }
  const e=hangarEye(v,c); if(h.step&&h.step()) moving=true; h.camera.position.set(e.x,e.y,e.z); h.camera.lookAt(0,v.ty,0); h.renderer.render(h.scene,h.camera); if(h.marks) h.marks(); if(moving) hangarAsk();
}
function hangarAsk(){ if(hangar&&!hangar.raf) hangar.raf=requestAnimationFrame(hangarDraw); } // only draws when something moved
function hangarSize(){
  const h=hangar, s=$('hangarStage'); if(!h||!h.renderer||!h.camera||!s) return; const w=s.clientWidth, t=s.clientHeight; if(w<2||t<2) return; const m=hangarInsets(), key=[w,t,m.l,m.r].join(); if(h.sizeKey===key) return; h.sizeKey=key;
  h.renderer.setSize(w,t,false); h.camera.aspect=w/t; h.camera.setViewOffset(w,t,(m.r-m.l)/2,0,w,t); h.camera.updateProjectionMatrix(); if(h.at&&!h.hold) hangarLook(h.at); hangarAsk();
}
function hangarLook(id){ const h=hangar; if(!h||!h.ctx) return; if(id==='rocket'&&hangarBuilding()) hangarFrame(h.ctx.base+h.ctx.T); else Object.assign(h.want,hangarLimit(hangarViews(h.ctx,h.camera.aspect)[id],h.ctx)); h.at=id; document.querySelectorAll('#hangarView [data-look]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.look===id))); hangarAsk(); }
function hangarMove(dyaw,dpitch,zoom,dy){ const h=hangar; if(!h||!h.ctx) return; const w=h.want; w.yaw+=dyaw; w.pitch+=dpitch; w.dist*=zoom||1; w.ty+=dy||0; hangarLimit(w,h.ctx); document.querySelectorAll('#hangarView [data-look]').forEach(b=>b.setAttribute('aria-pressed','false')); hangarAsk(); }
function hangarInput(el){ // left-drag a part to lift it (hangar-build.js); drag anything else to look around
  let drag=null; el.addEventListener('pointerdown',e=>{ if(hangarGrab(e)) return; drag={x:e.clientX,y:e.clientY,pan:e.shiftKey}; try{ el.setPointerCapture(e.pointerId); }catch(_){} });
  el.addEventListener('pointermove',e=>{ if(!hangar||!hangar.want) return; if(!drag){ hangarHover(e); return; } const dx=e.clientX-drag.x, dy=e.clientY-drag.y; drag.x=e.clientX; drag.y=e.clientY; if(drag.pan) hangarMove(0,0,1,dy*hangar.want.dist*.0014); else hangarMove(-dx*.005,dy*.004); });
  for(const k of ['pointerup','pointercancel']) el.addEventListener(k,()=>{ drag=null; }); el.addEventListener('contextmenu',e=>e.preventDefault());
  el.addEventListener('wheel',e=>{ e.preventDefault(); hangarMove(0,0,Math.exp(Math.max(-120,Math.min(120,e.deltaY))*.0013)); },{passive:false});
}
function hangarDropScene(h){ if(h.scene) h.scene.traverse(o=>{ if(o.geometry) o.geometry.dispose(); for(const m of [].concat(o.material||[])){ if(m.map&&m.map!==cape3dCorrugationTexture._tx) m.map.dispose(); m.dispose(); } }); }
/* ---- the screen ---- */
function hangarCaptionHTML(now){
  const p=now.plan, n=state.stages.length, newest=p.latest;
  return `<b>${p.name}, ${state.year}</b><span>Your rocket: about ${Math.round(now.height)} m tall, ${n} stage${n===1?'':'s'}. The roof is ${Math.round(p.h)} m up.</span>${newest?`<span>Newest addition: ${newest.name.charAt(0).toLowerCase()+newest.name.slice(1)}.</span>`:''}`;
}
let _hangarFailed=false; // no 3D here: the bench keeps its flat drawing
function hangarStart(){
  const home=$('hangarHome'); if(hangar) return true; if(_hangarFailed||!cape3dAvailable()||!home||!home.appendChild) return false;
  const v=document.createElement('section'); v.id='hangarView'; v.className='hangar-view'; v.setAttribute('aria-label','The hangar');
  v.innerHTML=`<div class="hangar-bar"><span class="vehpop-title hangar-title" id="hangarTitle"></span><span class="hangar-where" id="hangarWhere"></span>${[['hall','Whole hall'],['rocket','Rocket'],['engines','Engines']].map(([id,t])=>`<button class="btn ghost" type="button" data-look="${id}" aria-pressed="false" onclick="hangarLook('${id}')">${t}</button>`).join('')}<button class="btn" type="button" id="hangarBuildBtn" onclick="hangarSetMode(hangar.mode==='build'?'look':'build')"></button><button class="btn" type="button" id="hangarLanderBtn" onclick="showLanderShop()" hidden>Lander</button><button class="btn" type="button" id="hangarCraftBtn" onclick="showCraftShop()" hidden>Satellite</button><span class="vehpop-hint" id="hangarHint"></span><button class="btn hangar-end" type="button" id="hangarFullBtn" onclick="hangarFull(!hangar.full)">Full screen</button></div><div class="hangar-body"><div class="hangar-stage" id="hangarStage"></div><aside class="hangar-parts" id="hangarParts" aria-label="Parts" hidden></aside><aside class="hangar-parts hangar-cards" id="hangarCards" aria-label="Payload, look and saved designs" hidden><div id="hangarCardTabs"></div><div data-cards="load"></div><div data-cards="keep"></div></aside><aside class="hangar-info" id="hangarInfo" aria-label="Your rocket" hidden></aside><div class="hangar-say" id="hangarSay" role="status" aria-live="polite"></div></div><div class="hangar-note" id="hangarNote" hidden></div>`;
  const h=hangar={raf:0,mode:'build',full:false}; home.appendChild(v); $('benchV2').classList.add('hall'); hangarCardsIn();
  try{
    const renderer=h.renderer=new THREE.WebGLRenderer({antialias:true}); if('outputColorSpace' in renderer) renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,Math.max(1,cape3dGraphicsTier(gfxQualityPref()).pixelRatio))); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap;
    const el=renderer.domElement, stage=$('hangarStage'); el.tabIndex=0; el.setAttribute('role','img'); el.setAttribute('aria-label','Your rocket in the hangar. Arrow keys look around, plus and minus move closer or back.'); stage.appendChild(el); hangarInput(el);
    Object.assign(h,buildHangarScene(hangarNow(),true),{camera:new THREE.PerspectiveCamera(50,1.6,.1,4000)}); const V=hangarViews(h.ctx,1.6); h.view=Object.assign({},V.hall); h.want=Object.assign({},V.hall); // the first look settles in from the whole hall
    if(typeof ResizeObserver==='function'){ h.watch=new ResizeObserver(()=>{ if(hangar===h) hangarSize(); }); h.watch.observe(stage); } else window.addEventListener('resize',hangarSize);
    hangarSetMode('build'); return true;
  }catch(e){ console.warn('hangar',e); _hangarFailed=true; closeHangar(); return false; }
}
// Called by every bench render. True when the hangar is the bench. Only what changed is drawn again.
function hangarSync(msg){
  if(!hangarStart()) return false; const h=hangar; if(h.hold) return true; // never pull a held part out of someone's hand
  const now=hangarNow(), id=hangarHallId(now.plan.year), key=hangarRocketKey(now), hall=id!==h.hallId||now.plan.h>h.plan.h+.01, rocket=key!==h.key, was=h.plan;
  if(hall||(rocket&&h.mode==='look')) hangarRebuild(); else if(rocket){ hangarShowRocket(now.build,true); hangarFloor(); h.key=key; }
  if(h.sel&&!buildPart(now.build,h.sel)) h.sel=null; hangarLabels(now); hangarPanels(); if((hall||rocket)&&h.at==='rocket') hangarLook('rocket'); hangarSize();
  if(now.plan.index!==was.index) hangarSay(`Your engineers have a new building: the ${now.plan.name.toLowerCase()}.`); else if(now.plan.latest&&was.latest&&now.plan.latest.id!==was.latest.id) hangarSay(`New in the hangar: ${now.plan.latest.name.charAt(0).toLowerCase()+now.plan.latest.name.slice(1)}.`); else if(msg) hangarSay(msg);
  return true;
}
function hangarHallId(year){ const p=hangarPlan(year,[]); return [p.index,p.h,...p.fittings.map(f=>f.id)].join(); }
function hangarRocketKey(now){ return JSON.stringify([now.build.parts.map(p=>[p.uid,p.defId,p.sym,p._engOverride,p._propOverride,p._countOverride,p._diaOverride]),now.build.links,state.outside,backKitOf(),outTab(),hangarDress(),curLivery(),state.company]); }
function hangarLabels(now){ const m=curMission(); $('hangarTitle').textContent=(curLivery().name||'').trim()||(m?m.name:'Your rocket'); $('hangarWhere').textContent=`${now.plan.name}, ${state.year}`; $('hangarNote').innerHTML=hangarCaptionHTML(now); }
function hangarFull(on){ // the same hall, moved between the bench page and the whole window
  const h=hangar, v=$('hangarView'); if(!h||h.full===!!on) return; if(h.hold){ if(h.end) h.end(); hangarCancel(); } h.full=!!on; if(on) closeOtherPopouts(null);
  (on?document.body:$('hangarHome')).appendChild(v); v.classList.toggle('full',h.full); if(on){ v.setAttribute('role','dialog'); v.setAttribute('aria-modal','true'); } else { v.removeAttribute('role'); v.removeAttribute('aria-modal'); }
  $('hangarFullBtn').textContent=on?'Back to the bench':'Full screen'; hangarPanels(); hangarSize(); $('hangarFullBtn').focus({preventScroll:true});
}
function openHangar(){ if(hangarStart()) hangarFull(true); }
function hangarRest(){ const h=hangar; if(!h) return; if(h.hold){ if(h.end) h.end(); hangarCancel(); } if(h.full) hangarFull(false); } // leaving Engineering
function closeHangar(){
  const h=hangar; if(!h) return; if(h.end) h.end(); if(h.hold) hangarLetGo(); hangar=null; if(h.raf) cancelAnimationFrame(h.raf); if(h.watch) h.watch.disconnect(); window.removeEventListener('resize',hangarSize);
  hangarDropScene(h); if(h.renderer){ h.renderer.dispose(); try{ h.renderer.forceContextLoss(); }catch(e){} } hangarCardsOut(); const v=$('hangarView'); if(v) v.remove(); const b=$('benchV2'); if(b) b.classList.remove('hall');
}
document.addEventListener('keydown',function(e){
  const h=hangar; if(!h||state.tab!=='bench'||(!h.full&&modalOpen())) return; const k=e.key, a=document.activeElement, inside=!!(a&&a.closest&&a.closest('#hangarView')); if(!h.full&&!inside&&!h.hold) return; // in the page, keys belong to the page until the hangar has focus
  if(hangarBuildKey(e)){ e.preventDefault(); e.stopPropagation(); return; } if(e.ctrlKey||e.metaKey||e.altKey) return;
  if(k==='Tab'){ if(!h.full) return; const all=[...document.querySelectorAll('#hangarView button,#hangarView input,#hangarView canvas')].filter(b=>!b.disabled&&b.offsetParent), i=all.indexOf(a); if(all.length) all[(i+(e.shiftKey?-1:1)+all.length)%all.length].focus(); e.preventDefault(); }
  else if(k==='Escape'){ if(!h.full) return; hangarFull(false); e.preventDefault(); }
  else if(k==='Enter'||k===' '||(a&&a.type==='range'&&/^Arrow|Page|Home|End/.test(k))){ e.stopPropagation(); return; } // the focused button's own
  else { const step={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.08],ArrowDown:[0,-.08],'+':[0,0,.88],'=':[0,0,.88],'-':[0,0,1.14],PageUp:[0,0,1,2],PageDown:[0,0,1,-2]}[k]; if(step){ hangarMove(...step); e.preventDefault(); } else if(!h.full) return; }
  e.stopPropagation(); // the bench's shortcuts wait until you are back
},true);
