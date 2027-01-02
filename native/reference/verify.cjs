// Independently check both saved datasets, including which parts of each state drifted.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),cp=require('node:child_process');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p));
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const report=JSON.parse(read('godot/comparison.ovdata'));
const dirs=[report.base,report.current].map(sha=>{
  assert(/^[0-9a-f]{40}$/.test(sha));
  return path.join('evidence',sha.slice(0,7));
});
const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'ov-test-'));
try{
  const expanded=dirs.map((dir,j)=>{
    const out=path.join(tmp,String(j));fs.mkdirSync(out);
    for(const name of ['manifest.json','firefox.json']) fs.writeFileSync(path.join(out,name),read(path.join(dir,name)));
    const m=JSON.parse(read(path.join(dir,'manifest.json')));
    assert.equal(m.revision,j===0 ? report.base : report.current);
    assert.equal(m.saveVersion,report.save);
    assert.equal(m.scenarioSha256,hash(read('reference/scenario.js')));
    for(const c of m.cases){
      assert(/^(map|fallback)-L[123]\.json$/.test(c.name));
      const bytes=z.gunzipSync(read(path.join(dir,c.name+'.gz')));
      assert.equal(hash(bytes),c.sha256);
      fs.writeFileSync(path.join(out,c.name),bytes);
      const {drop:d}=JSON.parse(bytes);
      assert.equal(d.epoch,d.trace[0].t);
      assert.equal(d.patch.heights.length,49);
      assert(d.patch.heights.every(r=>r.length===49 && r.every(Number.isFinite)));
      assert.equal(d.trace.length,d.calls.length+1);
      assert.equal(c.steps,d.calls.length);
      assert.equal(d.touchStep,.005);
      assert.equal(d.calls.length,d.events.at(-1).step);
      assert.deepEqual(d.outcome,d.trace.at(-1).over);
      for(const key of ['tilt','slid','grade','why']) assert.equal(c[key],d.outcome[key]);
      assert.equal(c.speed,d.outcome.v);
      assert.equal(c.contact,d.events[1].elapsed);
      assert.deepEqual(d.events.map(e=>e.kind),c.sequence);
      d.calls.forEach((x,i)=>{
        assert.equal(x.dt,d.trace[i].body ? .05 : .02);
        assert(x.elapsed>0 && x.elapsed<=x.dt+1e-9);
        assert(Math.abs(d.trace[i+1].t-d.trace[i].t-x.elapsed)<1e-9);
        assert.equal(d.controls[x.control].thr,0);
      });
    }
    return out;
  });
  const result=cp.execFileSync(process.execPath,[path.join(__dirname,'compare.cjs'),...expanded]);
  assert.deepEqual(JSON.parse(result),report);
  console.log('Verified 12 compressed traces, both Firefox runs and the Godot comparison.');
} finally { fs.rmSync(tmp,{recursive:true,force:true}); }
