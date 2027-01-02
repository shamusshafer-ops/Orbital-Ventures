// OV-H1: the hangar view. Pure plan, sizes, camera limits, and the promise that looking changes nothing.
let pass=0, fail=0; const check=(n,ok)=>{ if(ok) pass++; else { fail++; console.log('FAIL',n); } };
const near=(a,b,t)=>Math.abs(a-b)<=t;
newGame('engineer');
check('V-2 class is about 12 m',near(hangarRocketHeight({stages:[{prop:8.8,count:1,dia:1,eng:'a4'}]}),12,2));
check('Saturn V class is some 110 to 130 m, its hydrogen stages with the room they need',near(hangarRocketHeight({stages:[{prop:2100,count:5,eng:'f1_class'},{prop:450,count:5,eng:'hydrolox_up'},{prop:107,count:1,eng:'hydrolox_up'}]}),120,10));
check('the transfer stage counts',hangarRocketHeight({stages:[{prop:50,eng:'a4'}],transferProp:50})>hangarRocketHeight({stages:[{prop:50,eng:'a4'}]})+4);
check('bad designs still have a size',[null,{},{stages:[]},{stages:[{prop:NaN}]}].every(s=>hangarRocketHeight(s)===5));
check('and a ceiling',hangarRocketHeight({stages:[{prop:1e9,eng:'a4'}]})===220);
let prev=null, grew=true, steps=new Set(); for(let y=1942;y<=2110;y++){ const p=hangarPlan(y,[]); if(prev&&(p.h<prev.h-1e-9||p.w<prev.w-1e-9||p.d<prev.d-1e-9||p.index<prev.index)) grew=false; steps.add(p.h.toFixed(3)); prev=p; }
check('the hall never shrinks as years pass',grew); check('it grows in many small steps',steps.size>=20);
check('every hall is reached and has a look',HANGAR_HALLS.every((h,i)=>hangarPlan(h.from,[]).index===i&&HANGAR_LOOKS[h.look]));
check('nothing gained is far from the next',HANGAR_FITTINGS.filter(f=>f.from<1980).map(f=>f.from).sort((a,b)=>a-b).every((y,i,a)=>!i||y-a[i-1]<=6));
check('every fitting can be drawn',HANGAR_FITTINGS.every(f=>typeof HANGAR_BUILD[f.id]==='function'&&f.name)&&new Set(HANGAR_FITTINGS.map(f=>f.id)).size===HANGAR_FITTINGS.length);
check('old gear is cleared away',hangarFittings(1949).some(f=>f.id==='hoist')&&!hangarFittings(1950).some(f=>f.id==='hoist'));
check('later halls hold more',hangarFittings(1970).length>hangarFittings(1942).length&&hangarFittings(2060).length>hangarFittings(1970).length);
check('latest is the newest arrival',hangarPlan(1950,[]).latest.id==='crane');
check('the roof clears any rocket',[5,20,60,110,170].every(h=>[1942,1970,2090].every(y=>hangarPlan(y,[h]).h>h*1.2+4)));
const small=hangarNow(); state.hangar=[{id:'x',spec:{stages:[{prop:2657,count:5,dia:1,eng:'a4'}]}}]; const big=hangarNow();
check('a built giant raises the roof, not the rocket on show',big.plan.h>small.plan.h&&big.height===small.height&&big.plan.h>70); state.hangar=[{id:'y'},null]; check('odd hangar records are skipped',hangarNow().plan.h===small.plan.h); state.hangar=[];
state.year=1960; const realEra=currentEra; currentEra=()=>ERAS[3]; check('the hall is the one for this year, whatever the era',hangarYear()===1960&&hangarNow().plan.name==='Assembly hall'); currentEra=realEra; state.year=1942; check('the hall is told apart by year only when something changed',hangarHallId(1942)===hangarHallId(1943)&&hangarHallId(1945)!==hangarHallId(1946)&&hangarHallId(1957)!==hangarHallId(1958));
const cap=hangarCaptionHTML(hangarNow()); check('caption',cap.includes('Workshop, 1942')&&cap.includes('1 stage.')&&cap.includes('Newest addition'));
const c={W:40,H:30,Zb:-14,Zf:30,D:44,T:20,R:2,base:1.5}; let inside=true, door=true;
for(let yaw=0;yaw<6.3;yaw+=.1) for(const pitch of [-.6,0,.5,1.15]) for(const dist of [4,15,40,78]){ const e=hangarEye({yaw,pitch,dist,ty:10},c); if(e.y<1||e.z<c.Zb) inside=false; if(e.z<c.Zf&&(Math.abs(e.x)>c.W/2||e.y>c.H)) inside=false; if(e.z>c.Zf&&Math.abs(e.x)*c.Zf/e.z>c.W/2) door=false; }
check('the camera stays in the building',inside); check('and looks in through the doorway from outside',door);
const l=hangarLimit({yaw:0,pitch:9,dist:9999,ty:-5},c); check('limits hold',l.pitch===1.15&&l.dist===c.H*2.6&&l.ty===.6);
const v=hangarViews(c,1.7); check('three distances, far to near',v.hall.dist>v.rocket.dist&&v.rocket.dist>v.engines.dist);
check('without 3D the bench keeps its flat drawing',hangarSync()===false&&hangar===null);
const key=hangarRocketKey(hangarNow()); check('the rocket is redrawn only for a real change',key===hangarRocketKey(hangarNow())); state.stages[0].prop+=1; check('and is for one',key!==hangarRocketKey(hangarNow())); state.stages[0].prop-=1;
benchBuild(); const before=JSON.stringify(state), rnd=Math.random; let draws=0; Math.random=()=>{ draws++; return rnd(); }; hangarNow(); hangarCaptionHTML(hangarNow()); openHangar(); closeHangar(); Math.random=rnd;
check('looking changes nothing',JSON.stringify(state)===before); check('and draws no random number',draws===0); check('it closes cleanly without 3D',hangar===null); closeHangar(); check('closing twice is harmless',hangar===null);
console.log(`${pass}/${pass+fail} passed`); process.exit(fail?1:0);
