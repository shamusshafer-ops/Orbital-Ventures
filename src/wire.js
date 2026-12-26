/* ---------- OV-C6.4: front pages, the year in review and career records ----------
   A front page is written once, from a flight that has been settled, and keeps its words. Everything else here is read from
   the company record (state.annals), the flight log and the customers' promises, so nothing in it can be invented and any line
   can be opened. Reading never draws random numbers or changes cash, dates or odds. */

/* --- the front page of a first --- */
/* Completes "OV-1 …". A mission without a phrase is named instead. */
const FIRST_WORDS={first_flight:'makes the company’s first flight',reach_space:'reaches space',first_sat:'reaches orbit',first_astro:'carries the company’s first astronaut',crew_orbit:'takes a crew to orbit',endurance:'brings its crew home after four months',luna_flyby:'flies a crew past the Moon',luna_orbit:'takes a crew around the Moon',luna_landing:'lands a crew on the Moon',mars_flyby:'flies a crew past Mars',mars_orbit:'takes a crew to Mars orbit and back',mars_landing:'lands a crew on Mars',jupiter_flyby:'flies a crew past Jupiter',jupiter_orbit:'takes a crew to Jupiter',saturn_orbit:'takes a crew to Saturn',titan_landing:'lands a crew on Titan',sample_return:'brings back pieces of the Moon'};
const ORDINALS=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth'];
const nth=n=>ORDINALS[n]||`${n}${n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th'}`;
const headcount=n=>n===1?'1 person':`${n} people`;
const nameList=l=>l.length<2?l.join(''):`${l.slice(0,-1).join(', ')} and ${l[l.length-1]}`;
const plainHTML=s=>plainWords(String(s||'').replace(/<[^>]+>/g,''));
const flightEntry=id=>(state.annals||[]).find(e=>e.type==='flight'&&e.key===id)||null;
/* Null when flights were made before the log began, because an earlier attempt could be missing. */
function attemptNumber(f){ return flightLog().length<(state.flights||0)?null:flightLog().filter(x=>x.missionId===f.missionId&&x.kind&&x.down<=f.down).length; }
function firstPage(m,icon,dek,headline){
  const f=flightLog().filter(x=>x.missionId===m.id&&x.kind==='success').pop(), race=plainHTML(rivalRaceLine(m.id)); if(!f) return {kind:'milestone',icon,headline:headline||m.name,dek:dek||race,more:null};
  const e=flightEntry(f.id), fam=f.fam&&familyById(f.fam), who=fam?fam.name:rocketName(f.hull)||state.company, n=attemptNumber(f), people=(e&&e.about||[]).filter(a=>a[0]==='person'), d=state.lastDebrief, open=d&&d.flight===f.id?(d.opened||[]).map(id=>(missionById(id)||{}).name).filter(Boolean):[];
  const facts=[['Rocket',rocketName(f.hull)+(fam?`, ${fam.name}`:'')],['Attempt',n?sentence(nth(n)):''],...[['led the crew','Crew led by'],['flight director','Flight director'],['on console','On console']].map(([p,l])=>[l,nameList(people.filter(a=>a[3]===p).map(a=>a[2]))]),['The race',race],['Now within reach',nameList(open.slice(0,3))+(open.length>3?`, and ${open.length-3} more`:'')]].filter(x=>x[1]);
  return {kind:'milestone',icon,headline:headline||`${who} ${FIRST_WORDS[m.id]||`completes ${m.name}`}${n>1?` on the ${nth(n)} attempt`:''}`,dek:[dek,f.back?comebackVerdict(f):''].filter(Boolean).join(' '),more:{key:f.id,day:f.down,facts}};
}
function fileFirstPage(m,icon,dek,headline){ const p=firstPage(m,icon,dek,headline); pushFrontPage(p.kind,p.icon,p.headline,p.dek,p.more); return frontPages()[0]; }
/* Filed while a loss is still being settled, so it uses what the flight carried. */
function crewLossPage(ctx,m,outcome){
  const p=ctx.crewId&&personById(ctx.crewId); pushFrontPage('disaster','⚠',`${m.name}: crew lost`,outcome.story,{key:ctx.transactionId,facts:[['Rocket',rocketName(ctx.hullId)],['Lost',p?p.name+(m.crew>1?` and ${m.crew-1} more`:''):headcount(m.crew||1)],['What failed',outcome.subsystem?SUBSYS_LABEL[outcome.subsystem]:'']].filter(x=>x[1])});
}
/* The oldest news about rivals makes room first; the company's own front pages last longest. */
function dropFrontPage(list){ let i=list.length-1; while(i>0&&(list[i].kind==='milestone'||list[i].kind==='disaster')) i--; list.splice(i>0?i:list.length-1,1); }
function pageFactsHTML(e){ return e.facts&&e.facts.length?`<dl class="fp-facts">${e.facts.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:''; }
/* Real events of the past year, the ones that mattered first. */
function alsoInNews(e){
  const now=absDay(), rank=x=>x.kind==='bad'?0:x.first||x.type==='rival'?1:2;
  return (state.annals||[]).filter(x=>x.day>now-365&&!(e.key&&x.key===e.key)&&x.type&&x.type!=='research'&&x.type!=='review'&&!(x.type==='flight'&&x.kind==='ok'&&!x.first)).sort((a,b)=>rank(a)-rank(b)||b.day-a.day).slice(0,2);
}
function alsoInNewsHTML(e){ const l=alsoInNews(e); return l.length?`<div class="fp-fold">${l.map(x=>`<div class="fp-brief"><div class="fp-brief-h">${esc(x.msg)}</div><div class="fp-brief-b">${esc([x.when,x.note].filter(Boolean).join('. '))}</div></div>`).join('')}</div>`:''; }
/* What the page rests on: the flight, or the rival it names. */
function pageEvidence(e){ const a=e.key?['flight',e.key]:e.about||null; return a&&recordCount(a[0],a[1])?a:null; }
function pageEvidenceHTML(e){ const a=pageEvidence(e); return a?`<button class="btn ghost" type="button" onclick="traceRecord('${esc(a[0])}','${esc(a[1])}')">See what it is based on</button>`:''; }

/* --- looking something up while the review waits --- */
let _reviewAside=null;
function reviewSetAside(){ return !!_reviewAside&&_reviewAside.of===state&&_reviewAside.day===absDay()&&!!(state.review&&state.review.pending); }
/* The review is put down, not answered: the clock will not move until it is. */
function traceRecord(kind,id){ if(state.review&&state.review.pending) _reviewAside={of:state,day:absDay()}; if(hideModal()===false) return false; return kind==='year'?openRecordYear(+id):openRecordOf(kind,id); }
function openRecordYear(y){ historyTab='record'; _record={kind:'all',find:String(y),about:null,shown:RECORD_PAGE}; return setTab('history'); }
function reviewHoldsClock(){ if(!reviewSetAside()) return false; showAnnualReview(); return true; }
function reviewWaitingHTML(){ return reviewSetAside()?`<div class="card page-lead"><b>The annual review is waiting</b><p class="muted">Time stands still until you choose this year’s objectives.</p>${pageButton('Back to the review','showAnnualReview()',true)}</div>`:''; }

/* --- one year, from the record --- */
const yearOf=day=>absDayToParts(day).y;
function yearView(y){
  const ev=(state.annals||[]).filter(e=>e.y===y), fl=flightLog().filter(f=>f.kind&&yearOf(f.down)===y), ids=new Map(ev.filter(e=>e.type==='flight').map(e=>[e.key,e])), rv=state.review;
  const promises=Object.keys(state.clients||{}).flatMap(id=>state.clients[id].terms.flatMap(t=>t.promises.filter(p=>yearOf(p.due)===y&&p.status!=='released').map(p=>({id,client:clientName(id),p,how:p.status==='open'&&absDay()>p.due?'owed':p.status}))));
  const saved=ev.find(e=>e.type==='review'), goals=rv&&rv.year-1===y&&rv.graded&&rv.graded.length?rv.graded.map(g=>({met:g.met,away:g.away,text:objectiveLabel(g)})):saved&&saved.note?saved.note.split('; ').map(s=>({met:s.startsWith('Met: '),away:s.startsWith('Not counted: '),text:s.replace(/^(Met|Missed|Not counted): /,'')})):[];
  const won=fl.filter(f=>f.kind==='success').length, lost=fl.filter(f=>FLIGHT_LOST.test(f.kind)), firsts=ev.filter(e=>e.first), scoops=ev.filter(e=>e.type==='rival'&&e.note==='You had not done it yet.'), left=ev.filter(e=>e.type==='person'&&!e.joined&&e.kind==='bad');
  const v={y,ev,fl,ids,won,lost,firsts,scoops,left,promises,goals,people:yearPeople(ev),records:recordsSet(y)};
  v.broken=promises.filter(x=>x.how!=='on-time'&&x.how!=='open').length+goals.filter(g=>!g.met&&!g.away).length;
  v.quiet=!firsts.length&&!scoops.length&&!left.length&&!v.broken&&won===fl.length&&!ev.some(e=>e.type==='incident'&&e.kind==='bad')&&!v.records.length; return v;
}
/* The events worth a line, worst and best first. A failure that was not a loss is counted, not listed. */
function yearEvents(v){
  const dead=v.lost.map(f=>v.ids.get(f.id)).filter(Boolean), first=v.firsts.slice().sort((a,b)=>jobRep(b)-jobRep(a)); return [...dead.filter(isCrewLoss),...first,...dead.filter(e=>!isCrewLoss(e)),...v.scoops,...v.left].slice(0,4);
}
const jobRep=e=>{ const a=(e.about||[]).find(x=>x[0]==='job'), m=a&&missionById(a[1]); return m&&m.rep||0; };
const isCrewLoss=e=>e.type==='flight'&&e.kind==='bad'&&(e.about||[]).some(a=>a[0]==='person'&&a[3]==='led the crew'&&memorialRoll().some(m=>m.id===a[1]));
/* Who mattered, with the reason. Only parts the record names: nobody is credited for a flight they did not work. */
function yearPeople(ev,most=3){
  const all=new Map(), at=a=>all.get(a[1])||all.set(a[1],{id:a[1],name:a[2],led:[],firsts:[],flights:0,lost:null}).get(a[1]), total=ev.filter(e=>e.type==='flight').length;
  for(const e of ev.filter(e=>e.type==='flight')) for(const a of (e.about||[]).filter(a=>a[0]==='person')){ const p=at(a), job=e.msg.split(' — ')[0]; p.flights++; if(a[3]==='led the crew'){ p.led.push(job); if(isCrewLoss(e)) p.lost=job; } if(e.first) p.firsts.push([job,a[3]]); }
  const say=p=>{ if(p.lost) return `was lost on ${p.lost}.`; const lead=p.firsts.find(x=>x[1]==='led the crew'), f=lead||p.firsts[0];
    if(lead) return `led the crew of ${lead[0]}, a first for the company.`; if(p.led.length) return `led ${p.led.length===1?`the crew of ${p.led[0]}`:`${p.led.length} crews`}.`;
    if(f) return `was ${f[1]==='on console'?'on console':f[1]} for ${f[0]}, a first${p.flights>1?`, and worked ${p.flights} of ${total} flights`:''}.`; return `worked ${p.flights===total?total===1?'the only flight':`all ${total} flights`:`${p.flights} of ${total} flights`}.`; };
  const rank=p=>(p.lost?1e4:0)+(p.firsts.some(x=>x[1]==='led the crew')?1e3:0)+p.led.length*100+p.firsts.length*10+p.flights;
  /* working the flights as usual is not a reason to be named */
  return [...all.values()].filter(p=>p.lost||p.led.length||p.firsts.length).sort((a,b)=>rank(b)-rank(a)).slice(0,most).map(p=>({id:p.id,name:p.name,why:say(p),lost:!!p.lost}));
}

/* --- career records --- */
/* Each is worked out from the flight log up to a day, so what a record used to be can always be read back. */
function careerRecords(until){
  const fl=flightLog().filter(f=>f.kind&&f.down<=until).sort((a,b)=>a.down-b.down), won=fl.filter(f=>f.kind==='success'), out=[], best=(l,n)=>l.reduce((a,b)=>!a||n(b)>n(a)?b:a,null), add=(k,label,n,text,f,when)=>{ if(n>0) out.push({k,label,n,text,f:f?f.id:null,when}); };
  const by={}; for(const f of won) by[yearOf(f.down)]=(by[yearOf(f.down)]||0)+1; const top=best(Object.keys(by),y=>by[y]); if(top) add('year','Most flights that worked in a year',by[top],String(by[top]),null,top);
  let run=0, long=0, end=null, from=null, start=null; for(const f of fl){ run=f.kind==='success'?run+1:0; if(run===1) start=f.id; if(run>long){ long=run; end=f; from=start; } } if(long>1){ add('run','Longest run of flights that worked',long,String(long),end,String(yearOf(end.down))); out[out.length-1].from=from; }
  const pay=best(won,f=>f.paid||0); if(pay) add('paid','Highest payment for one flight',pay.paid||0,fM(pay.paid||0),pay,`${pay.name}, ${yearOf(pay.down)}`);
  const uses={}; let hard=null; for(const f of won) if(f.hull){ uses[f.hull]=(uses[f.hull]||0)+1; if(uses[f.hull]>1&&(!hard||uses[f.hull]>uses[hard.hull]||f.hull===hard.hull)) hard={hull:f.hull,f}; } if(hard) add('hull','Most flights by one rocket',uses[hard.hull],`${uses[hard.hull]}`,hard.f,rocketName(hard.hull));
  const crew=best(won.filter(f=>f.crew),f=>f.crew); if(crew) add('crew','Largest crew flown',crew.crew,headcount(crew.crew),crew,`${crew.name}, ${yearOf(crew.down)}`);
  return out;
}
/* A record counts as set only if there was an older one to beat. */
function recordsSet(y){ const end=absDayOf(y+1,0,0)-1, old=careerRecords(absDayOf(y,0,0)-1); return careerRecords(end).map(r=>({...r,was:old.find(o=>o.k===r.k)})).filter(r=>r.was&&r.n>r.was.n&&!(r.from&&r.from===r.was.from)); } /* a run that only got longer is the same record */
function careerRecordsHTML(){
  const l=careerRecords(absDay()); if(!l.length) return ''; const fl=flightLog().filter(f=>f.kind), missing=(state.flights||0)-flightLog().length;
  return `<div class="card"><h3>Career records</h3>${l.map(r=>`<div class="fin-row"><span>${r.label}<br><span class="dim">${esc(r.when||'')}</span></span><b>${r.f&&recordCount('flight',r.f)?pageLink(r.text,`recordFocus('flight','${esc(r.f)}')`):esc(r.text)}</b></div>`).join('')}<p class="muted cmp-note">${plural(fl.length,'flight')}, ${fl.filter(f=>f.kind==='success').length} worked.${missing>0?` ${missing} earlier ones were not logged.`:''}</p></div>`;
}

/* --- the year, on the page --- */
const DELIVERY_WORDS={'on-time':['on time','ok'],late:['late','warn'],missed:['never made','bad'],owed:['still owed','bad'],open:['still open','muted']};
function traceLink(kind,id,label){ return recordCount(kind,id)?`<button class="link-btn" type="button" onclick="traceRecord('${esc(kind)}','${esc(id)}')">${esc(label)}</button>`:esc(label); }
function yearEventHTML(e){
  const a=e.type==='flight'?['flight',e.key]:(e.about||[])[0], mark=e.kind==='bad'?['✕','bad']:e.type==='rival'?['◆','warn']:['★','ok'], day=e.when.replace(/ \d+$/,'');
  return `<div class="yr-row"><i style="color:var(--${mark[1]})">${mark[0]}</i><span>${a?traceLink(a[0],a[1],e.msg):esc(e.msg)}${e.note?`<br><span class="dim">${esc(e.note)}</span>`:''}</span><span class="dim">${esc(day)}</span></div>`;
}
function yearPromisesHTML(v,rewards){
  const by=new Map(); for(const x of v.promises){ const c=by.get(x.id)||by.set(x.id,{client:x.client,n:{}}).get(x.id); c.n[x.how]=(c.n[x.how]||0)+1; }
  const goals=v.goals.map((g,i)=>`<div class="yr-row"><i style="color:var(--${g.met?'ok':g.away?'muted':'bad'})">${g.met?'✓':g.away?'–':'✕'}</i><span>${esc(g.text)}</span><span class="dim">${rewards&&rewards[i]||(g.met?'met':g.away?'not counted':'missed')}</span></div>`).join('');
  const rows=[...by].map(([id,c])=>{ const bad=Object.keys(c.n).some(k=>k!=='on-time'&&k!=='open'); return `<div class="yr-row"><i style="color:var(--${bad?'bad':'ok'})">${bad?'✕':'✓'}</i><span>Deliveries for ${traceLink('customer',id,c.client)}</span><span>${Object.keys(DELIVERY_WORDS).filter(k=>c.n[k]).map(k=>`<span style="color:var(--${DELIVERY_WORDS[k][1]})">${c.n[k]} ${DELIVERY_WORDS[k][0]}</span>`).join(', ')}</span></div>`; }).join('');
  return goals||rows?`<h3>What you promised</h3>${goals}${rows}`:'';
}
/* What moved the money most, from the ledger. Null when that year's months are no longer itemized. */
function yearMoney(y){
  const L=state.ledger, ms=L?L.months.filter(m=>1942+Math.floor(m.m/12)===y):[]; if(!ms.length||(y>1942&&ms[0].m%12)) return null; const sum={}; for(const m of ms) for(const k in m.flows) sum[k]=(sum[k]||0)+m.flows[k];
  const l=Object.entries(sum).filter(([k])=>k!=='round').sort((a,b)=>b[1]-a[1]), name=([k,n])=>`${(CASH_KINDS[k]||CASH_KINDS.other)[1].toLowerCase()} (${fM(Math.abs(n))})`, up=l.filter(x=>x[1]>0), down=l.filter(x=>x[1]<0).reverse();
  return {net:round2(ms[ms.length-1].close-ms[0].open),up:up.slice(0,2).map(name),down:down.slice(0,2).map(name)};
}
function yearMoneyText(y){ const c=yearMoney(y); return c?`Cash ${c.net<0?'fell':'rose'} ${fM(Math.abs(c.net))}.${c.up.length?` Most came from ${nameList(c.up)}.`:''}${c.down.length?` Most went on ${nameList(c.down)}.`:''}`:''; }
function yearSummaryText(v){ const n=v.fl.length, l=v.lost.length, s=n-v.won-l; return n?`${plural(n,'flight')}: ${v.won===n?n===1?'it worked':'all worked':[`${v.won} worked`,s?`${s} fell short`:'',l?`${l} failed`:''].filter(Boolean).join(', ')}.`:'No flights.'; }
function yearHTML(v,rewards){
  const money=yearMoneyText(v.y); if(v.quiet) return `<p class="yr-lead"><b>A quiet year.</b> ${yearSummaryText(v)}${v.promises.some(x=>x.how==='on-time')?' Every delivery was on time.':''}${money?` ${money}`:''}</p>${v.goals.length?yearPromisesHTML({...v,promises:[]},rewards):''}`;
  const ev=yearEvents(v); return `<p class="yr-lead">${yearSummaryText(v)}${money?` ${money}`:''}</p>${ev.map(yearEventHTML).join('')}${yearPromisesHTML(v,rewards)}
    ${v.people.length?`<h3>Who mattered</h3>${v.people.map(p=>`<div class="yr-row"><i>${p.lost?'🕊':'•'}</i><span><b>${traceLink('person',p.id,p.name)}</b> ${esc(p.why)}</span></div>`).join('')}`:''}
    ${v.records.length?`<h3>Records broken</h3>${v.records.map(r=>`<div class="yr-row"><i style="color:var(--ok)">▲</i><span>${r.label}: <b>${esc(r.text)}</b></span><span class="dim">was ${esc(r.was.text)}</span></div>`).join('')}`:''}`;
}
let _yearShown=null;
function showYear(y){ _yearShown=y; activeModal=showYearModal; showYearModal(); return true; }
function showYearModal(){ const y=_yearShown, v=yearView(y); showModal(`<div class="yr"><h2>${y}</h2>${yearHTML(v)}<div class="page-actions"><button class="btn ghost" type="button" onclick="traceRecord('year','${y}')">Everything recorded in ${y}</button><button class="btn" type="button" data-first onclick="hideModal()">Close</button></div></div>`,true); }
/* On Company History: one line a year, newest first. */
function yearsCardHTML(){
  const ys=[...new Set([...(state.annals||[]).map(e=>e.y),...flightLog().filter(f=>f.kind).map(f=>yearOf(f.down))])].filter(y=>y&&y<state.year).sort((a,b)=>b-a); if(!ys.length) return '';
  const row=y=>{ const v=yearView(y), top=yearEvents(v)[0], kept=v.promises.filter(x=>x.how==='on-time').length; return `<button type="button" class="fin-row yr-line" onclick="showYear(${y})"><span><b>${y}</b> ${top?esc(top.msg):v.quiet?`<span class="dim">A quiet year. ${yearSummaryText(v)}</span>`:`<span class="dim">${yearSummaryText(v)}</span>`}</span><span class="dim">${v.promises.length?`${kept} of ${v.promises.length} deliveries on time`:''}</span></button>`; };
  return `<div class="card"><h3>Year by year</h3>${ys.slice(0,8).map(row).join('')}${ys.length>8?`<details class="att-more" data-fold="older-years"><summary>${ys.length-8} earlier</summary>${ys.slice(8).map(row).join('')}</details>`:''}</div>`;
}
/* The newest page about the company itself leads; the rest are listed. */
function wireCardHTML(){ const e=frontPages().find(p=>p.kind==='milestone'||p.kind==='disaster'&&p.key), i=frontPages().indexOf(e); return `<div class="card"><h3>The Orbital Wire</h3>${e?`<div class="wire-lead">${frontPageHTML(e)}<div class="page-actions">${pageEvidenceHTML(e)}<button class="btn ghost" type="button" onclick="showFrontPage(${i})">Read it full size</button></div></div><details class="att-more" data-fold="front-pages"><summary>All front pages (${frontPages().length})</summary>${frontPagesHTML()}</details>`:frontPagesHTML()}</div>`; }
/* Written as the year closes, so an old year can still say what was promised. */
function recordReview(y,graded){ if(!graded.length) return; const met=graded.filter(g=>g.met).length; recordEvent('review',met===graded.length?'ok':'note',`Objectives for ${y}: ${met} of ${graded.length} met.`,[],{day:absDay()-1,note:graded.map(g=>`${g.met?'Met':g.away?'Not counted':'Missed'}: ${objectiveLabel(g)}`).join('; ')}); }
