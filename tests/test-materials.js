// Appended after prelude.js + extracted-script.js in the same file scope, so it can see
// `state` and every game function directly. Game auto-boots (newGame(); render(); ...)
// at the bottom of the extracted script before this code runs.
let pass=0, fail=0;
function check(name, cond){ if(cond){ pass++; } else { fail++; console.log('FAIL:', name); } }
function approx(a,b,eps){ eps=eps===undefined?1e-6:eps; return Math.abs(a-b)<=eps; }
state.money=100; // ample cash, so this tests material logic, not the difficulty's starting-cash balance (see DIFFICULTY.engineer.startMoney)

// ---------- 1. Boot sanity ----------
check('boot: state exists', !!state);
check('boot: materials state has both commodities', state.materials && state.materials.alloy && state.materials.electronics);
check('boot: MATERIAL_DEFS has 2 entries', MATERIAL_DEFS.length===2);

// ---------- 2. The stockpile is gone (OV-C4.4) ----------
check('retired: nothing can be stockpiled', ['canBuyMaterialDip','buyMaterialDip','materialDipUnitCost','consumeMaterialsForBuild','signMaterialContract','buyMaterialStock'].every(n=>eval('typeof '+n)==='undefined'));
check('a new campaign has no stock to spend', MATERIAL_DEFS.every(d=>!('stock' in state.materials[d.key])));

// ---------- 3. Dip detection is exactly threshold-gated ----------
{
  const s = materialState('alloy');
  s.spot = MATERIAL_DIP_THRESHOLD; // exactly at threshold => dip (<=)
  check('dip: at threshold is a dip', isMaterialDip('alloy')===true);
  s.spot = round2(MATERIAL_DIP_THRESHOLD + 0.01);
  check('dip: just above threshold is NOT a dip', isMaterialDip('alloy')===false);
  s.spot = round2(MATERIAL_DIP_THRESHOLD - 0.01);
  check('dip: just below threshold IS a dip', isMaterialDip('alloy')===true);
  s.spot = 1.0; // reset
}

// ---------- 4. An order pays the day's price, once, and keeps it ----------
{
  const s = materialState('alloy'), d = MATERIAL_DEFS.find(x=>x.key==='alloy');
  const usual = computeVehicle().buildCost; s.spot = 0.80; const cheap = computeVehicle().buildCost;
  check('price: a 20% drop in alloys takes its share off the rocket, no more', approx(cheap/usual, 1-0.2*d.share, 1e-6));
  const order = queueBuild(true,'mat1'), paid = order.cost; s.spot = 1.3;
  check('price: the order keeps it when the market turns', approx(paid,cheap,1e-6) && order.cost===paid);
  const before = state.money; cancelOrder(order.id); check('price: cancelling returns what was paid, not the new price', approx(state.money-before,paid,1e-6));
  s.spot = 1.0; check('price: back to usual', approx(materialCostMult(),1,1e-9));
}

// ---------- 9. materialPriceTick: legacy contract still resolves/expires, no crash without one ----------
{
  const s = materialState('alloy');
  s.contract = {lockedPrice: 1.05, monthsLeft: 1};
  materialPriceTick();
  check('legacy contract: expires after ticking past 0', s.contract === null);
  materialPriceTick(); // no contract now — must not throw
  check('legacy contract: no contract present after expiry, tick is a no-op on it', state.materials.alloy.contract === null);
}

// ---------- 10. A stockpile in an older save is refunded at cost, once ----------
{
  const save = JSON.parse(JSON.stringify({v:86,state})); Object.assign(save.state.materials.alloy,{stock:8,avgCost:0.4}); Object.assign(save.state.materials.electronics,{stock:0,avgCost:1});
  const was = save.state.money; applyLoadedSave(save);
  check('save/load: the stockpile is refunded at what it cost', approx(state.money-was,3.2,1e-6) && !('stock' in state.materials.alloy) && !('avgCost' in state.materials.electronics));
  const now = state.money; applyLoadedSave(JSON.parse(JSON.stringify({v:SAVE_VERSION,state})));
  check('save/load: and only once', approx(state.money,now,1e-9));
  check('save/load: game still renders after load', (()=>{ try{ render(); return true; }catch(e){ console.log(e.stack); return false; } })());
}

// ---------- 11. Render panel doesn't throw, and produces the dip button only when dipped ----------
{
  materialState('alloy').spot = 1.0;
  materialState('electronics').spot = 1.0;
  const s = materialState('alloy');
  let html;
  try{ html = productionPanelHTML(); } catch(e){ html = null; console.log('render threw:', e.stack); }
  check('render: productionPanelHTML returns without throwing', html !== null);
  check('render: nothing is called cheap when nothing is on sale', !/On sale/.test(html));

  s.spot = 0.80; // force a dip
  try{ html = productionPanelHTML(); } catch(e){ html = null; console.log('render threw (dip):', e.stack); }
  check('render: a cheap commodity is pointed out', /On sale/.test(html));
  check('render: no leftover contract-sign button text', !/Sign 12-mo lock/.test(html));
  s.spot = 1.0;
}

// ---------- 12. Outliner surfaces the dip opportunity, and only then ----------
{
  const s = materialState('electronics');
  s.spot = 1.0;
  let items = outlinerItems();
  check('outliner: no material item when nothing is on sale', !items.some(it=>/on sale/i.test(it.label)));
  s.spot = 0.75;
  items = outlinerItems();
  check('outliner: material item appears when on sale', items.some(it=>/on sale/i.test(it.label)));
  s.spot = 1.0;
}

// ---------- 13. Cape mfg glyph reflects a dip ----------
{
  materialState('alloy').spot = 1.0;
  materialState('electronics').spot = 1.0;
  const s = materialState('alloy');
  let g = buildingGlyph('mfg');
  check('glyph: ok/idle when nothing on sale', g.state!=='attention' || !/on sale/i.test(g.label));
  s.spot = 0.75;
  g = buildingGlyph('mfg');
  check('glyph: attention + "on sale" label when dipped', g.state==='attention' && /on sale/i.test(g.label));
  s.spot = 1.0;
}

// ---------- 14. Full build-cost pipeline still works end to end (materialCostMult feeds buildCost) ----------
{
  try{
    const v = computeVehicle();
    check('pipeline: computeVehicle succeeds with collapsed market wired in', v && typeof v.buildCost === 'number' && v.buildCost > 0);
  }catch(e){ check('pipeline: computeVehicle succeeds with collapsed market wired in', false); console.log(e.stack); }
}

// ---------- 15. 300-tick smoke test: advancing time never throws with the new dip logic live ----------
{
  let threw = false;
  try{
    for(let i=0;i<300;i++){ advanceDays(30); if(state.over) break; }
  }catch(e){ threw = true; console.log('300-tick smoke threw:', e.stack); }
  check('smoke: 300 monthly ticks with dip mechanic never throws', !threw);
}

try{ if(typeof stopTimeAuto==='function') stopTimeAuto(); }catch(e){}
console.log(`\n${pass}/${pass+fail} checks passed`);
process.exit(fail>0 ? 1 : 0);
