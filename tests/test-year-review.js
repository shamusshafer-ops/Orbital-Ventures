// OV-C6.4: front pages, the year in review and career records. Appended after harness.js + build/game.js.
let pass=0, fail=0;
function check(name,cond){ if(cond) pass++; else{ fail++; console.log('FAIL:',name); } }
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b), strip=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(), body=()=>$('modalBody').innerHTML||'';
animEnabled=false; let rq=0, went=''; const realTab=setTab; setTab=t=>{ went=t; return realTab(t); }; /* the page itself changes after a short fade */ const D=(y,m,d)=>absDayOf(y,m||0,d||0);
function fly(kind,id='first_flight'){
  state.activeMission=id; state.money=Math.max(state.money,200); queueBuild(true,'q'+(++rq)); let g=0; while(!hangarList().length&&g++<600) advanceDays(1); const h=hangarList()[0], n=state.flights;
  for(let t=0;t<80&&state.flights===n;t++){ _devForceOutcome=kind; launchFromHangar(h.id,h.hullId,'f'+(++rq)); if(state.flights===n) advanceDays(5); } return flightLog()[flightLog().length-1];
}
/* a career written by hand: only settled facts, so every line shown can be checked against them */
let seq=0; function F(y,m,o={}){ const f={id:'t'+(++seq),hull:o.hull||'h'+seq,fam:null,missionId:o.id||'job',name:o.name||'Job',up:D(y,m,1),down:D(y,m,2),kind:o.kind||'success',sub:o.sub||null,crew:o.crew||0,paid:o.paid||0}; flightLog().push(f); state.flights=flightLog().length;
  const lost=o.dead; if(lost) state.memorial=[...(state.memorial||[]),{id:lost,name:'x',when:'',mission:f.name}];
  recordEvent('flight',f.kind==='success'?'ok':f.kind==='partial'?'note':'bad',`${f.name} — ${o.text||f.kind}.`,(o.people||[]).map(p=>['person',p[0],p[1],p[2]]),{key:f.id,day:f.down,first:!!o.first,note:o.note||''}); return f; }
function clean(y){ newGame('engineer'); state.annals=[]; state.flightLog=[]; state.clients={}; state.review=null; state.memorial=[]; state.frontPages=[]; state.flights=0; state.year=y; state.month=0; state.day=0; seq=0; }

// ---------- the front page of a first ----------
newGame('engineer'); state.earlyLessons=0;
{ fly('loss'); const f=fly('success'), e=frontPages()[0], t=x=>(e.facts.find(q=>q[0]===x)||[])[1];
  check('it names the rocket, the deed and the attempt',e.headline===`${rocketName(f.hull)} makes the company’s first flight on the second attempt`);
  check('it belongs to the flight and its day',e.key===f.id&&e.day===f.down);
  check('facts come from the flight',t('Rocket')===rocketName(f.hull)&&t('Attempt')==='Second');
  check('the comeback is told',/^This time the engines worked\./.test(e.dek));
  check('what opened is really open',!t('Now within reach')||state.lastDebrief.opened.some(id=>t('Now within reach').includes(missionById(id).name)));
  check('the dialog shows the facts',/fp-facts/.test(body())&&body().includes(rocketName(f.hull))); hideModal();
  state.company='Other'; const h=hullById(f.hull); h.serial='CHANGED'; check('a page keeps its words',frontPages()[0].headline===e.headline&&!frontPageHTML(e).includes('CHANGED'));
  showFrontPage(0); check('a page leads to its flight',body().includes(`traceRecord('flight','${f.id}')`)); hideModal();
  traceRecord('flight',f.id); check('…and opens the record there',went==='history'&&same(_record.about,['flight',f.id])); }
{ clean(1950); state.flights=9; const f=F(1950,1,{id:'first_sat',name:'First Satellite'}); state.flights=9; const p=firstPage(missionById('first_sat'),'x','');
  check('no attempt number when earlier flights were not logged',!/attempt/.test(p.headline)&&!p.more.facts.some(x=>x[0]==='Attempt'));
  check('a mission with no flight still has a page',firstPage({id:'zz',name:'Zed'},'x','d').headline==='Zed');
  check('numbers in words',same([1,3,10,11,12,13,21,22,23,111].map(nth),['first','third','tenth','11th','12th','13th','21st','22nd','23rd','111th'])); }

{ newGame('engineer'); showMilestoneModal(missionById('first_flight'),1,1); const t=strip(body()); check('the real history is told, without its label',/Goddard/.test(t)&&!/CONTEXT/.test(t)); hideModal();
  clean(1950); F(1950,1,{id:'luna_landing',name:'Lunar Landing',crew:2,first:true}); victory(); victoryM3aii(missionById('luna_landing')); const n=frontPages().length; check('a landmark opens on its front page',/class="frontpage"/.test(body())&&/lands a crew on the Moon/.test(body())&&/Boots on the Moon/.test(body())); victoryM3aii(missionById('luna_landing')); check('shown again, it is filed once',frontPages().length===n); hideModal(); }
{ clean(1950); const ctx={transactionId:'tz',hullId:'none',crewId:'e01'}; crewLossPage(ctx,{name:'M',crew:3},{story:'S.',subsystem:'propulsion'}); const e=frontPages()[0]; check('a crew loss names who and what',e.kind==='disaster'&&e.key==='tz'&&e.facts.some(x=>x[0]==='Lost'&&/and 2 more$/.test(x[1]))&&e.facts.some(x=>x[1]==='Propulsion')); triggerHearing({m:{name:'M'}}); showHearingModal(); check('…and leads the hearing',/class="frontpage"/.test(body())); _pendingHearing=null; hideModal(); }

