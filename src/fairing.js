/* ---------- OV-W5b: a cover with a real size ----------
   state.parts.fairing says how the cover over the cargo is made; state.parts.size says how big it is: null follows the rocket, or {d, l, nose, id}, metres across and
   along its straight part. `id` is one of COVER_SIZES; without it the size is the player's own and costs more to make.
   A cover that follows the rocket is as wide as the top of it, and grows by itself when the cargo needs more. One that was chosen does not, and what is too big for it does not fly.
   coverRoom() and cargoBoxes() are the only judges of what fits: the hangar, the launch, the drawing and the drag all read them. Meshes: tools/blender/landing/fairing_kit.py. */
const COVER_SIZES={
  slim:{name:'Slim',d:1.6,l:2.4}, small:{name:'Small',d:2.1,l:3.2}, medium:{name:'Medium',d:2.7,l:4.6}, medium_long:{name:'Medium, long',d:2.7,l:7.5}, large:{name:'Large',d:3.4,l:5.6}, large_long:{name:'Large, long',d:3.4,l:9.5},
  wide:{name:'Wide',d:4.2,l:6.6}, wide_long:{name:'Wide, long',d:4.2,l:11.5}, heavy:{name:'Heavy',d:5.4,l:8}, heavy_long:{name:'Heavy, long',d:5.4,l:14}, giant:{name:'Giant',d:7,l:11}, station:{name:'Station',d:8.4,l:18}};
/* n: how tall the nose is, in radii. drag: against the usual nose. pow: how full its curve is. */
const COVER_NOSES={ogive:{name:'Curved',n:3.4,drag:1,about:'The usual one.'},cone:{name:'Pointed',n:4.2,drag:.95,about:'Slips through the air best, with the least room.'},blunt:{name:'Blunt',n:1.8,drag:1.07,about:'Short and full of room, with more drag.'}};
const COVER_MIN=[1,0], COVER_MAX=[10,20], COVER_GAP=.1, COVER_SKIN=.008; // sliders: across and straight; room left round the cargo, m; tonnes a square metre
const COVER_OWN=[.5,.004], COVER_BIG=.002;                              // $M for making your own size, and for each square metre of it; for each square metre more than the rocket's own

/* The nose's radius at height q (0 to 1), as a share of the cover's. And the height at which it is still this wide. */
const coverNoseAt=(nose,q)=>q>=1?0:nose==='cone'?(1-q)*.97+.03*Math.sqrt(1-q):Math.pow(Math.cos(q*Math.PI/2),nose==='blunt'?.5:.72);
function coverHigh(c,r){ if(r>c.r+1e-6) return -1; let a=0, b=1; for(let i=0;i<30;i++){ const q=(a+b)/2; if(coverNoseAt(c.nose,q)*c.r>=r) a=q; else b=q; } return c.l+a*c.n; }
const coverShape=(d,l,nose)=>{ const k=COVER_NOSES[nose]?nose:'ogive'; return {r:d/2,l,n:COVER_NOSES[k].n*d/2,nose:k}; };
const coverSkin=c=>2*Math.PI*c.r*c.l+Math.PI*c.r*Math.hypot(c.r,c.n)*1.15;
/* The radius of whatever the cover stands on. */
function coverTopR(stages,transferProp){ const t=(stages||[]).filter(s=>s&&Number(s.prop)>0).pop(); return transferProp>0?hangarTankSize(transferProp,'small').D/2:t?hangarTankSize(t.prop,'small',stageDia(t)).D/2:.85; }
const coverOwnShape=r=>({r:r*1.02,l:r*1.8,n:r*3.4,nose:'ogive'}); // the one that follows the rocket

