// 2026-11-26 — the transfer-window cache refreshes: computed once and never renewed, every window of a mission viewed early
// had closed ~8 years later and the mission could never fly again. Appended after harness.js + build/game.js.
let pass=0, fail=0;
function check(name,cond){ if(cond) pass++; else{ fail++; console.log('FAIL:',name); } }
newGame('engineer'); state.year=1962; state.month=0;
const early=windowsFor('mars_orbit');
check('four upcoming windows when first viewed', early.length===4 && early.every(w=>w.abs>absDay()));
check('the cache is reused while windows remain', windowsFor('mars_orbit')===early);
state.year=1975;
const later=windowsFor('mars_orbit');
check('years later the planner still has upcoming windows', later.filter(w=>w.abs>absDay()).length>=2);
check('the refreshed dates are the ephemeris dates (same as a fresh computation)', JSON.stringify(later.map(w=>w.abs))===JSON.stringify(computeWindows(missionTargetBody('mars_orbit'),absDay(),4).map(w=>w.abs)));
{ const ws=windowsFor('mars_orbit'); commitWindow('mars_orbit',3); const cw=state.committedWindow.abs;
  state.year=1978; const w2=windowsFor('mars_orbit');
  check('a committed future window survives a refresh with the same date', w2.some(w=>w.abs===cw)); }
{ newGame('engineer'); state.year=1962; windowsFor('mars_flyby'); state.year=1990;
  check('a mission viewed in 1962 is flyable in 1990', windowsFor('mars_flyby').some(w=>w.abs>absDay())); }
console.log(`window-refresh: ${pass}/${pass+fail}`);
if(fail) process.exitCode=1;
