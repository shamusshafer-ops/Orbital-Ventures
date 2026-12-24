/* ---------- OV-C6.1: the company record ----------
   state.annals is the permanent history. Each entry is written once, when something is settled, and is never edited: its
   words, its day and the names in `about` are copied in, so a retired rocket, a person who left or a new design cannot
   change it. `about` is [kind, id, name, part played]. The ids join entries to each other and to the live pages. A page
   that shows an entry may read more, but the entry must make sense alone. Recording never changes cash, dates or odds. */

/* --- naming what an entry is about; null when there is nothing to name --- */
const aboutRocket=(id,part)=>hullById(id)?['rocket',id,rocketName(id),part||'']:null;
const aboutProduct=(id,part)=>{ const f=id&&familyById(id); return f?['product',id,f.name,part||'']:null; };
const aboutPerson=(id,part)=>{ const p=id&&personById(id); return p?['person',id,p.name,part||'']:null; };
const aboutRival=(r,part)=>r?['rival',r.id,r.name,part||'']:null;
const aboutSite=(id,part)=>{ const d=id&&facilityById(id); return d?['site',id,d.name,part||'']:null; };
const aboutJob=m=>m&&!m.proc?['job',m.id,m.name,'']:null;
const aboutFlight=(f,part)=>f?['flight',f.id,`${f.name}, ${dayToDate(f.up)}`,part||'']:null;
/* An agreement (frameOf) is with the customer who signed the ordinary contract. */
function aboutContract(id,part){ const d=passiveDef(id); return d?['customer',d.frameOf||d.id,d.client||passiveContractDisplay(d).name,part||'']:null; }
function aboutCustomer(m){
  if(m&&m.service) return aboutContract(m.service.contractId); const n=m&&m.customer&&archetypeClient(m.customer); return n?['customer','site:'+m.customer,n,'']:null;
}

/* --- writing --- */
const plainWords=s=>String(s).replace(/&amp;/g,'&'), sentence=s=>s?s[0].toUpperCase()+s.slice(1):''; /* some names in the data are already written for HTML */
function recordEvent(type,kind,msg,about,more){ appendAnnal(kind,plainWords(msg),{type,about:(about||[]).filter(Boolean).map(a=>a.map(plainWords)),...more}); }
/* When the archive is full, routine news goes first. Losses, firsts and anything that went wrong stay longest. */
function dropAnnal(list){ const i=list.findIndex(e=>e.kind!=='bad'&&!e.first&&(!e.type||e.type==='research'||e.type==='flight')); list.splice(Math.max(0,i),1); }
const FLIGHT_LOST=/^(abort|strand|loss|rescued)$/;
/* The attempt this flight follows: the last finished flight of the same job or for the same contract, or of the same type of
   rocket, if that one fell short. Every delivery under a contract has the contract's name and its own id. */
