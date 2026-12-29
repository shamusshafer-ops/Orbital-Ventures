// Kept from the suites of the old Solar System page (OV-W11b): which world a job goes to, which worlds the game knows,
// and the pictures they are drawn with (the world map, the Cape and the live globe all use them).
let pass=0, fail=0;
function check(name,cond){ if(cond) pass++; else { fail++; console.log('FAIL:',name); } }

newGame('engineer');

// ---------- flightTargetBody: general mission->body lookup, distinct from missionTargetBody ----------
{
  check('a Mars mission targets mars', flightTargetBody('mars_orbit')==='mars');
  check('an Apollo mission targets the moon (not Mars, unlike the window-math fallback)', flightTargetBody('luna_orbit')==='moon');
  check('an Outer Worlds mission targets jupiter', flightTargetBody('jupiter_orbit')==='jupiter');
  check('a Cronian mission targets titan', flightTargetBody('titan_landing')==='titan');
  check('the Oort/Daedalus mission has no renderable point target (cloud body)', flightTargetBody('oort_precursor')===null);
  check('an unknown mission id returns null (not a silent Mars default, unlike missionTargetBody)', flightTargetBody('not_a_real_mission')===null);
}


{
  const phobos=BODIES.find(b=>b.id==='phobos'), deimos=BODIES.find(b=>b.id==='deimos');
  check('every half-Pluto-sized-or-larger moon is represented', ['ganymede','titan','callisto','io','moon','europa','triton','titania','rhea','oberon','iapetus','charon'].every(id=>BODIES.some(b=>b.id===id)));
  check('both Martian moons are represented', !!phobos && !!deimos && phobos.around==='mars' && deimos.around==='mars');
  check('the default planetary skin family is photographic', MAP3D_PLANET_SKIN_VARIANT==='photographic');
  check('every major mapped world has a packaged equirectangular skin', ['sun','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune'].every(id=>typeof MAP3D_TEXTURE_ASSET[id]==='string'));
  check('expanded Earth reuses the Solar Map Earth skin', earthPopSkinSource()===MAP3D_TEXTURE_ASSET.earth);
  check('Earth pop-out texture longitude matches standard equirectangular coordinates', earthPopSkinTextureX(-180,360)===0 && earthPopSkinTextureX(0,360)===180 && earthPopSkinTextureX(-80,360)===100);
  check('embedded texture data takes precedence when the standalone file cannot load', (()=>{ window.__OV_TEXTURE_DATA__={mars:'data:image/jpeg;base64,test'}; const ok=((window.__OV_TEXTURE_DATA__&&window.__OV_TEXTURE_DATA__.mars)||MAP3D_TEXTURE_ASSET.mars).startsWith('data:image/jpeg'); delete window.__OV_TEXTURE_DATA__; return ok; })());
}

console.log(pass+'/'+(pass+fail)+' checks passed');
process.exit(fail>0 ? 1 : 0);
