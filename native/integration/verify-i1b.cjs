#!/usr/bin/env node
// I1b regression compares two independently pinned snapshot files. No native vehicle
// is resolved from a nameplate catalog. Only unchanged reference payloads are compared.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [oldDir,newDir,repeatDir]=process.argv.slice(2);
if(!oldDir||!newDir||!repeatDir)throw Error('usage: node verify-i1b.cjs OLD_I1_DIR NEW_I1B_DIR REPEATED_I1B_DIR');
const files=['manifest','engineering','thermal-reference'];
const load=(dir,name)=>fs.readFileSync(path.join(dir,name+'.ovdata'));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function read(dir){
 const raw=Object.fromEntries(files.map(f=>[f,load(dir,f)])),v=Object.fromEntries(files.map(f=>[f,JSON.parse(raw[f])]));
 assert.equal(v.manifest.catalogSha256,sha(raw.engineering));assert.equal(v.manifest.thermalSha256,sha(raw['thermal-reference']));
 assert.equal(v.manifest.sourceCommit,v.engineering.sourceCommit);assert.equal(v.manifest.sourceCommit,v['thermal-reference'].sourceCommit);
 assert.equal(v.manifest.sourceSaveVersion,v.engineering.sourceSaveVersion);
 assert.equal(v.manifest.catalogSha256,v['thermal-reference'].catalogSha256);return v;
}
const a=read(oldDir),b=read(newDir);for(const f of files)assert(load(newDir,f).equals(load(repeatDir,f)),f+' repeat');
assert.equal(a.manifest.sourceCommit,'5c2e93f8a9b011fc922fd9c776999e7e695681e8');
assert.equal(b.manifest.sourceCommit,'ff408161fbd5a8a16f6616670725a273dfe15d93');
assert.equal(b.manifest.sourceSaveVersion,154);
let retained=0;for(const k of ['propellants','engines','benchParts','outsideParts']){
 for(const id in a.engineering[k]){assert(Object.hasOwn(b.engineering[k],id),k+' lost '+id);retained++;}
}
assert.deepEqual(a.engineering.thermal,b.engineering.thermal);assert.deepEqual(a.engineering.rcs,b.engineering.rcs);
assert.deepEqual(a['thermal-reference'].cases,b['thermal-reference'].cases);
const d=b.engineering,e=d.engines.rd107;assert.equal(e.chambers,4);assert.equal(e.thrustVacuumN,1000000);assert.equal(e.massKg,1190);
assert.deepEqual(e.requiresAnyOf,['clustered_chambers']);assert.equal(d.propellants.htp.hypergolic,false);assert.equal(d.propellants.htp.catalyticIgnition,true);
const [basic,advanced]=d.resolvedReferences;assert.equal(basic.stages[0].engineId,'rd107');assert.equal(basic.stages[0].engineCount,2);
assert(advanced.stages[0].resolvedThrustVacuumN>basic.stages[0].resolvedThrustVacuumN);assert(advanced.stages[0].dryKg<basic.stages[0].dryKg);
console.log('I1B_EXPORT_VERIFY '+JSON.stringify({source:b.manifest.sourceCommit,retainedIds:retained,repeatFiles:3,thermalRcsAndCasesIdentical:true,counts:b.manifest.counts,resolvedReferences:d.resolvedReferences.map(r=>({id:r.id,thrustMultiplier:r.thrustMultiplier,ispMultiplier:r.ispMultiplier,tank:r.tankResolved,stage0:r.stages[0]}))}));
