// @ov-test-mode standalone
// Standalone: the release is one file that needs nothing from the internet.
const fs=require('fs'), path=require('path'), R=path.join(__dirname,'..'), {createBuildArtifacts}=require('../build.js'); let pass=0, fail=0; const check=(n,c)=>{ if(c) pass++; else{ fail++; console.log('FAIL:',n); } };
const art=createBuildArtifacts(R), of=n=>art.find(a=>a.name===n).contents.toString('utf8'), rel=of('orbital-ventures.html'), dev=of('index.html');
for(const [name,h] of [['release',rel],['dev page',dev]]){ check(`${name}: no script, style, image or module comes from the web`,!/<(?:script|link|img|iframe)\b[^>]*(?:src|href)=["'](?:https?:)?\/\//i.test(h.replace(/<script>[\s\S]*?<\/script>/g,''))&&!/import\(\s*['"]https?:/.test(h)); check(`${name}: no CDN is named`,!/jsdelivr|unpkg|cdnjs/.test(h)); }
check('the release loads no separate script at all',!/<script src=/.test(rel)); check('the dev page reads both libraries from vendor/',/src="vendor\/phaser\.min\.js"/.test(dev)&&/src="vendor\/three\.min\.js"/.test(dev));
for(const f of ['phaser.min.js','three.min.js']){ const s=fs.readFileSync(path.join(R,'vendor',f),'utf8'); check(f+' is in the release, whole',rel.includes(s)); check(f+' keeps its licence',/MIT License/i.test(s.slice(0,400))); check(f+' cannot close its own script tag',!/<\/script/i.test(s)); }
const src=fs.readdirSync(path.join(R,'src')).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(R,'src',f),'utf8')).join('\n'); check('the game itself never fetches from the web',!/(?:fetch|import|\.open|\.load)\(\s*['"`]https?:/.test(src));
const w={}; new Function('window',fs.readFileSync(path.join(R,'vendor/three.min.js'),'utf8')+';window.T=__OV_THREE__;')(w); check('Three.js is the pinned version and complete',w.T.REVISION==='185'&&!!w.T.WebGLRenderer&&!!w.T.Scene&&!!w.T.ShaderChunk);
console.log(pass+'/'+(pass+fail)+' checks passed'); process.exit(fail?1:0);
