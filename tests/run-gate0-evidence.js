#!/usr/bin/env node
// Gate 0 durable build/headless evidence. This runner rebuilds ignored generated
// artifacts, executes every headless suite with its correct loading convention,
// runs the blocker quarantine, and writes raw structured results for audit.
const fs=require('fs');
const os=require('os');
const path=require('path');
const {spawn,spawnSync}=require('child_process');
const {evidenceFingerprint}=require('./evidence-fingerprint');

const root=path.resolve(__dirname,'..');
const outputArg=process.argv.includes('--output')?process.argv[process.argv.indexOf('--output')+1]:null;
if(process.argv.includes('--help')){
  console.log('Usage: node tests/run-gate0-evidence.js [--output PATH]');
  process.exit(0);
}
const outputPath=path.resolve(root,outputArg||'docs/evidence/gate0-headless-results.json');
// Execution mode is declared by each suite, not by a list here: a suite whose first line is
// `// @ov-test-mode standalone` runs directly with node (it reads repo files via __dirname/cwd);
// every other suite is concatenated after harness.js + build/game.js. A hand-kept list drifted --
// four Gate 6 suites were bundled by mistake and reported as false failures.
const STANDALONE_DIRECTIVE=/^\/\/\s*@ov-test-mode\s+standalone\b/;
function suiteMode(source){
  const first=String(source).replace(/^\uFEFF/,'').split(/\r?\n/,1)[0];
  return STANDALONE_DIRECTIVE.test(first)?'standalone':'harness';
}
// A suite can exit 0 while reporting a partial pass ("19/22 checks passed", "3 passed, 1 failed");
// exit code alone hid five such suites for several sessions. Any reported count that is not a
// full pass makes the suite a failure regardless of exit code.
function partialPassReport(output){
  const bad=[];
  for(const m of String(output).matchAll(/(\d+)\/(\d+)\b[^\n]*?\bpassed\b/g)) if(m[1]!==m[2]) bad.push(m[0]);
  for(const m of String(output).matchAll(/\b(\d+) passed,\s*(\d+) failed\b/g)) if(m[2]!=='0') bad.push(m[0]);
  return bad;
}

let runSequence=0;
function run(command,args,options={}){
  const started=Date.now();
  const maxBytes=options.maxBytes||32*1024*1024;
  const timeoutMs=options.timeoutMs||180000;
  return new Promise(resolve=>{
    const token=`ov-gate0-capture-${process.pid}-${++runSequence}`;
    const stdoutPath=path.join(os.tmpdir(),`${token}.out`);
    const stderrPath=path.join(os.tmpdir(),`${token}.err`);
    const stdoutFd=fs.openSync(stdoutPath,'wx',0o600);
    const stderrFd=fs.openSync(stderrPath,'wx',0o600);
    let child,spawnError=null,timedOut=false,finished=false,timer=null;
    const cleanup=()=>{
      for(const target of [stdoutPath,stderrPath]){ try{fs.unlinkSync(target);}catch(error){if(error.code!=='ENOENT'&&!spawnError)spawnError=error.message;} }
    };
    const finish=(exitCode,signal)=>{
      if(finished) return;
      finished=true; if(timer) clearTimeout(timer);
      let stdout=Buffer.alloc(0),stderr=Buffer.alloc(0);
      try{ stdout=fs.readFileSync(stdoutPath); stderr=fs.readFileSync(stderrPath); }
      catch(error){ if(!spawnError) spawnError=String(error.message||error); }
      if(stdout.length+stderr.length>maxBytes){
        spawnError=`combined output exceeded ${maxBytes} bytes`;
        stdout=Buffer.alloc(0); stderr=Buffer.alloc(0);
      }
      cleanup();
      resolve({command:[command,...args],exitCode,signal:signal||null,
        elapsedMs:Date.now()-started,stdout:stdout.toString('utf8'),
        stderr:stderr.toString('utf8'),spawnError,timedOut});
    };
    try{ child=spawn(command,args,{cwd:root,env:options.env||process.env,stdio:['ignore',stdoutFd,stderrFd]}); }
    catch(error){ fs.closeSync(stdoutFd); fs.closeSync(stderrFd); spawnError=String(error.message||error); finish(null,null); return; }
    fs.closeSync(stdoutFd); fs.closeSync(stderrFd);
    child.once('error',error=>{ spawnError=String(error.message||error); });
    child.once('close',finish);
    timer=setTimeout(()=>{
      timedOut=true; spawnError=`timed out after ${timeoutMs} ms`; child.kill('SIGKILL');
    },timeoutMs);
  });
}

