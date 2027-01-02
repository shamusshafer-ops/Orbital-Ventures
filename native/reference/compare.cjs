// Compare two capture directories. Keep individual traces for debugging.
const fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const [base,current,output]=process.argv.slice(2);
const read=(dir,name)=>JSON.parse(fs.readFileSync(path.join(dir,name)));
function load(dir) {
  const m=read(dir,'manifest.json'), ff=read(dir,'firefox.json');
  assert.equal(m.revision,ff.revision);
  assert.equal(m.schema,1);
  assert.equal(m.cases.length,6);
  assert.equal(ff.cases.length,3);
  assert.equal(ff.offline,true);
  const rows=m.cases.map(c=>{
    assert(/^(map|fallback)-L[123]\.json$/.test(c.name) && c.name===c.mode+'-'+c.id+'.json');
    const raw=fs.readFileSync(path.join(dir,c.name));
    assert.equal(createHash('sha256').update(raw).digest('hex'),c.sha256);
    const {drop,saveVersion}=JSON.parse(raw);
    assert.equal(saveVersion,m.saveVersion);
    assert.equal(drop.outcome.grade,c.grade);
    assert.equal(drop.id,c.id);
    if(c.mode==='map') {
      const firefox=ff.cases.find(f=>f.id===c.id);
      const obs=firefox.outcome;
      assert.equal(obs.grade,c.grade);
      assert.equal(obs.why,c.why);
      assert.equal(obs.v,c.speed);
      assert(Math.abs(firefox.terrain-c.terrain)<.001);
      assert(Math.abs(obs.tilt-c.tilt)<.11 && Math.abs(obs.slid-c.slid)<.11);
      assert.deepEqual(firefox.events,drop.events);
    }
    return [c.name,drop];
  });
  assert.equal(new Set(rows.map(r=>r[0])).size,6);
  return {m,ff,rows:Object.fromEntries(rows)};
}
const a=load(base), b=load(current);
assert.equal(a.m.scenarioSha256,b.m.scenarioSha256);
const cases=b.m.cases.map(c=>{
  const x=a.rows[c.name], y=b.rows[c.name];
  const keys=new Set([...Object.keys(x),...Object.keys(y)]);
  const changes=[...keys].filter(k=>JSON.stringify(x[k])!==JSON.stringify(y[k]));
  const breaks=y.events.filter(e=>e.kind==='leg-broken').map(e=>e.elapsed);
  return {...c,changes,breaks};
});
const summary={schema:1,base:a.m.revision,current:b.m.revision,save:b.m.saveVersion,
  firefox:b.ff.firefox,cases};
console.log(JSON.stringify(summary,null,2));
if(output) fs.writeFileSync(output,JSON.stringify(summary,null,2)+'\n');
if(cases.some(c=>c.changes.some(k=>k!=='initialShape'))) process.exitCode=1;
