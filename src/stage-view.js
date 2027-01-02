/* ---------- OV-E7a: watching a dropped stage fall ----------
   On the orbit screen, like a mission's capsule (home-hand.js): `_orb.own` is the piece and `_orb.fell` the flight it came from. The company's calendar stands still meanwhile, and closing changes nothing.
   The piece is the very one of the launch film (cape3dVehicleMesh), cut here into what the air can take off. Tanks are cut into plates, so that they tear instead of vanishing. */

/* --- cutting --- */
/* A mesh cut at these heights and into this many sectors: [{key, at: its middle, geo}]. Triangles that cross a height are cut, not moved. */
function fellCut(geo,M,heights,sectors){
  const g=geo.index?geo.toNonIndexed():geo.clone(); g.applyMatrix4(M); const P=g.attributes.position, N=g.attributes.normal, U=g.attributes.uv, n=P.count, bins=new Map(), turned=M.determinant()<0;
  const vert=i=>[P.getX(i),P.getY(i),P.getZ(i),N?N.getX(i):0,N?N.getY(i):1,N?N.getZ(i):0,U?U.getX(i):0,U?U.getY(i):0], mix=(a,b,f)=>a.map((v,k)=>v+(b[k]-v)*f), put=poly=>{ let x=0,y=0,z=0; for(const v of poly){ x+=v[0]; y+=v[1]; z+=v[2]; } x/=poly.length; y/=poly.length; z/=poly.length; let band=0; while(band<heights.length&&y>heights[band]) band++; const sec=sectors>1?Math.floor((Math.atan2(z,x)/(2*Math.PI)+.5+.11*band)%1*sectors):0, key=band+'.'+sec; let L=bins.get(key); if(!L) bins.set(key,L=[]); for(let i=1;i<poly.length-1;i++) L.push(poly[0],turned?poly[i+1]:poly[i],turned?poly[i]:poly[i+1]); };
  for(let i=0;i<n;i+=3){ let list=[[vert(i),vert(i+1),vert(i+2)]]; for(const h of heights){ const next=[]; for(const p of list){ const lo=p.some(v=>v[1]<h-1e-5), hi=p.some(v=>v[1]>h+1e-5); if(!lo||!hi){ next.push(p); continue; } const A=[], B=[]; p.forEach((v,k)=>{ const w=p[(k+1)%p.length], a=v[1]-h, b=w[1]-h; (a<=0?A:B).push(v); if(a===0) B.push(v); if(a*b<0){ const c=mix(v,w,a/(a-b)); A.push(c); B.push(c); } }); if(A.length>2) next.push(A); if(B.length>2) next.push(B); } list=next; } list.forEach(put); }
  const out=[]; for(const [key,L] of bins){ const b=new THREE.Box3(), v=new THREE.Vector3(); for(const q of L) b.expandByPoint(v.set(q[0],q[1],q[2])); const c=b.getCenter(new THREE.Vector3()), p=new Float32Array(L.length*3), m=new Float32Array(L.length*3), u=new Float32Array(L.length*2); L.forEach((q,i)=>{ p[i*3]=q[0]-c.x; p[i*3+1]=q[1]-c.y; p[i*3+2]=q[2]-c.z; m[i*3]=q[3]; m[i*3+1]=q[4]; m[i*3+2]=q[5]; u[i*2]=q[6]; u[i*2+1]=q[7]; }); const r=new THREE.BufferGeometry(); r.setAttribute('position',new THREE.BufferAttribute(p,3)); r.setAttribute('normal',new THREE.BufferAttribute(m,3)); r.setAttribute('uv',new THREE.BufferAttribute(u,2)); out.push({key,at:c,geo:r}); } g.dispose(); return out;
}

