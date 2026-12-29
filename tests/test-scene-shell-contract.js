// Mission Control shell Phase 1: the scene registry is the one contract for
// navigation, view ownership, rail placement, and future layout variants.
let pass=0, fail=0;
function check(name, cond){ if(cond){ pass++; } else { fail++; console.log('FAIL:', name); } }

const _els={};
const _get=document.getElementById.bind(document);
document.getElementById=(id)=>_els[id]||(_els[id]=_get(id));

newGame('engineer');

const expected={
  bench:'workspace', station:'assembly', base:'assembly', map:'over', command:'immersive', rnd:'workspace',
  commercial:'page', production:'page', operations:'page',
  finance:'page', personnel:'page', sites:'page', history:'page', rivals:'page', doctrine:'page', fleet:'page', testing:'page', craft:'page', modules:'page',
};
check('the primary scenes are registered', SCENE_TABS.length===Object.keys(expected).length && Object.keys(expected).every(id=>SCENE_TABS.includes(id)));
check('Base Bench is a real scene', isSceneTab('base')===true && sceneDef('base').viewId==='baseView');
check('every scene has the complete shell contract', SCENE_TABS.every(id=>{
  const d=sceneDef(id);
  return d && d.id===id && d.label && d.icon && d.layout && d.navId && d.badgeId && d.dockOrder && (d.layout==='over' ? !d.viewId : d.viewId && d.railId); /* the map lies over the page (OV-W11b) */
}));
check('scene variants match the planned shell families', Object.keys(expected).every(id=>sceneDef(id).layout===expected[id]));
check('unknown tabs are not scenes', sceneDef('missions')===null && isSceneTab('missions')===false);

state.tab='base';
renderChromeShellRail();
check('Base applies the assembly scene class without retired scene/panel state classes', _els.appShell.classList.contains('scene-assembly') && !_els.appShell.classList.contains('viewing-scene') && !_els.appShell.classList.contains('viewing-panel'));

state.uiLayer='advanced'; renderChromeTabsViews(); // Basic lists only the departments in use
const dockHTML=_els.sceneNav.innerHTML;
check('the permanently mounted sidebar has one button per scene (Phase 4c: base shares its stop)', SCENE_TABS.filter(id=>!sceneDef(id).navAlias).every(id=>dockHTML.includes(`id="${sceneDef(id).navId}"`)) && !dockHTML.includes('id="tabBase"'));
check('the sidebar follows the department order', [...dockHTML.matchAll(/data-dept="(\w+)"/g)].map(m=>m[1]).join(',')===NAV_DEPTS.filter(departmentPinned).map(d=>d.id).join(','));

const fs=require('fs'), path=require('path');
const repo=fs.existsSync(path.join(__dirname,'..','src','shell.html')) ? path.join(__dirname,'..') : process.cwd();
const renderSource=fs.readFileSync(path.join(repo,'src','render.js'),'utf8');
const shellSource=fs.readFileSync(path.join(repo,'src','shell.html'),'utf8');
check('rendering no longer moves the scene navigation DOM', !/move\('sceneNav'/.test(renderSource));
check('the department list has one home, outside the header so hiding the bar keeps it',
  /<nav class="dept-nav" id="sceneNav"[\s\S]*<header>/.test(shellSource) && (shellSource.match(/id="sceneNav"/g)||[]).length===1);

console.log(`${pass}/${pass+fail} checks passed`);
process.exit(fail?1:0);
