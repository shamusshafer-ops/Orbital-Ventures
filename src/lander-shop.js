/* ---------- OV-B1: the lander workshop ----------
   Pick a part, point at the lander, click. The rules and the numbers live in lander.js; this file only shows and edits state.lander.
   landerGeos() also dresses the craft in the landing view, so what stands here is what comes down on the Moon. */
const landerKitArt=()=>typeof window!=='undefined'&&window.__OV_LANDER_KIT__||null;
function landGeo(p){ // one packed mesh from Blender
  const g=new THREE.BufferGeometry(), P=new Int16Array(LAND_BYTES(p.p)), F=new Float32Array(P.length), N=new Int8Array(LAND_BYTES(p.n)), Q=new Float32Array(P.length); for(let i=0;i<P.length;i++) F[i]=P[i]/2000; for(let i=0,j=0;i<N.length;i+=4,j+=3){ Q[j]=N[i]/127; Q[j+1]=N[i+1]/127; Q[j+2]=N[i+2]/127; }
  g.setAttribute('position',new THREE.BufferAttribute(F,3)); g.setAttribute('normal',new THREE.BufferAttribute(Q,3)); g.setAttribute('skin',new THREE.BufferAttribute(F.slice(),3)); g.setAttribute('skinN',new THREE.BufferAttribute(Q.slice(),3)); /* the shape as modelled, for partSkin */ g.setIndex(new THREE.BufferAttribute(new Uint16Array(LAND_BYTES(p.i)),1)); for(const q of p.g) g.addGroup(...q);
  if(p.j){ const of=new Uint8Array(N.length/4), was=g.applyMatrix4; for(let i=0;i<of.length;i++) of[i]=N[i*4+3]; const J=g.userData.joints={k:p.j.k,j:p.j,of,place:new THREE.Matrix4()}; g.applyMatrix4=function(M){ J.place.premultiply(M); return was.call(this,M); }; } /* made of pieces: joints.js */ return g;
}
/* Where the drawn hull really is at this angle and height, found once with a ray. */
const _landerHits={};
function landerSkin(design,on,a,y){
  const id=on==='base'?design.base:design.cabin, key=[id,on,Math.round(a*2),Math.round(y*50)].join(); if(key in _landerHits) return _landerHits[key]; const o=_landerHits[id]||(_landerHits[id]=new THREE.Mesh(landGeo(landerKitArt().parts[id]),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}))), t=a*Math.PI/180, ray=new THREE.Raycaster();
  if(on==='deck'){ ray.set(new THREE.Vector3(y*Math.cos(t),9,y*Math.sin(t)),new THREE.Vector3(0,-1,0)); const h=ray.intersectObject(o)[0]; return _landerHits[key]=Math.min(h?h.point.y:9,LANDER_CABINS[design.cabin].top+.12); }
  ray.set(new THREE.Vector3(6*Math.cos(t),y,6*Math.sin(t)),new THREE.Vector3(-Math.cos(t),0,-Math.sin(t))); const h=ray.intersectObject(o)[0], r=(on==='base'?LANDER_BASES:LANDER_CABINS)[id].r(a); return _landerHits[key]=h?clampA(Math.hypot(h.point.x,h.point.z),r*.6,r+.1):r;
}
/* Is this mesh structure, so made of the design's material? The hulls are, and every `frame` part. */
const landerFramed=(design,name,uid)=>/^(descent|ascent)$/.test(name)||!!uid&&(LANDER_PARTS[(design.parts.find(p=>p.uid===uid)||{}).def]||{}).of==='frame';
/* Every mesh of a design, in place: [name, geometry, uid]. `low` is how far the feet are above the stock footpads. */
function landerGeos(design,low){
  const K=landerKitArt().parts, up=new THREE.Matrix4().makeTranslation(0,-(low||0),0), out=[['descent',landGeo(K[design.base]).applyMatrix4(up),null],['ascent',landGeo(K[design.cabin]).applyMatrix4(up),null],['bell',landGeo(K.bell).applyMatrix4(up),null]]; for(const p of design.parts) out.push(...landerPartGeos(design,p,low)); return out;
}
function landerPartGeos(design,p,low){
  const out=[]; for(let i=0;i<p.n;i++){ const a=(p.a+360*i/p.n)%360, t=a*Math.PI/180, s=landerSkin(design,p.on,a,p.y), r=p.on==='deck'?p.y:s, M=new THREE.Matrix4().makeRotationY(-t).setPosition(r*Math.cos(t),(p.on==='deck'?s:p.y)-(low||0),r*Math.sin(t)); out.push([`${p.def}_${p.uid}_${i}`,landGeo(landerKitArt().parts[p.def]).applyMatrix4(M),p.uid]); if(p.def==='ladder'){ const g=out[out.length-1][1]; if(g.userData.joints){ g.userData.joints.leg=ladderLeg(design,a); legPose(g,0); } } } return out;
}

