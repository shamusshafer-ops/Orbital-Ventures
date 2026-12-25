/* ---------- The outside of the rocket, in the hangar (OV-B2) ----------
   Pick a part, point at the rocket, click. The rules and the numbers live in outside.js; this file only shows and edits.
   RULE: every change goes through outKeep(), so undo, the guards and the flown design behave as for any other bench edit. */
const outKit=()=>typeof window!=='undefined'&&window.__OV_ROCKET_KIT__||null;
const OUT_GROUPS=['Fins','Steering','Tanks','Strength','Staging','Nose','Watching'];
function outMats(liv){ return outKit().mats.map(([n,r,g,b,rough,metal])=>new THREE.MeshStandardMaterial({color:n==='white'&&liv?new THREE.Color(liv.body):n==='amber'&&liv?new THREE.Color(liv.accent):new THREE.Color().setRGB(r,g,b),roughness:Math.max(.35,rough),metalness:Math.min(.35,metal),side:n==='nozzle'?THREE.DoubleSide:THREE.FrontSide})); }
const outGeo=q=>landGeo(outKit().parts[q.p.def]).applyMatrix4(new THREE.Matrix4().makeRotationY(-q.a*Math.PI/180).scale(new THREE.Vector3(q.s,q.s,q.s)).setPosition(q.r*Math.cos(q.a*Math.PI/180),q.Y,q.r*Math.sin(q.a*Math.PI/180)));
/* Add the parts to a drawn rocket. `into(st)` gives the group of a stage, so in flight they leave with it. */
function outDraw(into,parts,hulls,mats,sel,glow){
  if(!outKit()) return; for(const q of outSpread(parts,hulls)){ const g=outGeo(q), o=new THREE.Mesh(g,mats); o.castShadow=o.receiveShadow=true; o.userData.out=q.p.uid; into(q.p.st).add(o); if(sel&&q.p.uid===sel&&glow){ const e=new THREE.Mesh(g.clone(),glow); e.geometry.clearGroups(); e.userData.out=q.p.uid; into(q.p.st).add(e); } }
}
/* The parts on the rocket being shown: the player's, or the fins it was always drawn with. Settled inside the stages it has now. */
const outShown=l=>(state.outside?state.outside.parts:outStock(l)).filter(p=>OUT_PARTS[p.def]&&l.hulls[p.st]).map(p=>Object.assign({},p,{y:outYs(p,l)}));
const outTab=()=>!!(hangar&&hangar.mode==='build'&&hangar.tab==='out');
function outDress(l){ if(!outKit()||(!state.outside&&!outTab())) return l; l.hulls=outHulls(l); const H=hangar&&hangar.outHold; l.outside=outShown(l).filter(p=>!(H&&H.moving&&p.uid===H.p.uid)); return l; }
let _outMats=null;
function outOnRig(g,l,P){ const k=P.liv.body+P.liv.accent; if(!_outMats||_outMats.k!==k) _outMats={k,m:outMats(P.liv)}; if(!_outMats.glow) _outMats.glow=new THREE.MeshBasicMaterial({color:0x63d2ff,transparent:true,opacity:.35,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}); const G=new THREE.Group(); outDraw(()=>G,l.outside,l.hulls,_outMats.m,hangar&&hangar.outSel,_outMats.glow); g.add(G); }

