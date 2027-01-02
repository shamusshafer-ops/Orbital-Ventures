/* The names other programs know our parts by (docs/godot/HANDOFF-FROM-MAIN.md). An ID that is once given out stays: adding is free, removing or renaming needs an entry in that file and a change here. */
let pass=0,total=0; const check=(n,ok,x)=>{ total++; if(ok) pass++; else console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,300)); };
newGame('engineer'); const fs=require('fs'), given=JSON.parse(fs.readFileSync('tests/shared-ids.json','utf8'));
const now={propellants:FUELS,engines:ENGINES,benchParts:PART_DEFS,outsideParts:OUT_PARTS,metals:HEAT_METAL,heatPieces:HEAT_PIECES,shields:SHIELDS,canopies:CANOPIES,tankMaterials:TANK_MATERIALS,tankWalls:TANK_WALLS,tankDomes:TANK_DOMES,rcsPropellants:RCS_FUELS,research:Object.fromEntries(RESEARCH.map(r=>[r.id,r]))};
if(process.env.SHARED_IDS) fs.writeFileSync(process.env.SHARED_IDS,JSON.stringify(Object.fromEntries(Object.entries(now).map(([k,T])=>[k,[...new Set([...(given[k]||[]),...Object.keys(T)])].sort()])),null,1)+'\n');
for(const [k,T] of Object.entries(now)){ const L=given[k]||[], have=Object.keys(T); check(k+': the list is there',L.length>1); check(k+': every ID given out is still there',L.every(i=>T[i]),L.filter(i=>!T[i])); check(k+': every new ID is on the list (run with SHARED_IDS=tests/shared-ids.json)',have.every(i=>L.includes(i)),have.filter(i=>!L.includes(i))); }
/* what the export leans on */
check('an engine is filed under its own ID and burns a known fuel',Object.entries(ENGINES).every(([k,e])=>e.id===k&&FUELS[e.fuel])); check('a bench engine names a known engine',Object.values(PART_DEFS).every(d=>!d.engId||ENGINES[d.engId]));
const open=new Set(RESEARCH.flatMap(r=>r.effect?(r.effect.engines||[r.effect.engine]):[])); check('every engine is there from the start or opened by research',Object.values(ENGINES).every(e=>e.base||open.has(e.id)),Object.values(ENGINES).filter(e=>!e.base&&!open.has(e.id)).map(e=>e.id));
check('peroxide is not hypergolic',!FUELS.htp.lights&&FUELS.htp.cat&&!/hypergolic/.test(JSON.stringify(partInfoRows(partInfoOf('engine:gamma2')))));
console.log(`${pass}/${total} checks passed`); if(pass!==total) process.exitCode=1;
