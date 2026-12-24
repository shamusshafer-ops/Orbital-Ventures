// OV-C6.3: a failure and the attempt that answers it. Appended after harness.js + build/game.js.
let pass=0, fail=0;
function check(name,cond){ if(cond) pass++; else{ fail++; console.log('FAIL:',name); } }
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b), strip=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
const body=()=>$('modalBody').innerHTML||'', realRandom=campaignRandom, realOpen=openInvestigation, last=()=>flightLog()[flightLog().length-1];
animEnabled=false; let rq=0;
function start(){ newGame('engineer'); state.money=300; state.activeMission='first_flight'; state.earlyLessons=0; }
function build(){ state.activeMission='first_flight'; queueBuild(true,'q'+(++rq)); let g=0; while(!hangarList().length&&g++<600) advanceDays(1); return hangarList()[0]; }
function fly(h,kind,flaw){
  if(flaw!=null) openInvestigation=(c,o)=>{ campaignRandom=()=>flaw?0:.99; try{ return realOpen(c,o); } finally{ campaignRandom=realRandom; } };
  const n=state.flights||0; let t=0; while(t++<80){ _devForceOutcome=kind; launchFromHangar(h.id,h.hullId,'f'+(++rq)); if((state.flights||0)>n) break; advanceDays(5); }
  openInvestigation=realOpen; return last();
}
const inv=()=>state.investigations[state.investigations.length-1];
function work(kind){ const i=inv(); check('can start '+kind,startInvestigationProgram(i.id,kind)); let g=0; while(i.program&&!i.program.done&&g++<400) advanceDays(1); }
const again=(kind,flaw)=>fly(build(),kind,flaw);

// ---------- what a failure keeps ----------
start(); let a=again('loss',true);
check('a failure keeps the design it flew',a.built&&a.built.stages.length===state.stages.length&&a.built.stages[0].eng===state.stages[0].eng&&a.paint&&a.paint.body);
check('…and where it failed',a.phase==='ascent'&&a.sub==='propulsion'&&!a.back);
check('nothing is settled yet',lessonOf(a)==='open');
{ const h=strip(lastFlightCardHTML()); check('the card offers a look at the failure',/See what went wrong/.test(h)); }
{ const before=JSON.stringify(state); check('the page opens',showFailure(a.id)&&/what went wrong/.test(body()));
  const t=strip(body()); check('it says what failed, on which rocket',t.includes(`The engines failed on ${rocketName(a.hull)}`));
  check('it gives the estimate, as uncertain',/The cause has not been settled/.test(t)&&/flaw is about 35% likely/.test(t));
  check('the bench design is the next attempt',/not flown yet/.test(t)&&/The rocket itself is the same/.test(t));
  check('it offers the decision',/Decide what to do about it/.test(t)); hideModal(); check('looking changes nothing',JSON.stringify(state)===before); }
check('an unknown flight opens nothing',showFailure('nope')===false);

// ---------- the hidden flaw never shows ----------
{ const read=()=>{ showFailure(a.id); const x=body()+lastFlightCardHTML()+beforeFlyingHTML(curMission(),null); hideModal(); return x; };
  const keep=state.flaws; state.flaws={propulsion:true}; const y=read(); state.flaws={}; const n=read(); state.flaws=keep; check('the same page whether or not a flaw is there',y===n); }

// ---------- found, fixed, flown ----------
work('inspect'); check('the finding is kept with the flight',(a.lessons||[]).length===1&&a.lessons[0].flaw&&lessonOf(a)==='flaw');
work('redesign'); check('a redesign that removed a flaw',lessonOf(a)==='fixed');
{ state.stages[0].prop=round2(state.stages[0].prop*1.05); const h=build(), t=strip(beforeFlyingHTML(curMission(),h));
  check('a finished rocket says what it answers for',/Last time, the engines failed/.test(t)&&/found and removed/.test(t)&&/1 thing is different/.test(t)&&/Compare them/.test(t));
  check('Operations shows it',/Last time, the engines failed/.test(strip(opsHullHTML(h))));
  const was=JSON.stringify(a), b=fly(h,'success');
  check('the next attempt points back',b.back&&b.back.of===a.id&&b.back.held===true&&b.back.lesson==='fixed');
  check('…with what changed',(b.back.changed||[]).length===1&&/Stage 1 propellant/.test(b.back.changed[0]));
  check('the failure itself is not rewritten',JSON.stringify(a)===was);
  check('the verdict states the result and the known fix',comebackVerdict(b)==='This time the engines worked. The flaw that was found had been removed.');
  check('the card carries it',strip(lastFlightCardHTML()).includes(comebackVerdict(b)));
  const seen=f=>{ showFailure(f.id); const x=body(); hideModal(); return x; }; const x=seen(b), t2=strip(x);
  check('then and now, two rockets',/then and now/.test(t2)&&(x.match(/<svg/g)||[]).length===2&&t2.includes(rocketName(a.hull))&&t2.includes(rocketName(b.hull)));
  check('the line shows one stopped and one finished',(x.match(/class="bad"/g)||[]).length===1&&/✓ Done/.test(x));
  check('the same story from either flight',strip(seen(a)).includes(comebackVerdict(b)));
  state.stages[0].prop=round2(state.stages[0].prop*2); check('later bench work does not change the past',seen(b)===x);
  const c=again('success'); check('a success after a success has no comeback',!c.back&&!c.built&&!c.paint);
}

