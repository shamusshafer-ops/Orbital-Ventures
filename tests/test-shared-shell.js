// OV-C2.2: departments, Back, the top bar's cash line and the keyboard route.
let pass=0, fail=0;
function check(name,ok){ if(ok) pass++; else { fail++; console.log('FAIL:',name); } }
const fs=require('fs'), path=require('path');
const repo=fs.existsSync(path.join(__dirname,'..','src','shell.html'))?path.join(__dirname,'..'):process.cwd();
const shell=fs.readFileSync(path.join(repo,'src','shell.html'),'utf8'), keys=fs.readFileSync(path.join(repo,'src','shell.js'),'utf8');
const nav=()=>departmentNavHTML(), pinned=()=>NAV_DEPTS.filter(departmentPinned).map(d=>d.id);
/* everything except where the player is looking, what they have been shown, and an empty record the Chronicle creates on first view */
const campaign=()=>{ const s=JSON.parse(JSON.stringify(state)); for(const k of ['tab','outpostTab','onboarding','log','crisisArchive']) delete s[k]; return JSON.stringify(s); };
const go=t=>{ state.tab=t; render(); };

// departments
newGame('engineer'); hideModal(); render();
check('eleven departments, as in design section 4', NAV_DEPTS.length===11 && new Set(NAV_DEPTS.map(d=>d.id)).size===11);
check('every shortcut is used once', new Set(NAV_DEPTS.map(d=>d.key).filter(Boolean)).size===NAV_DEPTS.filter(d=>d.key).length);
check('every scene belongs to a department', SCENE_TABS.every(t=>NAV_DEPTS.some(d=>d.scene===sceneNavOwner(t))));
state.uiLayer='basic';
check('Basic at the start shows only what is useful', pinned().join()==='hq,commercial,engineering,finance,research');
state.uiLayer='advanced'; check('Advanced shows all eleven', pinned().length===11);
state.uiLayer='expert'; check('Expert shows all eleven', pinned().length===11);
state.uiLayer='basic'; state.flights=1;
check('the first flight adds Production, Operations and Company History', ['production','operations','history'].every(id=>pinned().includes(id)));
state.flights=0; go('map'); check('the department on screen is always listed', pinned().includes('solar'));
go('commercial'); check('the Commercial page counts as Commercial', currentDepartment()==='commercial' && /data-dept="commercial"[^>]*aria-current="page"/.test(nav()));
go('base'); check('a surface base counts as Infrastructure', currentDepartment()==='infrastructure');
check('one department is current', (nav().match(/aria-current/g)||[]).length===1);

// opening a department changes nothing in the campaign
newGame('engineer'); hideModal(); state.uiLayer='advanced'; go('command');
{ const before=campaign(), rng=state.randomState;
  for(const d of NAV_DEPTS){ openDepartment(d.id); hideModal(); render(); }
  showAllDepartments(); hideModal();
  for(let i=0;i<20;i++) goBack();
  check('visiting every department and going Back leaves the campaign unchanged', campaign()===before && state.randomState===rng); }

// Back
newGame('engineer'); hideModal(); go('command');
check('a new campaign has nothing to go back to', !navBackTarget() && goBack()===false && /id="navBackBtn"[^>]*disabled/.test(nav()));
go('bench'); benchTab='families'; go('rnd');
check('Back names where it goes', navBackTarget()==='Engineering');
benchTab='vehicle'; state.stages[0].prop=7; state.activeMission='sounding';
check('Back returns to the bench on the tab that was open', goBack()===true && state.tab==='bench' && benchTab==='families');
check('Back keeps the draft design and the selected job', state.stages[0].prop===7 && state.activeMission==='sounding');
check('Back does not add its own step', navBackTarget()==='Headquarters');
goBack(); check('Back again reaches Headquarters and stops', state.tab==='command' && !navBackTarget());
go('commercial'); setContractsSubTab('passive'); go('bench'); contractsSubTab='missions'; goBack();
check('Back returns to Commercial and its filter', state.tab==='commercial' && contractsSubTab==='passive');
navReset(); go('command'); go('bench'); render(); render(); check('redrawing a screen adds no steps', _navStack.length===1);
for(let i=0;i<80;i++) go(i%2?'rnd':'bench'); check('the trail is limited', _navStack.length===NAV_BACK_MAX);
newGame('engineer'); hideModal(); render(); check('Back never crosses into another campaign', !navBackTarget());
go('command'); showSettingsMenu(); closeLiveModal(); go('rnd'); goBack();
check('Back reopens the dialog a link was followed from', state.tab==='command' && typeof activeModal==='function'); 
check('with a dialog open, Back only closes it', goBack()!==false && state.tab==='command' && activeModal===null);
check('the trail is not saved', !/_navStack|_navHere/.test(JSON.stringify(state)));