/* --- the cargo --- */
/* What must go inside, as drums standing on the floor of the cover: [[radius, height], ...]. `theirs`: a customer packs it to go in the rocket's own cover. */
function cargoBoxes(m,o){
  o=o||{}; const craft=o.craft===undefined?craftOf(m):o.craft, mod=craft?null:modCargo(m), d=craft&&!MOD_BODIES[craft.body]?craft:null, M=mod||craft&&MOD_BODIES[craft.body]&&craft;
  if(d){ const B=CRAFT_BODIES[d.body], out=on=>d.parts.filter(p=>p.on===on), P=p=>CRAFT_PARTS[p.def]||{}, tops=out('top'); return {what:'Your satellite',list:[[B.wide+Math.max(0,...out('side').map(p=>P(p).out||0)),B.topY]].concat(tops.length?[[Math.min(B.wide,Math.max(...tops.map(p=>(p.y||0)+(P(p).w||.3)/2))),B.topY+Math.max(...tops.map(p=>P(p).out||0))]]:[])}; }
  if(M){ const B=MOD_BODIES[M.body]; return {what:'Your module',list:[[(B.squeeze||B.wide)+(M.parts.some(p=>p.on==='side')?.45:.1),B.h]]}; }
  if((landerFlown(m)||m.free&&m.free.land)&&!(m.crew>0)){ const L=m.free&&m.free.land?m.free.land.design:(o.robot===undefined?landerOf(m):o.robot)||ROBOT_STOCK, B=LANDER_BASES[L.base], K=LANDER_CABINS[L.cabin], wide=H=>{ let r=0; for(let a=0;a<360;a+=7.5) r=Math.max(r,H.r(a)); return r; }, out=on=>Math.max(0,...L.parts.filter(p=>p.on===on&&!(LANDER_PARTS[p.def]||{}).reach).map(p=>(LANDER_PARTS[p.def]||{}).out||0)), deck=L.parts.some(p=>p.on==='deck'); return {what:'Your lander, legs folded',list:[[Math.max(wide(B)+Math.max(.35,out('base')),m.free&&m.free.land&&gearOwn(m.free.land.gear)&&shieldOf(m.free.land.gear.kind).wide===1?m.free.land.gear.wide/2:0),3.1],[wide(K)+out('cabin'),K.top]].concat(deck?[[Math.min(wide(K),K.deck||.5),K.top+.9]]:[])}; }
  const t=Math.max(.02,m.profile?m.cargo||0:m.payload||0), r=Math.cbrt(t*.58); return {what:'The cargo',theirs:true,list:[[r,r*2.2]]};
}
/* Is there a cover to choose for this job at all? */
const coverUsed=m=>!!(m&&!(m.crew>0)&&!m.tanker&&!m.stand&&missionReachesOrbit(m));
/* What is wrong, or null: how much too wide and too tall, in metres. */
function coverShort(c,boxes){ let wide=0, tall=0; for(const [r,h] of boxes){ if(r+COVER_GAP>c.r+1e-6) wide=Math.max(wide,2*(r+COVER_GAP-c.r)); else tall=Math.max(tall,h-coverHigh(c,r+COVER_GAP)); } return wide>.005||tall>.005?{wide:Math.max(0,wide),tall:Math.max(0,tall)}:null; }
/* The smallest one of this width at least that takes it all. */
function coverAround(c,boxes){ let d=c.r*2, l=c.l; const need=2*(Math.max(...boxes.map(b=>b[0]))+COVER_GAP); if(need>d) d=Math.ceil(need*10-1e-6)/10; let s=coverShape(d,l,c.nose); for(let i=0;i<300&&coverShort(s,boxes);i++) s=coverShape(d,l+=.1,c.nose); return s; }

/* --- the cover this design has --- */
const coverStage=m=>coverTopR(state.stages,(rideStage(m)||{prop:0}).prop);
/* {own, c, chosen, custom, short, boxes}: own is the rocket's own cover, c the one it has, short what does not fit. Null when there is none. */
function coverNow(m,size){
  if(!coverUsed(m)||curParts().fairing==='none') return null; const S=size===undefined?curParts().size||null:size, r=coverStage(m), own=coverOwnShape(r), cargo=cargoBoxes(m); if(cargo.theirs&&coverShort(own,cargo.list)){ const k=Math.min((own.r-COVER_GAP)/cargo.list[0][0],1), q=Math.max(.1,cargo.list[0][0]*k); cargo.list=[[q,Math.min(cargo.list[0][1],coverHigh(own,q+COVER_GAP))]]; }
  const c=S?coverShape(S.d,S.l,S.nose):coverShort(own,cargo.list)?coverAround(own,cargo.list):own; return {own,c,grown:!S&&c!==own,chosen:!!S,custom:!!S&&!S.id,short:S?coverShort(c,cargo.list):null,cargo};
}
/* The same for the drawing: null means the one that follows the rocket. */
const coverDrawn=m=>{ try{ if(!curParts().size&&!(m&&(craftOf(m)||modCargo(m)||landerFlown(m)))) return null; if(designHasNose(m)) return null; const k=coverNow(m); return k&&k.c!==k.own?k.c:null; }catch(e){ return null; } };
/* From an order, for a rocket that is not on the bench (cape-life.js). */
function coverOfOrder(s,m){ if(m&&m.id==='sample_return') m=landerMission(true); if(!coverUsed(m)||s.parts&&s.parts.fairing==='none') return null; const S=s.parts&&s.parts.size; if(S) return coverShape(S.d,S.l,S.nose); const cargo=cargoBoxes(m,{craft:s.craft&&s.craft.design||null,robot:s.robot||undefined}), own=coverOwnShape(coverTopR(s.stages,(rideStage(m,s)||{prop:0}).prop)); return !cargo.theirs&&coverShort(own,cargo.list)?coverAround(own,cargo.list):null; }
const coverM=x=>x<.095?`${Math.max(1,Math.round(x*100))} cm`:`${x.toFixed(1)} m`;
const coverSays=s=>[s.wide?`${coverM(s.wide)} too wide`:'',s.tall?`${coverM(s.tall)} too tall`:''].filter(Boolean).join(' and ');
/* Why it cannot fly like this, or ''. */
function coverWhy(m){ const k=coverNow(m); return k&&k.short&&!designHasNose(m)?`${k.cargo.what} does not fit under the fairing: ${coverSays(k.short)}. Choose a bigger one in the hangar, under Nose.`:''; }