/* --- finding room --- */
/* The free place that leaves the lander best balanced, or null. */
function landerRoom(design,def,n){
  let best=null, score=Infinity; for(const on of LANDER_PARTS[def].on){ const [lo,hi]=def==='ladder'?[2.9,2.9]:landerSpan(design,def,on), ys=LANDER_PARTS[def].reach?[LANDER_LEG_DROP]:def==='ladder'?[2.9]:on==='deck'?[.8,.4]:[(lo+hi)/2,hi,lo];
    for(const y of ys) for(let a=0;a<360/n;a+=15){ const p={uid:'new',def,on,a,y:Math.round(y*100)/100,n}; if(landerRefuses(design,p)) continue; const off=n===1?landerFacts(Object.assign({},design,{parts:design.parts.concat([p])}),12).off:[0,0], s=Math.hypot(...off)*10+(def==='ladder'?a/100:a/3600)+(on===LANDER_PARTS[def].on[0]?0:.3); if(s<score-1e-9){ score=s; best=p; } } } return best;
}
const landerUid=d=>{ let i=1; while(d.parts.some(p=>p.uid==='p'+i)) i++; return 'p'+i; };
function landerPut(d,def,n){ const D=LANDER_PARTS[def]; if(!landerOpen(D)||!landerFits(D,d)) return false; const p=landerRoom(d,def,n); if(!p) return false; d.parts.push(Object.assign(p,{uid:landerUid(d)})); return true; }
/* Everything the stay needs, with some to spare. The best that research allows goes on first; a pair of cans follows if that falls short. */
const LANDER_PACKS={o2:['garden','o2_maker','o2_cryo','o2_bottle'],co2:['scrubber','co2_box'],water:['recycler','water_tank'],power:['battery_li','fuel_cell','battery','rtg','solar']};
function landerPack(design){
  const d=landerCopy(design); for(let i=0;i<16;i++){ const l=landerStay(d), k=Object.keys(l.lasts).filter(q=>l.lasts[q]<l.stay*(l.robot?1:LANDER_SPARE+.05)).sort((a,b)=>l.lasts[a]-l.lasts[b]).map(q=>q==='o2'&&d.parts.some(p=>p.def==='o2_maker')?'water':q)[0]; if(!k) break; // made from water
    const long=l.stay>4||k==='power', want=LANDER_PACKS[k].filter(id=>(long||!/garden|o2_maker/.test(id))&&!(LANDER_PARTS[id].max&&d.parts.some(p=>p.def===id))); if(k==='power'&&l.stay>5) want.sort((a,b)=>/rtg|solar/.test(b)-/rtg|solar/.test(a)); if(!want.some(id=>landerPut(d,id,1))) break; } return d;
}
/* A sound lander from what research allows. */
function landerDesign(bot){
  const ok=id=>landerOpen(LANDER_PARTS[id]), stock=bot?ROBOT_STOCK:LANDER_STOCK, mass=landerFacts(stock,landMass(landerBenchEnv(stock),{prop:0})).mass, mat=partBestMat(), made=mat==='metal'?null:{mat}; let d;
  if(bot){ d={base:'base_ring',cabin:LANDER_CABINS.body_deck.research&&landerOpen(LANDER_CABINS.body_deck)?'body_deck':'body_return',parts:[],stay:ROBOT_DAYS,...made}; const n=mass>8?4:0; d.parts.push({uid:'p1',def:n?'leg_std':'leg_small',on:'base',a:0,y:LANDER_LEG_DROP,n:4}); landerPut(d,'rcs_pod',4); for(const id of ['arm',ok('lidar')?'lidar':'radar','dish','minirover','spectro','seismo','reflector']) landerPut(d,id,1); if(!ok('lidar')) for(const id of ['camera','lamp']) landerPut(d,id,1); return landerPack(d); }
  d={base:'base_oct',cabin:'cabin_std',parts:[],stay:ok('scrubber')?3:2,...made}; const leg=ok('leg_long')?'leg_long':ok('leg_wide')&&mass<28?'leg_wide':mass>28?'leg_heavy':'leg_std'; d.parts.push({uid:'p1',def:leg,on:'base',a:0,y:LANDER_LEG_DROP,n:mass>46?6:4}); d.parts.push({uid:'p2',def:'rcs_quad',on:'cabin',a:45,y:4.35,n:4});
  landerPut(d,'ladder',1); landerPut(d,ok('lidar')?'lidar':'radar',1); landerPut(d,'dish',1); const lean=landerPack(d); for(const id of ['science','science','science','spectro','seismo','reflector']) landerPut(lean,id,1); if(!ok('lidar')) for(const id of ['camera','lamp']) landerPut(lean,id,1); return landerPack(lean);
}
/* How long each supply lasts, drawn against the stay. */
function landerLifeHTML(design){
  const l=landerStay(design); return `<div class="life">${Object.entries(LANDER_SUPPLIES).filter(([k])=>k in l.lasts).map(([k,name])=>{ const v=l.lasts[k], low=v<l.stay, thin=!l.robot&&!low&&v<l.stay*LANDER_SPARE, end=Math.max(l.stay*2,4), w=Math.min(100,100*(v===Infinity?end:v)/end); return `<div class="life-row${low?' bad':thin?' thin':''}"><span>${name}</span><i><b style="width:${w.toFixed(0)}%"></b><u style="left:${(100*l.stay/end).toFixed(0)}%"></u></i><em>${landDays(v)}</em></div>`; }).join('')}<p>${l.real<l.stay?`${LANDER_SUPPLIES[l.first]} runs out first. They get ${landDays(l.real)} of the ${l.stay} planned.`.replace('They get',l.robot?'It gets':'They get'):`Enough for ${landDays(l.stay)} on the surface.${l.spare<LANDER_SPARE&&!l.robot?` Little to spare: ${LANDER_SUPPLIES[l.first].toLowerCase()}.`:''}`} The line marks the end of the stay.</p></div>`;
}

