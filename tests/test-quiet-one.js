// OV-C6.5: The Quiet One, first version. Appended after harness.js + build/game.js.
let pass=0, fail=0;
function check(name,cond){ if(cond) pass++; else{ fail++; console.log('FAIL:',name); } }
const strip=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' '), body=()=>strip($('modalBody').innerHTML), near=(a,b,e)=>Math.abs(a-b)<=(e||1e-9);
let rq=0; animEnabled=false;
const ENG=ENGINEERS[0];
function start(prop,staff){ newGame('engineer'); _quietTried=''; quietStopping=false; RESEARCH.forEach(r=>{ if((r.era||0)<=1) state.research[r.id]=true; }); state.year=1957; state.money=900; state.rep=200; state.activeMission='first_sat'; state.stages=[{eng:'methalox',count:3,prop:prop||160},{eng:'methalox_vac',count:1,prop:28}]; if(staff!==false) state.staff.push(newHireRecord(ENG.id)); }
function build(){ queueBuild(true,'q'+(++rq)); let g=0; while(!hangarList().length&&g++<900) advanceDays(1); return hangarList()[0]; }
function fly(h,kind){ const n=state.flights||0; let t=0; while(t++<80){ _devForceOutcome=kind; launchFromHangar(h.id,h.hullId,'f'+(++rq)); if((state.flights||0)>n) break; advanceDays(5); } _devForceOutcome=null; return state.lastDebrief; }
const asks=()=>inboxItems().filter(i=>i.key==='quiet').length;

// ---------- the question ----------
start(); check('nothing is asked before a rocket is ready',!quietAsk()&&asks()===0); let h=build(); const r0=state.randomState, a=quietAsk();
check('with room on an orbital rocket, an engineer asks',!!a&&a.who.id===ENG.id&&a.spare>0&&asks()===1); check('it opens from Needs you',showQuietAsk()&&/has a question/.test(body())&&/asked this once/.test(body())&&/\$0\.02M a month/.test(body())&&!/undefined|NaN/.test(body()));
{ const dv=x=>withOrderSpec(h,()=>{ state.rider=x; const v=computeVehicle(); return [v.payload,v.totalDv,v.reliability]; }), A=dv(0), B=dv(QUIET_T); check('its mass is real, and the odds do not move',near(B[0]-A[0],QUIET_T)&&B[1]<A[1]&&B[2]===A[2]); check('looking leaves the bench alone',state.rider===0&&!h.spec.rider); }
check('closing it answers nothing',(hideModal(),state.quiet===null&&asks()===1));
{ const crew=state.staff; state.staff=[]; check('someone has to be there to ask',!quietAsk()); state.staff=crew; const y=state.year; state.year=1990; check('it is an early question',!quietAsk()); state.year=y; }
quietAnswer(false); check('no is final',state.quiet.said==='no'&&asks()===0&&!h.spec.rider&&!quietAsk()&&quietCost()===0); advanceDays(40); check('and nothing comes of it',asks()===0&&!hangarList().some(x=>x.spec.rider));
start(); h=build(); { h.spec.stages[0].count=1; /* one engine: three would leap off the pad, and such a rocket's margin jumps about */ const left=q=>{ h.spec.stages[0].prop=q; return withOrderSpec(h,()=>computeVehicle().totalDv-effectiveReqDv(curMission())); }; let lo=5, hi=160; for(let i=0;i<40;i++){ const mid=(lo+hi)/2; if(left(mid)<4) lo=mid; else hi=mid; } check('a rocket that would fall short with it aboard is left alone',left(hi)>0&&quietSpare(h)===null&&!quietAsk()); }

// ---------- yes ----------
start(); h=build(); const R0=state.randomState; showQuietPlate(); check('there is room for one line',/room for one line/.test(body())&&/maxlength="60"/.test($('modalBody').innerHTML)); quietAnswer(true,'  For   <b>Ada</b>, who counted  '+'x'.repeat(90));
check('the line is kept, tidied and cut to size',state.quiet.plate.startsWith('For <b>Ada</b>, who counted')&&state.quiet.plate.length<=60); check('it is aboard that rocket and no other',h.spec.rider===QUIET_T&&state.rider===0); check('asking and answering drew nothing at random',state.randomState===R0);
{ const back=JSON.parse(JSON.stringify(state)); check('a save keeps it',back.quiet.plate===state.quiet.plate&&back.hangar[0].spec.rider===QUIET_T); }
const rep=state.rep; const before=liveRecurringEconomy().expenses, d=fly(h,'success'); check('the job pays what it pays without it',!!d&&state.quiet.launched!=null&&state.quiet.listening&&state.quiet.left===1&&state.rider===0);
check('listening shows once in the monthly costs, everywhere the same',financesBreakdown().expenseItems.filter(x=>x.label==='Listening').length===1&&near(fixedMonthlyCosts().parts.listening,QUIET_COST)&&near(financesBreakdown().expenses,liveRecurringEconomy().expenses,.011)&&near(commandSummary().net,liveRecurringEconomy().net,.02));
check('Finance has the line and a way to stop it',/Listening/.test(strip(financePageHTML()))&&/quietStop\('ask'\)/.test(financePageHTML()));
{ const m=state.ledger; advanceDays(62); const rec=state.ledger.months[state.ledger.months.length-1]; check('and the books agree',rec.flows.listening<0&&near(rec.flows.listening,-QUIET_COST,.002)&&Math.abs(rec.flows.other||0)<.01); }

