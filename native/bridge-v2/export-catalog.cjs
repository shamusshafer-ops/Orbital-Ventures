// Rebuild the supported physical catalog from the exact bundled native vehicle packages.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const expected=['7aaf396d4c582e6705c19d6cd070105f0a8e379b0c67f38261e9db7389c32bf7','59427ce12e5c4cc848cbf8895733f9898b40395ce0ff7f124bcdc7d6b7faf578'],catalog={};
for(const [index,id] of ['first_sat','asymmetric'].entries()){
 const raw=z.gunzipSync(fs.readFileSync(path.join(__dirname,'../godot/vehicles/'+id+'.ovvehicle'))),v=JSON.parse(raw),hash=crypto.createHash('sha256').update(raw).digest('hex');
 assert.equal(hash,expected[index]);assert.equal(v.source,'01c229da6d460ff7797189dfcfc7f46462d09f23');assert.equal(v.mission,'first_sat');
 catalog[id]={index,id,package:hash,name:v.name,design:v.design,fm:v.fm,body:v.body,launchMass:v.launchMass};
}
fs.writeFileSync(process.argv[2],JSON.stringify(catalog,null,2)+'\n');