// ---------- honest words ----------
start(); a=again('loss',false); work('inspect'); let b=again('success');
check('a one-off is not called fixed',b.back.lesson==='oneoff'&&/called it a one-off/.test(comebackVerdict(b)));
start(); a=again('loss',true); acceptInvestigationRisk(inv().id); b=again('success');
check('an accepted risk proves nothing',b.back.lesson==='accepted'&&/does not show what went wrong/.test(comebackVerdict(b)));
start(); a=again('loss',false); work('redesign'); b=again('success');
check('a redesign with no flaw claims no cure',b.back.lesson==='sturdier'&&/may have helped, but no flaw was found/.test(comebackVerdict(b)));
start(); a=again('loss',true); work('inspect'); work('test'); check('tested with the flaw still there',lessonOf(a)==='flawtested'); b=again('success');
check('a known flaw is not forgotten after a success',/still there, so it can happen again/.test(comebackVerdict(b)));
start(); a=again('loss',true); work('test'); check('testing alone settles no cause',lessonOf(a)==='tested'); b=again('loss');
check('the same failure again is said plainly',b.back.held===false&&comebackVerdict(b)==='The engines failed again.'&&lessonOf(b)==='open');
showFailure(a.id); check('…and on the page',/engines failed again/.test(strip(body()))); hideModal();
{ const c=again('success'); check('the attempt after answers the latest failure',c.back.of===b.id); }

// ---------- conclusions in order ----------
{ const F=(sub,down,lessons)=>({id:'x'+down,kind:'loss',sub,down,up:down,name:'t',lessons}), L=(day,why,flaw)=>({day,why,flaw:!!flaw}), keep=state.flightLog, is=(list,want)=>{ state.flightLog=list; const k=lessonOf(list[0]); state.flightLog=keep; return k===want; };
  check('a later failure reopens a fixed part',is([F('propulsion',1,[L(5,'redesigned',1)]),F('propulsion',9)],'open'));
  check('…but not a flaw already known',is([F('propulsion',1,[L(5,'found',1)]),F('propulsion',9)],'flaw'));
  check('a late test does not undo a redesign',is([F('propulsion',1,[L(5,'redesigned',1),L(7,'tested')])],'fixed'));
  check('another part’s conclusions do not count',is([F('propulsion',1),F('avionics',2,[L(5,'redesigned',1)])],'open'));
  check('accepting a known flaw leaves it known',is([F('propulsion',1,[L(5,'found',1),L(6,'accepted',1)])],'flaw')); }

// ---------- could the part be judged? ----------
{ const f=(kind,sub,phase)=>({kind,sub,phase});
  check('lost before staging: staging not judged',partHeld(f('loss','separation'),f('loss','propulsion'))===null);
  check('lost in the same climb: not judged',partHeld(f('loss','propulsion'),f('loss','structures'))===null);
  check('lost in space: the climb was fine',partHeld(f('loss','propulsion'),f('strand','life_support','deep'))===true);
  check('an engine lost in space counts as in space',partHeld(f('loss','propulsion','deep'),f('loss','separation'))===null);
  check('fell short for an unnamed reason: not judged',partHeld(f('loss','propulsion'),f('partial',null))===null); }

// ---------- the picture ----------
{ const cfg=n=>({stages:Array.from({length:n},()=>({eng:'a4',count:1,prop:8,dia:1})),boosters:null,transfer:null,crewed:false}), marks=s=>(s.match(/fill-opacity/g)||[]).length, draw=(c,s)=>rocketFigureSVG(c,null,s,'#f00','x "y"');
  for(const s of Object.keys(SUBSYS_LABEL).filter(s=>!['boosters','deep_propulsion'].includes(s))) check('marks '+s,marks(draw(cfg(2),s))>0);
  check('engines on every stage are marked, since which one is unknown',marks(draw(cfg(3),'propulsion'))===3);
  check('boosters',marks(draw(Object.assign(cfg(1),{boosters:{eng:'a4',count:2,prop:3,dia:1}}),'boosters'))===2);
  check('deep-space engine',marks(draw(Object.assign(cfg(1),{transfer:{eng:'a4',count:1,prop:3,dia:1}}),'deep_propulsion'))===1);
  check('no broken numbers, label escaped',!/NaN|undefined/.test(draw(cfg(2),'avionics'))&&!draw(cfg(1),'avionics').includes('x "y"')); }

