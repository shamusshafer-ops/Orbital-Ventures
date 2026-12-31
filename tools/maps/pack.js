// OV-X7e, step 4: packs what shrink.py wrote into assets/ground-map-<world>.js. Usage: node tools/maps/pack.js <folder> [world,...]
// The reader is mapReader() in src/maps.js; every map is read back and compared here.
const fs=require('fs'), path=require('path'), root=path.join(__dirname,'..','..'), dir=process.argv[2], src=fs.readFileSync(path.join(root,'src','maps.js'),'utf8'), from=src.indexOf('function mapReader'), mapUnpack=new Function(src.slice(from,src.indexOf('\n}\n',from)+2)+';return (...a)=>{ const R=mapReader(...a); R.go(1e9); return R.O; };')();
function pack(d,w,h,step){
  const out=Buffer.alloc(w*h*3+64); let at=0, acc=0, have=0; const put=(v,n)=>{ for(let i=n-1;i>=0;i--){ acc=acc<<1|(v>>>i&1); if(++have===8){ out[at++]=acc; acc=0; have=0; } } }, A=new Float64Array(16).fill(8), N=new Float64Array(16).fill(1); let up=new Int32Array(w+1), row=new Int32Array(w+1);
  for(let y=0;y<h;y++){ let W=y?up[1]:0, NW=W; for(let x=0;x<w;x++){ const T=y?up[x+1]:W, dg=Math.abs(W-NW)+Math.abs(T-NW), c=dg<8?dg:dg<64?8+(dg>>3):15, p=!y?W:NW>=Math.max(W,T)?Math.min(W,T):NW<=Math.min(W,T)?Math.max(W,T):W+T-NW, v=Math.round(d[y*w+x]/step), e=v-p, q=e<0?-2*e-1:2*e; let k=0; while(k<20&&N[c]*(1<<k)<A[c]) k++;
    const a=q>>k; if(a>=16){ put(65535,16); put(q,20); } else { put((1<<a+1)-2,a+1); if(k) put(q&(1<<k)-1,k); } A[c]+=q; if(++N[c]>64){ A[c]/=2; N[c]/=2; } row[x+1]=v; NW=T; W=v; } [up,row]=[row,up]; } put(0,7); return out.subarray(0,at).toString('base64');
}
const STEP={moon:[8,2],mars:[8,3],mercury:[8,3]}, read=f=>{ const b=fs.readFileSync(path.join(dir,f)); return new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)); };
for(const b of (process.argv[3]||'moon,mars,mercury').split(',')){
  const J=JSON.parse(fs.readFileSync(path.join(dir,b+'.json'))), [S,F]=STEP[b], one=(d,w,h,s,n)=>{ const z=pack(d,w,h,s), t=Date.now(), r=mapUnpack(z,w,h,s); let worst=0; for(let i=0;i<d.length;i++) worst=Math.max(worst,Math.abs(r[i]-d[i])); console.log(b,n,(z.length/1e6).toFixed(2)+' MB,',(z.length*6/d.length).toFixed(2)+' bits a dot, off by',worst,'m at most, read in',Date.now()-t,'ms'); if(worst>s) throw Error('it does not read back'); return z; };
  const Z={w:J.w,h:J.h,k:J.k,step:S,d:one(read(b+'.i2'),J.w,J.h,S,'all'),tiles:J.tiles.map(T=>{ const d=read(`${b}-${T.id}.i2`); let high=-1e9; for(const v of d) high=Math.max(high,v); return Object.assign({},T,{high,step:F,d:one(d,T.w,T.h,F,T.id)}); })};
  fs.writeFileSync(path.join(root,'assets',`ground-map-${b}.js`),`/* made by tools/maps, from USGS data in the public domain */ (window.__OV_GROUND_MAPS__=window.__OV_GROUND_MAPS__||{}).${b}=${JSON.stringify(Z)};\n`);
}
