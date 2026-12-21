// Phase 5 shared-shell consolidation: one scene order, one responsive shell breakpoint,
// no retired panel-state geometry, and accessible/focusable navigation landmarks.
let pass=0, fail=0;
function check(name, cond){ if(cond){ pass++; } else { fail++; console.log('FAIL:', name); } }

newGame('engineer');
const fs=require('fs'), path=require('path');
const repo=fs.existsSync(path.join(__dirname,'..','src','shell.html')) ? path.join(__dirname,'..') : process.cwd();
const shell=fs.readFileSync(path.join(repo,'src','shell.html'),'utf8');
const renderSrc=fs.readFileSync(path.join(repo,'src','render.js'),'utf8');
const shellJs=fs.readFileSync(path.join(repo,'src','shell.js'),'utf8');

check('number keys read the same department list as the visible navigation',
  /NAV_DEPTS\.find\(d=>d\.key&&d\.key===/.test(shellJs));
check('the sidebar is a labelled navigation landmark with real buttons',
  /<nav class="dept-nav" id="sceneNav" aria-label="Departments"/.test(shell) && /<button id="[^"]*" class="scene dept/.test(departmentNavHTML()));
check('the sidebar becomes one scrolling row on narrow windows',
  /@media\(max-width:880px\)\{\s*\.dept-nav\{position:static;width:auto;flex-direction:row;overflow-x:auto/.test(shell));
check('all contextual destinations expose stable accessible labels',
  /id="mapRosterSlot"[^>]*aria-label="Solar System bodies"/.test(shell) &&
  /id="assemblyPaletteSlot"[^>]*aria-label="Assembly module palette"/.test(shell) &&
  /id="workspaceContextSlot"[^>]*aria-label="Workspace context"/.test(shell));
check('the shell has one three-column geometry and one shared stacking breakpoint',
  /\.scene-shell\{display:grid;grid-template-columns:var\(--cc-rail-width\) minmax\(0,1fr\) var\(--cc-rail-width\)/.test(shell) &&
  /@media\(max-width:880px\)\{\s*\.scene-shell\{grid-template-columns:1fr\}/.test(shell));
check('center and side zones explicitly contain intrinsic overflow',
  /\.scene-slot,.scene-monitor,.hud-deck,.scene-inspector,.scene-roster\{min-width:0\}/.test(shell) &&
  /\.rail-right\{[^}]*overflow-y:auto/.test(shell) &&
  /\.workspace-context-slot\{[^}]*overflow:auto/.test(shell));
check('retired panel-state and optional-right geometry are gone',
  !/viewing-panel|viewing-scene|classList\.add\('has-right'\)|shell\.has-right|shell:not\(\.has-right\)/.test(shell+renderSrc));
check('the remaining timeline projection is named for its actual responsibility',
  /function placeTimelineChrome\(\)/.test(renderSrc) && !/placeCommandCenterChrome/.test(renderSrc));

console.log(`${pass}/${pass+fail} checks passed`);
process.exit(fail?1:0);