/* --- editing --- */
const outList=()=>outShown(hangar.layout);
const outOne=()=>outTab()&&hangar.outSel?outList().find(p=>p.uid===hangar.outSel)||null:null;
const outWith=(parts,p)=>parts.filter(q=>q.uid!==p.uid).concat([p]);
function hangarTab(id){ const h=hangar; if(!hangarBuilding()||h.tab===id) return; if(h.hold){ if(h.end) h.end(); hangarCancel(); } outDrop(); h.tab=id; h.sel=h.outSel=null; h.hover=null; h.key=null; $('hangarHint').textContent=id==='out'?'pick a part, point at the rocket, click · drag a part to move it · Shift for fine steps':'drag a part to lift it · drag anywhere else to look around · scroll to zoom'; hangarSync(); hangarSay(''); hangarLook('rocket'); }
function outKeep(parts,text,sel){
  const h=hangar; if(!benchGuard()){ hangarSay('The rocket cannot be changed while the program is under sponsor administration.'); return false; }
  benchPushUndo(); state.outside=outIsStock(parts,h.layout)?null:{parts:parts.map(p=>({uid:p.uid,def:p.def,st:p.st,a:p.a,y:Math.round(p.y*10000)/10000,n:p.n,k:p.k}))}; h.outHold=null; h.outSel=sel===undefined?h.outSel:sel; h.key=null; benchCommit(); outGhost(); hangarSay(text||''); return true;
}
const outMany=def=>{ const d=OUT_PARTS[def]; return d.max===1?1:d.rib?6:d.fin&&def!=='canard'||d.joint||d.low?4:def==='brace'?Math.max(1,outBraceN()):2; };
const outBraceN=()=>{ const t=outList().find(p=>OUT_PARTS[p.def].fuel); return t?t.n:boostersFitted()?state.boosters.count:2; };
function outRedraw(){ const h=hangar; h.key=null; hangarShowRocket(benchBuild()); hangarPanels(); hangarAsk(); }
function outTake(p,moving){ const h=hangar; h.outHold={p:Object.assign({},p),moving,ok:false,st:null}; h.outSel=null; outRedraw(); hangarSay(`${OUT_PARTS[p.def].name}: point at a tank and click. Shift for fine steps, 1 to 8 for how many.`); }
function outDrop(){ const h=hangar; if(!h||!h.outHold) return; h.outHold=null; outGhost(); if(h.layout&&hangarBuilding()) outRedraw(); hangarSay(''); }
function outCard(e,def){ // press and drag, or click and point
  const h=hangar; if(!outTab()||e.button) return; e.preventDefault(); if(!outOpen(OUT_PARTS[def])) return hangarSay(outNeeds(OUT_PARTS[def])); if(h.outHold&&h.outHold.p.def===def) return outDrop(); outTake({uid:outUid(outList()),def,st:0,a:0,y:0,n:outMany(def),k:1},false); outTrack(e,false);
}
function outCardKey(e,def){ if(e.detail!==0||!outTab()) return; const L=hangar.layout, list=outList(), p=outOpen(OUT_PARTS[def])&&(outRoom(list,def,outMany(def),L.hulls)||outRoom(list,def,1,L.hulls)); if(!p) return hangarSay(outOpen(OUT_PARTS[def])?`No room for it: ${OUT_PARTS[def].name.toLowerCase()}. Take something off first.`:outNeeds(OUT_PARTS[def])); p.uid=outUid(list); outKeep(outWith(list,p),`${OUT_PARTS[def].name}: fixed. Arrow keys move it.`,p.uid); }
function outTrack(e,lift){ // until the button is let go. lift: a fixed part, not yet moved
  const h=hangar, x=e.clientX, y=e.clientY; let moved=false; const move=v=>{ if(hangar!==h) return stop(); if(!moved&&Math.hypot(v.clientX-x,v.clientY-y)<6) return; if(!moved){ moved=true; if(lift) outTake(lift,true); } if(h.outHold) outPoint(v); }, up=v=>{ stop(); if(hangar!==h) return; if(!moved){ if(lift){ h.outSel=h.outSel===lift.uid?null:lift.uid; outRedraw(); } return; } if(!h.outHold) return; outPoint(v); if(h.outHold.st!=null) outPlace(); else if(lift){ const over=document.elementFromPoint(v.clientX,v.clientY); if(over&&over.closest&&over.closest('#hangarParts')){ const p=h.outHold.p; outKeep(outList().filter(q=>q.uid!==p.uid),`${OUT_PARTS[p.def].name}: taken off.`,null); } else outDrop(); } }, stop=()=>{ document.removeEventListener('pointermove',move); document.removeEventListener('pointerup',up); document.removeEventListener('pointercancel',stop); };
  document.addEventListener('pointermove',move); document.addEventListener('pointerup',up); document.addEventListener('pointercancel',stop);
}
function outGrab(e){ // pointerdown on the canvas: true when it was for a part
  const h=hangar; if(e.button||(e.shiftKey&&!h.outHold)) return false; if(h.outHold){ outPoint(e); if(h.outHold.st==null) return false; outPlace(e.ctrlKey); return true; } const hit=hangarPick(e); if(!hit||!hit.out) { if(h.outSel){ h.outSel=null; outRedraw(); } return false; } const p=outList().find(q=>q.uid===hit.out); if(!p) return false; outTrack(e,p); return true;
}
function outHover(e){ const h=hangar; if(h.outHold) return outPoint(e); const p=hangarPick(e); h.renderer.domElement.style.cursor=p&&p.out?'grab':''; }
function outPoint(e){
  const h=hangar, k=h.outHold, tanks=h.rig.children.filter(g=>{ const t=g.userData.uid&&h.layout.items.find(i=>i.uid===g.userData.uid); return t&&/^(tank|solid)$/.test(t.kind); }), box=h.renderer.domElement.getBoundingClientRect(), inside=e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom, over=inside&&document.elementFromPoint(e.clientX,e.clientY), hit=over===h.renderer.domElement&&hangarRay(e).intersectObjects(tanks,true)[0];
  if(!hit){ k.st=null; outGhost(); return; } const d=OUT_PARTS[k.p.def], H=h.layout.hulls, Y=hit.point.y-h.rig.position.y; let st=H.findIndex(q=>Y>=q.y0-.01&&Y<=q.y0+q.H+.6); if(st<0) st=0; const hull=H[st], fine=e.shiftKey, step=fine?1:15; let a=(Math.round(Math.atan2(hit.point.z,hit.point.x)*180/Math.PI/step)*step+360)%360, y=Y-hull.y0, list=outList().filter(p=>p.uid!==k.p.uid&&p.st===st);
  if(d.brace){ const at=list.filter(p=>OUT_PARTS[p.def].fuel).flatMap(p=>hullTurns(p.a,p.n)).concat(st===0&&boostersFitted()?hullTurns(0,state.boosters.count):[]).find(v=>hullTurn(v,a)<16); if(at!=null) a=at; }
  hull.first=st===0; const [lo,hi]=outSpan(hull,k.p.def,k.p.k); if(!fine){ const near=[lo,hi,(lo+hi)/2,...list.map(p=>p.y*hull.H)].filter(v=>Math.abs(v-y)<hull.D*.12).sort((p,q)=>Math.abs(p-y)-Math.abs(q-y))[0]; y=near!=null?near:Math.round(y/(hull.D*.1))*hull.D*.1; }
  k.st=st; Object.assign(k.p,{st,a,y:clampA(y,lo,hi)/hull.H}); outGhost();
}
const outGhostMats={};
function outGhost(){
  const h=hangar; if(!h) return; if(h.outG){ h.outG.children.forEach(o=>o.geometry.dispose()); if(h.outG.parent) h.outG.parent.remove(h.outG); h.outG=null; } const k=h.outHold; if(!k||k.st==null||!h.rig){ hangarAsk(); return; }
  const why=outRefuses(outList(),k.p,h.layout.hulls); k.ok=!why; const m=outGhostMats[why?'no':'ok']||(outGhostMats[why?'no':'ok']=new THREE.MeshBasicMaterial({color:why?0xff6a55:0x7fdc93,transparent:true,opacity:.6})); h.outG=new THREE.Group(); for(const q of outSpread([k.p],h.layout.hulls)){ const g=outGeo(q); g.clearGroups(); h.outG.add(new THREE.Mesh(g,m)); } h.rig.add(h.outG);
  hangarSay(why||`${OUT_PARTS[k.p.def].name}: ${k.p.n>1?`${k.p.n} of them, `:''}click to fix ${k.p.n>1?'them':'it'} here.`); hangarAsk();
}
function outPlace(again){ const h=hangar, k=h.outHold; if(!k||k.st==null) return; if(!k.ok) return hangarSay(outRefuses(outList(),k.p,h.layout.hulls)); const p=Object.assign({},k.p), name=OUT_PARTS[p.def].name; if(outKeep(outWith(outList().filter(q=>q.uid!==p.uid),p),`${name}: fixed.`,p.uid)&&again) outTake(Object.assign({},p,{uid:outUid(outList())}),false); }
function outSet(change){ // copies or size, of what is held or chosen
  const h=hangar; if(h.outHold){ Object.assign(h.outHold.p,change); outGhost(); hangarPanels(); return; } const p=outOne(); if(!p) return; const q=Object.assign({},p,change); q.k=clampA(Math.round(q.k*20)/20,...OUT_SIZES); q.y=outYs(q,h.layout); const no=outRefuses(outList(),q,h.layout.hulls); if(no){ hangarSay(no); hangarPanels(); return; } outKeep(outWith(outList(),q),'');
}
function outNudge(da,dy){ const h=hangar, p=outOne(); if(!p) return; const H=h.layout.hulls[p.st]; for(let i=1;i<=24;i++){ const q=Object.assign({},p,{a:(p.a+da*i+720)%360}); q.y=outYs(Object.assign({},q,{y:p.y+dy*i*H.D/H.H}),h.layout); if(!outRefuses(outList(),q,h.layout.hulls)){ if(q.a!==p.a||Math.abs(q.y-p.y)>1e-6) outKeep(outWith(outList(),q),''); return; } } }
function outAct(what){ const h=hangar; if(!outTab()) return; if(what==='off'){ const p=outOne(); if(p) outKeep(outList().filter(q=>q.uid!==p.uid),`${OUT_PARTS[p.def].name}: taken off.`,null); } else if(what==='auto'){ outDrop(); outKeep(outDesign(),'A sound set for what you know today. Change anything you like.',null); } else if(what==='stock'){ outDrop(); outKeep(outStock(h.layout),'As it came.',null); } else if(what==='bare'){ outDrop(); outKeep([],'Everything is off.',null); } }
function outKey(e){ // true when the key was ours
  const h=hangar, k=e.key; if(e.ctrlKey||e.metaKey||e.altKey) return false; if(document.activeElement&&/^(INPUT|SELECT)$/.test(document.activeElement.tagName)&&/^Arrow/.test(k)) return false; if(k==='Escape'){ if(h.outHold) outDrop(); else if(h.outSel){ h.outSel=null; outRedraw(); } else return false; return true; }
  if(/^[1-68]$/.test(k)&&k!=='5'&&(h.outHold||h.outSel)){ outSet({n:+k}); return true; } if(!h.outSel) return false; if(k==='Delete'||k==='Backspace'){ outAct('off'); return true; } if(/^Arrow/.test(k)){ const f=e.shiftKey?1:15; outNudge(k==='ArrowLeft'?f:k==='ArrowRight'?-f:0,k==='ArrowUp'?.1:k==='ArrowDown'?-.1:0); return true; } return false;
}

