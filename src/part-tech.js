/* ---------- What parts are made of, and how clever they are (OV-B2b) ----------
   Shared by the outside of the rocket and the lander workshop, and meant for payloads and stations too.
   A part says what it is: of:'frame' is structure, of:'wire' is electronics, neither is an engine or a plain supply.
   Structure is a choice made for each design, because the newest material is dear at first: {parts, mat}. No `mat` is plain metal, which is
   what every older design was, so nothing changes until the player chooses. Electronics simply come with the research: nobody fits an older box.
   RULE: partMade() is the only place research changes a part. */
const PART_MATERIALS={
  metal:{name:'Plain metal',mass:1,strong:1,price:1,about:'Steel and plain aluminium. Heavy, cheap, and always to hand.'},
  alloy:{name:'Welded alloy',mass:.84,strong:1.12,price:1.3,research:'alloy_tanks',about:'Better aluminium, welded and not riveted.'},
  composite:{name:'Composite',mass:.62,strong:1.35,price:2.8,research:'composite_isogrid_structures',about:'Machined ribs and wound fibre.'},
  carbon:{name:'Carbon fibre',mass:.45,strong:1.7,price:5.5,research:'advanced_composite_structures',about:'The lightest and toughest there is.'}};
/* price rises with the first transistors, then falls for good. use: power drawn. good: how much more the same box can do. */
const PART_ELECTRONICS=[
  {name:'Valves and relays',mass:1,use:1,price:1,good:1},
  {name:'Transistors',mass:.6,use:.65,price:1.2,good:1.04,research:'digital_computer'},
  {name:'Integrated circuits',mass:.36,use:.42,price:.85,good:1.08,research:'redundant_avionics'},
  {name:'Microprocessors',mass:.2,use:.25,price:.5,good:1.12,research:'autonomous_navigation'}];
/* What is left of a new material's extra price once the shop floor has learned to work it. */
const PART_MAKING=[['cad_manufacturing',.7],['additive_manufacturing',.5],['automated_factory',.35]];
const partKnown=id=>!id||!!(state.research&&state.research[id]);
const partMat=id=>PART_MATERIALS[id]?id:'metal';
const partWire=()=>PART_ELECTRONICS.reduce((n,e,i)=>partKnown(e.research)?i:n,0);
const partMaking=()=>PART_MAKING.reduce((n,[id,k])=>partKnown(id)?Math.min(n,k):n,1);
const partPrice=(mat,making)=>1+(PART_MATERIALS[partMat(mat)].price-1)*(making==null?partMaking():making);
const partBestMat=()=>Object.keys(PART_MATERIALS).filter(id=>partKnown(PART_MATERIALS[id].research)).pop();
const _partMade=new Map();
/* One part as it can be built today: a copy of its entry with `id`, and its weight, price, strength and power as they now are. */
function partMade(table,id,mat){
  const d=table[id]; if(!d) return null; const m=partMat(mat), w=partWire(), k=partMaking(), key=[id,m,w,k].join(); let t=_partMade.get(table); if(!t) _partMade.set(table,t={}); if(t[key]) return t[key];
  const o=Object.assign({},d,{id,strong:1,light:1}), by=(f,...ks)=>ks.forEach(q=>{ if(o[q]) o[q]*=f; });
  if(d.of==='frame'){ const M=PART_MATERIALS[m]; o.strong=M.strong; o.light=M.mass; by(M.mass,'mass'); by(partPrice(m,k),'cost'); by(M.strong,'tol','hold','brace','holds'); }
  else if(d.of==='wire'){ const E=PART_ELECTRONICS[w]; by(E.mass,'mass'); by(E.price,'cost'); by(E.use,'use'); by(E.good,'work'); }
  return t[key]=o;
}
/* A part's name inside a sentence: names are written as sentences are, so only the first letter changes, and not that of a name or of letters like RCS and CO₂. */
const partLow=n=>/^(RCS|CO₂|X-ray|Whipple|Stirling|Geiger|[A-Z][A-Z])/.test(n)?n:n.charAt(0).toLowerCase()+n.slice(1);
const partPct=x=>Math.round(Math.abs(x)*100)+'%';
const partMatText=id=>{ const M=PART_MATERIALS[id]; return M.price===1?M.about:`${M.about} ${partPct(1-M.mass)} lighter and ${partPct(M.strong-1)} stronger than plain metal, at ${partPrice(id).toFixed(1)} times the price${partMaking()>.36&&M.price>2?'. Better factories bring that down':''}.`; };
const partNeeds=d=>`Needs ${((RESEARCH.find(r=>r.id===d.research)||{}).name||d.research||'').replace(/&amp;/g,'&')}.`;
/* The choice, for any workshop. `pick` is the name of a function that takes a material. */
function partMatHTML(at,pick,title){
  at=partMat(at); const M=PART_MATERIALS[at], said=M.price===1?M.about:`${partPct(1-M.mass)} lighter, ${partPct(M.strong-1)} stronger, ${partPrice(at).toFixed(1)} times the price.`;
  return `<h3>${title||'Made of'}</h3><div class="shop-tabs">${Object.entries(PART_MATERIALS).map(([id,M])=>{ const open=partKnown(M.research); return `<button type="button" class="${id===at?'on':''}" aria-pressed="${id===at}" ${open?'':'disabled'} title="${esc(open?M.about:partNeeds(M))}" onclick="${pick}('${id}')"><i class="made made-${id}"></i>${M.name}</button>`; }).join('')}</div><p class="dim part-tech" title="${esc(partMatText(at))}">${esc(said)}</p>`;
}
function partWireHTML(){ const E=PART_ELECTRONICS[partWire()]; return `<p class="dim part-tech" style="margin-top:8px">Electronics: ${partLow(E.name)}${partWire()?`. Instruments weigh ${partPct(E.mass)} of what they first did and draw ${partPct(E.use)} of the power`:''}.</p>`;
}

