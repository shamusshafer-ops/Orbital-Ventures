// OV-C5.1. Active time must be time a person spent, each checkpoint must be marked once at the right moment, and nothing here may touch the simulation.
let pass=0, fail=0; function check(name,ok,why){ if(ok) pass++; else { fail++; console.log('FAIL:',name,why===undefined?'':JSON.stringify(why)); } }
let NOW=1e12; Date.now=()=>NOW; const MIN=60000, text=h=>String(h).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
campaignRandom=()=>{ state.randomState=((state.randomState>>>0)+MULBERRY_INCREMENT)>>>0; return mulberryValue(state.randomState); };
const C=()=>state.career, snap=()=>JSON.stringify({v:SAVE_VERSION,state}), load=s=>applyLoadedSave(JSON.parse(s)), wait=m=>{ NOW+=m*MIN; }, move=m=>{ wait(m); playInput(); };
function fresh(d,seed){ newGame(d||'engineer'); state.randomState=seed||7; startCareer(); animEnabled=false; _gameStarted=true; hideModal(); }

/* ---- active time ---- */
localStorage.clear(); fresh(); check('a new career starts empty', C().ms===0&&!C().joined&&!Object.keys(C().marks).length&&C().start.difficulty==='engineer'&&C().money===state.money);
wait(30); writeSave(); check('no time before the first input', C().ms===0); playInput(); for(let i=0;i<10;i++) move(1); check('time between inputs counts', C().ms===10*MIN,C().ms);
move(60); check('a long pause counts five minutes', C().ms===15*MIN,C().ms/MIN); wait(2); writeSave(); writeSave(); check('a save closes the time so far, once', C().ms===17*MIN); wait(1); playInput(); check('and the next input adds only the rest', C().ms===18*MIN);
for(let i=0;i<40;i++){ wait(1); advanceDays(1); hideModal(); writeSave(); } check('the calendar running alone is not play', C().ms===23*MIN,C().ms/MIN);
playInput(); document.hidden=true; wait(1); playHidden(); move(3); move(3); writeSave(); check('a hidden page does not count', C().ms===24*MIN,C().ms/MIN); document.hidden=false; playInput(); move(1); check('time runs again when it is back', C().ms===25*MIN);
NOW-=60*MIN; playInput(); move(1); check('a clock set back never removes time', C().ms===26*MIN,C().ms/MIN);
_gameStarted=false; move(3); check('the start screen does not count', C().ms===26*MIN); _gameStarted=true; resetPlayClock();

/* ---- loading ---- */
playInput(); const early=snap(); for(let i=0;i<20;i++) move(1); writeSave(); const at=C().ms, late=snap(); load(late); check('reloading the newest save undoes nothing', C().ms===at&&C().redone===0);
wait(50); writeSave(); check('time does not run between loading and the first input', C().ms===at);
load(early); check('an older save keeps the undone hours apart', C().ms===at-20*MIN&&C().redone===20*MIN,[C().ms/MIN,C().redone/MIN]); playInput(); move(5); writeSave(); load(snap()); check('and does not count them twice', C().ms===at-15*MIN&&C().redone===20*MIN,C().redone/MIN);
load(early); check('undone hours add up', C().redone===25*MIN,C().redone/MIN);