// ---------- other news is real, and reading draws nothing ----------
{ clean(1955); state.year=1955; const roll=state.randomState; recordEvent('rival','rival','Rival did a thing.',[]); recordEvent('research',  'note','Researched X.',[]); recordEvent('person','bad','Someone left.',[]); pushFrontPage('milestone','x','H','d');
  const math=Math.random; let drew=false; Math.random=()=>{ drew=true; return .5; }; const before=JSON.stringify(state), h=frontPageHTML(frontPages()[0],true); Math.random=math;
  check('other news is from the record, worst first',h.indexOf('Someone left.')>0&&h.indexOf('Someone left.')<h.indexOf('Rival did a thing.')&&!h.includes('Researched'));
  check('a page draws no random numbers and changes nothing',!drew&&state.randomState===roll&&JSON.stringify(state)===before);
  state.annals=state.annals.filter(e=>e.type==='research'); check('research is not front-page news',!frontPageHTML(frontPages()[0],true).includes('fp-fold')); recordEvent('person','bad','Someone left.',[]);
  state.year=1957; check('old news is not news',!frontPageHTML(frontPages()[0],true).includes('Someone left.')); }
{ clean(1950); pushFrontPage('milestone','x','OURS','d'); for(let i=0;i<150;i++) pushFrontPage('rival','r','R'+i,'d'); check('rival news makes room first',frontPages().length===FRONT_PAGE_CAP&&frontPages().some(p=>p.headline==='OURS')&&frontPages()[0].headline==='R149'); }

// ---------- a year, against the facts ----------
{ clean(1960); F(1950,2,{paid:5}); F(1950,5,{paid:4});
  const P=(id,due,status,settled)=>({id,seq:1,due,status,settled,tries:[]}); state.clients={sat_weather:{since:0,waived:0,terms:[{n:1,signed:0,promises:[P('a',D(1950,5),'on-time',1),P('b',D(1950,8),'missed',1),P('c',D(1951,2),'late',1),P('d',D(1950,9),'released',1)]}]}};
  let v=yearView(1950), t=strip(yearHTML(v)); check('deliveries count in the year they were due',v.promises.length===2&&/1 on time , 1 never made/.test(t)&&!/late/.test(t)); check('a broken promise is not a quiet year',!v.quiet);
  state.clients={}; v=yearView(1950); check('nothing out of the ordinary is one line',v.quiet&&/^A quiet year\. 2 flights: all worked\./.test(strip(yearHTML(v)))&&!/<h3>/.test(yearHTML(v)));
  F(1951,1,{kind:'partial',sub:'avionics'}); F(1951,2,{kind:'loss',sub:'propulsion'}); F(1951,3); t=yearSummaryText(yearView(1951)); check('every flight is counted once',t==='3 flights: 1 worked, 1 fell short, 1 failed.');
  check('a year with a failure is not quiet',!yearView(1951).quiet); check('no flights is said',yearSummaryText(yearView(1952))==='No flights.'); }
{ clean(1960); const crew=[['p1','Ann Lee','led the crew'],['p2','Bo Kay','on console']];
  F(1950,1,{people:[['p3','Cy Day','on console']]}); F(1950,2,{name:'Moon',first:true,people:crew}); F(1950,3,{people:[['p4','Di Fox','led the crew']],crew:1}); F(1950,4,{kind:'loss',name:'Late',people:[['p5','Ed Orr','led the crew']],dead:'p5',text:'lost with its crew'});
  const l=yearPeople(yearView(1950).ev); check('the lost come first, then who led a first',same(l.map(p=>p.id),['p5','p1','p4'])); check('with the reason',l[0].why==='was lost on Late.'&&l[1].why==='led the crew of Moon, a first for the company.'&&l[2].why==='led the crew of Job.');
  check('routine work is not a reason',!yearPeople(yearView(1950).ev.filter(e=>!e.first)).some(p=>p.id==='p3'));
  const ev=yearEvents(yearView(1950)); check('a crew loss leads the year',/^Late/.test(ev[0].msg)&&/^Moon/.test(ev[1].msg));
  check('each headline leads to its flight',yearHTML(yearView(1950)).includes(`traceRecord('flight','t4')`)); }

