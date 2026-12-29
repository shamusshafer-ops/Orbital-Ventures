/* OV-W11: the company's side of the world map: the planet panel, who was where, and the trip planner. */
{
let pass=0,total=0; const check=(n,ok,extra)=>{ total++; if(ok) pass++; else console.log('FAIL',n,extra===undefined?'':extra); };
const _els={}, _get=document.getElementById.bind(document); document.getElementById=id=>_els[id]||(_els[id]=_get(id));
newGame('engineer'); state.uiLayer='advanced';
check('the sidebar has a Map that opens the world map',departmentById('solar').label==='Map'&&openDepartment('solar')===true&&!!worldView&&worldView.id==='earth');
const before=JSON.stringify(state);
for(const x of worldView.things.filter(q=>q.group==='sky')){ worldPick(x.id); worldShow(true); const h=worldBodyHTML(x.id); check('the panel for '+x.name+' has no broken figures',!/NaN|undefined|Infinity|null/.test(h),h.slice(0,300)); }
state.windows=JSON.parse(before).windows; worldPick('mars'); worldShow(true); check('looking at a world changes nothing',JSON.stringify(Object.assign({},state,{selectedBody:JSON.parse(before).selectedBody}))===before);
check('Pluto and Charon are on it',['pluto','charon'].every(id=>worldView.things.some(x=>x.id===id))); { const r=ocLen(worldHelio('pluto',ocNow()))/WORLD_AU; check('Pluto is where it was in 1942, about 38 AU out',r>36&&r<40,r); }
check('a job that is out of reach says what it needs',/Needs reputation/.test(worldBodyHTML('mars'))&&!/worldJob/.test(worldBodyHTML('mars')));
check('and cannot be taken',worldJob('mars_orbit')===false&&state.activeMission!=='mars_orbit');
check('Earth offers the tracking stations',/Deep Space Network/.test(worldBodyHTML('earth')));
state.completed.mars_flyby=true; { const r=RIVALS.find(q=>q.firsts.some(f=>f.body==='moon')), f=r.firsts.find(q=>q.body==='moon'); state.rivalFired[r.id+'|'+f.name]=true; check('a rival at the Moon is named',worldWho('moon').some(q=>q[1]===r.color)&&worldBodyHTML('moon').includes(esc(r.name))); }
check('so are you at Mars',worldWho('mars')[0][0]==='You'); worldWhoShow(true); check('the marks can be put on',worldView.who); worldWhoShow(false);

/* the planner */
worldSide('plan'); check('with no far job it says so',worldView.side==='plan'&&$('wvTrip').innerHTML===''&&/None is open to you|Plan another job/.test($('wvOthers').innerHTML));
state.year=1968; state.rep=2000; for(const m of MISSIONS) if(m.id!=='mars_orbit') state.completed[m.id]=true; for(const r of RESEARCH) state.research[r.id]=true;
check('it says a tracking station is missing',/a tracking station/.test(worldBodyHTML('mars'))); state.trackingStations=TRACKING_STATIONS.map(q=>q.id);
check('a job is taken from the map',worldJob('mars_orbit')===true&&state.activeMission==='mars_orbit'&&!!worldView&&worldView.side==='plan'); 
check('the planner is on the map, and nowhere else',/tripDay/.test($('wvTrip').innerHTML)&&!/id="tripCard"/.test(require('fs').readFileSync('src/shell.html','utf8'))); check('without 3D it keeps its small map',/tripMap/.test($('wvTrip').innerHTML)&&!planTrip());
Object.assign(worldView,{gl:{},trackOn:{},trackBack:{}}); worldView.flat=false; worldPick('sun'); renderTripCard(); const p=planTrip(); check('with 3D the real map takes over',!!p&&!/tripMap/.test(tripCardHTML()));
{ const L=planLines(), t0=planTime(worldView), A=L[0].pts(), E=worldHelio('earth',t0), at=id=>worldHelio(id,(p.abs+p.out)*OC_DAY), near=(a,b)=>ocLen(ocLess(a,b))/WORLD_AU;
  check('the picture is that of launch day',t0===p.abs*OC_DAY); check('there is a way out and a way back',L.length===2); check('the way out starts at the Earth',near(A[0],E)<.01,near(A[0],E)); check('and ends at Mars on the day it arrives',near(A[A.length-1],at('mars'))<.01,near(A[A.length-1],at('mars')));
  const M=planMarks(t0), m=M.find(q=>q.id==='plan:there'); check('arrival, departure and home are marked',M.length===3&&/Reach Mars/.test(m.name)); check('the mark is at the end of the path',near(ocLess(m.at(t0),worldBody('sun',t0)),A[A.length-1])<.01);
  check('it says which day is shown',/the day you leave/.test(planWhen(worldView,t0))); _trip.play=.1; const t1=planTime(worldView); check('played, the days go by',t1>t0&&/flying out/.test(planWhen(worldView,t1))&&planMarks(t1).some(q=>q.id==='plan:ship')); _trip.play=null; }
{ const now=ocNow(); worldPick('pad'); check('a thing on the Earth is shown as it is now',planTime(worldView)===now&&worldView.side==='here'); }
worldSide('plan'); tripChoose(); check('the trip can be chosen there',state.committedWindow&&state.committedWindow.missionId==='mars_orbit'&&!!worldView); worldView.gl=null; worldView.flat=true;
setTab('bench'); check('going to a page closes the map',!worldView); check('it opens at the planner from elsewhere',openPlan()===true&&worldView.side==='plan'); closeWorld(); check('closed, the picture is at the real time',planTime(worldView)===ocNow());
{ const S=['render.js','world-plan.js','trip-page.js','departments.js','shell.html'].map(f=>require('fs').readFileSync('src/'+f,'utf8')).join('\n'); check('the old page is gone from the source',!/mapView|mapPopout|startMap3D|mapRoster|MapScene|renderMap\b/.test(S)&&!departmentById('solar').also.some(a=>/setTab/.test(a[1])));
  state.tab='bench'; setTab('map'); check('anything that still leads to it opens the map, over the page that is there',!!worldView&&state.tab==='bench'&&worldView.id==='earth'); closeWorld(); selectBody('mars'); check('a world can be opened from any page',!!worldView&&worldView.id==='mars'&&worldView.side==='here'); closeWorld();
  const old=JSON.parse(JSON.stringify({v:SAVE_VERSION,ts:1,state})); old.state.tab='map'; applyLoadedSave(old); check('a save made on the old page opens at headquarters',state.tab==='command');
  const b=siteBuildings().find(x=>x.key==='map'); check('the building at the Cape opens the planner',b&&b.act==='openPlan()'); openEarthPopout(); check('the live globe has the tracking stations',/Deep Space Network/.test(earthPopInfoHTML())); worldJob(MISSIONS[0].id); check('a job taken there closes it',!earthPopoutOpen); }
{ newGame('engineer'); check('no satellite, no signal',firstSignal()===null&&!/first signal/.test(worldBodyHTML('sun'))); const d=absDay(), at=y=>{ state.flightLog=[{id:'a',missionId:'first_sat',kind:'loss',up:absDay()-9e4},{id:'b',missionId:'first_sat',kind:'success',up:absDay()-Math.round(y*365.25)}]; return firstSignal(); };
  check('young, it is on its way to the nearest star',at(.2).passed===null&&at(.2).next[0]==='Proxima Centauri'&&/less than a light year/.test(firstSignalHTML())&&!/answer/.test(firstSignalHTML())); check('a lost satellite sent nothing',Math.abs(at(5).ly-5)<.01);
  check('nobody can answer before the way there and back',at(8.4).back===null&&at(8.6).back[0]==='Proxima Centauri'); check('it runs out of stars quietly',at(200).next===null&&!/undefined|NaN/.test(firstSignalHTML())); const b=JSON.stringify(state); worldBodyHTML('sun'); check('listening changes nothing',JSON.stringify(state)===b); check('the stars are in order',SIGNAL_STARS.every((x,i)=>!i||x[1]>SIGNAL_STARS[i-1][1]));
  at(28.6); console.log(firstSignalHTML().replace(/<[^>]+>/g,' ')); }
console.log(`${pass}/${total} checks passed`); if(pass!==total) process.exitCode=1;
}