// ---------- once a year ----------
{ state.money=1e6; const said=()=>state.annals.filter(e=>e.type==='probe'&&/From the probe/.test(e.msg)); const n0=said().length; let g=0; while(absDay()<state.quiet.launched+QUIET_YEAR*3+3&&g++<2000&&!state.over){ if(state.review&&typeof reviewHoldsClock==='function'&&reviewHoldsClock()) state.review=null; advanceDays(1); }
  check('three years, three messages',n0===0&&said().length===3); check('none mentions the plate',!said().some(e=>/plate|Ada/.test(e.msg+(e.note||'')))); check('the plate appears nowhere again',!/counted x/.test(strip(historyPageHTML())+strip(financePageHTML())+state.log.map(l=>l.msg||l.text||'').join(' '))); 
  quietStop('ask'); check('stopping takes two clicks',quietListening()&&/Stop for good/.test(strip(financePageHTML()))); quietStop('keep'); check('keeping it changes nothing',quietListening()&&!quietStopping); quietStop('ask'); quietStop('stop');
  check('stopped is stopped: no cost, no line, no more messages',quietCost()===0&&!/Listening/.test(strip(financesBreakdown().expenseItems.map(x=>x.label).join()))); const n=said().length; for(let i=0;i<400&&!state.over;i++) advanceDays(1); check('nothing is said about it',said().length===n&&asks()===0); }
{ const all=[]; for(let y=1;y<=60;y++) all.push(quietMessage(y)); check('sixty years of messages read cleanly',all.every(t=>t.length<90&&!/undefined|NaN|Infinity/.test(t))&&quietMessage(7)===quietMessage(7)&&quietFar(1)<quietFar(9)&&quietFar(40)<=300); check('none pleads',!all.some(t=>/alone|lonely|please|miss|goodbye|don.t|help|cold here/i.test(t))); }

// ---------- a lost rocket, and the second probe ----------
for(const [kind,gone] of [['partial',true],['strand',false],['scrub',false]]){ start(); h=build(); quietAnswer(true,'one'); quietFlown({kind},'another'); const still=quietWaiting()&&state.quiet.left===2; quietFlown({kind},h.hullId); check(`${kind}: the probe ${gone?'goes on under its own motor':'is lost'}, and only its own rocket counts`,still&&(state.quiet.launched!=null)===gone&&state.quiet.left===1); }
/* Mission Control can save a failing climb into a lower orbit, so try until a rocket is really lost. */
function lose(){ let g=0; const q=JSON.stringify(state.quiet); do{ state.quiet=JSON.parse(q); state.over=false; state.money=900; state.staff=[newHireRecord(ENG.id)]; state.activeMission='first_sat'; state.hangar=[]; h=build(); if(!h) continue; if(!h.spec.rider) quietDay(); if(!h.spec.rider) quietLoad(h); fly(h,'loss'); }while(state.lastDebrief.kind!=='loss'&&g++<12); }
start(); h=build(); quietAnswer(true,'one'); lose(); check('lost with the rocket, and one is left',state.quiet.launched==null&&state.quiet.left===1&&quietCost()===0&&asks()===0); state.over=false; state.money=900; state.activeMission='first_sat'; h=build(); advanceDays(1); check('the second goes on the next rocket without asking',!!h&&h.spec.rider===QUIET_T&&state.quiet.plate==='one'); lose(); check('after that there are no more',state.quiet.left===0&&!quietWaiting()); state.money=900; h=build(); advanceDays(2); check('and no rocket carries one',!h||!h.spec.rider);
start(); h=build(); quietAnswer(true,''); flightLog().push({id:'far',hull:h.hullId,kind:null}); state.hangar=[]; quietDay(); check('one still on its way is not given up',quietOnItsWay()); flightLog().pop(); quietDay(); check('a scrapped rocket gives it back',quietWaiting()); h=build(); advanceDays(1); check('and it finds another',!!h&&h.spec.rider===QUIET_T);
console.log(`${pass}/${pass+fail} checks passed`); process.exit(fail?1:0);