// cash line
newGame('engineer'); hideModal(); go('command');
{ const p=cashPosition(); check('with nothing ordered, all cash is available', p.available===p.cash && p.bills.length===0); }
queueBuild(true,'shell-1');
{ const p=cashPosition(), q=launchCommitmentQuote(curMission(),computeVehicle(),null,true);
  check('an ordered rocket commits its flight bill', p.bills.length===1 && p.committed>0 && p.bills[0].bill===q.flightBurn);
  check('available is cash less that bill', p.available===round2(state.money-q.flightBurn)); }
for(let i=0;i<150&&!hangarList().length;i++) advanceDays(1);
{ const rec=hangarList()[0], p=cashPosition();
  check('a finished rocket commits exactly what its Fly button charges', p.bills.length===1 && p.bills[0].bill===readyHullActionView(rec).quote.flightBurn);
  const design=JSON.stringify([state.stages,state.activeMission,state.testLevel]); cashPosition();
  check('pricing it leaves the bench design alone', JSON.stringify([state.stages,state.activeMission,state.testLevel])===design); }
check('monthly net matches Finance', cashPosition().net===financesBreakdown().net);
state.activeResearch={id:RESEARCH[0].id,monthsLeft:2};
{ const e=nextDatedEvent(), dated=outlinerItems().filter(x=>!x.forecast&&Number.isFinite(x.etaDays)&&x.etaDays>0);
  check('next event is the soonest dated one', !!e && e.etaDays===Math.min(...dated.map(x=>x.etaDays))); }

check('a screen never waits for its fade to finish', /setTimeout\(\(\)=>\{ if\(!_tabTransitionTimer\) vp\.style\.transition='none'/.test(String(revealViewport)) && /revealViewport\(vp\)/.test(String(setTab)));
// markup and keyboard
check('one navigation landmark, outside the hideable top bar', (shell.match(/id="sceneNav"/g)||[]).length===1 && shell.indexOf('id="sceneNav"')<shell.indexOf('id="topbar"'));
check('a skip link leads to the current screen', /class="skip-link" href="#appMain"/.test(shell) && /id="appMain" tabindex="-1"/.test(shell));
check('Tab is left to the browser outside dialogs', !/nextScene/.test(keys) && (keys.match(/e\.key==='Tab'/g)||[]).length===1);
check('the new top bar figures exist', ['stAvail','stNet','stNext'].every(id=>shell.includes(`id="${id}"`)));
{ let html=''; const real=showModal; showModal=h=>{ html=h; }; showAllDepartments(); showModal=real;
  check('All departments lists every one', NAV_DEPTS.every(d=>html.includes(`openDepartment('${d.id}')`)));
  for(const id of ['commercial','production','operations','finance','personnel','history']){ go(id); check(`${id} is a page, not a dialog`, currentDepartment()===id && !modalOpen()); }
  check('it explains the empty ones', /Nothing built yet/.test(html) && /No one hired yet/.test(html));
  /* the text alternative to the Cape: whatever a building opens is reachable from this list */
  const routes=html+NAV_DEPTS.map(d=>String(d.open)).join();
  for(const b of siteBuildings()){ const act=b.act||tabIntent(b.tab); check(`Cape building ${b.key} is reachable without the Cape`, routes.includes(act)); } }
console.log(`${pass}/${pass+fail} checks passed`);
process.exit(fail?1:0);
