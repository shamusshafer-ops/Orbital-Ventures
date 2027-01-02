// Runs inside the real page or after tests/harness.js + build/game.js.
// No save operations. Use an isolated, fresh browser context at the startup screen.
function lunarDrop(id, withMap) {
  const site = {lat: .7, lon: 23.5}, body = 'moon';
  if (!!mapOf(body) !== withMap) throw Error('Unexpected Moon terrain mode');
  const design = landerCopy(LANDER_STOCK);
  const config = groundKOf({design, eng:'standard', prop:6, gear:false, up:null});
  const t = ocNow(), up = groundDir(body, site, t);
  const terrain = groundHigh(body, site);
  const p = ocTimes(up, groundR(body) + terrain + 3);
  const surfaceVelocity = groundWind(body, p);
  const state0 = {t,p,v:ocMix(surfaceVelocity,up,-.5), nose:up, fuel:500, gear:false, chute:0, thr:0};
  if (id === 'L2') state0.legState = {t:0,k:1,to:1};
  else if (id === 'L3') state0.legState = {t:0,k:.5,to:0,stuck:true};
  else if (id !== 'L1') throw Error('Unknown landing');
  const s = structuredClone(state0);
  const control = {nose:up,thr:0};
  const trace = [], events = [], calls = [];
  function event(kind, data={}) { events.push({kind, step:calls.length, elapsed:s.t-t, ...data}); }
  function snap() {
    // The body stores transient caches outside its serialized fields.
    trace.push(structuredClone(s));
  }
  const initialShape=touchShape(config,s);
  event('release'); snap();
  let patch;
  for(let i=0; !s.over && i<9000; i++){
    const prev=s.body, before=s.t, h=prev ? .05 : .02;
    const broken=prev?.broke.length || 0;
    groundMove(body,config,s,control,h);
    calls.push({dt:h,elapsed:s.t-before,control:0});
    if(!prev && s.body) {
      const B=s.body, radius=24, rows=[];
      // Capture the same grid around the solver's actual contact frame.
      for(let n=-radius;n<=radius;n++){
        const row=[];
        for(let e=-radius;e<=radius;e++)
          row.push(groundHigh(body,groundPast(body,B.at,e*TOUCH_GRID,n*TOUCH_GRID))-B.base);
        rows.push(row);
      }
      const rocks=typeof boulderLocal === 'function'
        ? boulderLocal(body,B,boulderList(body,B.at,radius*TOUCH_GRID*Math.SQRT2+2)) : [];
      patch={at:B.at,base:B.base,frame:'east,north,up',step:TOUCH_GRID,originIndex:radius,
        heights:rows,rocks,axes:groundEast(body,B.at,s.t)};
      event('contact');
    }
    const touched=prev || s.body;
    if(touched) for(const foot of touched.broke.slice(broken)) event('leg-broken',{foot});
    if(s.over) event('settled',{grade:s.over.grade,reason:s.over.why});
    snap();
  }
  if(!patch || !s.over || trace.length!==calls.length+1) throw Error('Incomplete '+id);
  return {id,body,site,terrain,withMap,epoch:t,surfaceVelocity,initialShape,config,
    controls:[control],touchStep:TOUCH_STEP,patch,calls,trace,events,outcome:s.over};
}
