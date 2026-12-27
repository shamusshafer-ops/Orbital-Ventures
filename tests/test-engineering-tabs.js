/* OV-W1: Engineering has three tabs, there from the first day, and drawing ahead of a job changes nothing else. */
let pass=0,fail=0; const check=(l,ok)=>{ if(ok) pass++; else { fail++; console.log('FAIL:',l); } };
const _els={}, _get=document.getElementById.bind(document); document.getElementById=id=>_els[id]||(_els[id]=_get(id));
newGame('engineer'); _gameStarted=true; hideModal();
for(const [id,name] of ENG_TABS){ state.tab=id; render(); check(`${name}: belongs to Engineering`,currentDepartment()==='engineering'); check(`${name}: the three tabs are shown, this one marked`,(engTabsHTML().match(/<button/g)||[]).length===3&&/class="on" aria-current="page"/.test(engTabsHTML())); }
state.tab='bench'; render(); check('the bench page carries the tabs',/Satellites and probes/.test($('engTabs').innerHTML));
const before=JSON.stringify(state), sat=craftPageHTML(), mod=modulesPageHTML(); check('looking changes nothing',JSON.stringify(state)===before);
check('every satellite job and probe is listed on day one',Object.keys(CRAFT_JOBS).every(k=>sat.includes(`showCraftShop('${k}')`)));
check('every place, and every ready-made module, is listed on day one',FACILITY_DEFS.every(d=>mod.includes(`goOutpost('${d.id}')`))&&STATION_MODULES.every(m=>mod.includes(esc(m.name))));
check('nothing is undefined',!/undefined|NaN|\[object/.test(sat+mod));
check('what is locked names its research',/Needs <button/.test(sat)&&/Needs <button/.test(mod)&&/wait for research/.test(sat)&&/wait for research/.test(mod));
check('locked parts are all named under a project',[CRAFT_BODIES,CRAFT_PARTS].flatMap(t=>Object.values(t)).filter(p=>!craftOpen(p)).every(p=>sat.includes(esc(p.name)))&&[MOD_BODIES,MOD_PARTS].flatMap(t=>Object.values(t)).filter(p=>!craftOpen(p)).every(p=>mod.includes(esc(p.name))));
/* drawing ahead */
for(const k of Object.keys(CRAFT_JOBS)){ const m=craftStand(k); check(`${k}: a job to draw for`,!!m&&craftKey(m)===k&&!!craftJob(m)&&!!m.name); }
const first=craftStand('mil_recon'), d=craftDesign(craftJob(first),'standard'); state.craftNow={key:'first_sat',design:d}; craftKeep(first,d); check('a design for another job leaves the loaded rocket alone',!!state.craftNow&&state.craftNow.key==='first_sat'&&!!state.crafts.mil_recon); state.craftNow=null;
check('the design is there when the job comes',craftOf({id:'x',service:{contractId:'mil_recon'}})!==null); check('its card says so',/Change it/.test(craftPageHTML().split("showCraftShop('mil_recon')")[1].slice(0,30)));
check('the job in hand is unchanged',!craftOf(missionById('first_sat')));
/* everything known */
for(const r of RESEARCH) state.research[r.id]=true; const open=craftPageHTML()+modulesPageHTML(); check('with all research no part waits',!/wait for research/.test(open));
/* your own modules */
const id=modKeep(modDesign('lab','earth'),'Test lab'); check('your own module has a card',modulesPageHTML().includes('Test lab')); state.coreFor={leo_station:id}; check('it can be thrown away',engForget(id)&&!ownModuleDef(id)&&!state.coreFor.leo_station&&!modulesPageHTML().includes('Test lab'));
console.log(`${pass}/${pass+fail} checks passed`); process.exit(fail?1:0);
