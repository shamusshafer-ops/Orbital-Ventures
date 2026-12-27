/* OV-W7a: the dark side of the Earth: the Moon that lights it, the towns, and the picture they come from. */
{
let pass=0,total=0; const check=(n,ok,extra)=>{ total++; if(ok) pass++; else console.log('FAIL',n,extra===undefined?'':JSON.stringify(extra)); };
const fs=require('fs'), path=require('path'), root=[process.cwd(),path.join(process.cwd(),'..')].find(d=>fs.existsSync(path.join(d,'assets'))), src=f=>fs.readFileSync(path.join(root,'src',f),'utf8');
newGame('engineer');

/* --- moonlight --- */
if(typeof THREE==='undefined') globalThis.THREE={Vector3:class{ constructor(x,y,z){ this.x=x; this.y=y; this.z=z; } }};
{ const V=()=>({x:0,y:0,z:0,copy(o){ this.x=o.x; this.y=o.y; this.z=o.z; return this; }}), U={uMoon:{value:V()},uMoonK:{value:0}}; let ok=true; const t0=ocNow(), K=[];
  try{ for(let i=0;i<60;i++){ earthMoon(U,t0+i*86400); K.push(U.uMoonK.value); } }catch(e){ ok=false; check('it can be worked out',false,String(e)); }
  if(ok){ check('never less than none, never more than full',K.every(k=>k>=0&&k<=1)); check('it goes from new to full',Math.min(...K)<.02&&Math.max(...K)>.97,[Math.min(...K),Math.max(...K)]);
    const top=[]; K.forEach((k,i)=>{ if(i&&i<59&&k>K[i-1]&&k>=K[i+1]) top.push(i); }); check('a full Moon comes every 29 or 30 days',top.length>=2&&Math.abs(top[1]-top[0]-29.5)<=1.5,top);
    const m=ocUnit(worldMoon(t0)), v=orbV(m); earthMoon(U,t0); check('it shines from where the Moon is',Math.abs(U.uMoon.value.x-v.x)+Math.abs(U.uMoon.value.y-v.y)+Math.abs(U.uMoon.value.z-v.z)<1e-9); } }

/* --- towns through the years --- */
{ const was=state.year, E=[1900,1950,1970,1990,2005,2080].map(y=>{ state.year=y; return earthEra(); }); state.year=was; check('the towns grow with the years',E.every((e,i)=>!i||e>=E[i-1])&&E[1]<E[2]&&E[2]<E[3],E); check('never quite dark, never too bright',E[0]>0&&E[5]===1,E); }

/* --- one night for everything --- */
{ const R=src('render.js'); check('the ground and the clouds share it',(R.match(/CAPE3D_CLOUD_SHELL_GLSL\+EARTH_NIGHT_GLSL\+/g)||[]).length===2); check('the map and the orbit screen both use the real Moon',/earthMoon\(U,t\)/.test(src('world-view.js'))&&/earthMoon\(E,O\.t\)/.test(src('orbit-view.js')));
  for(const u of ['uMoon','uMoonK','uEra','uNight','uNightOn']) check('the clouds are given '+u,new RegExp(u+':u\\.'+u+'\\b').test(R)); check('the picture is kept as one channel',/cape3dEarthTex\('earth_night',true,true\)/.test(R)); }

/* --- the picture --- */
{ const f=path.join(root,'assets','texture-earth-lights.jpg'), b=fs.readFileSync(f); let w=0,h=0,c=0; for(let i=2;i<b.length-9;){ if(b[i]!==255) break; const k=b[i+1]; if(k>=0xC0&&k<=0xC2){ h=b.readUInt16BE(i+5); w=b.readUInt16BE(i+7); c=b[i+9]; break; } i+=2+b.readUInt16BE(i+2); }
  check('it is there, large, twice as wide as high and grey',w>=8192&&w===2*h&&c===1,[w,h,c]); check('a graphics card can take it',w<=16384,w); check('NASA is credited',/texture-earth-lights\.jpg[\s\S]{0,400}NASA/.test(fs.readFileSync(path.join(root,'assets','CREDITS.md'),'utf8'))); }

console.log(`${pass}/${total} checks passed`); if(pass!==total) process.exitCode=1;
}
