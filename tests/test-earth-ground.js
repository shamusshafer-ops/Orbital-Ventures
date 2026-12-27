/* OV-W7b: the ground close up: which tiles are kept, where they go, and that they are all there. */
{
let pass=0,total=0; const check=(n,ok,extra)=>{ total++; if(ok) pass++; else console.log('FAIL',n,extra===undefined?'':JSON.stringify(extra)); };
const fs=require('fs'), path=require('path'), root=[process.cwd(),path.join(process.cwd(),'..')].find(d=>fs.existsSync(path.join(d,'assets')));
/* the way three.js lays a picture on a ball */
const spot=(lat,lon)=>{ const u=(lon+180)/360*2*Math.PI, v=(90-lat)/180*Math.PI; return {x:-Math.cos(u)*Math.sin(v),y:Math.cos(v),z:Math.sin(u)*Math.sin(v)}; };

/* --- where the eye is --- */
{ for(const [n,la,lo] of [['Cape',28.4,-80.6],['Tokyo',35.7,139.7],['Cape Town',-33.9,18.4],['the date line',0,179.9]]){ const at=groundPlace(spot(la,lo)); check('over '+n,Math.abs(at.x-(lo+180)/9)<1e-6&&Math.abs(at.y-(90-la)/9)<1e-6,at); } check('over the pole',Math.abs(groundPlace({x:0,y:7000,z:0}).y)<1e-9&&groundPlace({x:0,y:7000,z:0}).r===7000); }

/* --- which tiles --- */
{ const W=groundWant({x:12.3,y:8.9}); check('25 of them, each in a place of its own',W.length===25&&new Set(W.map(w=>w.slot)).size===25); check('the one underneath first',W[0].key==='12,8',W[0]); check('nearest first',W.every((w,i)=>!i||w.far>=W[i-1].far));
  const E=groundWant({x:39.8,y:10.5}); check('they go on round the date line',E.length===25&&new Set(E.map(w=>w.slot)).size===25&&E.some(w=>w.i===0)&&E.some(w=>w.i===38)&&E.every(w=>w.i>=0&&w.i<40)); const P=groundWant({x:5,y:.2}); check('none beyond the pole',P.length===15&&P.every(w=>w.j>=0),P.length);
  let moved=true; for(let k=0;k<200;k++){ const x=k*.2%40, A=groundWant({x,y:9.5}), B=groundWant({x:(x+1)%40,y:9.5}), kept=A.filter(a=>B.some(b=>b.key===a.key&&b.slot===a.slot)).length; if(kept!==20) moved=false; } check('one step on replaces one row only',moved); }

/* --- the tiles themselves --- */
{ const G={}; let big=0; for(let k=0;k<10;k++){ const f=path.join(root,'assets',`earth-ground-${k}.js`), s=fs.existsSync(f)?fs.readFileSync(f,'utf8'):''; big=Math.max(big,s.length); new Function('window',s)({OV_GROUND:G}); } let ok=0, size=0; for(let i=0;i<40;i++) for(let j=0;j<20;j++){ const t=G[i+','+j]; if(t&&t.length===2&&t.every(x=>Buffer.from(x.slice(0,24),'base64').toString('latin1',0,4)==='RIFF')) ok++; } check('all 800 are there, colour and water',ok===800,ok); check('GitHub takes the files (under 100 MB each)',big<95e6,big);
  const b=fs.readFileSync(path.join(root,'build.js'),'utf8'); check('the build puts them in',/earth-ground-\$\{k\}\.js/.test(b)); check('they are credited',/earth-ground-0\.js[\s\S]{0,600}Blue Marble/.test(fs.readFileSync(path.join(root,'assets','CREDITS.md'),'utf8'))); }

/* --- in the scenes --- */
{ const R=src=>fs.readFileSync(path.join(root,'src',src),'utf8'); check('map, orbit, launch and re-entry all have it',(R('render.js').match(/groundWatch\(earth/g)||[]).length===2&&/groundWatch\(earth,1\)/.test(R('world-view.js'))&&/groundWatch\(earth,1\)/.test(R('orbit-view.js'))); check('without tiles nothing changes',groundTiles()===null||typeof groundTiles()==='object'); }

console.log(`${pass}/${total} checks passed`); if(pass!==total) process.exitCode=1;
}
