// User-directed pop-out sizing pass (2026-07-11): all 5 pop-outs (vehicle/station/map/earth/command
// center) default to ~10% more zoomed-in content, and the vehicle pop-out hosts the FULL live Design
// Bench editor (moved-in DOM nodes, not a read-only stats summary). The harness's getElementById/
// getBoundingClientRect are dumb stubs (no real layout), so this only covers the pure-logic pieces —
// the actual DOM node relocation and visual centering need a real-browser check (noted to the user).
let pass=0, fail=0;
function check(name, cond){ if(cond){ pass++; } else { fail++; console.log('FAIL:', name); } }

check('POPOUT_ZOOM_BOOST is a 10% bump', POPOUT_ZOOM_BOOST===1.1);

// ---------- centeredZoomOffset: pure math, exact values ----------
const near=(a,b)=>Math.abs(a-b)<1e-6;
let off=centeredZoomOffset(800,600,1.1);
check('centeredZoomOffset: x centers the extra width', near(off.x,-40));
check('centeredZoomOffset: y centers the extra height', near(off.y,-30));
off=centeredZoomOffset(1000,1000,1);
check('centeredZoomOffset: z=1 (no boost) is a no-op offset', off.x===0 && off.y===0);

// ---------- every pop-out opens at the boosted default zoom, without throwing ----------
newGame('engineer');
try{ openVehPopout(); check('openVehPopout: no throw', true); }catch(e){ check('openVehPopout: no throw ('+e.message+')', false); }
check('openVehPopout: vpZoom defaults to the boost', vpZoom===POPOUT_ZOOM_BOOST);
check('openVehPopout: vehPopoutOpen flag set', vehPopoutOpen===true);
try{ closeVehPopout(); check('closeVehPopout: no throw', true); }catch(e){ check('closeVehPopout: no throw ('+e.message+')', false); }
check('closeVehPopout: flag cleared', vehPopoutOpen===false);

try{ openStationPopout(); check('openStationPopout: no throw', true); }catch(e){ check('openStationPopout: no throw ('+e.message+')', false); }
check('openStationPopout: stnPop.z defaults to the boost', stnPop.z===POPOUT_ZOOM_BOOST);
closeStationPopout();


try{ openEarthPopout(); check('openEarthPopout: no throw', true); }catch(e){ check('openEarthPopout: no throw ('+e.message+')', false); }
check('openEarthPopout: earthPop.z defaults to the boost', earthPop.z===POPOUT_ZOOM_BOOST);
check('openEarthPopout: earthPop stays centered (x=0,y=0 — draw loop translates to center first)', earthPop.x===0 && earthPop.y===0);
closeEarthPopout();

try{ openCCPopout(); check('openCCPopout: no throw', true); }catch(e){ check('openCCPopout: no throw ('+e.message+')', false); }
check('openCCPopout: ccPop.z defaults to the boost', ccPop.z===POPOUT_ZOOM_BOOST);
closeCCPopout();

// ---------- vehicle pop-out: open/close is repeatable (catches a "second open" DOM-shuffle regression) ----------
try{
  openVehPopout(); closeVehPopout(); openVehPopout(); closeVehPopout();
  check('vehicle pop-out: open/close/open/close cycles without throwing', true);
}catch(e){ check('vehicle pop-out: open/close/open/close cycles without throwing ('+e.message+')', false); }

// ---------- keys in the flat pop-outs ----------
{
  // st.x/st.y are a CONTENT offset; a keyboard "d" (move the view right) must shift content LEFT —
  // the inverse of what a rightward drag does — verified against a mock so the actual sign is locked
  // in without needing a real DOM/pointermove sequence.
  let calls=[];
  const mockSt={keyPan:(dx,dy)=>calls.push(['pan',dx,dy]), keyZoom:(m)=>calls.push(['zoom',m])};
  svgPopKeyNav(mockSt,'d');
  check('"d" pans content LEFT (negative dx) — inverse of a rightward drag', calls[0][0]==='pan' && calls[0][1]<0 && calls[0][2]===0);
  calls=[];
  svgPopKeyNav(mockSt,'a');
  check('"a" pans content RIGHT (positive dx)', calls[0][1]>0);
  calls=[];
  svgPopKeyNav(mockSt,'w');
  check('"w" pans content DOWN (positive dy) — inverse of an upward camera move', calls[0][2]>0);
  calls=[];
  svgPopKeyNav(mockSt,'s');
  check('"s" pans content UP (negative dy)', calls[0][2]<0);
  calls=[];
  svgPopKeyNav(mockSt,'e');
  check('"e" zooms in (multiplier > 1)', calls[0][0]==='zoom' && calls[0][1]>1);
  calls=[];
  svgPopKeyNav(mockSt,'q');
  check('"q" zooms out (multiplier < 1)', calls[0][1]<1);
  check('an unhandled key returns false', svgPopKeyNav(mockSt,'z')===false);
  check('a null/missing st returns false, never throws', (()=>{ try{ return svgPopKeyNav(null,'d')===false; }catch(e){ return false; } })());
  check('an st without keyPan (not yet initialized) returns false, never throws', (()=>{ try{ return svgPopKeyNav({},'d')===false; }catch(e){ return false; } })());
}

console.log(pass+'/'+(pass+fail)+' checks passed');
process.exit(fail>0 ? 1 : 0);