function flightBefore(f){
  const past=flightLog().filter(x=>x!==f&&x.kind&&x.down<=f.up), last=t=>past.filter(t).pop(), job=last(x=>x.name===f.name), type=f.fam&&last(x=>x.fam===f.fam);
  return job&&job.kind!=='success'?[job,'the attempt before']:type&&type.kind!=='success'?[type,'this type’s flight before']:null;
}
function recordFlightStory(f,ctx,m,outcome,note){
  const won=f.kind==='success', first=won&&!ctx.routine&&!m.proc, dead=!!ctx.crewId&&memorialRoll().some(x=>x.id===ctx.crewId), before=flightBefore(f), team=ctx.team||{}, seats=team.console||{};
  const what=f.sub?` (${(SUBSYS_LABEL[f.sub]||f.sub).toLowerCase()})`:'', crew=!!m.crew, home=crew?'; crew safe':'';
  const text=won?`success${ctx.maiden?' (maiden flight)':''}${crew?(m.stationVisit?', crew transfer complete':', crew home safe'):''}${note||''}`:dead?`lost with its crew${what}`:f.kind==='partial'?`partial success${what}${home}`:f.kind==='scrub'?`called off in flight${what}${home}`:f.kind==='rescued'?`failure${what}; crew rescued`:`failure${what}${home}; vehicle lost`;
  const rival=first?RIVALS.map(r=>({r,g:(r.firsts||[]).find(g=>g.missionId===m.id&&(state.rivalFired||{})[r.id+'|'+g.name])})).filter(x=>x.g).sort((a,b)=>rivalClaimAbs(a.r,a.g)-rivalClaimAbs(b.r,b.g))[0]:null;
  const people=[aboutPerson(ctx.crewId,'led the crew'),aboutPerson(team.director,'flight director'),...CONSOLE_SEATS.map(s=>aboutPerson(seats[s.key],'on console'))].filter((p,i,a)=>p&&a.findIndex(x=>x&&x[1]===p[1])===i);
  const more=[!won&&outcome.story?sentence(String(outcome.story)):'',f.event?`On the way: ${f.event}.`:'',rival?`${rival.r.name} did it first, in ${rivalClaimYear(rival.r,rival.g)}.`:'',before&&won?`${sentence(before[1])} fell short.`:''].filter(Boolean).join(' ');
  recordEvent('flight',won?'ok':f.kind==='partial'||f.kind==='scrub'&&!dead?'note':'bad',`${f.name} — ${text}.`,[aboutRocket(f.hull),aboutProduct(f.fam),aboutJob(m),aboutCustomer(m),m.stationVisit?aboutSite(m.stationVisit.facilityId):m.deliverModule?aboutSite(m.deliverModule.facId):null,...people,rival?aboutRival(rival.r,'did it first'):null,before?aboutFlight(before[0],before[1]):null],
    {key:f.id,day:f.down,first,note:more});
}
/* `why` completes "Name …". Years are given only when the record holds the day they joined. */
function recordLeaving(id,kind,why,about){
  const p=personById(id); if(!p) return; const came=(state.annals||[]).filter(e=>e.type==='person'&&e.joined&&e.about.some(a=>a[1]===id)).pop(), y=came?Math.floor((absDay()-came.day)/365.25):0;
  recordEvent('person',kind,`${p.name} ${why}.`,[aboutPerson(id),about],{note:y>0?`${y} year${y===1?'':'s'} with the company.`:''});
}
function recordInvestigation(inv,kind,text){
  comebackLesson(inv); const f=flightRecord(inv.flight); recordEvent('incident',kind,`Investigation of ${inv.mName}: ${text}.`,[aboutFlight(f,'what was investigated'),f&&aboutRocket(f.hull),f&&aboutProduct(f.fam),aboutJob(missionById(inv.missionId))]);
}