/* Watch one climb with nothing at stake. It rolls the odds the bench shows (never a hidden flaw) on a borrowed random run, and leaves no trace. */
function outTryWhy(){ const m=curMission(), v=computeVehicle(); if(!m||(typeof animState!=='undefined'&&animState)||state.launchTxn&&state.launchTxn.phase&&state.launchTxn.phase!=='done') return 'Another flight is under way.'; const why=benchFlyable(buildToStageIR(benchBuild())); if(why) return `It cannot fly yet: ${why}.`; if(v.twr<=1) return 'It is too heavy to leave the pad.'; const l=benchLimit(m,v,m.profile?simulateMission(m):null); return l&&!l.ok&&!outDoom(m)?'It falls short of this job. Give it more fuel first.':''; }
function outRoll(m,v,sim,crewed){ const keep=state.randomState; try{ state.randomState=Math.floor(Math.random()*4294967296)>>>0; const out=outTell(resolveFlightCore(m,v,sim,crewed),m), fault=out.kind!=='success'?drawFault(m,v,out,Math.random,null):null; return fault?Object.assign(out,{fault}):out; } finally{ state.randomState=keep; } }
function outTry(){
  const h=hangar, no=outTryWhy(); if(no) return hangarSay(no); outDrop(); const m=curMission(), v=computeVehicle(), crewed=m.crew>0, sim=m.profile?simulateMission(m):null, out=outRoll(m,v,sim,crewed), climb=out.kind!=='success'&&out.failPhase==='ascent', full=h.full, say=out.kind==='success'?'It flew. That was one try; the odds are on the bench.':`It failed: ${out.story||'a fault in flight.'}`;
  const spec=Object.assign(buildDepartSpec(m,crewed,0,0),{title:`Try-out: ${m.name}`,mode:'launch',recovering:false,success:out.kind==='success',failPhase:out.kind==='success'?null:out.failPhase||'deep',failT:climb&&out.fault?out.fault.t:null,crewEscaped:out.kind==='abort',report:flightReport(m,v,sim,out)}); if(full) hangarFull(false);
  playMission(spec,()=>{ if(full) openHangar(); hangarTab('out'); hangarSay(say); });
}