/* ---- the nine points ---- */
check('nine points, in the order of design §8', CAREER_POINTS.map(p=>p.id).join()==='launch,satellite,service,crew,moon,scale,mars,outer,review'&&CAREER_POINTS.every((p,i,a)=>!i||p.hours[0]===a[i-1].hours[1]||i===1));
const CREWED=['moon','outer']; /* OV-C5.4: a crew that lands on the Moon has also been in orbit */
const hit=id=>{ checkCareer(); return !!C().marks[id]; }, only=(id,set)=>{ fresh(); check(id+': not before', !hit(id)); set(); check(id+': marked', hit(id)&&Object.keys(C().marks).filter(k=>k!=='crew'||!CREWED.includes(id)).length===1,Object.keys(C().marks)); };
only('satellite',()=>{ state.completed.first_sat=true; }); only('crew',()=>{ state.completed.crew_orbit=true; }); only('moon',()=>{ state.completed.luna_landing=true; }); for(const id of ['jupiter_flyby','jupiter_orbit','saturn_orbit','titan_landing','oort_precursor']) only('outer',()=>{ state.completed[id]=true; });
fresh(); state.completed.belt_survey=state.completed.mars_landing=true; check('the Belt and a Mars landing are not the outer system or sustained work', !hit('outer')&&!hit('mars'));
const term=s=>({promises:s.map(status=>({status}))});
only('service',()=>{ state.clients={a:{terms:[term(['on-time','missed']),term(['late','on-time','open'])]}}; }); fresh(); state.clients={a:{terms:[term(['on-time','on-time','missed','open'])]},b:{terms:[term(['on-time'])]}}; check('two and one are not three for one customer', !hit('service'));
only('scale',()=>{ state.depot=5; state.production.bays=2; }); fresh(); state.production.bays=3; check('one kind of growth is not scaled operations', !hit('scale')); state.siteClients={x:{done:1}}; check('a served station customer is the second', hit('scale')&&C().marks.scale.scale.length===2);
fresh(); state.hulls=[{reuseCount:1}]; state.flightLog=[{missionId:'tanker_leo',kind:'loss'}]; check('a lost tanker is not a depot', !hit('scale')); state.flightLog=[{missionId:'tanker_leo',kind:'success'}]; check('reuse and a tanker run are two', hit('scale'));
fresh(); { const go=n=>{ let a=absDay()+n; const p=absDayToParts(a); state.year=p.y; state.month=p.m; state.day=p.d; }, base=()=>state.facilities.mars_base; state.facilities.mars_base={built:true,modules:[],starvedMonths:0}; checkCareer(); go(300); checkCareer(); base().starvedMonths=1; checkCareer(); base().starvedMonths=0; checkCareer(); go(364); check('running out of supplies starts the Mars year again', !hit('mars')); go(1); check('a supplied year on Mars', hit('mars')); }
fresh(); playInput(); move(3); state.flights=1; checkCareer(); const first=JSON.stringify(C().marks.launch); move(3); state.flights=9; checkCareer(); check('a point is marked once, with its time', JSON.stringify(C().marks.launch)===first&&C().marks.launch.ms===3*MIN&&C().marks.launch.flights===1);

fresh(); state.clients={a:{terms:[term(['on-time','on-time','late'])]}}; advanceDays(1); hideModal(); check('a point is noticed on the day, without a flight', !!C().marks.service&&C().marks.service.day===absDay());

