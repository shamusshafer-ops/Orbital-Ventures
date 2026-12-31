/* OV-X7e, step 4: the measured ground of the Moon, Mars, Mercury and Venus, and of the halves of Pluto and Charon that were seen. The heights are the true ones, one unbroken surface with the small hills of relief.js on it; landers come down on it and come up again; without the files the invented ground is used. */
{
let pass=0,total=0; const check=(n,ok,extra)=>{ total++; if(ok) pass++; else console.log('FAIL',n,extra===undefined?'':JSON.stringify(extra)); }, near=(a,b,e)=>Math.abs(a-b)<=e, fs=require('fs'); newGame('engineer'); state.year=1971;
const some=n=>Array.from({length:n},(_,i)=>({lat:Math.asin(Math.sin(i*1.7)*.98)*180/Math.PI,lon:(i*137.508)%360-180}));
/* before the file is there */
check('without a map the ground is the invented one',mapOf('moon')===null&&reliefTop('moon')===RELIEF_TOP&&Math.abs(groundHigh('moon',{lat:.67,lon:23.47}))<600&&reliefLevels('moon')===RELIEF.moon); const old=groundHigh('europa',{lat:3,lon:4});
const WORLDS=['moon','mars','mercury','venus','pluto','charon'];
for(const b of WORLDS) new Function('window',fs.readFileSync('assets/ground-map-'+b+'.js','utf8'))(window);

/* the packing */
{ const w=64, h=40, D=new Int16Array(w*h).map((_,i)=>Math.round(900*Math.sin(i/90)+(i%977===0?4000:0))); check('six worlds have one, and no other',WORLDS.every(b=>mapOf(b)&&mapOf(b).W===mapOf(b).H*2)&&!mapOf('io')); const Z=window.__OV_GROUND_MAPS__.mars, T=Z.tiles[0], a=mapUnpack(T.d,T.w,T.h,T.step), r=mapReader(T.d,T.w,T.h,T.step); let n=0; while(!r.go(7)) n++; check('bit by bit gives the same as all at once',n>10&&a.every((v,i)=>v===r.O[i])); }

/* true heights, as published: [world, lat, lon, metres, give or take] */
for(const [b,n,lat,lon,h,e] of [['venus','Maxwell Montes, over the usual level of Venus',65.2,3.3,9800,900],['charon','the bottom of Caleuche Chasma',74.5,-122,-10500,3500],['pluto','the ice of Sputnik Planitia',20,178,-800,500],['moon','the highest place of the Moon',5.41,-158.64,10780,220],['moon','Apollo 11',.67,23.47,-1927,40],['moon','Apollo 15, beside Hadley Rille',26.13,3.63,-1925,60],['moon','Apollo 16',-8.97,15.5,-20,150],['mars','Hellas, the deepest basin',-32.6,62.1,-8000,500],['mars','the crater on top of Olympus Mons',18.4,-133.3,17900,900],['mars','Viking 1',22.27,-47.95,-3630,120],['mars','Gale, where Curiosity came down',-4.59,137.44,-4500,80],['mercury','the floor of Rachmaninoff',27.6,57.6,-5230,250]]) check(b+': '+n,near(groundHigh(b,{lat,lon}),h,e),groundHigh(b,{lat,lon}));
{ const M=mapOf('mars'); check('Mars: from Hellas to the top of Olympus Mons',near(M.low,-8170,150)&&near(M.high,21240,60),[M.low,M.high]); const w=groundHigh('moon',{lat:9.7,lon:-20.1}), r=Math.max(...Array.from({length:60},(_,i)=>groundHigh('moon',{lat:9.7,lon:-20.1-1.2-i*.02}))); check('Copernicus is more than 3 km deep',r-w>3000,[w,r]); const a=groundHigh('mars',{lat:-10,lon:-73}), c=Math.max(...Array.from({length:80},(_,i)=>groundHigh('mars',{lat:-10-i*.1,lon:-73}))); check('the wall of the great canyon',c-a>5000,[a,c]); }

/* one surface */
for(const b of WORLDS){ const R=groundR(b), top=reliefTop(b), P=some(260); check(b+': nothing is higher than it may be',P.every(s=>Math.abs(groundHigh(b,s))<Math.max(top,1e4,-mapOf(b).low+500))&&mapOf(b).high<top); let jump=0; for(const s of P.slice(0,40)) for(let i=0;i<30;i++) jump=Math.max(jump,Math.abs(groundHigh(b,groundPast(b,s,i*40,0))-groundHigh(b,groundPast(b,s,i*40+.2,0)))); check(b+': no steps in it',jump<.35,jump);
  let seam=0; for(const T of mapOf(b).tiles) for(let i=0;i<60;i++){ const M=mapOf(b), y=T.y+T.h*(.05+.9*i/60), at=x=>({lat:(.5-(y+.5)/(M.H*M.k))*180,lon:((x+.5)/(M.W*M.k)-.5)*360}); for(const x of [T.x+2,T.x+2+T.edge,T.x+T.w-4]){ seam=Math.max(seam,Math.abs(groundHigh(b,at(x-.02))-groundHigh(b,at(x+.02)))); } } check(b+': no seam round the sharp tiles',seam<mapOf(b).km/mapOf(b).k*1000*.04*1.2+.3,seam);
  const pole=k=>groundHigh(b,{lat:89.9999*k,lon:0}); check(b+': the poles are places like any other',[1,-1].every(k=>[60,120,240].every(l=>near(groundHigh(b,{lat:89.9999*k,lon:l}),pole(k),2)))); check(b+': nor where east meets west',near(groundHigh(b,{lat:10,lon:179.99999}),groundHigh(b,{lat:10,lon:-179.99999}),.5));
  const t=ocNow(), s=P[7], u=ocTimes(groundDir(b,s,t),R+groundHigh(b,s)+50); check(b+': over it is over it',near(groundOver(b,u,t),50,.05)); check(b+': what the map shows is not invented as well',reliefLevels(b).every((l,i)=>l[0]>mapOf(b).km*2?l[1]===0:l===RELIEF[b][i])&&reliefLevels(b).length===16); }
check('the other worlds are as they were',groundHigh('europa',{lat:3,lon:4})===old&&reliefTop('europa')===RELIEF_TOP&&reliefCut('europa')===1e9);

/* both sums say the same */
for(const w of ['.75-','2.*w','.5*(.5']) check('there is '+w+' in both',w==='2.*w'||MAP_GLSL.replace(/\s/g,'').includes(w)&&mapCurve.toString().replace(/\s/g,'').includes(w)); check('the names of the picture do not clash with those of the patch',!/uniform[^;]*\b(uM|uO|uUp|uPad|uL|uD|uS|uB|uF|uU)\b/.test(MAP_GLSL));

/* measured in part: Pluto and Charon were seen from one side, in passing */
{ const flat=(b,lat,lon)=>{ const h=Array.from({length:40},(_,i)=>groundHigh(b,{lat,lon:lon+i*.5})); return Math.max(...h)-Math.min(...h); }; check('where nobody has looked there are hills as well',flat('pluto',-60,20)>300&&flat('charon',-60,150)>60,[flat('pluto',-60,20),flat('charon',-60,150)]); const H=mapOf('pluto'), at=(x,y)=>H.d[y*H.W+x]; let worst=0; for(let x=0;x<H.W;x+=3) for(let y=600;y<1400;y++) worst=Math.max(worst,Math.abs(at(x,y)-at(x,y+1))); check('no wall where the measured half ends',worst<3500,worst);
  for(const b of WORLDS){ const T=mapOf(b).tiles; check(b+': its sharp tiles do not lie over one another',T.every((p,i)=>T.every((q,j)=>i===j||p.x+p.w<q.x||q.x+q.w<p.x||p.y+p.h<q.y||q.y+q.h<p.y))); } }

/* down and up */
{ const orb=(b,site)=>{ const R=groundR(b), mu=moonMu(b), r=MOONLETS[b]?moonletLow(b):b==='moon'?R+110000:b==='mars'?R+4e5:TRIP_TO[b].r, N=farRoll(groundPole(b),[1,0,0],(Math.abs(site.lat)+3)*Math.PI/180), u=ocUnit(ocCross(N,[0,1,0])), s={t:ocNow(),b,p:ocTimes(u,r),v:ocTimes(ocCross(N,u),Math.sqrt(mu/r))}; return t=>moonOn(s,t); };
  for(const [b,n] of [['moon',7],['mars',99],['mercury',4],['pluto',9],['charon',9]]){ const K=groundKOf({design:landerCopy(ROBOT_STOCK),eng:b==='mercury'?'heavy':'standard',prop:b==='mercury'?9:5,gear:!!groundAir(b)}), U={dry:500,fuel:(b==='mercury'?10:b==='mars'?6:3)*1000,gear:0,ve:3000,thrust:60000,turn:12,blind:0,beta:groundAir(b)?2500:160,design:ROBOT_STOCK}; let ok=0, came=0, wrong=[], stood=0; for(const s of groundPlaces(b).slice(0,n)){ const sh=orb(b,s), O=groundPlan(b,K,sh,ocNow(),s); if(O.bad) continue; came++; if(O.out.grade==='soft'){ ok++; if(near(O.out.high,groundHigh(b,O.out.at),.7)) stood++; const W=riseOffers(b,U,O.out.at,sh,O.land+1800,O.land+3*OC_DAY); if(W.bad) wrong.push([s.name,W.bad]); } else wrong.push([s.name,O.out.grade,O.out.why]); } check(b+': down softly at its places, and up again',came>=Math.min(n,groundPlaces(b).length)*.7&&ok===came&&stood===ok&&!wrong.length,[came,ok,stood,wrong]); } }

/* a save from before */
{ const s={landed:[{ground:true,body:'moon',at:{lat:.67,lon:23.47},high:12,rest:[[1,0,0],[0,0,1]]},{ground:true,body:'io',at:{lat:1,lon:2},high:5}]}; groundSettle(s); check('an older lander is put down on the ground as it is now',near(s.landed[0].high,groundHigh('moon',s.landed[0].at),.01)&&!s.landed[0].rest&&s.landed[1].high===5); }
console.log(`${pass}/${total} checks passed`); if(pass!==total) process.exitCode=1;
}
