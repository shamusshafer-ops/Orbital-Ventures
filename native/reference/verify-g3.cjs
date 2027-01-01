// Offline check of the immutable G3 browser fixtures.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), z = require('node:zlib'), crypto=require('node:crypto');
const root=path.resolve(__dirname,'../godot/flight');
const bytes=name=>fs.readFileSync(path.join(root,name));
const json=name=>JSON.parse(z.gunzipSync(bytes(name)));
const m=JSON.parse(bytes('range.ovdata'));
assert.equal(m.source,'18016c8d0e6d2724a927f78b3f1f420989c7c5b9');
assert.equal(m.schema,1);assert.equal(m.step,.3);assert.equal(m.radius,120);
const terrain=z.gunzipSync(bytes('terrain.ovterrain'));
assert.equal(terrain.length,241*241*2);
assert.equal(crypto.createHash('sha256').update(terrain).digest('hex'),m.sha256);
assert(m.terrainErrorMeters<=.0005);assert.equal(m.rocks.length,m.nearbyRockCount);
const g=json('gear.ovpart');
assert.equal(g.shapes.length,51);assert(g.shapes.every(s=>s.length===17&&s.every(p=>p.length===3&&p.every(Number.isFinite))));
assert(g.masses.length>=2);assert.equal(g.joints.length,5);assert(g.joints.every(j=>j.poses.length===51));
const expected={slope:['soft',0,[]],skid:['soft',0,[]],early:['hard',0,[1,2]],lift:['hard',1,[]]};
assert.deepEqual(m.cases.map(c=>c.setup.id),Object.keys(expected));
for(const c of m.cases){
 const id=c.setup.id,t=json(id+'.ovtrace'),[grade,away,broken]=expected[id];
 assert.equal(c.outcome.grade,grade); assert.equal(c.away,away);assert.deepEqual(c.broken,broken);assert.equal(c.rockPresses,0);
 assert(c.first.t>0&&c.last.t>=c.first.t&&c.elapsed>=c.last.t);
 assert(t.every((s,i)=>s.t>0&&(!i||s.t>t[i-1].t)&&s.fuel>=0&&s.fuel<=500&&s.fold>=0&&s.fold<=1&&s.o.every(Number.isFinite)));
 assert(Math.abs(t.at(-1).t-c.elapsed)<1e-5&&Math.abs(t.at(-1).fuel-c.fuel)<1e-5);
 console.log(id,grade,t.length+' samples',c.away+' lift-offs');
}
console.log('G3_REFERENCE PASS');
