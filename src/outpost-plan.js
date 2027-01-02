/* ---------- OV-G8b: outposts at right angles, and solar wings that turn to the Sun ----------
   outpostPlan() says where modules stand that nobody has moved: each one docked to a real port of an earlier one, square to it. In orbit as on Mir (round a docking hub, its ends to the ports) with a truss across the top as on the Space Station; on the ground further apart, in streets, with level tunnels and the reactor well away from the people.
   outpostRoute() is the way of a tunnel on the ground: straight, or round one or two square corners, never slanting where that can be helped.
   outpostWings() is the one list of the wings of a ready-made module, for the picture, for what may stand where and for docking. A wing stands straight out from the hull or the truss on a turning joint at its narrow end and turns about its own length (wingsAim). On the ground wings stand up on masts, as NASA means to have them near the Moon's pole.
   Lengths here are those of the outpost scene, where half a unit is a metre. No random numbers; nothing in the simulation depends on any of it. */
const OUTPOST_LEVEL=1.42; // how high every port on the ground is, so that tunnels lie level
const OUTPOST_SUN={station:[9,22,17],base:[-18,28,12]};
function outpostWings(id,mode){
  const d=stationModuleDef(id)||{}, R=Math.max(.62,(d.dia||80)/78), out=[];
  if(id==='can_std'&&mode==='station'){ const z=typeof outpostKitArt==='function'&&outpostKitArt()?.80:R; for(const s of [-1,1]) out.push({x:1.39,y:0,z:s*z,to:[0,0,s],arm:.36,len:4.5,w:1.05,kind:'hab'}); }
  if(id==='power_truss'){ if(mode==='station') for(const e of [-1,1]) for(const s of [-1,1]) out.push({x:e*1.16,y:.1,z:s*.36,to:[0,0,s],arm:.42,len:5,w:1.1,kind:'truss'}); else for(const e of [-1,1]) out.push({x:e*1.16,y:.42,z:0,to:[0,1,0],arm:1.5,len:4.6,w:1.5,kind:'truss'}); }
  return out;
}
/* What a wing sweeps as it turns, as a box like those of assembly3dHullBox(). */
function outpostWingBoxes(n,mode){
  const c=Math.cos(n.yaw||0), s=Math.sin(n.yaw||0), lift=mode==='base'?assembly3dSiteLift(n.id,1):n.y||0; return outpostWings(n.id,mode).map(w=>{ const l=w.arm+w.len, at=[0,1,2].map(i=>[w.x,w.y,w.z][i]+w.to[i]*(w.arm*.5+l)/2), h=i=>Math.abs(w.to[i])?(l-w.arm*.5)/2:w.w/2; return {x:n.x+at[0]*c+at[2]*s,y:lift+at[1],z:n.z-at[0]*s+at[2]*c,yaw:n.yaw||0,hx:h(0),hy:h(1),hz:h(2)}; });
}
/* --- where they stand --- */
const _outpostPlans=new Map();
function outpostPlan(ids,mode){
  const key=mode+ids.map(id=>{ const d=stationModuleDef(id); return id+(d&&d.design?d.design.body:''); }).join(); let P=_outpostPlans.get(key); if(!P){ P=[]; ids.forEach((id,i)=>P.push(outpostPlace(P,id,i,mode))); if(_outpostPlans.size>60) _outpostPlans.clear(); _outpostPlans.set(key,P); } return P;
}
const outpostHub=id=>{ const d=stationModuleDef(id)||{}; return id==='node_hub'||!!(d.design&&/node/.test(d.design.body)); };
/* The best free place for module i beside those in P (the modules before it). */
function outpostPlace(P,id,i,mode){
  const base=mode==='base', truss=id==='power_truss', start={id,index:i,parent:-1,x:0,y:0,z:0,yaw:0,dockTargetPort:null,dockOwnPort:null,hidden:false}, shown=P.filter(n=>!n.hidden); if(!shown.length) return start;
  const extra=base?(id==='reactor_pad'?8:id==='rover_garage'||id==='isru_plant'||truss?3.4:2.2):0, cx=shown.reduce((a,n)=>a+n.x,0)/shown.length, cz=shown.reduce((a,n)=>a+n.z,0)/shown.length, boxes=P.map(n=>n.hidden?[]:[assembly3dHullBox(n,mode)]), wings=P.map(n=>n.hidden?[]:outpostWingBoxes(n,mode)), wide=b=>base?Object.assign({},b,{hx:b.hx+.9,hz:b.hz+.9}):b, hit=(A,B)=>A.some(a=>B.some(b=>assembly3dHullBoxesOverlap(a,b))); let best=null, low=Infinity;
  for(const T of shown){ const taken=new Set(); P.forEach(n=>{ if(n.hidden) return; if(n.parent===T.index) taken.add(n.dockTargetPort||assembly3dFacingPort({mode},T,n)); if(T.parent===n.index) taken.add(T.dockOwnPort||assembly3dFacingPort({mode},T,n)); });
    for(const port of assembly3dDockPorts(mode)) if(!taken.has(port)) for(const own of assembly3dDockPorts(mode)){
      const pose=assembly3dPortPose(T,port,mode), up=Math.abs(pose.ny)>.5, q=assembly3dDockPlacement(pose,assembly3dPortPose({id,x:0,y:0,z:0,yaw:0},own,mode),mode); if(!q) continue; if(truss&&!base&&!up) continue;
      const n=Object.assign({},start,{parent:T.index,dockTargetPort:port,dockOwnPort:own,x:q.x+pose.nx*extra,y:base?0:q.y,z:q.z+pose.nz*extra,yaw:up?(truss?(T.yaw||0)+Math.PI/2:0):Math.round(Math.atan2(Math.sin(q.yaw),Math.cos(q.yaw))/(Math.PI/2))*Math.PI/2}), list=P.concat(n), data={mode,nodes:list};
      const H=[assembly3dHullBox(n,mode)], W=outpostWingBoxes(n,mode); let bad=false; for(const o of P){ if(o.hidden) continue; if(o.index!==T.index&&hit(H.map(wide),boxes[o.index])||hit(H,wings[o.index])||hit(W,boxes[o.index])||hit(W,wings[o.index])||o.index!==T.index&&(assembly3dPortClearanceConflict(data,n,o)||assembly3dPortClearanceConflict(data,o,n))){ bad=true; break; } } if(bad) continue;
      if(base){ const g=outpostTunnelBox(pose,assembly3dPortPose(n,own,mode)); if(P.some(o=>!o.hidden&&o.index!==T.index&&hit([g],boxes[o.index]))) continue; for(const o of P){ const p=P[o.parent]; if(p&&!p.hidden&&!o.hidden&&hit(H,[outpostTunnelBox(assembly3dPortPose(p,o.dockTargetPort||assembly3dFacingPort(data,p,o),mode),assembly3dPortPose(o,o.dockOwnPort||assembly3dFacingPort(data,o,p),mode))])){ bad=true; break; } } if(bad) continue; }
      const end=own==='east'||own==='west', far=Math.hypot(n.x-cx,n.z-cz), round=Math.hypot(n.x,n.z), hub=outpostHub(T.id), mine=outpostHub(id), score=far*.5+round*.35+(up?(truss?-6:7):0)+(end||mine||up?0:3.5)+(port==='east'||port==='west'||hub?0:base?.8:3)+(mine&&!(port==='east'&&own==='west')?2:0)+(T.id==='reactor_pad'||T.id==='rover_garage'?6:T.id==='isru_plant'||T.id==='power_truss'?9:0)+(port==='bottom'?.6:0)+(port==='west'||port==='south'?.05:0);
      if(score<low-1e-6){ low=score; best=n; } } }
  if(best){ if(base) best.dockTargetPort=best.dockOwnPort=null; /* stands by itself; its tunnel finds the two ports */ return best; } return Object.assign(start,{parent:0,x:(1+i%4)*9,z:(1+Math.floor(i/4))*9}); // no port is free: beside the others
}
function outpostTunnelBox(a,b){ return {x:(a.x+b.x)/2,y:OUTPOST_LEVEL,z:(a.z+b.z)/2,yaw:0,hx:Math.abs(a.x-b.x)/2+.5,hy:.6,hz:Math.abs(a.z-b.z)/2+.5}; }
/* The places with what the player has moved (`saved`, by number). A module nobody has moved stays where the plan has it, unless the one it is docked to was moved or something now stands there. */
function outpostNodes(ids,mode,saved){
  const layout=saved||{}, P=outpostPlan(ids,mode), out=P.map((n,i)=>{ const p=layout[i]; return p?{id:n.id,index:i,parent:Number.isInteger(p.parent)?p.parent:n.parent,x:Number.isFinite(p.x)?p.x:n.x,y:mode==='base'?0:Number.isFinite(p.y)?p.y:n.y,z:Number.isFinite(p.z)?p.z:n.z,yaw:Number.isFinite(p.yaw)?p.yaw:n.yaw,dockTargetPort:p.dockTargetPort,dockOwnPort:p.dockOwnPort,hidden:!!p.hidden}:Object.assign({},n); });
  out.forEach((n,i)=>{ if(layout[i]||i===0) return; const moved=q=>q>=0&&layout[q]&&(layout[q].hidden||Math.hypot(out[q].x-P[q].x,out[q].y-P[q].y,out[q].z-P[q].z)>.05||Math.abs(Math.sin(((out[q].yaw||0)-(P[q].yaw||0))/2))>.01), box=assembly3dHullBox(n,mode), clash=out.some((o,k)=>k!==i&&layout[k]&&!o.hidden&&assembly3dHullBoxesOverlap(box,assembly3dHullBox(o,mode))); if(!moved(n.parent)&&!clash) return; const rest=out.map((o,k)=>k===i||k>i&&!layout[k]?Object.assign({},o,{hidden:true}):o); out[i]=outpostPlace(rest,n.id,i,mode); });
  return out;
}
/* --- tunnels on the ground --- */
/* From port a to port b (assembly3dPortPose): the points of a tunnel that leaves each one straight on and turns only square corners. Null when it cannot. */
function outpostRoute(a,b){
  const least=.95, dx=b.x-a.x, dz=b.z-a.z, along=dx*a.nx+dz*a.nz, side=-dx*a.nz+dz*a.nx, face=a.nx*b.nx+a.nz*b.nz, p=(s,t)=>({x:a.x+a.nx*s-a.nz*t,y:a.y,z:a.z+a.nz*s+a.nx*t});
  if(face<-.999){ if(along<=0) return null; if(Math.abs(side)<.03) return [a,b]; if(along<least*2||Math.abs(side)<1.79) return null; return [a,p(along/2,0),p(along/2,side),b]; }
  if(Math.abs(face)<.03){ const back=-b.nx*a.nz+b.nz*a.nx; return along>=least&&side*-back>=least?[a,p(along,0),b]:null; } return null;
}
/* The best pair of ports for the tunnel between a module and its parent, with its way: {from, to, points}. Ports that were docked by hand stay. */
function outpostTunnel(data,p,n){
  const free=(node,other)=>{ const used=new Set(); for(const o of data.nodes){ if(o.hidden||o===node||o===other) continue; if(o.parent===node.index) used.add(o.dockTargetPort||assembly3dFacingPort(data,node,o)); if(node.parent===o.index) used.add(node.dockOwnPort||assembly3dFacingPort(data,node,o)); } return assembly3dDockPorts(data.mode).filter(q=>!used.has(q)); }, A=n.dockTargetPort?[n.dockTargetPort]:free(p,n), B=n.dockOwnPort?[n.dockOwnPort]:free(n,p); let best=null, low=Infinity;
  for(const q of A) for(const r of B){ const a=assembly3dPortPose(p,q,data.mode), b=assembly3dPortPose(n,r,data.mode), points=outpostRoute(a,b); if(!points) continue; let cost=points.length*3; for(let i=1;i<points.length;i++){ const g=outpostTunnelBox(points[i-1],points[i]); cost+=Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z); for(const o of data.nodes) if(!o.hidden&&o!==p&&o!==n&&assembly3dHullBoxesOverlap(g,assembly3dHullBox(o,data.mode))) cost+=60; } if(cost<low){ low=cost; best={from:q,to:r,points}; } } return best;
}
/* A spot on the ground close to being in line with the module it belongs to is put in line with it, and it is turned square to it. */
function outpostSquare(data,n,spot){
  const p=data.nodes[n.parent]; if(!p||p.hidden) return spot; const q=Math.PI/2, yaw=(p.yaw||0)+Math.round(((n.yaw||0)-(p.yaw||0))/q)*q, c=Math.cos(p.yaw||0), s=Math.sin(p.yaw||0), dx=spot.x-p.x, dz=spot.z-p.z; let u=dx*c-dz*s, v=dx*s+dz*c; if(Math.abs(u)<1.8&&Math.abs(u)<Math.abs(v)) u=0; else if(Math.abs(v)<1.8) v=0; return Object.assign({},spot,{x:p.x+u*c+v*s,z:p.z-u*s+v*c,yaw});
}
/* Nobody walks to the reactor: cables in a tray on the ground lead to it. points: as of a tunnel. */
function outpostCable(points,materials){
  const g=new THREE.Group(), low=.13, a=points[0], z=points[points.length-1], out=(p,q)=>{ const d=Math.hypot(q.x-p.x,q.z-p.z); return {x:p.x+(q.x-p.x)/d*.5,y:low,z:p.z+(q.z-p.z)/d*.5}; }, P=[{x:a.x,y:a.y-.1,z:a.z},Object.assign(out(a,points[1]),{y:a.y-.1}),out(a,points[1]),...points.slice(1,-1).map(p=>({x:p.x,y:low,z:p.z})),out(z,points[points.length-2]),Object.assign(out(z,points[points.length-2]),{y:z.y-.1}),{x:z.x,y:z.y-.1,z:z.z}];
  for(const k of [-.13,0,.13]) for(let i=1;i<P.length;i++){ const p=P[i-1], q=P[i], dx=q.x-p.x, dz=q.z-p.z, far=Math.abs(a.x-z.x)>Math.abs(a.z-z.z), o=far?[0,k]:[k,0]; const t=assembly3dTube({x:p.x+o[0],y:p.y,z:p.z+o[1]},{x:q.x+o[0],y:q.y,z:q.z+o[1]},.05,k?materials.seam:materials.rim); t.castShadow=t.receiveShadow=true; g.add(t); if(k===0&&p.y===low&&q.y===low){ const n=Math.max(1,Math.round(Math.hypot(dx,dz)/1.6)); for(let j=0;j<=n;j++){ const b=assembly3dBox(far?.22:.5,.16,far?.5:.22,materials.rim,p.x+dx*j/n,.08,p.z+dz*j/n); b.castShadow=b.receiveShadow=true; g.add(b); } } }
  for(const p of [a,z]){ const c=new THREE.Mesh(new THREE.CylinderGeometry(.50,.50,.12,28),materials.rim); c.position.set(p.x,p.y,p.z); c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(p.nx,0,p.nz)); g.add(c); } return g;
}
/* What the picture looks at, and from how far, so that all of an outpost is in view. */
function outpostLook(nodes,least){ const on=nodes.filter(n=>!n.hidden), mid=k=>on.length?(Math.min(...on.map(n=>n[k]||0))+Math.max(...on.map(n=>n[k]||0)))/2:0, x=mid('x'), z=mid('z'); return {x,z,dist:Math.max(least,15+1.45*Math.max(0,...on.map(n=>Math.hypot(n.x-x,n.z-z))))}; }
/* Where a tunnel turns: a small round room, on its own foot. */
function outpostCorner(at,materials){
  const g=new THREE.Group(), put=(geo,m,y)=>{ const o=new THREE.Mesh(geo,m); o.position.y=y; o.castShadow=o.receiveShadow=true; g.add(o); return o; }; g.position.set(at.x,at.y,at.z); put(new THREE.CylinderGeometry(.80,.80,1.16,32),materials.shell,0); put(new THREE.SphereGeometry(.80,32,10,0,Math.PI*2,0,Math.PI/2),materials.shell,.58).scale.y=.34; for(const y of [-.56,.56]) put(new THREE.CylinderGeometry(.85,.85,.09,32),materials.rim,y); put(new THREE.CylinderGeometry(.24,.24,.10,20),materials.rim,.88); put(new THREE.CylinderGeometry(.62,.74,at.y-.58,24),materials.rim,-.58-(at.y-.58)/2); return g;
}
/* The ground is heaped up and levelled under what stands directly on it, to bring its ports to the height of the others. */
function outpostMound(d,soil){ const own=!!d.design, h=assembly3dSiteLift(d.id,Math.max(.62,(d.dia||80)/78))-(own?.03:.15); if(h<.1) return null; const e=assembly3dPortRadius({id:d.id},'base','east')-.1, n=assembly3dPortRadius({id:d.id},'base','north')-.1, out=h*1.5, v=[], ix=[], N=48, low=-.25; const ring=(k,y)=>{ for(let i=0;i<N;i++){ const a=i/N*Math.PI*2, c=Math.cos(a), s=Math.sin(a), f=Math.pow(Math.pow(Math.abs(c),5)+Math.pow(Math.abs(s),5),-.2), w=1+.05*Math.sin(a*5+1)+.03*Math.sin(a*11); v.push((e+k*w)*c*f,y,(n+k*w)*s*f); } }; ring(0,h); ring(out*.14,h-.03); ring(out*.55,h*.52); ring(out,.02); ring(out*1.3,low); for(let r=0;r<4;r++) for(let i=0;i<N;i++){ const a=r*N+i, b=r*N+(i+1)%N; ix.push(a,b,a+N,b,b+N,a+N); } const mid=v.length/3; v.push(0,h,0); for(let i=0;i<N;i++) ix.push(mid,(i+1)%N,i); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); const uv=[]; for(let i=0;i<v.length;i+=3) uv.push(v[i]/360,v[i+2]/360); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); const m=new THREE.Mesh(g,soil); m.castShadow=m.receiveShadow=true; return m; }
/* --- the wings --- */
/* Hangs the wings on a module. Each is a group that reaches out along its own x; what turns inside it is userData.turn. */
function outpostAddWings(g,id,mode,textures,trim){
  const M=outpostKitArt()?(n=>outpostMats()[outpostKitArt().mats.findIndex(m=>m[0]===n)]):()=>trim; for(const w of outpostWings(id,mode)){ const wing=new THREE.Group(), turn=new THREE.Group(), rod=(r,a,b,m)=>{ const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,b-a,24),m); o.rotation.z=-Math.PI/2; o.position.x=(a+b)/2; o.castShadow=o.receiveShadow=true; return o; }; wing.name='assemblySolarWing'; wing.position.set(w.x,w.y,w.z); wing.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),new THREE.Vector3(...w.to)); wing.userData.span={len:w.arm+w.len,w:w.w,arm:w.arm}; const mast=mode==='base';
    wing.add(rod(mast?.15:.13,-.10,.16,M('cloth')),rod(mast?.18:.16,.05,.10,M('alu'))); turn.add(rod(mast?.16:.14,.17,.27,M('steel')),rod(mast?.055:.045,.25,w.arm+.04,M('alu'))); if(mast) for(const k of [.5,.8,1.1]) turn.add(rod(.075,k,k+.05,M('steel')));
    const leaf=outpostLeaf(w.len,w.w,w.kind)||assembly3dPanel(w.len,w.w,textures.cells); leaf.position.x=w.arm+w.len/2; turn.add(leaf); wing.add(turn); wing.userData.turn=turn; g.add(wing); }
}
const _wingQ=[];
/* Turns every wing of a hull so that its cells face `to`, a direction in the scene, as nearly as one turning joint allows. dt: seconds for the player; left out, at once. */
function wingsAim(G,to,dt){
  const L=G.userData.wings||(G.userData.wings=(a=>{ G.traverse(o=>{ if(o.name==='assemblySolarWing'&&o.userData.turn) a.push(o); }); return a; })([])); if(!L.length||!to) return; if(!_wingQ.length) _wingQ.push(new THREE.Quaternion(),new THREE.Vector3()); const [q,v]=_wingQ; G.updateMatrixWorld(true); for(const w of L){ v.set(to[0]??to.x,to[1]??to.y,to[2]??to.z).applyQuaternion(w.getWorldQuaternion(q).invert()); if(v.y*v.y+v.z*v.z<1e-6) continue; const t=w.userData.turn, a=Math.atan2(v.z,v.y); if(dt==null||w.userData.aim==null) t.rotation.x=a; else { const d=Math.atan2(Math.sin(a-t.rotation.x),Math.cos(a-t.rotation.x)), m=.25*dt; t.rotation.x+=clampA(d,-m,m); } w.userData.aim=a; }
}