/* --- the workshop --- */
let landerShop=null;
const shopDesign=()=>landerShop.design, shopSay=t=>{ const e=$('shopSay'); if(e) e.textContent=t||''; };
function showLanderShop(own){ /* own: the robot lander of a ship with no mission (OV-X7a) */
  if(!guardOrdinaryAction('Vehicle redesign')) return false; if(!threeOK()||!landerKitArt()){ announceAction('The lander workshop needs 3D graphics, which this browser has turned off.'); return false; }
  const bot=own===true||own!=='crew'&&state.activeMission==='sample_return'; if(!own&&bot&&!landerFlown(landerMission(true))){ if(!state.research.lunar_lander){ announceAction('A robot lander needs Lunar Lander research.'); return false; } setArchitecture('sample_return','lander'); announceAction('Lunar Sample Return now flies your own robot lander.'); }
  if(!own&&!landerFlown(landerMission(bot))){ announceAction('The direct route lands the whole ship, so there is no lander to build.'); return false; }
  closeLanderShop(); landerShop={bot,own:!!own,group:landerShopGroup,design:landerCopy(bot?state.robot||ROBOT_STOCK:state.lander),undo:[],redo:[],sel:null,hold:null,yaw:.7,pitch:.3,far:15,place:landerShopPlace,trial:null}; activeModal=null;
  showModal(`<div class="shop"><div class="shop-side" id="shopParts"></div><div class="shop-mid"><div id="shopView"></div><div class="shop-bar" id="shopBar"></div><div class="shop-say" id="shopSay" aria-live="polite"></div></div><div class="shop-side" id="shopFacts"></div></div>`,'land-full'); shopOpenView(); shopDraw(); return true;
}
let landerShopPlace='tranquility', landerShopGroup='Hull';
function shopGroup(g){ landerShop.group=landerShopGroup=g; shopDraw(); $('shopParts').scrollTop=0; }
function shopPack(){ const S=landerShop, d=landerPack(S.design), l=landerStay(d), n=d.parts.length-S.design.parts.length, done=l.spare>=(S.bot?1:LANDER_SPARE); if(n) shopKeep(d,done?`Packed for ${landDays(l.stay)}: ${n} more part${n>1?'s':''}.`:`Packed what fits. ${LANDER_SUPPLIES[l.first]} still lasts only ${landDays(l.lasts[l.first])}.`); else shopSay('There is no room for more. Take something off, or stay for less time.'); }
function shopStay(n){ const S=landerShop; shopKeep(Object.assign(landerCopy(S.design),{stay:+n}),''); }
function shopFuel(){ const S=landerShop; if(!guardOrdinaryAction('Vehicle redesign')) return; const f=landerFuel(S.design); setDescentProp(f.down); setAscentProp(f.up); shopBuild(); shopDraw(); shopSay(`Fuel sized for this lander: ${f.down.toFixed(1)} t down, ${f.up.toFixed(1)} t up, with 8% to spare.`); }
function closeLanderShop(){ const S=landerShop; if(!S) return; landerShop=null; cancelAnimationFrame(S.raf); document.removeEventListener('keydown',S.key,true); try{ S.scene.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); [S.mats,...Object.values(S.skins)].flat().forEach(m=>m.dispose()); S.env.dispose(); S.gl.renderLists.dispose(); }catch(e){} }
function shopDone(){ closeLanderShop(); hideModal(); render(); }
const landerIsStock=d=>{ const f=x=>JSON.stringify([x.base,x.cabin,x.parts.map(p=>[p.def,p.on,p.a,p.y,p.n]).sort()]); const n=landerRobot(d)?ROBOT_DAYS:LANDER_DAYS; return f(d)===f(landerStockOf(d))&&partMat(d.mat)==='metal'&&(d.stay||n)===n; };
function shopKeep(d,text){ // every change goes through here
  const S=landerShop; if(!guardOrdinaryAction('Vehicle redesign')) return false; S.undo.push(S.design); if(S.undo.length>60) S.undo.shift(); S.redo=[]; shopSet(d); shopSay(text); return true;
}
function shopSet(d){ const S=landerShop; S.design=d; state[S.bot?'robot':'lander']=landerIsStock(d)?null:landerCopy(d); if(S.sel&&!d.parts.some(p=>p.uid===S.sel)) S.sel=null; shopBuild(); shopDraw(); }
function shopUndo(back){ const S=landerShop, from=back?S.undo:S.redo, to=back?S.redo:S.undo; if(!from.length||!guardOrdinaryAction('Vehicle redesign')) return; shopDrop(); to.push(S.design); shopSet(from.pop()); shopSay(back?'Undone.':'Done again.'); }
const shopWith=(d,p)=>Object.assign(landerCopy(d),{parts:d.parts.filter(q=>q.uid!==p.uid).concat([p])});
/* A new hull must still carry the parts: what no longer fits is taken off and named. */
function shopMake(mat){ if(partKnown(PART_MATERIALS[mat].research)) shopKeep(Object.assign(landerCopy(landerShop.design),{mat:mat==='metal'?undefined:mat}),`${PART_MATERIALS[mat].name} it is.`); }
function shopHull(kind,id){
  const S=landerShop, t=(kind==='base'?LANDER_BASES:LANDER_CABINS)[id]; if(!t||!landerOpen(t)||!landerFits(t,S.design)||S.design[kind]===id) return; shopDrop(); const d=Object.assign(landerCopy(S.design),{[kind]:id,parts:[]}), lost=[];
  for(const p of S.design.parts){ const q=Object.assign({},p), [lo,hi]=p.def==='ladder'?[2.9,2.9]:landerSpan(d,p.def,p.on); q.y=Math.round(clampA(p.y,lo,hi)*100)/100; if(landerRefuses(d,q)) lost.push(partLow(LANDER_PARTS[p.def].name)); else d.parts.push(q); } shopKeep(d,`${t.name}.${lost.length?` Taken off, no room: ${lost.join(', ')}.`:''}`);
}
const shopMany=def=>LANDER_PARTS[def].reach||def==='rcs_quad'||def==='rcs_pod'?4:LANDER_PARTS[def].fuel?2:1;
function shopTake(def,key){ // from the list
  const S=landerShop, d=LANDER_PARTS[def]; if(!landerOpen(d)) return shopSay(landerRefuses(S.design,{uid:'x',def,on:d.on[0],a:0,y:2,n:1})); if(key){ const p=landerRoom(S.design,def,shopMany(def))||landerRoom(S.design,def,1); if(!p) return shopSay(`No room for it: ${partLow(d.name)}. Take something off first.`); p.uid=landerUid(S.design); S.sel=p.uid; return shopKeep(shopWith(S.design,p),`${d.name} added. Arrow keys move it.`); }
  if(S.hold&&S.hold.p.def===def&&!S.hold.moving) return shopDrop(); shopHold({uid:landerUid(S.design),def,on:null,a:0,y:0,n:d.max===1?1:shopMany(def)},false);
}
function shopHold(p,moving){ const S=landerShop; shopDrop(); S.hold={p:Object.assign({},p),moving,ok:false}; S.sel=null; if(moving) shopBuild(); shopSay(`${LANDER_PARTS[p.def].name}: point at the lander and click. ${LANDER_PARTS[p.def].on.length>1?'It':'It only'} goes on the ${LANDER_PARTS[p.def].on.join(' or the ')}. Shift for fine steps.`); shopDraw(); }
function shopDrop(){ const S=landerShop; if(!S||!S.hold) return; const m=S.hold.moving; S.hold=null; shopGhost(); if(m) shopBuild(); shopSay(''); shopDraw(); }
function shopSym(n){ const S=landerShop; if(S.hold){ S.hold.p.n=n; shopGhost(); shopDraw(); return; } const p=S.design.parts.find(q=>q.uid===S.sel); if(!p) return; const q=Object.assign({},p,{n}), no=landerRefuses(S.design,q); if(no) return shopSay(no); shopKeep(shopWith(S.design,q),''); }
function shopNudge(da,dy){ const S=landerShop, p=S.design.parts.find(q=>q.uid===S.sel); if(!p) return; for(let i=1;i<=24;i++){ const [lo,hi]=landerSpan(S.design,p.def,p.on), q=Object.assign({},p,{a:(p.a+da*i+720)%360,y:p.def==='ladder'?2.9:Math.round(clampA(p.y+dy*i,lo,hi)*100)/100}); if(!landerRefuses(S.design,q)){ if(q.a!==p.a||q.y!==p.y) shopKeep(shopWith(S.design,q),''); return; } } }
function shopRemove(){ const S=landerShop, p=S.design.parts.find(q=>q.uid===S.sel); if(p) shopKeep(Object.assign(landerCopy(S.design),{parts:S.design.parts.filter(q=>q!==p)}),`${LANDER_PARTS[p.def].name}: taken off.`); }
function shopFly(){ // practice in the real thing, with nothing at stake
  const S=landerShop, env=landerBenchEnv(S.bot||state.lander?S.design:null); env.place=S.place; const m=asFlown(landerMission(S.bot)); closeLanderShop(); _landing={shop:true,ctx:{m},data:{env,started:false,cmds:[]},env,ops:{},key:'',cmds:[],s:null,practice:true,run:false,hand:false,lever:0,out:0,held:{},tap:{}}; landingBegin(true);
}