/* --- what it weighs, costs and does --- */
/* Tonnes more, or less, than the rocket's own. */
function coverMore(m){ if(!curParts().size&&!(m&&(craftOf(m)||modCargo(m)||landerFlown(m)))) return 0; const k=coverNow(m); return !k||k.c===k.own?0:(coverSkin(k.c)-coverSkin(k.own))*COVER_SKIN*(curParts().fairing==='heavy'?1.4:1); }
/* What that comes to on this flight: a cover never weighs less than a share of the usual one. */
function coverHeavier(m){ if(!coverMore(m)) return 0; const v=computeVehicle(), c=coverIn(m,v.payload), load=v.payload-partsExtraMass(m)-(state.rider||0)-c; return c-(COVER_SHARE[curParts().fairing]||0)*load; }
function coverCost(m,size){ const k=coverNow(m,size); if(!k||k.c===k.own) return 0; const more=Math.max(0,coverSkin(k.c)-coverSkin(k.own))*COVER_BIG; return round2(k.custom?COVER_OWN[0]+coverSkin(k.c)*COVER_OWN[1]+more:more); }
/* Drag of the whole nose, against that of the rocket's own cover. */
function coverDrag(m){ const k=coverNow(m); if(!k||k.c===k.own) return 1; const D=Math.max(2*k.own.r,...(state.stages||[]).map(s=>hangarTankSize(s.prop,'small',stageDia(s)).D)); return Math.round(COVER_NOSES[k.c.nose].drag*Math.pow(Math.max(1,2*k.c.r/D),2)*1e4)/1e4; }

/* --- choosing it --- */
function setCover(size){
  if(!guardOrdinaryAction('Vehicle redesign')) return false; const p=ensureParts(); if(size) p.size={d:clampA(Math.round(size.d*10)/10,COVER_MIN[0],COVER_MAX[0]),l:clampA(Math.round(size.l*10)/10,COVER_MIN[1],COVER_MAX[1]),nose:COVER_NOSES[size.nose]?size.nose:'ogive',...(size.id?{id:size.id}:null)}; else delete p.size; if(p.fairing==='none'&&size) p.fairing='standard'; render(); if(hangar&&hangar.layout){ outRedraw(); outNoseLook(); } return true;
}
const coverPick=id=>setCover(Object.assign({id,nose:(curParts().size||{}).nose},COVER_SIZES[id]));
/* A slider or a nose: from a ready size, only the nose may change without making it your own. */
function coverSet(o){ const k=coverNow(curMission()); if(!k) return; const S=curParts().size, now={d:k.c.r*2,l:k.c.l,nose:k.c.nose,...(S&&S.id?{id:S.id}:null)}, next=Object.assign(now,o); if('d' in o||'l' in o) delete next.id; else if(!S) delete next.id; setCover(next); }
function coverSnug(){ const m=curMission(), k=coverNow(m); if(!k) return; const c=coverAround(coverShape(2*(Math.max(...k.cargo.list.map(b=>b[0]))+COVER_GAP),0,k.c.nose),k.cargo.list); setCover({d:Math.ceil(c.r*20-1e-6)/10,l:Math.ceil(c.l*10-1e-6)/10,nose:c.nose}); }
/* The smallest ready one that takes it. */
const coverReady=(m,nose)=>{ const k=coverNow(m); return k&&Object.keys(COVER_SIZES).filter(id=>!coverShort(coverShape(COVER_SIZES[id].d,COVER_SIZES[id].l,nose||'ogive'),k.cargo.list)).sort((a,b)=>coverSkin(coverShape(COVER_SIZES[a].d,COVER_SIZES[a].l))-coverSkin(coverShape(COVER_SIZES[b].d,COVER_SIZES[b].l)))[0]||null; };