function gitText(args){
  const result=spawnSync('git',args,{cwd:root,encoding:'utf8'});
  return {exitCode:result.status,stdout:(result.stdout||'').trim(),stderr:(result.stderr||'').trim()};
}

function trackedBytes(dir){
  const result=spawnSync('git',['ls-files','-z',dir],{cwd:root,encoding:'buffer'});
  if(result.status!==0) return null;
  let total=0;
  for(const entry of result.stdout.toString('utf8').split('\0').filter(Boolean)){
    try{ total+=fs.statSync(path.join(root,entry)).size; }catch(error){}
  }
  return total;
}

function worktreeBytes(dir){
  let total=0;
  const visit=current=>{
    for(const entry of fs.readdirSync(current,{withFileTypes:true})){
      const target=path.join(current,entry.name);
      if(entry.isDirectory()) visit(target);
      else if(entry.isFile()) total+=fs.statSync(target).size;
    }
  };
  visit(path.join(root,dir));
  return total;
}

function suiteSummary(output){
  return output.split(/\r?\n/).filter(Boolean).slice(-30);
}

async function main(){
  const evidence={schemaVersion:1,capturedAt:new Date().toISOString(),baseCommit:gitText(['rev-parse','HEAD']),
    worktree:gitText(['status','-sb']),environment:{platform:process.platform,arch:process.arch,
      node:process.version,release:os.release(),hostname:os.hostname()},contentFingerprint:evidenceFingerprint(root),
    commands:{},suites:[],artifacts:{},overall:null};

  evidence.commands.build=await run(process.execPath,['build.js']);
  evidence.commands.buildCheck=await run(process.execPath,['build.js','--check']);
  evidence.commands.buildParity=await run(process.execPath,['tests/test-build-parity.js']);

  const harness=fs.readFileSync(path.join(root,'tests','harness.js'));
  const game=fs.readFileSync(path.join(root,'build','game.js'));
  const tempDir=fs.mkdtempSync(path.join(os.tmpdir(),'ov-gate0-sweep-'));
  try{
    const files=fs.readdirSync(path.join(root,'tests')).filter(name=>/^test-.*\.js$/.test(name)).sort();
    /* --jobs N runs that many harness suites at once. Standalone suites stay one at a time: one rebuilds the game. */
    const jobsAt=process.argv.indexOf('--jobs'), jobs=Math.max(1,jobsAt<0?1:parseInt(process.argv[jobsAt+1],10)||1);
    const runSuite=async name=>{
      let result;
      const source=fs.readFileSync(path.join(root,'tests',name));
      const mode=suiteMode(source);
      if(mode==='standalone'){
        result=await run(process.execPath,[path.join('tests',name)]);
      }else{
        const bundle=path.join(tempDir,name);
        fs.writeFileSync(bundle,Buffer.concat([harness,Buffer.from('\n'),game,Buffer.from('\n'),
          source]));
        result=await run(process.execPath,[bundle]);
      }
      const combined=(result.stdout+result.stderr).trim();
      let classification;
      if(name==='test-progress-unify.js'){
      classification=result.exitCode===0&&!result.signal&&!result.spawnError&&
        combined==='SKIP: F4 forward test (unfinished feature — set RUN_F4=1 to run)\n0/0 checks passed'
          ?'known-skip':(result.exitCode===0?'unexpected-pass':'unexpected-failure');
      }else{
        classification=result.exitCode===0&&!result.signal&&!result.spawnError&&
          partialPassReport(combined).length===0?'pass':'unexpected-failure';
      }
      evidence.suites.push({name,mode,classification,partialPass:partialPassReport(combined),exitCode:result.exitCode,signal:result.signal,
        command:result.command,elapsedMs:result.elapsedMs,summary:suiteSummary(result.stdout+result.stderr),
        stdout:result.stdout,stderr:result.stderr,spawnError:result.spawnError,timedOut:result.timedOut});
    };
    const alone=files.filter(name=>jobs===1||suiteMode(fs.readFileSync(path.join(root,'tests',name)))==='standalone'), pool=files.filter(name=>!alone.includes(name));
    for(const name of alone) await runSuite(name);
    await Promise.all(Array.from({length:jobs},async()=>{ while(pool.length) await runSuite(pool.shift()); }));
    evidence.suites.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
    // Every discovered suite runs exactly once.
    const ran=evidence.suites.map(s=>s.name);
    if(ran.length!==files.length||new Set(ran).size!==ran.length||files.some(f=>!ran.includes(f))){
      throw new Error(`suite accounting mismatch: discovered ${files.length}, recorded ${ran.length}`);
    }
  }finally{
    fs.rmSync(tempDir,{recursive:true,force:true});
  }

  evidence.commands.expectedFailures=await run(process.execPath,['tests/run-expected-failures.js'],{timeoutMs:240000});
  for(const name of ['orbital-ventures.html','index.html','build/game.js']){
    const target=path.join(root,name);
    evidence.artifacts[name]=fs.existsSync(target)?fs.statSync(target).size:null;
  }
  evidence.artifacts.trackedBytes={src:trackedBytes('src'),tests:trackedBytes('tests'),assets:trackedBytes('assets')};
  evidence.artifacts.worktreeBytes={src:worktreeBytes('src'),tests:worktreeBytes('tests'),assets:worktreeBytes('assets')};
  evidence.artifacts.godotPathsPresent=['godot-base-bench','godot-base-bench-src'].filter(name=>fs.existsSync(path.join(root,name)));

  const badSuites=evidence.suites.filter(s=>!['pass','known-red','known-skip'].includes(s.classification));
  const commandMarkers={
    build:output=>output.trim().length>0,
    buildCheck:output=>output.includes('build parity ok'),
    buildParity:output=>output.includes('3/3 build parity checks passed')&&output.includes('2/2 texture-embed split checks passed'),
    expectedFailures:output=>output.includes('Gate 0 quarantine: 0 reproduced, 0 unexpected')
  };
  const commandFailures=['build','buildCheck','buildParity','expectedFailures'].filter(name=>{
    const result=evidence.commands[name], output=result.stdout+result.stderr;
    return result.exitCode!==0||result.signal||result.spawnError||!commandMarkers[name](output);
  });
  evidence.overall={ok:badSuites.length===0&&commandFailures.length===0&&evidence.artifacts.godotPathsPresent.length===0,
    totalSuites:evidence.suites.length,passedSuites:evidence.suites.filter(s=>s.classification==='pass').length,
    knownRedSuites:evidence.suites.filter(s=>s.classification==='known-red').map(s=>s.name),
    knownSkippedSuites:evidence.suites.filter(s=>s.classification==='known-skip').map(s=>s.name),
    badSuites:badSuites.map(s=>s.name),commandFailures};

  fs.mkdirSync(path.dirname(outputPath),{recursive:true});
  fs.writeFileSync(outputPath,JSON.stringify(evidence,null,2)+'\n');
  console.log(`Gate 0 evidence: ${evidence.overall.passedSuites}/${evidence.overall.totalSuites} suites pass; known red ${evidence.overall.knownRedSuites.length}; known skip ${evidence.overall.knownSkippedSuites.length}; unexpected ${badSuites.length}; standalone ${evidence.suites.filter(s=>s.mode==='standalone').length}`);
  for(const s of badSuites) console.log(`  UNEXPECTED ${s.name} [${s.mode}] exit=${s.exitCode}${s.partialPass&&s.partialPass.length?' partial: '+s.partialPass.join('; '):''}`);
  console.log(`Evidence: ${path.relative(root,outputPath)}`);
  process.exitCode=evidence.overall.ok?0:1;
}

main().catch(error=>{ console.error(error.stack||error); process.exitCode=1; });