// ---------- records ----------
{ clean(1960); F(1950,1,{paid:5,hull:'A'}); F(1950,3,{paid:9,hull:'A'}); F(1951,1,{paid:7,hull:'B'}); F(1951,2,{kind:'loss',sub:'propulsion'}); F(1952,1,{paid:9}); F(1952,2,{paid:12,name:'Big'}); F(1952,3); F(1952,4,{hull:'A'});
  const at=(y)=>Object.fromEntries(careerRecords(D(y+1)-1).map(r=>[r.k,r.n])); check('records as they stood each year',same([at(1950),at(1951),at(1952)],[{year:2,run:2,paid:9,hull:2},{year:2,run:3,paid:9,hull:2},{year:4,run:4,paid:12,hull:3}]));
  const set=y=>recordsSet(y).map(r=>r.k); check('the first year breaks none',set(1950).length===0); check('a run that only grew, or a payment only matched, is not a new record',set(1951).length===0); check('a new longer run is',same(set(1952),['year','run','paid','hull']));
  check('with what it beat',recordsSet(1952).find(r=>r.k==='paid').was.n===9&&/Big, 1952/.test(careerRecords(D(1960)).find(r=>r.k==='paid').when)); check('the card counts them all',/8 flights, 7 worked\./.test(strip(careerRecordsHTML()))); state.flights=11; check('…and admits what is missing',/3 earlier ones were not logged/.test(strip(careerRecordsHTML()))); }

// ---------- money ----------
{ clean(1960); state.ledger={entries:[],years:[],cur:null,months:Array.from({length:12},(_,i)=>({m:8*12+i,open:10+i,close:11+i,flows:{payout:3,build:-1.5,payroll:-.5}}))};
  check('what moved the money, from the ledger',yearMoneyText(1950)==='Cash rose $12.00M. Most came from flight payments ($36.00M). Most went on rocket builds ($18.00M) and payroll ($6.00M).'); state.ledger.months.shift(); check('half a year is not passed off as one',yearMoneyText(1950)===''&&yearMoneyText(1940)===''); }

// ---------- the review ----------
{ newGame('engineer'); state.money=200; while(state.year<1943) advanceDays(1); check('it opens in January',modalOpen()&&/Annual Review/.test(body()));
  check('objectives are still three to pick from',(body().match(/role="checkbox"/g)||[]).length===3); chooseReviewObjectives(state.review.offered.slice(0,2).map(o=>o.id));
  state.review.chosen=[{id:'flights',kind:'flights',target:1,reward:{money:3,rep:4,support:2}},{id:'research',kind:'research',target:9,reward:{money:2,rep:4,support:1}}]; const f=fly('success'); hideModal(); let g=0; while(state.year<1944&&g++<500){ if(modalOpen()) hideModal(); advanceDays(1); }
  const t=strip(body()); check('last year is graded with what it paid',/✓ Fly 1 successful missions \+\$3\.00M · \+4 rep/.test(t)&&/✕ Complete 9 research projects \d of 9, −1 support/.test(t));
  check('figures, rivals and budget are kept, folded',/<details[^>]*data-fold="review-figures"/.test(body())&&/Rivals/.test(t)&&/Government funding next year/.test(t));
  const e=state.annals.find(x=>x.type==='review'); check('the promises are kept in the old year',e&&e.y===1943&&/1 of 2 met/.test(e.msg)); 
  const day=absDay(), roll=state.randomState, was=JSON.stringify(state); showAnnualReview(); check('looking changes nothing',JSON.stringify(state)===was);
  traceRecord('flight',f.id); resumeCampaignNotice(); check('looking something up puts the review down',!modalOpen()&&went==='history'&&state.review.pending&&/annual review is waiting/.test(historyPageHTML()));
  stepTime(1); check('the clock will not move without it',absDay()===day&&modalOpen()&&/Annual Review/.test(body())&&!reviewSetAside());
  traceRecord('flight',f.id); runToNextEvent(); check('nor to the next event',absDay()===day&&modalOpen());
  traceRecord('flight',f.id); const other=state; state=JSON.parse(JSON.stringify(state)); check('another campaign is not held',!reviewSetAside()); state=other;
  showAnnualReview(); check('committing still works',chooseReviewObjectives(state.review.offered.slice(0,2).map(o=>o.id))&&!state.review.pending);
  state.review=null; const v=yearView(1943); check('an old year still knows its objectives',same(v.goals.map(x=>x.met),[true,false])&&v.goals[1].text==='Complete 9 research projects');
  showYear(1943); check('a past year opens',/1943/.test(strip(body()))&&/What you promised/.test(body())); traceRecord('year','1943'); check('…and leads to its record',_record.find==='1943'&&!_record.about);
  check('the year list has it',/showYear\(1943\)/.test(yearsCardHTML())&&!/showYear\(1944\)/.test(yearsCardHTML())); }
{ clean(1960); F(1950,1,{name:'<img src=x>',first:true,people:[['p1','<b>Ann','led the crew']]}); const h=yearHTML(yearView(1950))+yearsCardHTML(); check('names are escaped',!h.includes('<img')&&!h.includes('<b>Ann')); }

console.log(`${pass} passed, ${fail} failed`); process.exit(fail?1:0);
