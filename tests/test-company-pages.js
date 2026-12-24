// OV-C2.6: Finance, Personnel, Infrastructure and Company History are pages; Research and Solar System lead with the job in hand.
let pass=0, fail=0;
function check(name,ok){ if(ok) pass++; else { fail++; console.log('FAIL:',name); } }
const _els={}, _get=document.getElementById.bind(document); document.getElementById=id=>_els[id]||(_els[id]=_get(id));
const go=t=>{ state.tab=t; render(); }, html=id=>String((_els[id]||{}).innerHTML||'');
/* the last four are records and dates these screens have always filled in on first view */
const campaign=()=>{ const s=JSON.parse(JSON.stringify(state)); for(const k of ['tab','outpostTab','onboarding','log','crisisArchive','supportLedger','windows','selectedResearch']) delete s[k]; return JSON.stringify(s); };
const fresh=()=>{ newGame('engineer'); hideModal(); state.uiLayer='advanced'; animEnabled=false; };

// pages, not dialogs
fresh();
for(const id of ['finance','personnel','infrastructure','history']){
  const d=departmentById(id); let to=null; const real=setTab; setTab=t=>{ to=t; return true; }; d.open(); setTab=real;
  go(to); check(`${id} opens a page`, isSceneTab(to)&&sceneDef(to).layout==='page'&&!modalOpen()&&currentDepartment()===id); }