function coverHTML(){
  const m=curMission(); if(!coverUsed(m)) return '<p class="dim">This flight stays low and short, so the rocket wears its own light nose.</p>'; if(designHasNose(m)) return '<p class="dim">A nosecone is fitted on top. Take it off to choose a fairing.</p>'; if(curParts().fairing==='none') return '<p class="dim">With no fairing the cargo rides in the open.</p>';
  const k=coverNow(m), S=curParts().size||null, L=k.cargo.list, wide=2*Math.max(...L.map(b=>b[0])), tall=Math.max(...L.map(b=>b[1])), size=c=>`${(2*c.r).toFixed(1)} m across, ${(c.l+c.n).toFixed(1)} m tall`, more=coverHeavier(m), row=(a,b)=>`<div class="shop-row"><span>${a}</span><b>${b}</b></div>`, nose=k.c.nose;
  const card=(on,f,name,sub,bad)=>`<button type="button" class="hangar-card out-nose${on?' on':''}" aria-pressed="${on}" onclick="${f}">${name}<span${bad?' class="cover-bad"':''}>${sub}</span></button>`;
  return `<h3>How big</h3>${row(k.cargo.what,`${wide.toFixed(1)} × ${tall.toFixed(1)} m`)}${row('The fairing',size(k.c))}${Math.abs(more)>.0005?row('Weight',`${more<0?'−':'+'}${Math.abs(more)<1?Math.round(Math.abs(more)*1000)+' kg':Math.abs(more).toFixed(1)+' t'}`):''}${coverCost(m)?row('Price','+'+fM(coverCost(m))):''}${coverDrag(m)!==1?row('Drag of the nose',Math.round(coverDrag(m)*100)+'%'):''}
    ${k.short?`<p class="shop-warn bad">${esc(k.cargo.what)} does not fit: ${coverSays(k.short)}. It cannot fly like this.</p>`:`<p class="dim">${k.grown?'It grew past the rocket to take your cargo.':k.chosen?'It fits.':'It follows the rocket.'}</p>`}
    ${card(!S,'setCover(null)','As the rocket needs','follows your design')}${Object.entries(COVER_SIZES).map(([id,z])=>{ const s=coverShort(coverShape(z.d,z.l,nose),L), c=coverCost(m,Object.assign({nose,id},z)); return card(!!S&&S.id===id,`coverPick('${id}')`,z.name,`${z.d.toFixed(1)} × ${z.l.toFixed(1)} m · ${s?coverSays(s):c?'+'+fM(c):'no extra cost'}`,s); }).join('')}
    <h3>Your own size</h3><p class="dim">Made to order: ${fM(COVER_OWN[0])} and more for a bigger one. A snug one saves weight.</p>
    <label class="shop-row"><span>Across</span><b>${(2*k.c.r).toFixed(1)} m</b><input type="range" min="${COVER_MIN[0]}" max="${COVER_MAX[0]}" step=".1" value="${(2*k.c.r).toFixed(1)}" oninput="this.previousElementSibling.textContent=(+this.value).toFixed(1)+' m'" onchange="coverSet({d:+this.value})"></label>
    <label class="shop-row"><span>Straight part</span><b>${k.c.l.toFixed(1)} m</b><input type="range" min="${COVER_MIN[1]}" max="${COVER_MAX[1]}" step=".1" value="${k.c.l.toFixed(1)}" oninput="this.previousElementSibling.textContent=(+this.value).toFixed(1)+' m'" onchange="coverSet({l:+this.value})"></label>
    <div class="hangar-row"><button class="btn ghost" type="button" onclick="coverSnug()">Make it snug</button></div>
    <h3>Nose</h3><div class="shop-tabs">${Object.entries(COVER_NOSES).map(([id,n])=>`<button type="button" class="${nose===id?'on':''}" aria-pressed="${nose===id}" title="${n.about}" onclick="coverSet({nose:'${id}'})">${n.name}</button>`).join('')}</div><p class="dim">${COVER_NOSES[nose].about}</p>`;
}

