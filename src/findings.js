/* ---------- OV-X7f: what a standing lander brings in ----------
   A lander of your own that works sends science home every day it is awake: much in its first hours, then less and less, because one place has only so much to tell. A place where nobody has been is worth more than the next one beside it.
   findValue() is the whole of what it can learn there, findShare() how much of that it has after so many days awake. What it has sent is in s.sci, up to second s.seen; s.worth is fixed as it lands. No random numbers.
   A record is a thing done for the first time: it pays reputation once, and is written into the company's history (state.standing: id -> {abs, name, body}). No money for either. */
const FIND_WORLDS={moon:8,mars:12,mercury:13,venus:18,belt:9,io:18,europa:19,ganymede:13,callisto:12,titan:19,rhea:10,iapetus:11,titania:14,oberon:14,triton:18,pluto:20,charon:14}; // science in all, for a lander with a set worth 1
const FIND={first:.35,quick:.08,slow:45,bare:.3,near:150e3,again:.45,other:.8,least:.3,people:.4,sea:1.25}; // how much comes with the first look, days for that, days for the rest; what cameras and thermometers alone are worth; metres that count as the same place, what a second one there still finds, what another one elsewhere on that world finds, never less than; what hands on the spot add; what a sea is worth against dry land
const findShare=d=>d<=0?0:FIND.first*(1-Math.exp(-d/FIND.quick))+(1-FIND.first)*(1-Math.exp(-d/FIND.slow));
/* What its instruments are worth: as on a mission (`work`), and something for an arm or a drill. Without a dish little gets home. */
function findKit(design,seats){ const D=design||ROBOT_STOCK; let w=0, digs=false, dish=false; for(const p of D.parts){ const d=landerPart(D,p.def); if(!d) continue; w+=(d.work||0)*p.n; if(d.digs) digs=true; if(p.def==='dish') dish=true; } return (FIND.bare+w*2+(digs?.1:0)+(seats?FIND.people:0))*(dish?1:.7); }
/* How much is new there: what stands, or stood, on that world already, the missions' landers too. */
function findNew(b,at,not){
  const t=ocNow(), u=groundDir(b,at,t), near=v=>Math.acos(clampA(ocDot(u,ocUnit(v)),-1,1))*groundR(b)<FIND.near; let same=0, else_=0; const add=v=>{ if(near(v)) same++; else else_++; };
  for(const s of state.landed||[]) if(s!==not&&s.body===b) add(groundDir(b,s.at,t)); if(b==='moon') for(const s of state.moonSites||[]) add(moonSpot(s.place,t,s.spot)); if(b==='mars') for(const s of state.marsSites||[]) add(marsSpot(s.site,t)); return Math.max(FIND.least,Math.pow(FIND.other,else_))*Math.pow(FIND.again,same);
}
const findValue=(b,at,design,seats,not)=>(FIND_WORLDS[b]||0)*(lakeDeep(b,at)>LAKE_TELL?FIND.sea:1)*findKit(design,seats)*findNew(b,at,not), findMult=()=>sciYieldMult()*doctrineMult('sci');
/* What one that would last `L` (from endure or groundStay) finds by its end. */
const findEst=(b,at,design,seats,L)=>findValue(b,at,design,seats)*findMult()*findShare(L.hours===Infinity?1e4:Math.min(L.hours*3600,L.S.awake>0?L.S.awake*Math.max(1,L.hours*3600/Math.max(1,L.S.t-L.S.from)):0)/OC_DAY);
const findSay=x=>x<.05?'nothing':x<10?x.toFixed(1):fI(Math.round(x));
const landerWorks=s=>s.sec!=null&&!s.over&&!s.gone&&(landerRobot(s.design)||!!s.crew);

/* Bring one up to second t: what it found since it was last looked at. */
function findUpTo(s,t){
  if(s.sec==null||!landerWorks(s)) return 0; if(s.worth==null){ s.worth=findValue(s.body,s.at,s.design,s.crew&&s.crew.seats,s); s.sci=0; s.seen=s.sec; } t=Math.min(t,s.until==null?Infinity:s.until,s.lift||Infinity); if(t<=s.seen) return 0; const got=s.worth*findMult()*(findShare(endureAwake(s,t)/OC_DAY)-findShare(endureAwake(s,s.seen)/OC_DAY)); s.seen=t; if(!(got>0)) return 0; s.sci+=got; state.science=(state.science||0)+got; return got;
}
/* Science a month from all that work now, for the screens. */
const findRate=(s,t)=>landerWorks(s)&&!(s.until!=null&&t>=s.until)?(s.worth==null?findValue(s.body,s.at,s.design,s.crew&&s.crew.seats,s):s.worth)*findMult()*(findShare((endureAwake(s,t)+OC_DAY)/OC_DAY)-findShare(endureAwake(s,t)/OC_DAY))*((endureNow(s,t)||{}).asleep?0:1):0;

