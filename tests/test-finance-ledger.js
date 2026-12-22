// OV-C3.1: every cash change is booked, months balance, and the forecast is explained by the lines of the difference.
let pass=0, fail=0;
function check(name,ok){ if(ok) pass++; else { fail++; console.log('FAIL:',name); } }
const fresh=()=>{ newGame('engineer'); hideModal(); state.uiLayer='advanced'; animEnabled=false; }, near=(a,b,e)=>Math.abs(a-b)<(e||0.006);
const balance=r=>r.open+ledgerSum(r.flows)-r.close, live=()=>state.money-state.ledger.cur.open-ledgerSum(state.ledger.cur.flows);
const last=()=>state.ledger.entries[state.ledger.entries.length-1];
const toMonth=n=>{ for(let i=0;i<n;i++) advanceDays(monthLength(state.year,state.month)-(state.day||0)); };

fresh();
check('books open with the starting cash', state.ledger.cur.open===state.money&&!state.ledger.months.length);
state.money=200; startLedger(); toMonth(1);
{ const r=state.ledger.months[0], v=ledgerVariance(r);
  check('a quiet month ends as forecast', r.close<r.open&&near(v.diff,0,0.02));
  check('…and balances', near(balance(r),0,0.01)); }

// every one-off route books what it takes
const books=(name,kind,act)=>{ const cash=state.money, n=state.ledger.entries.length, gap=live(); act(); const e=state.ledger.entries.slice(n).find(x=>x.k===kind); check(`${name} is booked as ${kind}`, !!e&&(state.ledger.months.length>1||near(live(),gap,0.02))&&state.money!==cash); return e; };
state.money=5000; startLedger();
{ const e=books('a rocket order','build',()=>queueBuild(true,'c31')); const o=buildQueueList()[0]; check('…with its order, date and balance', e.ref===o.id&&e.a===-cash4(o.cost)&&e.d===absDay()&&near(e.bal,state.money)); }
{ const r=RESEARCH.find(x=>reqsMet(x)&&!sciGateCost(x)&&!state.research[x.id]); books('research','research',()=>buyResearch(r.id)); check('…naming the project', last().t===r.name&&last().ref===r.id); }
state.research.orbital_depot=true; state.depot=5; books('propellant bought','supply',()=>buyFuel(1)); books('propellant sold','sale',()=>sellFuel(1));
state.staff.length||hirePersonnel(availablePool()[0].id); books('a raise','people',()=>giveRaise(state.staff[0].id));
books('a static fire','tests',()=>staticFire());
{ state.rep=2000; for(const r of RESEARCH) state.research[r.id]=true; for(const m of MISSIONS) state.completed[m.id]=true; const id=(PASSIVE_CONTRACT_DEFS.find(d=>passiveStatus(d.id)==='available')||{}).id; if(id) books('a signed contract','deal',()=>signPassiveContract(id)); else check('a contract is available',false); }

// a whole flight: bill, then payment, both naming the rocket
fresh(); state.money=60; startLedger(); queueBuild(true,'fly'); for(let i=0;i<150&&!hangarList().length;i++) advanceDays(1);
{ const h=hangarList()[0], page=financePageHTML();
  check('a finished rocket is due now and its payment is kept apart', /Due now, rocket finished/.test(page)&&/If work succeeds/.test(page)&&/Not counted in any figure above/.test(page));
  const c=contingentReceipts(), f=cashForecast(); state.mandate={accepted:true,bonus:500,deadlineAbs:absMonth()+3}; check('a possible bonus never moves the forecast', JSON.stringify(cashForecast())===JSON.stringify(f)&&contingentReceipts().length===c.length+1&&/Mandate met by/.test(financePageHTML())); state.mandate=null;
  _devForceOutcome='success'; launchFromHangar(h.id,h.hullId,'c31-fly');
  const mine=state.ledger.entries.filter(e=>e.ref===h.hullId); check('the flight bill and the payment name the rocket', mine.some(e=>e.k==='flight'&&e.a<0)&&mine.some(e=>e.k==='payout'&&e.a>0)); 
  check('a payment is explained by its date and job', /: First Flight/.test(paymentReason('payout',{m:absMonth()})||paymentReason('payout',{m:mine[mine.length-1].m})));
  check('the books still balance after a flight', near(live(),0,0.05)); toMonth(1);
  const r=state.ledger.months[state.ledger.months.length-1], v=ledgerVariance(r); check('the lines of the difference add up to it', near(v.rows.reduce((a,x)=>a+x.diff,0),v.diff)&&near(v.actual,r.close-r.open,0.01)); }