/* A line on the bench, for whoever does not go to the hangar. */
function coverNote(m){ if(!coverUsed(m)||designHasNose(m)) return ''; const k=coverNow(m); if(!k) return ''; const why=coverWhy(m); return `<div class="dim" style="font-size:12px;margin-top:4px${why?';color:var(--bad)':''}">${why?esc(why):`${(2*k.c.r).toFixed(1)} m across, ${(k.c.l+k.c.n).toFixed(1)} m tall. ${k.chosen?'You chose this size.':'It follows the rocket.'} Sizes are in the hangar, under Nose.`}${k.chosen?' <button class="btn ghost" type="button" style="font-size:12px;padding:3px 8px" onclick="setCover(null)">Let it follow the rocket</button>':''}</div>`; }

/* --- the pictures --- */
const coverKitArt=()=>typeof window!=='undefined'&&window.__OV_FAIRING_KIT__||null;
let _coverMats={};
function coverMats(body,accent){ const k=body+accent; return _coverMats[k]||(_coverMats[k]=coverKitArt().mats.map(([n,r,g,b,rough,metal])=>new THREE.MeshStandardMaterial({color:n==='paint'?new THREE.Color(body):n==='trim'?new THREE.Color(accent):new THREE.Color().setRGB(r,g,b),roughness:Math.max(.4,rough),metalness:metal*.4,side:THREE.DoubleSide}))); }
/* c in the units of the drawing. {tail, halves:[+x, -x]}: a half stands on y=0 and can be taken away. foot: the radius of the rocket under it. */
function coverMesh(c,foot,liv){
  const K=coverKitArt(); if(!K) return null; const mats=coverMats(liv.body,liv.accent), put=(G,id,y,r,h)=>{ const o=new THREE.Mesh(landGeo(K.parts[id]),mats); o.position.y=y; o.scale.set(r,h,r); o.castShadow=o.receiveShadow=true; G.add(o); }, t=coverTail(c,foot), halves=[0,1].map(i=>{ const G=new THREE.Group(), I=new THREE.Group(); if(c.l>.01) put(I,'wall_1',t,c.r,c.l); put(I,'nose_'+c.nose+'_1',t+c.l,c.r,c.n); I.rotation.y=i*Math.PI; G.add(I); return G; }), tail=new THREE.Group();
  if(t>.01){ const o=new THREE.Mesh(new THREE.CylinderGeometry(c.r,foot,t,48,1,true),mats[K.mats.findIndex(q=>q[0]==='paint')]); o.position.y=t/2; o.castShadow=true; tail.add(o); put(tail,'tail_1',Math.max(0,t-c.r*.08),c.r,c.r*.1); } return {tail,halves,up:t};
}
/* The cone between a cover and a rocket of another width. */
const coverTail=(c,foot)=>Math.abs(c.r-foot)<foot*.03?0:Math.abs(c.r-foot)*1.1;
/* What rides inside, in metres, standing on y=0. */
function cargoMesh(m){
  const craft=craftOf(m)||modCargo(m), G=new THREE.Group(), box=cargoBoxes(m), k=coverNow(m), [r,h]=(k?k.cargo:box).list[0]; if(craft&&craftKitArt()){ const mod=MOD_BODIES[craft.body], d=mod?Object.assign({},craft,{parts:craft.parts.filter(p=>p.on!=='in')}):craft, o=craftMesh(d,false,craftMats(partMat(craft.mat))); G.add(o); }
  else if(landerFlown(m)&&landerKitArt()){ const L=landerOf(m)||ROBOT_STOCK; if(releaseKitArt()) G.add(landerRide(L,releaseOf(asFlown(m)),relLiv(curLivery()))); else G.add(moonLanderMesh(L,'')); } else { const f=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h*.86,8),new THREE.MeshStandardMaterial({color:0xc9a24a,metalness:.35,roughness:.4})); f.position.y=h*.47; const b=new THREE.Mesh(new THREE.CylinderGeometry(r*.8,r*.9,h*.08,24),new THREE.MeshStandardMaterial({color:0x23282d,roughness:.7})); b.position.y=h*.04; G.add(f,b); } return G;
}
