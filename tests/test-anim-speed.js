// Flight animation playback speed range widened (2026-07-20): from a narrow 0.5/1/2x cycle to
// 0.1x (sub-fps slow-mo) through 50x (fast-forward long coasts), defaulting to slow-mo for launches. Default changed to 1x on 2026-11-14 (owner request); last choice persists.
let pass=0, fail=0;
function check(n,c){ if(c) pass++; else{ fail++; console.log('FAIL:',n); } }

check('speed set includes a genuinely slow (sub-1x, near sub-fps) option', ANIM_SPEEDS.some(s=>s.mult<=0.1));
check('speed set includes a fast option well beyond the old 2x ceiling', ANIM_SPEEDS.some(s=>s.mult>=25));
check('speed set includes exactly one 1x Normal entry', ANIM_SPEEDS.filter(s=>s.mult===1).length===1);
check('multipliers are strictly increasing (sensible cycle order)', ANIM_SPEEDS.every((s,i)=>i===0||s.mult>ANIM_SPEEDS[i-1].mult));

check('default speed index points at the 1x normal entry', ANIM_SPEEDS[animSpeedIdx].mult===1 && animSpeedIdx===ANIM_SPEED_DEFAULT_IDX);
{
  const before=animSpeedIdx;
  cycleAnimSpeed();
  check('cycling persists the chosen speed for the next session', localStorage.getItem('ov_anim_speed')===String(animSpeedIdx));
  while(animSpeedIdx!==before) cycleAnimSpeed();
}
check('animSpeed() returns 1 by default', animSpeed()===1);
{
  const btn={textContent:'stale'}; const orig=document.getElementById;
  document.getElementById=id=>id==='animSpeedBtn'?btn:orig.call(document,id);
  try{ syncAnimSpeedBtn(); } finally { document.getElementById=orig; }
  check('speed button label is synced from animSpeedIdx, not static markup', btn.textContent===ANIM_SPEEDS[animSpeedIdx].label);
  const fs=require('fs'), path=require('path');
  const flightPath=[path.join(process.cwd(),'src','flight.js'), path.join(process.cwd(),'..','src','flight.js')].find(p=>fs.existsSync(p));
  const src=flightPath?fs.readFileSync(flightPath,'utf8'):'';
  check('playMission syncs the speed button when the overlay opens', /function playMission[\s\S]{0,300}syncAnimSpeedBtn\(\)/.test(src));
}

{
  const start=animSpeedIdx;
  cycleAnimSpeed();
  check('cycling moves to the next entry', animSpeedIdx===(start+1)%ANIM_SPEEDS.length);
  check('animSpeed() reflects the new index', animSpeed()===ANIM_SPEEDS[animSpeedIdx].mult);
  for(let i=0;i<ANIM_SPEEDS.length;i++) cycleAnimSpeed();
  check('cycling wraps back around to the same index after a full loop', animSpeedIdx===(start+1)%ANIM_SPEEDS.length);
}

// 2026-12-26 (owner): a launch starts on the pad at a quarter speed; left and right change it.
{
  const handlers=[], add=document.addEventListener, home=animSpeedIdx; setAnimSpeed(ANIM_SPEED_DEFAULT_IDX); const kept=localStorage.getItem('ov_anim_speed');
  const spec={title:'t',mode:'launch',crewed:false,success:true,failPhase:null,stages:[{prop:9,count:1,dia:1}],boosters:{count:0},transferProp:0,isCislunar:false,isOrbital:false,reqDv:1000,rng:{wind:0,windFreq:1,windPhase:0,pitchJitter:0,sep:[],apogee:1,bow:0}};
  playMission(spec,()=>{}); check('a launch starts at a quarter speed',animSpeed()===.25);
  setAnimSpeed(animSpeedIdx+1); check('faster is the next step up',animSpeed()===1); setAnimSpeed(animSpeedIdx+1); check('and the next',animSpeed()===2); setAnimSpeed(-3); check('it stops at the slowest',animSpeedIdx===0); setAnimSpeed(99); check('and at the fastest',animSpeedIdx===ANIM_SPEEDS.length-1);
  check('a launch does not change the speed kept for other scenes',localStorage.getItem('ov_anim_speed')===kept); launchSpeedStart(false); check('which then comes back',animSpeedIdx===ANIM_SPEED_DEFAULT_IDX); launchSpeedStart(true); launchSpeedStart(true); check('the next launch starts slow again',animSpeed()===.25); launchSpeedStart(false); check('and still gives it back',animSpeedIdx===ANIM_SPEED_DEFAULT_IDX);
  animState=null; animSpeedIdx=home;
}

console.log(pass+'/'+(pass+fail)+' checks passed');
process.exit(fail?1:0);
