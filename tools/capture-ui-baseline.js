#!/usr/bin/env node
// OV-C2.1. Photograph the same five campaign states at both target sizes, for before/after comparison of the shell.
// Usage: node build.js && node tools/capture-ui-baseline.js <output folder>     Needs Firefox and geckodriver.
const fs=require('fs'), http=require('http'), path=require('path'), root=path.resolve(__dirname,'..'), out=process.argv[2];
const {createSession,startDriver,stopDriver,waitUntil}=require('../tests/browser/webdriver');
if(!out){ console.error('Give an output folder.'); process.exit(2); }
const SIZES=[[1366,768],[1920,1080]];
// 2D flight and no ambient motion (the Cape may already be up in 3D): headless Firefox draws WebGL on the CPU and stalls, and layout is what is compared.
const START=`reducedMotion=()=>true; threeOK=()=>false; newGame('engineer'); _gameStarted=true; state.randomState=42; animEnabled=true; hideModal();`;
const BUILD=`queueBuild(true,'cap'); for(let i=0;i<150&&!hangarList().length;i++) advanceDays(1);`;
const STATES={
  'fresh-start':START+`setTab('command');`,
  'blocked-bench':START+`state.completed.first_flight=true; state.flights=state.successes=1; state.rep=5; state.activeMission='sounding'; setTab('bench');`,
  'ready-hull':START+BUILD+`setTab('bench');`,
  'mature-company':START+`state.year=1968; state.money=420; state.rep=700; state.flights=62; state.successes=57; state.science=140; state.uiLayer='advanced';
    for(const m of MISSIONS.slice(0,18)) state.completed[m.id]=true;
    for(const r of RESEARCH) if((r.eraMin||0)<=2){ state.research[r.id]=true; for(const e of [].concat(r.effect.engine||[],r.effect.engines||[])) state.unlocked[e]=true; }
    state.facilities={leo_station:{built:true,modules:4,since:1964,supply:4,starvedMonths:0,autoResupply:true,maintenanceEnabled:true,condition:82,crewIds:[],crewManaged:false,rotationDueAbs:absMonth()+9}};
    state.passiveContracts=[{id:'sat_weather',monthsLeft:18,income:0.9}]; setTab('command');`,
  'pending-decision':START+`state.launchPolicy='manual';`+BUILD+`_devForceWeather=true; { const h=hangarList()[0]; launchFromHangar(h.id,h.hullId,'cap-fly'); }`,
};
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png'};
const server=http.createServer((q,r)=>{ const f=path.join(root,path.normalize(decodeURIComponent(q.url.split('?')[0])));
  if(!f.startsWith(root+path.sep)){ r.writeHead(403); r.end(); return; }
  fs.readFile(f,(e,b)=>{ r.writeHead(e?404:200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'}); r.end(b); }); });
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function capture([w,h]){
  const service=await startDriver('firefox'); if(!service) throw new Error('geckodriver not found');
  let d;
  try{
    d=await createSession(service);
    await d.command('POST','/window/rect',{width:w,height:h});
    const inner=await d.execute('return [innerWidth,innerHeight]');
    await d.command('POST','/window/rect',{width:2*w-inner[0],height:2*h-inner[1]});
    // The page is large: a slow first load outlives one WebDriver request, so wait for the game itself. One load serves every state.
    await d.navigate(`http://127.0.0.1:${server.address().port}/index.html`).catch(e=>{ if(!/timed out/.test(e.message)) throw e; });
    await waitUntil(()=>d.execute("return document.readyState==='complete'&&typeof startupNew==='function'").catch(()=>false),{timeout:60000,label:'startup'});
    for(const [name,code] of Object.entries(STATES)){
      const error=await d.execute("window.__err=null;const s=document.createElement('script');s.textContent='try{'+arguments[0]+'}catch(e){window.__err=String(e)}';document.body.appendChild(s);return window.__err;",[code]);
      if(error) throw new Error(`${name}: ${error}`);
      await sleep(2500);
      await waitUntil(()=>d.execute("const v=document.querySelector('.viewport');return !v||getComputedStyle(v).opacity==='1'"),{timeout:15000,label:name+' screen fade'}); // never photograph a screen mid-fade
      const png=(await d.command('GET','/screenshot')).value;
      const jpg=(await d.command('POST','/execute/async',{script:"const done=arguments[1],i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);done(c.toDataURL('image/jpeg',.82).split(',')[1]);};i.src='data:image/png;base64,'+arguments[0];",args:[png]})).value;
      const file=path.join(out,`${name}-${w}x${h}.jpg`); fs.writeFileSync(file,Buffer.from(jpg,'base64'));
      console.log(path.basename(file),await d.execute("return innerWidth+'x'+innerHeight+(document.documentElement.scrollWidth>innerWidth?' SCROLLS SIDEWAYS':'')"));
    }
  }finally{ if(d) await d.close(); await stopDriver(service); }
}
(async()=>{ fs.mkdirSync(out,{recursive:true}); await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const runs=await Promise.allSettled(SIZES.map(capture)); server.close(); // settle both, so neither browser is left running
  const failed=runs.filter(x=>x.status==='rejected'); failed.forEach(x=>console.error(x.reason)); process.exit(failed.length?1:0); })().catch(e=>{ console.error(e); process.exit(1); });