/* --- what each material looks like: drawn in the shader, on the part's own shape (the `skin` attributes landGeo adds) --- */
const PART_SKINS={
  /* painted panels and rivets, over whatever colour the part is painted */
  metal:`vec2 g=abs(fract(u/.55)-.5)*.55, r=abs(fract(u/.11)-.5)*.11; float seam=1.-smoothstep(.0,.012+fw,.275-max(g.x,g.y)), row=step(.195,max(g.x,g.y))*(1.-step(.262,max(g.x,g.y))), dot_=row*(1.-smoothstep(.014,.022+fw,length(r))); diffuseColor.rgb*=1.-near*(.30*seam+.26*dot_);`,
  /* bare brushed aluminium and weld beads */
  alloy:`float s=ph(vec2(floor(u.x/.012),floor(u.y/.5)))*.6+ph(vec2(floor(u.x/.045),3.))*.4, w=abs(fract(u.y/.8)-.5)*.8; float bead=1.-smoothstep(.014,.024+fw,.4-w); diffuseColor.rgb=vec3(.40,.455,.52)*(.86+.24*mix(.5,s,near))*(1.-.3*bead*near); sR=.34+.14*s; sM=.4;`,
  /* fibre wound both ways under resin */
  composite:`vec2 d=vec2(u.x+u.y,u.x-u.y)*.7071; vec2 b=fract(d/.13); float over=step(.5,fract((floor(d.x/.13)+floor(d.y/.13))*.5)), e=over>.5?b.x:b.y, band=smoothstep(.0,.14,e)*smoothstep(1.,.86,e); diffuseColor.rgb=mix(vec3(.50,.37,.17),mix(vec3(.31,.2,.075),over>.5?vec3(.62,.48,.23):vec3(.52,.37,.15),band),near); sR=.42; sM=.0;`,
  /* black twill */
  carbon:`vec2 c=u/.075, i=floor(c), f=fract(c); float t=step(1.5,mod(i.x+i.y,4.)), e=t>.5?f.x:f.y, sheen=.35+.65*sin(3.1416*e); diffuseColor.rgb=mix(vec3(.026,.028,.032),mix(vec3(.010,.011,.013),t>.5?vec3(.075,.08,.09):vec3(.03,.032,.037),sheen),near); sR=t>.5?.24:.36; sM=.25;`};
