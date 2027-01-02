// node capture.cjs <checkout> <new results directory>
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const [, , root, destination] = process.argv;
if (!destination) throw Error('Provide a reference checkout and an empty output directory');
const cwd=path.resolve(root), out=path.resolve(destination);
const git=(...args)=>cp.execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(git('status','--porcelain','--untracked-files=all','--','src','assets','build.js','vendor','tests'),'','Reference sources must be clean');
if(fs.existsSync(out)) assert.deepEqual(fs.readdirSync(out),[],'Choose an empty output directory');
fs.mkdirSync(out,{recursive:true});
cp.execFileSync(process.execPath,['build.js','--check'],{cwd,stdio:'inherit'});
const report={schema:1,revision:git('rev-parse','HEAD'),node:process.version,
  htmlSha256:hash(fs.readFileSync(path.join(cwd,'orbital-ventures.html'))),
  moonSha256:hash(fs.readFileSync(path.join(cwd,'assets/ground-map-moon.js'))),
  scenarioSha256:hash(fs.readFileSync(path.join(__dirname,'scenario.js'))),cases:[]};
for (const mode of ['map','fallback']) for (const id of ['L1','L2','L3']){
  const name=mode+'-'+id+'.json', file=path.join(out,name);
  const run=f=>cp.execFileSync(process.execPath,[path.join(__dirname,'one.cjs'),id,mode,f],{cwd,stdio:'inherit'});
  run(file); run(file+'.repeat');
  const bytes=fs.readFileSync(file);
  assert(bytes.equals(fs.readFileSync(file+'.repeat')),'Trace changed on repeat: '+name);
  fs.unlinkSync(file+'.repeat');
  const {saveVersion,drop:d}=JSON.parse(bytes);
  report.saveVersion=saveVersion;
  const o=d.outcome;
  assert.equal(d.id,id);
  assert.equal(d.withMap,mode==='map');
  assert.equal(d.trace.length,d.calls.length+1);
  assert.equal(d.events[1].kind,'contact');
  assert.equal(d.events.at(-1).kind,'settled');
  assert.equal(d.trace.at(-1).fuel,500);
  assert.equal(d.patch.heights[d.patch.originIndex][d.patch.originIndex],0);
  if (id==='L1') assert.equal(o.grade,'soft');
  else {
    assert(['hard','crash'].includes(o.grade) && /legs/.test(o.why),o.why);
    assert.equal(o.fold,id==='L2'?1:.5);
  }
  const item={id,mode,name,sha256:hash(bytes),runs:2,steps:d.calls.length,contact:d.events[1].elapsed,
    end:d.events.at(-1).elapsed,terrain:d.terrain,rocks:d.patch.rocks.length,sequence:d.events.map(e=>e.kind),
    grade:o.grade,why:o.why,speed:o.v,tilt:o.tilt,slid:o.slid};
  report.cases.push(item);
  console.log(mode,id,item.grade,item.why,item.tilt,item.slid);
}
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(report,null,2)+'\n');
