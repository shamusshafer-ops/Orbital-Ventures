const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict');
const [checkout,target,mode]=process.argv.slice(2),root=path.resolve(checkout),here=__dirname,read=p=>fs.readFileSync(path.join(root,p),'utf8'),own=p=>fs.readFileSync(path.join(here,p),'utf8');
assert.equal(cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),'01c229da6d460ff7797189dfcfc7f46462d09f23');
assert.equal(cp.execFileSync('git',['status','--porcelain','--','src','tests','build','build.js'],{cwd:root,encoding:'utf8'}).trim(),'');
cp.execFileSync(process.execPath,['build.js','--check'],{cwd:root,stdio:'inherit'});
const code=read('tests/harness.js')+'\n'+read('build/game.js')+'\nconst G6Hardware='+own('hardware.json')+';\nconst G6Body='+JSON.stringify(JSON.parse(own('../bridge-v2/catalog.json')).first_sat.body)+';\nconst G6References='+own('reference.json')+';\n'+own('core.js');
if(mode==='node')fs.writeFileSync(target,code+'\n'+own('test.cjs'));
else if(mode==='html'){
 const worker='const global=globalThis;\n'+code+'\n'+own('worker.js');
 fs.writeFileSync(target,own('lab.html').replace('/*WORKER_SOURCE*/',()=>JSON.stringify(worker).replace(/</g,'\\u003c')));
}else throw Error('mode');