/* Give a material the look of what it is made of. `size`: metres to one unit of the part. Keeps any shader change already on it. */
function partSkin(m,mat,size){
  mat=partMat(mat); const was=m.onBeforeCompile, key=m.customProgramCacheKey, had=Object.prototype.hasOwnProperty.call(m,'onBeforeCompile');
  m.onBeforeCompile=function(q,r){ if(had) was.call(this,q,r);
    q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 skin; attribute vec3 skinN; varying vec3 vSkin; varying vec3 vSkinN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSkin=skin; vSkinN=skinN;');
    q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSkin; varying vec3 vSkinN; float ph(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }')
      .replace('#include <color_fragment>',`#include <color_fragment>\nfloat sR=-1., sM=-1.; { vec3 k=vSkin*${size.toFixed(2)}, n=abs(vSkinN); vec2 u=n.x>n.z&&n.x>n.y?k.zy:n.z>n.y?k.xy:k.xz; float fw=length(fwidth(k)), near=1.-smoothstep(.03,.11,fw); ${PART_SKINS[mat]} }`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(sR>=0.) roughnessFactor=sR;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(sM>=0.) metalnessFactor=sM;'); };
  m.customProgramCacheKey=()=>(had&&key?key.call(m):'')+'made:'+mat+size; return m;
}
/* The kit's materials for a structural part. `make` builds the nth one afresh; paint, struts and panels take the look, glass, foil and trim do not. */
const partSkinned=(names,base,make,mat,size,amber)=>names.map((n,i)=>/^(white|grey|silver)$/.test(n)||amber&&n==='amber'?partSkin(make(i),mat,size):base[i]);

/* --- what a research project opens, for the Research screen --- */
const partShops=()=>[['Rocket',OUT_PARTS,typeof outKit==='function'&&outKit()],['Lander',LANDER_PARTS,landerKitArt()],['Lander',LANDER_BASES,landerKitArt()],['Lander',LANDER_CABINS,landerKitArt()],['Satellite',CRAFT_BODIES,craftKitArt()],['Satellite',CRAFT_PARTS,craftKitArt()]];
const _techParts={};
function techParts(id){ return _techParts[id]||(_techParts[id]=partShops().flatMap(([on,table,kit])=>Object.entries(table).filter(([,d])=>d.research===id).map(([k,d])=>({id:k,on,name:d.name,about:d.about,img:kit&&kit.thumbs&&kit.thumbs[k]||''})))); }
/* And what it does for the parts you have. */
function techPartGains(id){
  const out=[], M=Object.values(PART_MATERIALS).find(x=>x.research===id), i=PART_ELECTRONICS.findIndex(x=>x.research===id), n=PART_MAKING.findIndex(x=>x[0]===id);
  if(M) out.push(`${M.name} for rocket and lander parts: ${partPct(1-M.mass)} lighter and ${partPct(M.strong-1)} stronger than plain metal, at ${M.price} times the price when new.`);
  if(i>0){ const a=PART_ELECTRONICS[i-1], b=PART_ELECTRONICS[i]; out.push(`${b.name}: instruments ${partPct(1-b.mass/a.mass)} lighter, drawing ${partPct(1-b.use/a.use)} less power, ${b.price>a.price?`${partPct(b.price/a.price-1)} dearer at first`:`and ${partPct(1-b.price/a.price)} cheaper`}.`); }
  if(n>=0) out.push(`Cheaper composite and carbon parts: the extra they cost falls to ${partPct(PART_MAKING[n][1])} of what it was when new.`);
  return out;
}
function techPartsHTML(id){
  const list=techParts(id), gains=techPartGains(id); if(!list.length&&!gains.length) return '';
  return `<div class="tech-parts"><h3>For your builders</h3>${gains.map(g=>`<p>${esc(g)}</p>`).join('')}${list.map(p=>`<div class="tech-part">${p.img?`<img alt="" src="${p.img}">`:''}<div><b>${esc(p.name)}</b> <span class="dim">${p.on}</span><p>${esc(p.about)}</p></div></div>`).join('')}</div>`;
}
const techPartNames=id=>techParts(id).map(p=>partLow(p.name)).join(', ');