/* --- the 3D view --- */
let shopRenderer=null; // one for every visit: browsers allow a page only a few
function shopOpenView(){
  const S=landerShop, host=$('shopView'), gl=S.gl=shopRenderer||(shopRenderer=new THREE.WebGLRenderer({antialias:true})); gl.setPixelRatio(Math.min(2,window.devicePixelRatio||1)); gl.shadowMap.enabled=true; gl.toneMapping=THREE.ACESFilmicToneMapping; host.appendChild(gl.domElement); const V=S.scene=new THREE.Scene(); V.background=new THREE.Color(0x1b232c); S.cam=new THREE.PerspectiveCamera(34,1,.1,200);
  const room=new THREE.Scene(), wall=(c,k)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.BackSide}); room.add(new THREE.Mesh(new THREE.BoxGeometry(20,12,20),[wall(0x8fa3b5,.6),wall(0x8fa3b5,.35),wall(0xffffff,.9),wall(0x50565c,.4),wall(0x8fa3b5,.5),wall(0x5a6b7a,.4)])); for(const x of [-5,0,5]){ const l=new THREE.Mesh(new THREE.BoxGeometry(1.2,.1,14),new THREE.MeshBasicMaterial({color:new THREE.Color(9,8.6,8)})); l.position.set(x,5.6,0); room.add(l); }
  const pm=new THREE.PMREMGenerator(gl); S.env=pm.fromScene(room,.03).texture; pm.dispose(); V.environment=S.env; const kit=landerKitArt().mats, make=i=>{ const [n,r,g,b,rough,metal]=kit[i]; return new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(r,g,b),roughness:rough,metalness:metal,flatShading:false}); }; S.mats=kit.map((_,i)=>make(i)); S.skins={}; S.skin=mat=>S.skins[mat]||(S.skins[mat]=partSkinned(kit.map(m=>m[0]),S.mats,make,mat,1)); S.ghostOk=new THREE.MeshBasicMaterial({color:0x7fdc93,transparent:true,opacity:.55}); S.ghostNo=new THREE.MeshBasicMaterial({color:0xff6a55,transparent:true,opacity:.5}); S.glow=new THREE.MeshBasicMaterial({color:0x63d2ff,transparent:true,opacity:.35,depthWrite:false}); S.mats.push(S.ghostOk,S.ghostNo,S.glow);
  const sun=new THREE.DirectionalLight(0xfff4e2,2.2); sun.position.set(6,12,-7); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7}); sun.shadow.bias=-.0008; V.add(sun); const floor=new THREE.Mesh(new THREE.CircleGeometry(16,64),new THREE.MeshStandardMaterial({color:0x4a535c,roughness:.9})); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; V.add(floor); const grid=new THREE.PolarGridHelper(8,24,8,64,0x6b7884,0x59646e); grid.position.y=.004; V.add(grid);
  const nose=new THREE.Mesh(new THREE.ConeGeometry(.28,.8,3),new THREE.MeshBasicMaterial({color:0x7bcff0})); nose.rotation.z=-Math.PI/2; nose.position.set(6.4,.05,0); nose.scale.y=1; nose.scale.x=.1; V.add(nose); S.rig=new THREE.Group(); S.marks=new THREE.Group(); S.ghost=new THREE.Group(); V.add(S.rig,S.marks,S.ghost); shopBuild();
  const el=host; let down=null; el.addEventListener('pointerdown',e=>{ if(e.button) return; el.setPointerCapture(e.pointerId); const h=S.hold?null:shopPick(e); down={x:e.clientX,y:e.clientY,uid:h&&h.uid,moved:false}; });
  el.addEventListener('pointermove',e=>{ if(down&&(down.moved||Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)){ if(!down.moved){ down.moved=true; const p=down.uid&&S.design.parts.find(q=>q.uid===down.uid); if(p){ shopHold(p,true); down.lift=true; } } if(!down.lift){ S.yaw-=(e.clientX-down.x)*.008; S.pitch=clampA(S.pitch+(e.clientY-down.y)*.006,-.08,1.45); down.x=e.clientX; down.y=e.clientY; } } if(S.hold&&(!down||down.lift)) shopPoint(e); else if(!down){ const h=shopPick(e); el.style.cursor=h&&h.uid?'pointer':'grab'; } });
  el.addEventListener('pointerup',e=>{ const d=down; down=null; if(!d) return; if(S.hold&&(!d.moved||d.lift)){ shopPoint(e); shopPlace(e.ctrlKey&&!S.hold.moving); } else if(!d.moved){ S.sel=d.uid||null; shopBuild(); shopDraw(); } }); el.addEventListener('pointercancel',()=>{ down=null; });
  el.addEventListener('wheel',e=>{ e.preventDefault(); S.far=clampA(S.far*(1+Math.sign(e.deltaY)*.09),6,30); },{passive:false});
  S.key=e=>{ if(landerShop!==S||!el.isConnected) return; const k=e.key, typing=/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement||{}).tagName||''), eat=()=>{ e.preventDefault(); e.stopImmediatePropagation(); };
    if(k==='Escape'){ eat(); if(S.hold) shopDrop(); else if(S.sel){ S.sel=null; shopBuild(); shopDraw(); } else shopDone(); return; } if((e.ctrlKey||e.metaKey)&&/^[zy]$/i.test(k)){ eat(); shopUndo(/z/i.test(k)&&!e.shiftKey); return; } if(typing||e.ctrlKey||e.metaKey||e.altKey) return; if(/^l$/i.test(k)){ eat(); if(!e.repeat) shopFold(); return; }
    if((k==='Delete'||k==='Backspace')&&S.sel){ eat(); shopRemove(); } else if(/^Arrow/.test(k)&&S.sel){ eat(); const f=e.shiftKey?5:15; shopNudge(k==='ArrowLeft'?-f:k==='ArrowRight'?f:0,k==='ArrowUp'?.1:k==='ArrowDown'?-.1:0); } else if(/^[1-8]$/.test(k)&&(S.hold||S.sel)){ eat(); if(k!=='7'&&k!=='5') shopSym(+k); } }; document.addEventListener('keydown',S.key,true);
  const tick=()=>{ if(landerShop!==S) return; if(!el.isConnected){ closeLanderShop(); return; } S.raf=requestAnimationFrame(tick); shopMove(S); const w=host.clientWidth, h=host.clientHeight; if(!w||!h) return; if(S.w!==w||S.h!==h){ S.w=w; S.h=h; gl.setSize(w,h); S.cam.aspect=w/h; S.cam.updateProjectionMatrix(); } const c=Math.cos(S.pitch); S.cam.position.set(Math.cos(S.yaw)*c*S.far,2.8+Math.sin(S.pitch)*S.far,Math.sin(S.yaw)*c*S.far); if(S.cam.position.y<.3) S.cam.position.y=.3; S.cam.lookAt(0,2.7,0); gl.render(V,S.cam); }; S.raf=requestAnimationFrame(tick);
}
/* The legs on their way in or out, and the dish looking round for the Earth. */
function shopMove(S){
  const dt=jointsClock(S), to=S.folded?1:0, was=S.fold||0, calm=reducedMotion(); if(was!==to){ S.fold=calm?to:to>was?Math.min(1,was+dt/LEG_TIME):Math.max(0,was-dt/LEG_TIME); for(const o of S.rig.children) if(o.material!==S.glow) legPose(o.geometry,S.fold); } legsHear(S,'shop',S.fold||0);
  const a=calm?.7:performance.now()/9000; dishesAim(S.rig,[Math.cos(a)*.75,Math.sin(a)*.75,.62],calm?9:dt);
}
function shopFold(){ const S=landerShop; if(!S.design.parts.some(p=>LANDER_PARTS[p.def].reach)) return shopSay('It has no legs to fold.'); shopDrop(); S.sel=null; S.folded=!S.folded; shopBuild(); shopDraw(); shopSay(S.folded?'Legs in, as it rides on the rocket.':'Hooks off. The legs swing out, slide down and lock.'); }
const shopClear=g=>{ for(const o of g.children.slice()){ g.remove(o); if(o.geometry) o.geometry.dispose(); } };
function shopBuild(){
  const S=landerShop, d=S.hold&&S.hold.moving?Object.assign({},S.design,{parts:S.design.parts.filter(p=>p.uid!==S.hold.p.uid)}):S.design, env=landerBenchEnv(d), b=env.build; S.low=b.feet.length?b.low:0; shopClear(S.rig); shopClear(S.marks); S.rig.userData.dishes=null;
  for(const [name,g,uid] of landerGeos(d,S.low)){ const o=new THREE.Mesh(g,landerFramed(d,name,uid)?S.skin(partMat(d.mat)):S.mats); o.castShadow=o.receiveShadow=true; o.userData={uid,name}; legPose(g,S.fold||0); S.rig.add(o); if(uid&&uid===S.sel){ const q=new THREE.Mesh(g.clone().applyMatrix4(new THREE.Matrix4()),S.glow); q.scale.setScalar(1.002); q.userData={uid}; q.geometry.clearGroups(); S.rig.add(q); } }
  const line=(P,c)=>{ const o=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(P),new THREE.LineBasicMaterial({color:c})); S.marks.add(o); }, good=b.tip>=21?0x7fdc93:b.tip>=14?0xffbe5a:0xff6a55; if(b.feet.length>2) line(landerHull(b.feet.map(f=>f.slice())).map(f=>new THREE.Vector3(f[0],.02,f[1])),good);
  const dot=new THREE.Mesh(new THREE.CircleGeometry(.13,24),new THREE.MeshBasicMaterial({color:good})); dot.rotation.x=-Math.PI/2; dot.position.set(b.com[0],.03,b.com[2]); S.marks.add(dot); S.env_=env; shopGhost();
}
function shopRay(e){ const S=landerShop, r=S.gl.domElement.getBoundingClientRect(), ray=new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),S.cam); return ray; }
function shopPick(e){ const S=landerShop, h=shopRay(e).intersectObjects(S.rig.children)[0]; return h?h.object.userData:null; }
function shopPoint(e){
  const S=landerShop, H=S.hold, d=LANDER_PARTS[H.p.def], hit=shopRay(e).intersectObjects(S.rig.children.filter(o=>/^(descent|ascent)$/.test(o.userData.name)))[0]; if(!hit){ H.p.on=null; shopGhost(); return; }
  let on=hit.object.userData.name==='descent'?'base':'cabin'; const n=hit.face?hit.face.normal:null, P=hit.point; if(on==='cabin'&&n&&n.y>.6&&P.y+S.low>LANDER_CABINS[S.design.cabin].top-.6&&d.on.includes('deck')) on='deck'; const step=e.shiftKey?1:15; let a=Math.round(Math.atan2(P.z,P.x)*180/Math.PI/step)*step; a=(a+360)%360;
  let y=on==='deck'?Math.hypot(P.x,P.z):P.y+S.low; const [lo,hi]=landerSpan(S.design,H.p.def,on), q=e.shiftKey?.02:.1; y=H.p.def==='ladder'?2.9:Math.round(clampA(Math.round(y/q)*q,lo,hi)*100)/100; if(d.reach&&!e.shiftKey&&Math.abs(y-LANDER_LEG_DROP)<.16) y=LANDER_LEG_DROP; Object.assign(H.p,{on,a,y}); shopGhost();
}
function shopGhost(){
  const S=landerShop; if(!S||!S.ghost) return; shopClear(S.ghost); const H=S.hold; if(!H||!H.p.on) return; const why=landerRefuses(S.design,H.p); H.ok=!why; if(LANDER_PARTS[H.p.def].on.includes(H.p.on)) for(const [,g] of landerPartGeos(S.design,H.p,S.low)){ g.clearGroups(); S.ghost.add(new THREE.Mesh(g,why?S.ghostNo:S.ghostOk)); }
  shopSay(why||`${LANDER_PARTS[H.p.def].name}: ${H.p.n>1?H.p.n+' of them, ':''}click to fix ${H.p.n>1?'them':'it'} here.`);
}
function shopPlace(again){ const S=landerShop, H=S.hold; if(!H||!H.p.on) return; if(!H.ok) return shopSay(landerRefuses(S.design,H.p)); const p=Object.assign({},H.p), name=LANDER_PARTS[p.def].name; S.hold=null; if(!shopKeep(shopWith(S.design,p),`${name}: fixed.`)) return; if(again) shopHold(Object.assign({},p,{uid:landerUid(S.design),on:null}),false); else { S.sel=p.uid; shopBuild(); shopDraw(); } }