// ---------- during the flight ----------
start(); a=again('loss',true); { const h=build(), cap=(o,p,ph,e)=>comebackCaption(Object.assign({comeback:o,phase:ph||'ascent',phaseProgress:p,effects:e||{}}));
  const o={deep:false,who:'OVH-0001',part:'engines'}, d={deep:true,who:'OVH-0001',part:'life-support system'};
  check('quiet, coming up, quiet, past, quiet',same([.1,.4,.52,.7,.95].map(p=>cap(o,p).slice(0,6)),['','Coming','','Past t','']));
  check('no word over a failure',cap(o,.7,'ascent',{ascentFailure:true})===''&&cap(d,.6,'orbit',{deepFailure:true})==='');
  check('each in its own phase',cap(o,.4,'orbit')===''&&cap(d,.4)===''&&/life-support/.test(cap(d,.4,'transfer')));
  check('nothing without a failure behind it',comebackCaption(null)===''&&cap(null,.4)==='');
  const specs=[], real=playMission; animEnabled=true; playMission=(s,done)=>{ specs.push(s); done(); };
  const f=fly(h,'success'); playMission=real; animEnabled=false;
  check('the flight carries the mark',specs.length>0&&specs.every(s=>s.comeback&&s.comeback.who===rocketName(a.hull)&&s.comeback.part==='engines'&&!s.comeback.deep));
  check('the mark names no result',same(Object.keys(specs[0].comeback||{}).sort(),['deep','part','who']));
  check('a partial has no such moment',(()=>{ const k=a.kind; a.kind='partial'; const m=comebackMark(f.id); a.kind=k; return m===null&&!!comebackMark(f.id); })());
}

// ---------- the same record in every playback mode ----------
{ const realMotion=reducedMotion, run=mode=>{ start(); state.randomState=42; const x=again('loss',true); acceptInvestigationRisk(inv().id); const h=build(); state.launchPolicy='manual';
    animEnabled=mode!=='instant'; reducedMotion=()=>mode==='reduced'; _devForceWeather=true; _devForceLiveCall=true; _devForceOutcome='success'; launchFromHangar(h.id,h.hullId,'m'+(++rq)); let asked=0;
    for(let i=0;i<6&&state.launchTxn;i++){ const d=state.launchTxn.decision; if(!d||d.selected!=null) break; asked++;
      if(animEnabled){ skipAnim(); check(`${mode}: ${d.kind} still asked after Skip`,!!(animState&&animState.held&&d.selected==null)); animState.pendingDecision.buildPanel().buttons[0].action(); }
      else{ check(`${mode}: ${d.kind} cannot be escaped`,hideModal()===false); answerInstantCall(_instantCall.token,0); } }
    if(animState) skipAnim(); const f=last(); animEnabled=false; reducedMotion=realMotion; hideModal(); return {asked,kind:f.kind,back:f.back,built:f.built,money:state.money,cursor:state.randomState,verdict:comebackVerdict(f),of:x.id}; };
  const r=['animated','instant','reduced'].map(run); check('both safety calls were asked',r.every(x=>x.asked===2)); const norm=x=>JSON.stringify(x).replace(/tx[\w-]*|launch_[\w-]*/g,'T'); check('one result in all three modes',norm(r[0])===norm(r[1])&&norm(r[0])===norm(r[2])&&!!r[0].back); }

// ---------- saves ----------
{ start(); const x=again('loss',true); work('inspect'); const y=again('success'); applyLoadedSave(JSON.parse(JSON.stringify({v:SAVE_VERSION,ts:1,state})));
  showFailure(y.id); check('survives a reload',/then and now/.test(strip(body()))&&/known flaw is still there/.test(strip(body()))); hideModal();
  const old=flightRecord(x.id); delete old.built; delete old.paint; delete old.lessons; delete flightRecord(y.id).back; state.activeMission='first_flight'; showFailure(x.id); check('an older failure opens without a picture',/engines failed/.test(strip(body()))&&/older design was not kept/.test(strip(body()))); hideModal(); }
{ start(); const x=again('loss',true); x.name='<b>x'; x.hull='nohull'; showFailure(x.id); check('names are escaped',!body().includes('<b>x')&&body().includes('&lt;b&gt;x')); hideModal(); }

{ start(); state.rivalThreat={x:3}; const s=siteBuildings().find(b=>b.key==='rivals'); check('the Rivals label is words',s.status==='threat: active'); }

console.log(`${pass} passed, ${fail} failed`); process.exit(fail?1:0);