/* --- the records --- */
/* did(s, t): done by the lander s, at second t, up to which it has worked. */
const FIND_RECORDS=[
  {id:'moon_night',b:'moon',rep:15,name:'A night on the Moon',asks:'A lander works on after a night of two weeks.',did:(s,t)=>s.body==='moon'&&findNight(s,t)},
  {id:'venus_day',b:'venus',rep:25,name:'A day on Venus',asks:'A lander works there for 24 hours.',did:(s,t)=>s.body==='venus'&&t-s.sec>=OC_DAY},
  {id:'venus_month',b:'venus',rep:40,name:'A month on Venus',asks:'A lander works there for 30 days.',did:(s,t)=>s.body==='venus'&&t-s.sec>=30*OC_DAY},
  {id:'mercury_noon',b:'mercury',rep:30,name:'Noon and midnight on Mercury',asks:'A lander works there for 176 days, from one sunrise to the next.',did:(s,t)=>s.body==='mercury'&&t-s.sec>=175.94*OC_DAY},
  {id:'mars_year',b:'mars',rep:20,name:'A year on Mars',asks:'A lander works there for 687 days.',did:(s,t)=>s.body==='mars'&&t-s.sec>=687*OC_DAY},
  {id:'far_year',b:['io','europa','ganymede','callisto','titan','rhea','iapetus','titania','oberon','triton','pluto','charon'],rep:30,name:'A year in the great cold',asks:'A lander works for a year on Pluto or on a moon beyond Mars.',did:(s,t)=>FIND_RECORDS[5].b.includes(s.body)&&t-s.sec>=365.25*OC_DAY},
  {id:'three_worlds',b:null,rep:30,name:'Three worlds at once',asks:'Landers work on three worlds at the same time.',did:(s,t)=>new Set((state.landed||[]).filter(q=>landerWorks(q)&&(q.until==null||q.until>t)).map(q=>q.body)).size>=3},
  {id:'afloat',b:'titan',rep:30,name:'Afloat on another world',asks:'A lander works for 24 hours while it floats on a sea of Titan.',did:(s,t)=>s.wet==='float'&&t-s.sec>=OC_DAY}];
/* It has seen the Sun go down and come up again, and is awake. */
function findNight(s,t){ if(t-s.sec<2*OC_DAY||groundSun(s.body,s.at,t)<3||(endureNow(s,t)||{asleep:true}).asleep) return false; let day=false, night=false; for(let q=s.sec;q<t;q+=OC_DAY/2){ const h=groundSun(s.body,s.at,q); if(h<-3&&day) night=true; else if(h>3&&!night) day=true; } if(night) return true; /* one that came down in the dark needs a day first */ let dark=0; for(let q=s.sec;q<t;q+=OC_DAY/2) if(groundSun(s.body,s.at,q)<-3) dark+=.5; return dark>=12; }
function findRecords(s,t){
  if(!landerWorks(s)||s.until!=null&&t>s.until) return; for(const R of FIND_RECORDS){ const D=state.standing||(state.standing={}); if(D[R.id]||!R.did(s,t)) continue; const rep=Math.max(0,Math.round(R.rep*doctrineMult('rep'))); D[R.id]={abs:absDay(),name:s.name,body:s.body}; state.rep+=rep; const msg=R.id==='three_worlds'?`Landers of ours work on three worlds at once: ${[...new Set(state.landed.filter(landerWorks).map(q=>groundName(q.body)))].join(', ').replace(/, ([^,]*)$/,' and $1')}.`:`${s.name}, on ${groundName(s.body)}: ${R.asks.replace(/^A lander works?/,'it has worked').replace(/\.$/,'')}, as the first of ours.`; log('ok',`Record: ${R.name}. ${msg} +${rep} rep.`); recordEvent('flight','ok',`Record: ${R.name}. ${msg}`,undefined,{first:true}); }
}
/* Every day, and whenever the clock of the map moves on. Before an end is noted, so that the last hours count. */
function landersWork(t){ for(const s of (state.landed||[]).slice()) if(landerWorks(s)){ const end=s.until==null?t:Math.min(t,s.until); findUpTo(s,end); findRecords(s,end); goalLife(s,end); } }
/* The day's tick. Landers are looked after even when no flight is under way. */
function landersDay(){ if(activeLaunchTransaction()||_flightResolving) return; if((state.landed||[]).length||(state.landers||[]).length) groundMarks(ocNow()); goalUp(); }
const findLast=s=>s.sci>=.05?` It sent home ${findSay(s.sci)} science.`:'';

/* --- on the screens --- */
function findRows(s,t,row){ if(s.sec==null) return ''; const r=findRate(s,t); return row('Science sent home',s.sci?s.sci.toFixed(1):'none yet')+(landerWorks(s)?row('Science now',r*30<.05?'very little more':`${(r*30).toFixed(1)} a month`):'')+goalLifeRow(s,t,row); }
/* For the panel of a world: what is there to be won, and what was. */
function findWorldHTML(b){
  if(!FIND_WORLDS[b]) return ''; const D=state.standing||{}, L=FIND_RECORDS.filter(R=>R.b===b||Array.isArray(R.b)&&R.b.includes(b)||!R.b&&D[R.id]&&D[R.id].body===b), row=(k,v)=>`<div class="shop-row"><span>${k}</span><b>${v}</b></div>`, mine=(state.landed||[]).filter(s=>s.body===b&&s.sec!=null), sci=mine.reduce((n,s)=>n+(s.sci||0),0);
  return (mine.length?row('Science from your landers',findSay(sci)):'')+goalLifeHTML(b)+(L.length?'<h3>Records for landers</h3>'+L.map(R=>D[R.id]?row(esc(R.name),`${esc(D[R.id].name)}, ${dayToDate(D[R.id].abs)}`):`<p class="goal"><b>${esc(R.name)}</b><br>${esc(R.asks)} ${Math.max(0,Math.round(R.rep*doctrineMult('rep')))} reputation, once.</p>`).join(''):'');
}