/* --- the panels --- */
function shopDraw(){
  const S=landerShop; if(!S||!$('shopParts')) return; const L=S.design, T=landerKitArt().thumbs, b=(t,f,off,cls)=>`<button type="button" class="btn ${cls||'ghost'}" onclick="${f}" ${off?'disabled':''}>${t}</button>`, sort=table=>Object.entries(table).filter(([,t])=>landerFits(t,L)).sort((p,q)=>landerOpen(q[1])-landerOpen(p[1])), hull=(kind,table)=>sort(table).map(([id,t])=>{ const open=landerOpen(t); return `<button type="button" class="shop-card${L[kind]===id?' on':''}" aria-pressed="${L[kind]===id}" ${open?'':'disabled'} data-info="lander:${id}" onclick="shopHull('${kind}','${id}')"><img alt="" src="${T[id]}"><b>${t.name}</b><span>${esc(open?t.about:landerNeeds(t))}</span></button>`; }).join('');
  const parts=$('shopParts'), y=parts.scrollTop, groups=['Hull',...new Set(sort(LANDER_PARTS).map(([,p])=>p.group).filter(g=>g!=='Protection'||S.own).sort((a,b)=>LANDER_GROUPS.indexOf(a)-LANDER_GROUPS.indexOf(b)))], at=groups.includes(S.group)?S.group:'Hull', held=S.hold&&S.hold.p.def;
  parts.innerHTML=`${pickGroup(groups,at,'shopGroup(this.value)')}${PART_INFO_HINT}`+(at==='Hull'?`${partMatHTML(L.mat,'shopMake')}${partWireHTML()}<h3>Base</h3>${hull('base',LANDER_BASES)}<h3>${S.bot?'Body':'Cabin'}</h3>${hull('cabin',LANDER_CABINS)}`:sort(LANDER_PARTS).filter(([,p])=>p.group===at).map(([id,p])=>{ const open=landerOpen(p), n=L.parts.filter(q=>q.def===id).reduce((s,q)=>s+q.n,0); return `<button type="button" class="shop-card${held===id?' on':''}" ${open?'':'disabled'} data-part="${id}" onclick="shopTake('${id}',event.detail===0)"><img alt="" src="${T[id]}"><b>${p.name}${n?` ×${n}`:''}</b><span>${esc(open?p.about:landerNeeds(p)+' '+p.about)}</span>${open?`<i>${Math.round(landerPart(L,id).mass*1000)} kg · ${fM(landerPart(L,id).cost)}</i>`:''}</button>`; }).join('')); parts.scrollTop=y;
  const p=S.hold?S.hold.p:L.parts.find(q=>q.uid===S.sel), one=p&&LANDER_PARTS[p.def].max===1; $('shopBar').innerHTML=b('Undo','shopUndo(true)',!S.undo.length)+b('Redo','shopUndo(false)',!S.redo.length)+(p?`<span class="shop-sym">${esc(LANDER_PARTS[p.def].name)}: ${pickHTML([1,2,3,4,6,8].map(n=>[n,String(n),{off:one&&n>1}]),p.n,'shopSym(+this.value)',{aria:'How many round it'})} round</span>${S.hold?b('Put it down','shopDrop()'):b('Remove','shopRemove()')}`:'')+b(S.folded?'Put the legs out':'Fold the legs','shopFold()')+b('Design it for me','shopKeep(landerDesign(landerShop.bot),\'A sound lander for what you know today. Change anything you like.\')')+b('Stock lander','shopKeep(landerCopy(landerShop.bot?ROBOT_STOCK:null),\'The stock lander.\')',landerIsStock(L));
  const env=S.env_, f=env.build, st=landerBenchEnv(landerStockOf(L)).build, warn=landerWarnings(L,env), x=landerExtra(landerMission(S.bot),L), s0=landingStart(env), signed=(v,u)=>`${v>0?'+':v<0?'−':''}${Math.abs(v).toFixed(2)}${u}`, row=(k,v,was)=>`<div class="shop-row"><span>${k}</span><b>${v}</b>${was!=null&&was!==v?`<i>stock ${was}</i>`:''}</div>`, trials=landerTrials(landerIsStock(L)&&!S.bot?landerBenchEnv(null):env), good=trials.filter(t=>t.done.grade==='soft').length;
  const F=$('shopFacts'), top=F.scrollTop, fuel=(k,label,max,cur)=>`<label class="shop-row"><span>${label}</span><b>${cur.toFixed(1)} t</b><input type="range" min="0.5" max="${max}" step="0.5" value="${cur}" oninput="this.previousElementSibling.textContent=(+this.value).toFixed(1)+' t'" onchange="${k}(this.value);shopBuild();shopDraw()"></label>`, eng=(k,label,cur)=>`<label class="shop-row"><span>${label}</span><select onchange="${k}(this.value);shopBuild();shopDraw()">${moduleOptions(cur)}</select></label>`;
  F.innerHTML=`<h3>${warn.some(w=>w.bad)?'It has problems':warn.length?'It will fly, with limits':'It is sound'}</h3>${warn.map(w=>`<p class="shop-warn${w.bad?' bad':''}">${esc(w.text)}</p>`).join('')}
    <h3>Autopilot test</h3><p>${good===4?'Landed softly at all four places.':trials.filter(t=>t.done.grade!=='soft').map(t=>`${LAND_PLACES[t.place].name}: ${t.done.grade==='crash'?'crashed':'came down hard'}${t.done.why?', '+esc(t.done.why):''}.`).join('<br>')}</p>
    <div class="shop-fly"><select aria-label="Where" onchange="landerShop.place=landerShopPlace=this.value">${Object.entries(LAND_PLACES).map(([id,q])=>`<option value="${id}" ${S.place===id?'selected':''}>${q.name}</option>`).join('')}</select>${b('Test fly it','shopFly()',false,'launch')}</div>
    <h3>How it flies</h3>${row('Stands up to',Math.round(f.tip)+'° of lean',Math.round(st.tip)+'° of lean')}${row('Touch down below',f.soft.toFixed(1)+' m/s',st.soft.toFixed(1)+' m/s')}${row('Turns forward, back',Math.round(f.turn[0])+'°/s',Math.round(st.turn[0])+'°/s')}${row('Turns side to side',Math.round(f.turn[1])+'°/s',Math.round(st.turn[1])+'°/s')}${row('Hover time',Math.round(landSeconds(env,s0))+' s')}${row('Hover needs',Math.round(landHover(env,s0)*100)+'% thrust')}
    <h3>What it does there</h3>${row('Pay',f.ladder?Math.round(f.work*100)+'%':'a partial success',Math.round(st.work*100)+'%')}
    <h3>${S.bot?'Power for the stay':'Life support'}</h3><label class="shop-row"><span>Days on the surface</span><b>${f.stay}</b><input type="range" min="1" max="${f.most}" step="1" value="${f.stay}" oninput="this.previousElementSibling.textContent=this.value" onchange="shopStay(this.value)"></label>${f.most<14&&!S.bot?`<p>${f.most===1?'Nobody can live on an open deck for longer than a day.':`This cabin is too cramped for more than ${f.most} days.`}</p>`:''}${landerLifeHTML(L)}${b('Pack for the stay','shopPack()',!Object.values(f.lasts).some(v=>v<f.stay*(S.bot?1:LANDER_SPARE)))}
    ${S.own?endureHTML(L,ocNow()):''}
    <h3>Against the stock lander</h3>${row('Weight',signed(x.dry+x.fuel,' t'))}${row('Cost',signed(x.cost,'').replace(/^([+−]?)/,'$1$$')+'M')}
    <h3>Engines and fuel</h3>${b('Size the fuel for this lander','shopFuel()')}${eng('setDescentEng','Going down',state.descent.eng)}${fuel('setDescentProp','Fuel to go down',50,state.descent.prop)}${eng('setAscentEng','Coming up',state.ascent.eng)}${fuel('setAscentProp','Fuel to come up',30,state.ascent.prop)}<div class="shop-end">${b('Done','shopDone()',false,'launch')}</div>`; F.scrollTop=top;
}
const LANDER_GROUPS=['Legs','Thrusters','Fuel','Power','Life support','Protection','Instruments','Surface work'];
const landerNeeds=t=>`Needs ${((RESEARCH.find(r=>r.id===t.research)||{}).name||t.research).replace(/&amp;/g,'&')}.`;