/* ---- a real flight, and what is kept ---- */
fresh(); setCareerNote('Cheap & <b>fast</b>'); playInput(); move(4); rollMissionEvents=()=>null; rollWeather=()=>({id:'go',adverse:false,penalty:0,clear:1}); liveCallFlag=()=>null; state.money=50;
queueBuild(false,'q1'); for(let i=0;i<200&&!hangarList().length;i++){ advanceDays(1); hideModal(); } check('ordering is not launching', !C().marks.launch); { const h=hangarList()[0]; _devForceOutcome='loss'; launchFromHangar(h.id,h.hullId,'l1'); hideModal(); }
{ const m=C().marks.launch; check('a failed first launch counts, on settlement', m&&m.flights===1&&m.won===0&&m.ms===4*MIN&&m.day<=absDay()&&m.note==='Cheap & <b>fast</b>'&&m.settings.difficulty==='engineer',m); check('income and spending go with it', m.year.spent<0,m.year); }
check('flight records name the mission the way the depot check reads it', flightLog().length===1&&flightLog()[0].missionId==='first_flight'&&!!MISSIONS.find(m=>m.id==='tanker_leo'));
state.difficulty='napkin'; checkCareer(); checkCareer(); check('a changed setting is recorded once, and the start is kept', C().changes.length===1&&C().changes[0].to.difficulty==='napkin'&&C().start.difficulty==='engineer');
state.difficulty='custom'; state.customDifficulty=customDefaults(); checkCareer(); state.customDifficulty.startMoney=99; checkCareer(); check('custom settings are copies', C().changes.length===3&&C().changes[2].to.custom.startMoney===99&&C().changes[1].to.custom.startMoney!==99);
{ const html=careerPageHTML(), t=text(html); check('the page reads cleanly', !/undefined|NaN|\[object|null/.test(t)&&/4 min/.test(t)&&/Changed/.test(t)&&/First launch/.test(t),t.slice(0,600)); check('the note is escaped', !html.includes('<b>fast</b>')&&html.includes('&lt;b&gt;fast')); }
showChronicle('era'); check('the era review is not a retrospective', !C().marks.review); move(2); showChronicle('retire'); const r1=C().marks.review.ms; move(2); showChronicle('retire'); check('the latest look at the final record counts', C().marks.review.ms===r1+2*MIN);
const oldId=C().id; hideModal(); wait(1); newGame('napkin'); state.randomState=99; check('a new game keeps the last career', keptCareers().some(c=>c.id===oldId&&c.marks.review&&c.ms===r1+3*MIN)); playInput(); move(1); writeSave(); check('beside the new one', keptCareers().length>=2&&keptCareers()[0].id===C().id&&/Earlier careers/.test(careerPageHTML()));
{ const t=careerText(keptCareers().find(c=>c.id===oldId),'X'); check('the text has settings, strategy and every point', /Engineer/.test(t)&&/Changed .*Napkin/.test(t)&&/Strategy: Cheap/.test(t)&&CAREER_POINTS.every(p=>t.includes(p.name))&&!/undefined|NaN|null/.test(t),t); }
for(let i=0;i<20;i++){ fresh('engineer',1000+i); playInput(); move(1); writeSave(); } check('only the last twelve are kept', keptCareers().length===CAREER_KEEP); localStorage.setItem(CAREER_KEY,'{bad'); check('a damaged list is ignored', keptCareers().length===0&&!!careerPageHTML());

/* ---- a campaign from before this version ---- */
fresh(); state.flights=12; state.completed.first_sat=true; state.firstDates={first_sat:absMonth()+2}; state.year=1950; { const p=JSON.parse(snap()); delete p.state.career; p.v=88; load(JSON.stringify(p)); }
check('an older campaign joins without invented times', C().joined&&C().marks.satellite.untimed&&C().marks.satellite.ms===undefined&&C().marks.satellite.day===absDayOf(1942,2,0)&&C().marks.launch.day===null,C().marks); check('and says so', /Not timed/.test(careerPageHTML())&&/already under way/.test(careerText(C(),'X'))&&!/undefined|NaN/.test(careerPageHTML()));

/* ---- nothing in the simulation sees it ---- */
const run=play=>{ localStorage.clear(); fresh('engineer',4242); state.randomState=4242; for(let i=0;i<500;i++){ if(play){ move(i%7); if(i%50===0) setCareerNote('n'+i); } advanceDays(1); hideModal(); } const s=JSON.parse(JSON.stringify(state)); delete s.career; return JSON.stringify(s); };
check('played or idle, the campaign is the same', run(true)===run(false)); { const b=snap(), rng=state.randomState; careerPageHTML(); careerText(C(),'X'); check('looking changes nothing', snap()===b&&state.randomState===rng); }
historyTab='career'; check('it is a tab of Company History', /Career timeline/.test(historyPageHTML())); historyTab='record'; check('and only that tab', !/career-table/.test(historyPageHTML()));
console.log(`${pass}/${pass+fail} career checks passed`); if(fail) process.exitCode=1;
