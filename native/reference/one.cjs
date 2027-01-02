// Separate Node process for every drop, including each repeat.
const fs = require('node:fs'), path = require('node:path');
const [id, mode, output] = process.argv.slice(2);
const read = name => fs.readFileSync(name,'utf8');
const script = [read('tests/harness.js'), read('build/game.js'), read(path.join(__dirname,'scenario.js')),
  `newGame();
   if (ovMode==='map') new Function('window', require('node:fs').readFileSync('assets/ground-map-moon.js','utf8'))(window);
   return {saveVersion:SAVE_VERSION, drop:lunarDrop(ovId,ovMode==='map')};`].join('\n');
const result = new Function('require','ovId','ovMode',script)(require,id,mode);
fs.writeFileSync(output,JSON.stringify(result,(key,x)=>{
  if(typeof x==='number' && !Number.isFinite(x)) throw Error('Non-finite '+key);
  return x;
})+'\n');