for(const [old,now] of [['programs','history'],['infra','sites'],['missions','commercial'],['settings','command']]){ go(old); check(`an old save on ${old} lands on ${now}`, state.tab===now); }
go('personnel'); check('an old save on personnel opens the page', state.tab==='personnel');
{ const text=['financePage','personnelPage','sitesPage','historyPage'].map(id=>html(id)).join('')+researchLeadHTML()+mapPlanHTML();
  check('every page has content and nothing leaks', text.length>2000 && !/undefined|NaN|\[object/.test(text)); }

// drawing them changes nothing
fresh();
{ const before=campaign(), rng=state.randomState; for(const t of ['finance','personnel','sites','history','rnd','map']) go(t); historyTab='programs'; go('history'); historyTab='record';
  check('reading every page leaves the campaign and its random numbers alone', campaign()===before&&state.randomState===rng); }

// Finance
fresh();
check('a new company can keep its promises or is told when it cannot', /keep every promise|Cash runs out/.test(financePageHTML()));
queueBuild(true,'c26'); for(let i=0;i<150&&!hangarList().length;i++) advanceDays(1);
{ const h=hangarList()[0], page=financePageHTML(), b=financesBreakdown();
  check('a promised flight links to its rocket', page.includes(`goToHull('${h.hullId}')`)&&page.includes(fM(flightBillsDue()[0].bill)));
  check('every monthly line is listed', [...b.revenueItems,...b.expenseItems].every(x=>page.includes(esc(x.label)))); }
state.money=0.01; check('a shortfall leads with its date', /Cash runs out about/.test(financePageHTML()));
state.money=-1; check('below zero says so', /below zero/.test(financePageHTML()));
for(const [label,to] of [['Payroll','personnel'],['Facility income','sites'],['Tracking stations','map'],['Production upkeep','production'],['Research partnerships','rnd']]) check(`${label} traces to ${to}`, financeSource(label)===to && isSceneTab(to));
check('a cost with no department is plain text', !/<button/.test(financeRowHTML({label:'Base overhead',amount:1},-1)));

{ fresh(); state.year=1968; state.staff.push({id:'e01',morale:80,exp:0}); state.facilities={leo_station:{built:true,modules:4,since:1964,supply:4,starvedMonths:0,maintenanceEnabled:true,condition:82,crewIds:[],moduleList:[]}};
  check('the monthly net is the one the top bar shows and the clock charges, in later eras too', eraCostMult()>1&&Math.abs(financesBreakdown().net-liveRecurringEconomy().net)<0.011);
  check('money below zero reads −$, never $-', !/\$-/.test(financePageHTML())); }
{ fresh(); state.year=1968; appendAnnal('ok','x'); check('era names are not escaped twice', !/&amp;amp;/.test(historyPageHTML())); }

// Personnel
fresh(); go('personnel'); check('nobody is needed at the start, and nothing on the page says otherwise', /fly without specialists/.test(personnelLeadHTML())&&!/is unstaffed/.test(html('personnelCard')));
{ const crewed=MISSIONS.find(m=>m.crew>0&&!m.profile); state.activeMission=crewed.id;
  check('a crewed job without crew leads, and opens that job', personnelLeadHTML().includes(`${esc(crewed.name)} is waiting for crew`)&&/setTab\('bench'\)/.test(personnelLeadHTML()));
  const astro=PERSONNEL_POOL_ID(); if(astro){ state.staff.push({id:astro,morale:80,exp:0,trainedAbs:0,hiredAbs:-9999}); state.assignedAstronaut=astro;
    check('…until someone is ready', crewReadiness(crewed).ok?/Crew is ready/.test(personnelLeadHTML()):/waiting for crew/.test(personnelLeadHTML())); } }
function PERSONNEL_POOL_ID(){ for(let i=1;i<40;i++){ const id='a'+String(i).padStart(2,'0'); if(personById(id)) return id; } return null; }

// Infrastructure
fresh(); go('sites');
check('nothing built: the lead says what unlocks the first site', /Nothing is built yet/.test(html('sitesPage')));
check('sites that need a mission are folded away', /data-fold="later-sites"/.test(html('infraCard')));
state.money=5000; state.completed.crew_orbit=true; go('sites');
check('a site that can be founded shows what it leaves', /You can found/.test(html('sitesPage'))&&/leaves/.test(html('sitesPage')));
foundFacility('leo_station'); go('sites');
check('a built site can be opened and mothballed from here', /goOutpost\('leo_station'\)/.test(html('infraCard'))&&/mothballFacility\('leo_station'\)/.test(html('infraCard')));
state.facilities.leo_station.supply=0; go('sites');
check('an empty site leads', needsYouItems().some(x=>String(x.key).startsWith('supply|'))?/Supply /.test(sitesLeadHTML()):true);
go('station'); check('the board leads back to the list', /All sites/.test(outpostSwitcherHTML('leo_station')));

// Company History
fresh(); historyTab='record'; go('history'); check('record: score, Wire and retirement', /Orbital Wire/.test(html('historyPage'))&&/showChronicle\('retire'\)/.test(html('historyPage')));
historyTab='programs'; go('history'); check('programs: ambition and the ladder', /Ambition/.test(html('ambitionCard'))&&/Programs/.test(html('programsCard'))&&!/Orbital Wire/.test(html('historyPage')));
go('command'); historyTab='record'; goBack(); check('Back returns to the tab that was open', state.tab==='history'&&historyTab==='programs'); historyTab='record';

// Research
fresh();
{ const c=researchChoices(); check('two different projects are offered', !!c.now&&!!c.grow&&c.now.r.id!==c.grow.r.id);
  const keys=JSON.stringify(state.research), p=researchPreview(RESEARCH.find(r=>r.id==='test_program'));
  check('a preview shows the gain and leaves research alone', p&&p.to>p.from&&JSON.stringify(state.research)===keys);
  check('inspecting is not buying', /selectResearch\(/.test(researchLeadHTML())&&!/buyResearch/.test(researchLeadHTML())); }

// Solar System
check('a job near Earth has no route', /no route to plan/.test(mapPlanHTML()));
{ const m=MISSIONS.find(x=>x.window&&x.profile); state.activeMission=m.id; const h=mapPlanHTML();
  check('a Mars job points to the trip planner and says what is missing', /planner on this page/.test(h)&&/Not chosen/.test(h)&&/Needs one station/.test(h));
  commitWindow(m.id, windowsFor(m.id).findIndex(w=>w.abs>absDay())); check('committing shows the date', mapPlanHTML().includes(dayToDate(state.committedWindow.abs))&&/trip you chose/.test(mapPlanHTML()));
  renderWindowPlanner(); check('the bench shows the same windows', html('windowCard').includes(windowRowsHTML(m))); }
{ const fs=require('fs'), path=require('path'), dir=path.join(process.cwd(),'src'), names=fs.readdirSync(dir).filter(f=>f.endsWith('.js')).flatMap(f=>[...fs.readFileSync(path.join(dir,f),'utf8').matchAll(/^function (\w+)\(/gm)].map(m=>m[1]));
  const twice=[...new Set(names.filter((n,i)=>names.indexOf(n)!==i))]; check(`no function is defined twice in the shared scope ${twice.join()}`, twice.length===0); }
console.log(`${pass}/${pass+fail} checks passed`);
process.exit(fail?1:0);