/* --- panels --- */
const outTabsHTML=()=>outKit()?`<div class="shop-tabs">${[['stack','Stages'],['out','Outside']].map(([id,t])=>`<button type="button" class="${(hangar.tab||'stack')===id?'on':''}" aria-pressed="${(hangar.tab||'stack')===id}" onclick="hangarTab('${id}')">${t}</button>`).join('')}</div>`:'';
function outPartsHTML(){
  const h=hangar, list=outList(), at=h.outGroup||'Fins', T=outKit().thumbs, b=(t,f,off)=>`<button class="btn ghost" type="button" onclick="${f}" ${off?'disabled':''}>${t}</button>`;
  return outTabsHTML()+`<div class="hangar-row">${b('Undo',"hangarAct('undo')",!_benchUndo.length)}${b('Redo',"hangarAct('redo')",!_benchRedo.length)}</div><div class="shop-tabs" style="margin-top:9px">${OUT_GROUPS.map(g=>`<button type="button" class="${g===at?'on':''}" aria-pressed="${g===at}" onclick="hangar.outGroup='${g}';hangarPanels()">${g}</button>`).join('')}</div>`
    +(at==='Nose'?outNoseHTML():'')+Object.entries(OUT_PARTS).filter(([,d])=>d.group===at).sort((p,q)=>outOpen(q[1])-outOpen(p[1])).map(([id,d])=>{ const open=outOpen(d), n=list.filter(q=>q.def===id).reduce((s,q)=>s+q.n,0); return `<button type="button" class="shop-card out-card${h.outHold&&h.outHold.p.def===id?' on':''}" data-part="${id}" ${open?'':'disabled'} onpointerdown="outCard(event,'${id}')" onclick="outCardKey(event,'${id}')"><img alt="" src="${T[id]}" draggable="false"><b>${d.name}${n?` ×${n}`:''}</b><span>${esc(open?d.about:outNeeds(d)+' '+d.about)}</span></button>`; }).join('')
    +`<h3>All at once</h3><div class="hangar-row">${b('Design it for me',"outAct('auto')")}${b('As it came',"outAct('stock')",!state.outside)}${b('Take all off',"outAct('bare')",!list.length)}</div>`;
}
/* The cover over the cargo is the bench's own fairing choice, shown here because this is where you look for it. */
function outNoseHTML(){ const m=curMission(); if(m&&m.crew>0) return '<p class="dim">A capsule rides on top, so there is no cover to choose.</p>'; const at=curParts().fairing; return Object.entries(FAIRINGS).map(([id,f])=>{ const open=partUnlocked('fairing',id); return `<button type="button" class="hangar-card out-nose${at===id?' on':''}" aria-pressed="${at===id}" ${open?'':'disabled'} onclick="setPart('fairing','${id}')" title="${esc(f.desc||'')}">${esc(f.name)}<span>${f.mass?`+${f.mass} t`:''}</span></button>`; }).join(''); }
/* What the design says about itself, for the hangar and for the bench. */
function outWarnHTML(m){ const r=outRead(m); return r?r.warn.map(w=>`<p class="shop-warn${w.bad?' bad':''}">${esc(w.text)}</p>`).join(''):''; }
function outInfoHTML(){
  const h=hangar, m=curMission(), p=h.outHold?h.outHold.p:outOne(), v=outStages(), r=outRead(m), sum=k=>(v||[]).reduce((n,t)=>n+t[k],0), row=(k,x,was)=>`<div class="shop-row"><span>${k}</span><b>${x}</b>${was&&was!==x?`<i>as it came ${was}</i>`:''}</div>`, sign=(x,f)=>`${x<0?'−':'+'}${f(Math.abs(x))}`, t=p&&OUT_PARTS[p.def], H=p&&h.layout.hulls[p.st], one=p&&H?outSpread([Object.assign({},p,{n:1})],h.layout.hulls)[0]:null;
  const calm=(x,s)=>x==null?'—':x>=0?'yes, on its own':s<=1.1?'the engine holds it':'no', pct=x=>Math.round(x*100)+'%', why=benchFlyable(buildToStageIR(benchBuild()));
  return (p?`<div><h3>${esc(t.name)}</h3><div class="shop-row"><span>How many</span></div><div class="shop-tabs">${[1,2,3,4,6,8].map(n=>`<button type="button" class="${p.n===n?'on':''}" aria-pressed="${p.n===n}" ${t.max&&n>t.max?'disabled':''} onclick="outSet({n:${n}})">${n}</button>`).join('')}</div><label class="shop-row"><span>Size</span><b>${Math.round(p.k*100)}%</b><input type="range" min="${OUT_SIZES[0]*100}" max="${OUT_SIZES[1]*100}" step="5" value="${Math.round(p.k*100)}" oninput="this.previousElementSibling.textContent=this.value+'%'" onchange="outSet({k:this.value/100})"></label>${one?row('Each weighs',outMass(one)<1?Math.round(outMass(one)*1000)+' kg':outMass(one).toFixed(1)+' t')+(t.fuel?row('Each holds',outFuel(one).toFixed(outFuel(one)<10?2:0)+' t'):'')+(t.tol?row('Good for',Math.round(t.tol/Math.pow(p.k,1.2))+' kPa'):''):''}<div class="hangar-row">${h.outHold?`<button class="btn ghost" type="button" onclick="outDrop()">Put it down</button>`:`<button class="btn ghost" type="button" onclick="outAct('off')">Take it off</button>`}</div></div>`:'')
    +`<div><h3>${why?'Not ready to fly':!state.outside?'As it came':r&&r.doom?'It will not survive':r&&r.warn.length?'It will fly, with limits':'It is sound'}</h3>${why?`<p class="dim">${esc(why)}.</p>`:!state.outside?'<p class="dim">Fix something on, and this says what it does.</p>':outWarnHTML(m)}</div>`
    +(r&&!why?`<div><h3>What it does</h3>${row('Stays straight',calm(r.margin,r.steer),calm(r.marginWas,r.steerWas))}${row('Steering used',r.steer>9.99?'far too much':pct(r.steer),pct(r.steerWas))}${row('Greatest air pressure',Math.round(r.q)+' kPa')}${row('Air drag',`${(outDrag(aeroLossFrac(m))*100).toFixed(1)}% of stage 1`,`${(aeroLossFrac(m)*100).toFixed(1)}% of stage 1`)}${row('Weight',sign(sum('dry'),x=>x<1?Math.round(x*1000)+' kg':x.toFixed(1)+' t'))}${sum('prop')>0?row('Fuel','+'+sum('prop').toFixed(1)+' t'):''}${row('Cost',sign(outCost(),x=>fM(x)))}</div>`:'')+(why?'':`<div><button class="btn" type="button" onclick="outTry()" ${outTryWhy()?`disabled title="${esc(outTryWhy())}"`:''}>Watch it climb</button><p class="dim" style="margin:6px 0 0">${esc(outTryWhy()||'One try, with nothing at stake.')}</p></div>`)+(h.full&&!why?`<div>${hangarFiguresHTML()}</div>`:'');
}