/* --- the piece --- */
/* {G: all of it, standing with its middle at 0; parts: {id: group}; len, wide}. */
function fellMade(a){
  const R=a.fell, x=R.list[a.n], body=fellBody(a), ids=body.pieces.map(b=>b.id), whole=cape3dVehicleMesh(Object.assign({},R.vehicle)), u=whole.userData; whole.updateMatrixWorld(true);
  const s=u.stageGroups[Math.min(x.i||0,u.stageGroups.length-1)], from=x.k==='stage'?s&&s.group:x.k==='booster'?u.boosterGroup&&u.boosterGroup.children[0]:x.k==='half'?u.fairing&&u.fairing.halves[0]:u.tower&&u.tower.group, parts={}, G=new THREE.Group(); for(const id of ids){ parts[id]=new THREE.Group(); G.add(parts[id]); } if(!from) return {G,parts,len:x.size.len,wide:x.size.D/2};
  const box=new THREE.Box3().setFromObject(from), mid=box.getCenter(new THREE.Vector3()), k=1/VEHICLE_SCALE, H=(box.max.y-box.min.y)*k, D=new THREE.Matrix4().makeScale(k,k,k).multiply(new THREE.Matrix4().makeTranslation(-mid.x,-mid.y,-mid.z)), one=ids.length===1, tank={lo:1e9,hi:-1e9}, all=[];
  from.traverse(o=>{ if(!o.isMesh||!o.visible||x.home&&/^rocket:leg$/.test(o.userData.info||'')||!o.geometry||!o.geometry.attributes.position) return; let p=o, kind=''; while(p&&p!==from){ if(p.userData.kind){ kind=p.userData.kind; break; } p=p.parent; } const M=D.clone().multiply(o.matrixWorld), b=new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(M); if(kind==='tank'||kind==='adapter'||kind==='solid'){ tank.lo=Math.min(tank.lo,b.min.y); tank.hi=Math.max(tank.hi,b.max.y); } all.push({o,kind,M,b}); });
  if(tank.hi<tank.lo){ tank.lo=-H/2+H*(x.k==='booster'?.12:.2); tank.hi=H/2; } const L=tank.hi-tank.lo, half=tank.lo+L*.54, cuts=[.18,.36,.54,.70,.86].map(f=>tank.lo+L*f), skin=m=>{ const c=m.clone(); c.side=THREE.DoubleSide; return c; }, mats=new Map(), look=m=>{ if(Array.isArray(m)) m=m[0]; if(!mats.has(m)) mats.set(m,skin(m)); return mats.get(m); };
  const put=(id,c,o)=>{ const m=new THREE.Mesh(c.geo,look(o.material)); m.position.copy(c.at); m.castShadow=false; (parts[id]||parts[ids[ids.length-1]]).add(m); return m; };
  for(const q of all){ const mine=x.k==='booster'&&!one; if(one){ for(const c of fellCut(q.o.geometry,q.M,[],1)) put(ids[0],c,q.o); continue; } if(q.kind==='engine'||q.kind==='ring'){ for(const c of fellCut(q.o.geometry,q.M,[],q.kind==='ring'?4:1)) put(q.kind==='ring'?'ring':'motors',c,q.o); continue; }
    for(const c of fellCut(q.o.geometry,q.M,mine?[tank.lo,...cuts]:cuts,6)){ const y=c.at.y; put(mine&&y<tank.lo?'motors':y<half?'lower':'upper',c,q.o); } }
  /* plates that belong together (paint, pipes and skin of one place) go together */ for(const id of ['upper','lower','ring']){ const g=parts[id]; if(!g) continue; const B=new Map(); for(const m of [...g.children]){ const key=Math.round((m.position.y-tank.lo)/Math.max(.1,L*.18))+'.'+Math.floor((Math.atan2(m.position.z,m.position.x)/(2*Math.PI)+.5)*6), at=B.get(key); if(!at) B.set(key,[m]); else at.push(m); } for(const list of B.values()){ const big=list.reduce((p,m)=>m.geometry.attributes.position.count>p.geometry.attributes.position.count?m:p,list[0]), P=new THREE.Group(); P.position.copy(big.position); g.add(P); for(const m of list){ m.position.sub(P.position); P.add(m); } } }
  const made={wide:Math.max(.5,x.size.D/2)}; if(x.home&&s&&s.jets) made.jets=Object.assign({},s.jets,{r:s.jets.r*k,R:s.jets.R*k}); if(x.home){ made.legs=backLegs(made,from,D,look); for(const l of made.legs) (parts.lower||G).add(l.H); }
  return {...made,G,parts,len:H,motors:parts.motors&&-H/2+(tank.lo+H/2)*.5};
}
/* For heatSet(): a piece cut the way heat.js counts it. Made once for a screen. */
const _fellMade=new Map();
function fellKit(a){ let K=_fellMade.get(a.id); if(!K){ _fellMade.clear(); _fellMade.set(a.id,K=fellMade(a)); } return K; }
const fellLook=a=>({key:'fell|'+a.id,size:a.fell.list[a.n].size.len*1.05,make:()=>{ const G=new THREE.Group(); G.userData.flame=.5; return G; }}); // the set of pieces is drawn from the first picture on
/* How it turns: slowly at first, then faster as the air takes hold, and the engines hang down under what is left. */
function fellNose(F,q,t){
  if(F.way&&(F.broke==null||t<F.broke)) return backNose(F,q,t);
  const W=F.spun||(F.spun=(()=>{ let a=.35, was=0; return F.E.points.map(p=>{ const h=p.t-was; was=p.t; a+=h*(.035+Math.min(.75,p.q/14000)*(p.air<350?.55:1)); return [p.t,a]; }); })()), P=W.length-1; let lo=0, hi=P; while(hi-lo>1){ const m=(lo+hi)>>1; if(W[m][0]<=t) lo=m; else hi=m; } const f=W[hi][0]>W[lo][0]?clampA((t-W[lo][0])/(W[hi][0]-W[lo][0]),0,1):0, a=W[lo][1]+(W[hi][1]-W[lo][1])*f;
  const w=ocLen(q.w)>1?ocUnit(q.w):ocTimes(ocUnit(q.p),-1), n=ocUnit(ocCross(F.s.p,F.s.v)), side=ocUnit(ocCross(n,w)), free=ocMix(ocMix(ocTimes(w,Math.cos(a)),side,Math.sin(a)),n,.25*Math.sin(t*.13)), broke=F.body.off.find(x=>x.id==='lower')||F.body.off.find(x=>x.id==='upper'), k=broke&&F.body.root==='motors'?clampA((t-broke.t)/9,0,1):0;
  if(!k) return ocUnit(free); const hang=ocMix(ocMix(ocTimes(w,-1),side,.35*Math.sin(t*1.1)),n,.3*Math.sin(t*.83+1)); return ocUnit(ocMix(ocTimes(ocUnit(free),1-k),ocUnit(hang),k+.001));
}
/* What boils out of a tank that breaks: a cloud that stays behind. Made with the screen. */
function fellCloud(V){ const tx=cape3dPlumeTexture(), L=V.fellCloud=Array.from({length:22},()=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,color:0xe9f1f6,transparent:true,opacity:0,depthWrite:false})); s.visible=false; s.renderOrder=5; V.near.add(s); return s; }); return L; }
/* In airDraw(): after the pieces have been put in place. */
function fellDraw(V,t,E,lit){
  const F=_orb.fall.F, K=V.airKit, L=V.fellCloud; if(!L) return; const off=F.body.off.filter(x=>/^(upper|lower)$/.test(x.id)); L.forEach((s,i)=>{ const x=off[i%2], u=x?t+E.rest-x.t:-1, h=k=>hangarNoise(i*3.7+k*5.1), life=3+5*h(1); s.visible=u>0&&u<life; if(!s.visible) return; const a=h(2)*6.283, R=K.set.wide, d=Math.sqrt(h(3))*R*(1+u*1.3);
    s.position.set(0,0,0).addScaledVector(E.X,Math.cos(a)*d).addScaledVector(E.Z,Math.sin(a)*d).addScaledVector(E.W,(h(4)*16+5)*u*(1+.5*u)+(h(5)-.5)*K.set.len*.5); s.scale.setScalar(R*(1.2+u*(1.6+2.2*h(6)))); s.material.opacity=.42*Math.min(1,u*5)*Math.pow(1-u/life,1.6)*lit; });
}
/* The sea or the land it falls on, for the picture: nothing floats there afterwards. */
function fellMeet(D){ const F=D.F; if(F.E.end!=='water') return null; if(F.meet) return F.meet; const at=homeSpot(F,D.t0), wet=airWet(at); F.wet=wet; return F.meet={wet,pts:null,sky:meetSky(at,D.t0+F.E.t,wet),land:wet?null:meetGround(at)}; }
/* Where the middle of the picture is: on the whole stage first, then on what is left of it. */
function fellShift(set,t,quat){ const M=set.made, b=set.F.body.off.find(x=>x.id==='lower'), k=b&&M.motors!=null?clampA((t-b.t)/2.5,0,1):0; return new THREE.Vector3(0,-(M.motors||0)*k*k*(3-2*k),0).applyQuaternion(quat); }

