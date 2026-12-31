// Run in a clean disposable integration worktree. No writes without --apply.
const fs = require('node:fs'), path = require('node:path');
const git = (...args) => require('node:child_process').execFileSync('git', args, {encoding:'utf8'}).trim();
const base = '9cb5b33378d31dbfae90c2422d2b7ddde4ee7402';
const names = ['part-art.js','rocket-kit.js','fairing-kit.js'];
process.chdir(git('rev-parse','--show-toplevel'));
const changes = [];
for (const name of names) {
  const dst = 'assets/'+name, src = path.join(__dirname,dst);
  const before = git('rev-parse',base+':'+dst), incoming = git('hash-object',src);
  if (!fs.lstatSync(dst).isFile() || !fs.lstatSync(src).isFile()) throw Error('Unexpected file type '+dst);
  const current = git('hash-object',dst);
  if (current === incoming) { console.log('Already present',dst); continue; }
  if (current !== before || git('rev-parse','HEAD:'+dst)!==before || git('rev-parse',':'+dst)!==before)
    throw Error('Local or upstream changes in '+dst+'. Reconcile by part ID before proceeding.');
  changes.push({src,dst});
}
if (process.argv.includes('--apply')) {
  if (git('status','--porcelain','--untracked-files=no')) throw Error('Use a clean worktree.');
  if (['main','master'].includes(git('branch','--show-current'))) throw Error('Use an integration branch.');
  for (const {src,dst} of changes) fs.copyFileSync(src,dst);
  console.log('Copied',changes.length,'files. Review the unstaged diff.');
} else console.log('Preview only. Eligible files',changes.map(x=>x.dst));
