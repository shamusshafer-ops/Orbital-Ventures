// OV-H2: lifting, placing and setting aside assemblies. The graph rules, the sizes and the undo history (no 3D here).
let pass=0, fail=0; const check=(n,ok)=>{ if(ok) pass++; else { fail++; console.log('FAIL',n); } };
newGame('engineer'); const uidOf=(b,id,k)=>b.parts.filter(p=>p.defId===id)[k||0].uid, ids=b=>stackSpine(b).map(p=>p.defId).join(' '), whole=b=>{ const u=new Set(b.parts.map(p=>p.uid)); return u.size===b.parts.length&&b.links.length===b.parts.length-1&&b.links.every(l=>u.has(l.parent)&&u.has(l.child)); };
const two=()=>stateDesignToBuild({stages:[{prop:20,count:3,dia:1,eng:'a4'},{prop:8,count:1,dia:1,eng:'a4'}],boosters:{count:2,eng:'solid_castor',prop:5}});
let b=two(), frozen=JSON.stringify(b);
// lifting
const low=uidOf(b,'decoupler'), t=takeSub(b,low); check('lifting takes everything below',ids(t.sub)==='decoupler tank_std engine_a4'&&t.sub.parts.some(p=>p.defId==='booster_solid')&&ids(t.build)==='probe_core tank_std engine_a4');
check('both halves are whole',whole(t.build)&&whole(t.sub)); check('the original is untouched',JSON.stringify(b)===frozen); check('the payload cannot be lifted',takeSub(b,b.root)===null&&takeSub(b,'nope')===null);
const own=t.sub.parts.find(p=>p.defId==='tank_std'); check('a lifted tank keeps its load',own._propOverride===20);
// putting back
const tg=subTargets(t.build,t.sub), end=tg.find(x=>!x.insert); check('it can go back where it was',!!end); const back=placeSub(t.build,end,t.sub); check('and gives the same rocket',buildDesignSig(back)===buildDesignSig(b)&&whole(back));
// new parts
const one=stateDesignToBuild({stages:[{prop:8,count:1,dia:1,eng:'a4'}]}), at=(b,id)=>subTargets(b,newSub(id)).map(x=>(x.insert?'in ':'')+x.at+' '+buildPart(b,x.parent).defId);
check('a tank goes between',at(one,'tank_std').join()==='in bottom probe_core,in bottom tank_std'); check('never strapped to the side',!at(one,'tank_std').some(x=>x.includes('radial')));
check('a second engine has no place',at(one,'engine_a4').length===0); check('a nose goes on top only',at(one,'nosecone').join()==='top probe_core'); check('a booster goes on the side only',at(one,'booster_solid').join()==='radial tank_std'); check('a wide tank needs an adapter',at(one,'tank_large').length===0);
const mid=placeSub(one,subTargets(one,newSub('tank_std'))[1],newSub('tank_std')); check('inserting keeps the stack',ids(mid)==='probe_core tank_std tank_std engine_a4'&&whole(mid)); check('and adds its fuel',buildToStageIR(mid).stages[0].prop===16);
const eng=subTargets(takeSub(one,uidOf(one,'engine_a4')).build,newSub('engine_a4')); check('a bare tank takes an engine',eng.length===1&&!eng[0].insert);
const nuke=Object.keys(ENGINES).find(k=>ENGINES[k].transferOnly), sub=k=>{ const s=newSub('engine_a4'); s.parts[0]._engOverride=k; return s; };
if(nuke){ const gap=takeOne(b,uidOf(b,'engine_a4')), bare=takeSub(one,uidOf(one,'engine_a4')).build; check('a space-only engine cannot lift off',!subTargets(bare,sub(nuke)).length); check('nor come in inside an assembly',(()=>{ const s=newSub('tank_std'); joinSub(s,s.root,'bot',sub('a4')); s.parts[1]._engOverride=nuke; return !subTargets(emptyBuild('probe_core'),s).length; })()); if(gap) check('it may go on an upper stage',subTargets(gap.build,sub(nuke)).some(x=>x.insert)); }
// every offered joint works, for every part and assembly
let all=true; for(const g of [one,two(),emptyBuild('capsule_mk1'),emptyBuild('probe_core')]) for(const s of Object.values(PART_DEFS).filter(d=>!d.phys.isPayload).map(d=>newSub(d.id)).concat([t.sub])) for(const x of subTargets(g,s)){ const r=placeSub(g,x,s); if(!r||!whole(r)||r.parts.length!==g.parts.length+s.parts.length) all=false; } check('every ring offered really works',all);
// taking one out
const o=takeOne(mid,stackSpine(mid)[1].uid); check('one part comes out and the gap closes',ids(o.build)==='probe_core tank_std engine_a4'&&o.sub.parts.length===1&&whole(o.build)); check('no closing what cannot join',takeOne(b,uidOf(b,'decoupler'))===null); check('nor the last part',takeOne(one,uidOf(one,'engine_a4'))===null);
// sizes
const L=hangarLayout(b,{fairing:true}), tall=L.items.filter(i=>i.kind!=='booster'); check('parts sit on one another',tall.every((x,i)=>!i||Math.abs(tall[i-1].y-(x.y+x.h))<1e-9)&&Math.abs(tall[tall.length-1].y)<1e-9); check('nothing is sizeless',L.items.every(x=>x.h>0&&x.r0>0&&Number.isFinite(x.y)));
const tank=hangarLayout(takeOne(mid,hangarLayout(mid).items.filter(x=>x.kind==='tank')[1].uid).sub).items[0], on=hangarLayout(mid).items.filter(x=>x.kind==='tank')[1]; check('a tank is the same size on the floor and the rocket',tank.h===on.h&&tank.D===on.D);
check('engines fit under their tank',[1,2,3,4,5,7,8].every(n=>{ const g=stateDesignToBuild({stages:[{prop:100,count:n,dia:1,eng:'f1_class'}]}), e=hangarLayout(g).items.find(x=>x.kind==='engine'); const orbit=n===1?0:e.r1*.94-e.bell; return orbit+e.bell<=e.r1+1e-9&&e.bell>0; }));
check('a fairing makes way for a nosecone',(()=>{ const g=placeSub(one,subTargets(one,newSub('nosecone'))[0],newSub('nosecone')), c=hangarLayout(g,{fairing:true}).items.find(x=>x.kind==='core'); return !c.fairing&&hangarLayout(one,{fairing:true}).items[0].fairing; })());
check('every part has a drawing',Object.values(PART_DEFS).every(d=>hangarLayout(newSub(d.id)).items.every(x=>HANGAR_PART_DRAW[x.kind])));
// committing through the bench
state.stages=[{prop:8,count:1,dia:1,eng:'a4'}]; benchBuild(); const before=benchDesignSig(), lift=takeSub(benchBuild(),uidOf(benchBuild(),'engine_a4')); benchReplace(lift.build,[lift.sub]);
check('an unfinished rocket keeps the last working one',benchDesignSig()===before&&benchFlyable(buildToStageIR(benchBuild()))!==null); check('the engine waits on the floor',_benchSpares.length===1);
check('loose parts never reach a save',!JSON.stringify(state).includes('_spares')&&!JSON.stringify(_benchUndo).includes('_spares'));
benchUndo(); check('undo brings the engine back and clears the floor',ids(benchBuild())==='probe_core tank_std engine_a4'&&_benchSpares.length===0); benchRedo(); check('redo puts it on the floor again',_benchSpares.length===1&&ids(benchBuild())==='probe_core tank_std');
benchReplace(placeSub(benchBuild(),subTargets(benchBuild(),_benchSpares[0])[0],_benchSpares[0]),[]); check('reattached, it flies again',!benchFlyable(buildToStageIR(benchBuild()))&&benchDesignSig()===before);
benchReplace(mid.parts?placeSub(benchBuild(),subTargets(benchBuild(),newSub('tank_std'))[0],newSub('tank_std')):null); check('a new tank reaches the flown rocket',state.stages[0].prop===16);
const guard=benchGuard; benchGuard=()=>false; const n=_benchUndo.length; check('nothing changes under administration',benchReplace(one)===false&&_benchUndo.length===n&&state.stages[0].prop===16); benchGuard=guard;
_benchSpares=[newSub('tank_std')]; resetBenchTransients(); check('a new campaign starts with a clear floor',_benchSpares.length===0);
// panels
state.unlocked.solid_castor=true; const html=hangarPartsHTML(); check('the list offers what is unlocked',html.includes('data-part="tank_std"')&&html.includes('data-part="booster_solid"')&&!html.includes('data-part="engine_f1"')&&!html.includes('capsule_mk1'));
const s0=JSON.stringify(state), rnd=Math.random; let draws=0; Math.random=()=>{ draws++; return rnd(); }; const c=placeSub(benchBuild(),subTargets(benchBuild(),newSub('tank_std'))[0],newSub('tank_std')), f=hangarFiguresHTML(c); Math.random=rnd;
check('the preview shows now and then',f.includes('now ')&&f.includes('Liftoff')); check('and changes nothing',JSON.stringify(state)===s0&&draws===0); check('an unfinished one says why',hangarFiguresHTML(emptyBuild('probe_core')).includes('Not ready to fly'));
check('fuel slider covers small to large',hangarFuelOf(0)===.5&&hangarFuelOf(1000)===1000&&hangarFuelOf(400)<20);
console.log(`${pass}/${pass+fail} passed`); process.exit(fail?1:0);