// reasons
fresh(); state.money=300; startLedger(); hirePersonnel(availablePool()[0].id); toMonth(1);
{ const row=ledgerVariance(state.ledger.months[0]).rows.find(x=>x.k==='payroll'); check('hiring explains payroll', !!row&&/0 → 1 person/.test(row.why)); }
queueBuild(true,'late'); for(let i=0;i<150&&!hangarList().length;i++) advanceDays(1); toMonth(2);
{ const row=ledgerVariance(state.ledger.months[state.ledger.months.length-1]).rows.find(x=>x.k==='flight'); check('a rocket still in the hangar explains an unspent bill', !!row&&row.diff>0&&/not flown yet/.test(row.why)); }
state.money+=7; toMonth(1);
{ const r=state.ledger.months[state.ledger.months.length-1]; check('cash nobody booked is shown, not lost', near(r.flows.other,7,0.05)&&/Not itemized/.test(financePageHTML())); }

// debt
fresh(); state.money=100; state.loanInterest=2; state.loanBalance=12; startLedger();
{ const f=cashForecast(), page=financePageHTML(); check('a loan shows balance, service and payoff', /Still to repay/.test(page)&&/Paid off/.test(page)&&debtView().months===6);
  const perpetual=(()=>{ const b=state.loanBalance; state.loanBalance=0; const x=cashForecast(); state.loanBalance=b; return x; })(); check('the forecast stops charging a repaid loan', f.points[f.points.length-1].cash>perpetual.points[perpetual.points.length-1].cash+5);
  toMonth(1); const r=state.ledger.months[0]; check('repayments are their own line', near(r.flows.debt,-2*31/DAYS_PER_MONTH,0.01)); }

// reload, length, old saves
{ const before=JSON.stringify(state.ledger); applyLoadedSave(JSON.parse(JSON.stringify({v:SAVE_VERSION,state}))); check('the ledger survives a reload unchanged', JSON.stringify(state.ledger)===before);
  const old=JSON.parse(JSON.stringify({v:80,state})); delete old.state.ledger; applyLoadedSave(old); check('an older save starts its books today', !!state.ledger.cur&&state.ledger.cur.open===state.money); }
fresh(); state.money=3000; startLedger(); toMonth(40);
{ const L=state.ledger; check('two years are kept in full, older ones by year', L.months.length===LEDGER_MONTHS&&L.years.length>=1&&near(L.years[0].open,3000)&&near(L.years[L.years.length-1].close,L.months[0].open));
  check('no gap between months, and all balance', L.months.every((r,i)=>near(balance(r),0,0.01)&&(!i||r.open===L.months[i-1].close)));
  check('yearly totals balance too', L.years.every(y=>near(y.open+Object.values(y.groups).reduce((a,n)=>a+n,0),y.close,0.2)));
  const rng=state.randomState, all=JSON.stringify(L); stepFinanceMonth(-3); financePageHTML(); check('looking back works and changes nothing', financeMonth===L.months[LEDGER_MONTHS-4].m&&state.randomState===rng&&JSON.stringify(L)===all); stepFinanceMonth(9); check('forward stops at the latest month', financeMonth===null); }
{ const page=financePageHTML(); check('nothing leaks into the page', !/undefined|NaN|\[object|\$-/.test(page)); }

{ closeLedgerMonth(); const m=state.ledger.cur.m; while(absMonth()===m) advanceDays(1); state.ledger.cur=Object.assign(newLedgerMonth(state.money),{m}); state.money-=1; bookCash(-1,'supply','month-end bill'); check('a month-end bill is dated inside its month', last().m===m&&last().d===absDay()-1); }

// administration takes cash through the books
fresh(); state.money=-3; bookCash(-3-state.ledger.cur.open,'event','test'); { const before=state.money; state.money=0; bookCash(-before,'finance','Debts written off in reorganization'); check('a write-off is a financing line', last().k==='finance'&&last().a===3&&near(live(),0)); }
console.log(`${pass}/${pass+fail} checks passed`); process.exitCode=fail?1:0;
