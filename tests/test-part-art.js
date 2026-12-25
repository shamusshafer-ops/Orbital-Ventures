// @ov-test-mode standalone
// Bench part pictures: the Blender export covers every part at the part's own size, ships in both builds, shows the engine
// a stage really carries, never moves a node, and the line drawing still works without it.
const fs=require('fs'), path=require('path'), vm=require('child_process'), R=path.join(__dirname,'..'); let pass=0, fail=0;
const check=(n,c)=>{ if(c) pass++; else{ fail++; console.log('FAIL:',n); } };
const src=f=>fs.readFileSync(path.join(R,f),'utf8'), file=src('assets/part-art.js'), window={}; new Function('window',file)(window); const art=window.__OV_PART_ART__;
const bad=[]; for(const [id,a] of Object.entries(art)){ const b=Buffer.from(a.src,'base64'); if(b.toString('latin1',0,4)!=='RIFF'||b.toString('latin1',8,12)!=='WEBP'||b.readUInt32LE(4)+8!==b.length) bad.push(id); }
check('every picture is a complete WebP '+bad,bad.length===0);
check('the art stays compact ('+Math.round(file.length/1024)+' KB)',file.length<1.5e6);
check('the script cannot close its own tag when inlined',!/<\/script/i.test(file));
const rel=src('orbital-ventures.html'); check('the release carries the pictures inline, before the game script',rel.includes('<script>window.__OV_PART_ART__=')&&rel.indexOf('__OV_PART_ART__=')<rel.indexOf('function partArt('));
check('index.html loads the pictures',src('index.html').includes('<script src="assets/part-art.js"></script>'));
const margin=+/const PART_ART_MARGIN=(\d+)/.exec(src('src/parts.js'))[1], py=+/MARGIN, SAMPLES, MAXPX = (\d+)/.exec(src('tools/blender/parts.py'))[1]; check('game and Blender agree on the picture margin',margin===py);
const body=`
;const out=[]; const ck=(n,c)=>out.push([n,!!c]); const ART=JSON.parse(require('fs').readFileSync(${JSON.stringify(path.join(R,'assets/part-art.js'))},'utf8').split('__OV_PART_ART__=')[1].replace(/;\\s*$/,''));
const RADIAL=0.7, off=[]; for(const d of Object.values(PART_DEFS)){ const a=ART[d.id], w=d.nodes.every(n=>n.at==='radial')?d.px.dia*RADIAL:d.px.dia; if(!a||Math.abs(a.w-w)>.01||a.h!==d.px.len) off.push(d.id); }
ck('every bench part has a picture at its own size '+off,off.length===0); ck('no picture without a part',Object.keys(ART).every(k=>PART_DEFS[k]));
newGame('engineer'); state.randomState=42; state.stages=[{eng:'f1_class',count:5,prop:900},{eng:'hydrolox_up',count:1,prop:80}]; state.boosters={eng:'solid_srb',count:2,prop:100};
const b=benchBuild(), seed=state.randomState, line=renderBuildSVG(b,260,420,true), before=JSON.stringify(state);
ck('without the file the line drawing is used',!line.svg.includes('part-art')&&line.svg.includes('url(#partHull)')&&!renderPartsPalette().includes('part-thumb'));
window.__OV_PART_ART__=ART; const pic=renderBuildSVG(b,260,420,true), n=(pic.svg.match(/class="part-art"/g)||[]).length;
ck('every placed part and both visible boosters are pictures',n===spineGroups(b).spine.length+2); ck('nodes stay exactly where the line drawing puts them',JSON.stringify(pic.nodePos)===JSON.stringify(line.nodePos));
const shown=id=>pic.svg.includes(partArt(id).url);
ck('each stage shows the engine it carries',shown('engine_f1')&&shown('engine_j2')&&!shown('engine_a4')); ck('boosters show the fitted booster',shown('booster_srb')&&!shown('booster_solid'));
ck('a cluster is counted, a single engine is not',(pic.svg.match(/part-cluster/g)||[]).length===1&&pic.svg.includes('>×5</text>'));
ck('an engine without its own part keeps the placed picture',partArtId(PART_DEFS.engine_a4,{_engOverride:'hall_thruster'})==='engine_a4');
ck('palette cards carry pictures',renderPartsPalette().includes('part-thumb'));
ck('hangar cards carry them too',hangarPartCardHTML(PART_DEFS.engine_f1).includes('part-thumb'));
ck('a placed engine goes by its own name',partRealName(PART_DEFS.engine_a4,{_engOverride:'f1_class'})===ENGINES.f1_class.name&&partRealName(PART_DEFS.engine_a4,{})===PART_DEFS.engine_a4.name);
const find=q=>Object.values(PART_DEFS).filter(d=>partMatches(d,q)).map(d=>d.id); ck('search finds parts by name, kind and engine',find('').length===Object.keys(PART_DEFS).length&&find('tank').includes('tank_std')&&!find('tank').includes('engine_a4')&&find('f-1').includes('engine_f1')&&find('kerosene').includes('engine_f1')&&!find('kerosene').includes('engine_j2')&&find('zzz').length===0);
_benchBlueprint=true; ck('blueprint view stays a line drawing',!renderBuildSVG(b,260,420,true).svg.includes('part-art')); _benchBlueprint=false;
ck('drawing changes nothing in the game',JSON.stringify(state)===before&&state.randomState===seed);
console.log('@@'+JSON.stringify(out));`;
const tmp=path.join(__dirname,'.tmp-part-art-'+process.pid+'.js'); fs.writeFileSync(tmp,src('tests/harness.js')+'\n'+src('build/game.js')+body); let o='';
try{ o=vm.execFileSync(process.execPath,[tmp],{maxBuffer:1e8}).toString(); }catch(e){ o=String(e.stdout||'')+String(e.stderr||e).slice(0,1500); } finally{ fs.unlinkSync(tmp); }
const m=/@@(\[.*\])/.exec(o); check('the game script ran '+(m?'':o.slice(-1200)),!!m); if(m) for(const [k,v] of JSON.parse(m[1])) check(k,v);
console.log(`${pass}/${pass+fail} checks passed`); if(fail) process.exit(1);