/* --- reading --- */
const RECORD_FILTERS=[['all','Everything'],['flight','Flights'],['trouble','Went wrong'],['rocket','Rockets'],['person','People'],['customer','Customers'],['rival','Rivals'],['site','Sites'],['research','Research']];
const RECORD_PAGE=40;
let _record={kind:'all',find:'',about:null,shown:RECORD_PAGE};
function resetRecordPage(){ _record={kind:'all',find:'',about:null,shown:RECORD_PAGE}; }
function recordIs(e,kind){ return kind==='all'||(kind==='trouble'?e.kind==='bad'&&e.type!=='rival'||e.type==='incident':e.type===kind); }
function recordAbout(e,a){ return !a||(a[0]==='flight'&&e.key===a[1])||(e.about||[]).some(x=>x[0]===a[0]&&x[1]===a[1]); }
const recordText=e=>[e.when,e.msg,e.note,...(e.about||[]).map(a=>a[2])].join(' ').toLowerCase();
/* Every word has to be there, in any order. */
function recordFind(q){
  const words=String(q.find||'').toLowerCase().split(/\s+/).filter(Boolean); return (state.annals||[]).filter(e=>recordAbout(e,q.about)&&(!words.length||(t=>words.every(w=>t.includes(w)))(recordText(e))));
}
/* The name as it was last written down. */
function recordName(a){ for(let i=(state.annals||[]).length-1;i>=0;i--) for(const x of state.annals[i].about||[]) if(x[0]===a[0]&&x[1]===a[1]) return x[2]; return a[2]||''; }
function recordShow(change){ Object.assign(_record,{shown:RECORD_PAGE},change); setHTML($('historyPage'),historyPageHTML()); }
function recordFocus(kind,id){ recordShow({about:[kind,id],find:'',kind:'all'}); const el=$('recordCard'); if(el&&el.scrollIntoView) el.scrollIntoView({block:'start'}); }
/* From any other page: everything the record holds about one thing. */
function openRecordOf(kind,id){ historyTab='record'; _record={kind:'all',find:'',about:[kind,id],shown:RECORD_PAGE}; return setTab('history'); }
function recordCount(kind,id){ return (state.annals||[]).filter(e=>recordAbout(e,[kind,id])).length; }
function recordLinkHTML(kind,id){ const n=recordCount(kind,id); return n?pageLink(`In the company record (${n})`,`openRecordOf('${esc(kind)}','${esc(id)}')`):''; }
/* The page that shows this thing as it is today, if there still is one. */
function recordLivePage([kind,id]){
  if(kind==='rocket') return hullById(id)?['Open its page',`openFleet('rocket','${esc(id)}')`]:null; if(kind==='product') return familyById(id)?['Open its page',`openFleet('product','${esc(id)}')`]:null;
  if(kind==='person') return isHired(id)?['See Personnel',"setTab('personnel')"]:null; if(kind==='customer') return ['See Commercial',"setTab('commercial')"];
  if(kind==='rival') return ['See Rivals',"setTab('rivals')"]; if(kind==='site') return facilityBuilt(id)?['See Sites',"setTab('sites')"]:null; return null;
}
const RECORD_NOUN={rocket:'Rocket',product:'Type of rocket',person:'Person',customer:'Customer',rival:'Rival',site:'Site',job:'Mission',flight:'Flight'};
function recordAboutHTML(list){
  const a=_record.about, name=recordName(a)||(list.find(e=>e.key===a[1])||{msg:'this'}).msg, live=recordLivePage(a), fl=list.filter(e=>e.type==='flight'), dated=list.filter(e=>e.y), y=dated.map(e=>e.y), lost=a[0]==='person'&&memorialRoll().some(m=>m.id===a[1]);
  const facts=[y.length?y[0]===y[y.length-1]?String(y[0]):`${y[0]} to ${y[y.length-1]}`:'',fl.length?`${plural(fl.length,'flight')}, ${fl.filter(e=>e.kind==='ok').length} worked`:'',lost?'Lost in flight':a[0]==='person'&&!isHired(a[1])?'No longer with the company':''].filter(Boolean).join(' · ');
  return `<div class="record-about"><div><span class="muted">${RECORD_NOUN[a[0]]||''}</span><b>${esc(name)}</b><span class="muted">${facts}</span></div><div class="page-actions">${live?pageButton(live[0],live[1]):''}<button class="btn ghost" type="button" onclick="recordShow({about:null})">Show everything</button></div></div>`;
}
const RECORD_COLOR={ok:'--ok',bad:'--bad',rival:'--warn'};
function recordRowHTML(e,i){
  const links=(e.about||[]).filter(a=>!(_record.about&&a[0]===_record.about[0]&&a[1]===_record.about[1])).map(a=>`<button class="record-chip" type="button" onclick="recordFocus('${esc(a[0])}','${esc(a[1])}')">${esc(a[2])}${a[3]?` <span class="dim">${esc(a[3])}</span>`:''}</button>`).join('');
  const head=`<span>${esc(e.when.replace(/ \d+$/,''))}</span><i style="background:var(${RECORD_COLOR[e.kind]||'--muted'})"></i><b>${e.first?'<span class="record-first" title="Your first time">★</span> ':''}${esc(e.msg)}</b>`;
  return links||e.note?`<details class="fleet-flight record-row" data-fold="record-${i}"><summary>${head}</summary>${e.note?`<p>${esc(e.note)}</p>`:''}${links?`<div class="record-links">${links}</div>`:''}</details>`:`<div class="fleet-flight record-row record-plain">${head}</div>`;
}
function recordCardHTML(){
  const all=state.annals||[]; if(!all.length) return '<div class="card" id="recordCard"><h3>The company record</h3><p class="muted">Empty so far. Your first flight will start it.</p></div>';
  const found=recordFind(_record), list=found.filter(e=>recordIs(e,_record.kind)).reverse(), page=list.slice(0,_record.shown), at=new Map(all.map((e,i)=>[e,i])); let year=null;
  const chips=RECORD_FILTERS.map(([k,l])=>{ const n=found.filter(e=>recordIs(e,k)).length; return n||k==='all'||k===_record.kind?`<button class="bench-tab${_record.kind===k?' active':''}" type="button" aria-pressed="${_record.kind===k}" onclick="recordShow({kind:'${k}'})">${l} <span class="dim">${n}</span></button>`:''; }).join('');
  const rows=page.map(e=>{ const head=e.y!==year?`<h4 class="record-year">${e.y||'Undated'}</h4>`:''; year=e.y; return head+recordRowHTML(e,at.get(e)); }).join('');
  return `<div class="card" id="recordCard"><h3>The company record</h3>${_record.about?recordAboutHTML(found):''}
    <input id="recordSearch" class="record-search" type="search" autocomplete="off" aria-label="Search the company record" placeholder="Search for a name, a rocket, a year…" value="${esc(_record.find)}" oninput="recordShow({find:this.value})">
    <div class="bench-tabs record-kinds">${chips}</div>
    ${rows||'<p class="muted">Nothing in the record matches.</p>'}${list.length>page.length?`<div class="page-actions">${pageButton(`Show more (${list.length-page.length})`,`recordShow({shown:${_record.shown+RECORD_PAGE*2}})`)}</div>`:''}</div>`;
}