/* --- the screen --- */
function openFell(n){
  const d=state.lastDebrief, R=d&&d.fell; if(!R||!R.list[n]) return false; if(state.over||activeLaunchTransaction()||animState){ announceAction('Finish the flight that is under way first.'); return false; } const f=fellFate(R,n,d.abs); if(f.stays||!f.F) return false; if(modalOpen()&&hideModal()===false) return false; try{ stopTimeAuto(); }catch(e){} if(worldView) closeWorld(true); closeOrbit(true); _fellMade.clear();
  const O=_orb={id:f.a.id,own:f.a,fell:{R,n,day:d.abs},s:{p:f.s.p.slice(),v:f.s.v.slice()},t:f.t0,point:'forward',nose:null,burn:false,gentle:false,speed:0,plan:null,target:null,watch:true,spent:0,say:''}; O.nose=ocUnit(f.s.v); O.fall={F:f.F,t0:f.t0,hand:null,aim:null}; O.say=f.F.way?'It clears the rocket, and turns its engines forward.':fellBig(fellLine(R,n,d.abs).split(': ')[1].split(/[;.]/)[0])+'.'; O.nose=fellNose(f.F,airAt(f.F,0),0);
  const V=orbView=orbNewView(); orbBuild(V); orbScene(V); if(!V.gl) V.big=true; V.cape=typeof cape3d!=='undefined'&&cape3d&&!cape3d.paused; if(V.cape) pauseCape3D(); V.yaw=2.15; V.pitch=.16; orbShow(true); V.raf=requestAnimationFrame(orbFrame); return true;
}
/* It is down: back to the page, with what became of it. */
function fellDown(){ const O=_orb, f=O.fell; closeOrbit(); if(modalOpen()) return; const L=f.R.list, more=L.map((x,i)=>({x,i})).filter(q=>q.i!==f.n&&!fellFate(f.R,q.i,f.day).stays); showModal(`<h2>${esc(fellBig(fellName(L[f.n])))}</h2><p>${esc(fellBig(fellLine(f.R,f.n,f.day).split(': ').slice(1).join(': ')))}</p><div class="btn-row" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">${more.map(q=>`<button class="btn ghost" type="button" onclick="openFell(${q.i})">Watch: ${esc(fellName(q.x))}</button>`).join('')}<button class="btn ghost" type="button" onclick="openFell(${f.n})">See it again</button><button class="btn" data-first type="button" onclick="hideModal()">Close</button></div>`); }
/* The figures on the left. */
function fellRowsNow(F,t){
  if(F.way) return backRows(F,t);
  const q=airAt(F,t), E=F.E, B=F.body, gone=B.off.filter(x=>x.t<=t).map(x=>x.id), N=heatAt(F,t), L=[['Now',q.over?E.end==='burnt'?'Gone':'Hit the '+(F.wet===false?'ground':'sea'):gone.includes('lower')?'The engines fall on alone':gone.includes('upper')?'Broken, and falling':q.climb>0&&q.alt>6e4?'Coasting up':q.g>.05?'Turning over in the air':'Falling'],['Height',q.alt<3000?`${fI(Math.round(q.alt))} m`:orbKm(q.alt/1000)],['Speed in the air',speedText(q.air)],['Push',`${q.g.toFixed(1)} g`,q.g>5],['The air presses with',`${(q.q/1000).toFixed(q.q<1e4?1:0)} kPa`,q.q>12000],['Its skin',`${fI(Math.round((N.hot?N.hot.T:20)/10)*10)} °C`,N.hot&&N.hot.T>300]]; if(q.air<400) L.pop(); /* thick slow air cools it again, which heat.js does not count */ const done=gone.filter((x,i,a)=>x!=='ring'||a.length<2); if(done.length) L.push(['Lost',done.map(heatName).join(', '),true]); if(!q.over) L.push([E.end==='burnt'?'The end':'It hits','in '+orbTime(E.t-t)]); return q.over?L.filter(r=>!/^(Push|The air)/.test(r[0])):L;
}
