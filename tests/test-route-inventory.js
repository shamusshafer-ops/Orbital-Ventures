// @ov-test-mode standalone
// OV-C2.1. Every route in the source has a row in docs/company-redesign/ROUTES.md, so none is lost in the shell redesign.
const fs=require('fs'), path=require('path'), root=path.resolve(__dirname,'..');
const doc=fs.readFileSync(path.join(root,'docs/company-redesign/ROUTES.md'),'utf8');
const src=Object.fromEntries(fs.readdirSync(path.join(root,'src')).filter(f=>f.endsWith('.js')).map(f=>[f,fs.readFileSync(path.join(root,'src',f),'utf8')]));
const all=Object.values(src).join('\n'), shell=fs.readFileSync(path.join(root,'src/shell.html'),'utf8');
let pass=0,fail=0;
function check(label,ok){ if(ok) pass++; else {fail++;console.log('FAIL:',label);} }
const section=t=>{ const i=doc.indexOf('\n## '+t); return i<0?'':doc.slice(i,(doc.indexOf('\n## ',i+4)+1||doc.length+1)-1); };
const ids=(text,re)=>[...new Set([...text.matchAll(re)].map(m=>m[1]))];
const between=(text,a,b)=>{ const i=text.indexOf(a); return i<0?'':text.slice(i,text.indexOf(b,i)); };
function cover(kind,found,where,min){
  check(`${kind}: the scan still finds them (${found.length})`,found.length>=min);
  for(const id of found) check(`${kind} ${id} has a row`,where.includes('`'+id+'`'));
}
cover('scene',ids(between(src['sim.js'],'const SCENE_DEFS','\n});'),/\bid:'(\w+)', *label/g),section('Scenes'),6);
cover('retired tab',ids(between(src['sim.js'],'const RETIRED_TABS','};'),/(\w+):'(?:command|commercial)'/g),section('Scenes'),7);
cover('Cape building',ids(src['render.js'],/\{key:'(\w+)', *icon:[^\n]*name:'[^\n]*(?:tab:|act:)/g),section('Cape'),10);
cover('screen',ids(all,/^function ((?:show|open)[A-Z]\w*)\(/gm).filter(f=>!['openNodes'].includes(f)),doc,50);
cover('rail section',ids(shell,/class="rail-acc-btn"[^>]* id="(\w+)"/g),section('Always'),4);
cover('bench tab',ids(between(src['render.js'],'const BENCH_TABS','];'),/key:'(\w+)'/g),section('Bench'),6);
cover('browser preference',ids(all,/localStorage\.\w+\((?:side[^']*)?'(ov_\w+)'/g).filter(k=>!/save|slot|ring|backup/.test(k)),section('Preferences'),10);
const keys=ids(all,/\be\.key(?:\.toLowerCase\(\))?[=!]==?'([^']+)'/g).filter(k=>!/^[A-Z_=]$/.test(k)||k==='D').filter(k=>k!==' '&&!/^[1-9]$/.test(k)&&k!=='d');
cover('shortcut',keys,section('Shortcuts'),10);
// and the reverse: a row must not outlive its route
for(const f of ids(doc,/`((?:show|open)[A-Z]\w*)`/g)) check(`${f} still exists`,new RegExp('^function '+f+'\\(','m').test(all));
console.log(`${pass}/${pass+fail} checks passed`);
process.exit(fail?1:0);
