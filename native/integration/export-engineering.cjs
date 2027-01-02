#!/usr/bin/env node
// One-way, read-only export from Claude's *actual* clean source revision.
// No engineering tables are hand-copied and no campaign save is accessed.
'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [checkout,destination,pin]=process.argv.slice(2);
if(!checkout||!destination||!pin||!/^([0-9a-f]{40})$/.test(pin)) throw Error('usage: node export-engineering.cjs CLEAN_MAIN OUTPUT_DIR EXPECTED_FULL_COMMIT');
const root=path.resolve(checkout),out=path.resolve(destination);
assert(!out.startsWith(root+path.sep)&&out!==root,'output must be outside the owner checkout');
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),pin,'reviewed owner revision required');
assert.equal(git('status','--porcelain','--untracked-files=all','--','src','assets','tests','tools/blender','vendor','build.js'),'','owner input must be clean');
assert(!fs.existsSync(out)||fs.readdirSync(out).length===0,'new empty destination required');
const read=f=>fs.readFileSync(path.join(root,f),'utf8'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const modules=require(path.join(root,'build.js')).MODULES;
assert(Array.isArray(modules)&&modules.includes('fuels.js')&&modules.includes('heat.js')&&modules.includes('rcs.js'));
const body=modules.map(m=>read('src/'+m)).join('');
const kitFiles=['fairing-kit','rocket-kit','craft-kit','release-kit','lander-kit','ship-kit','outpost-kit'].map(x=>'assets/'+x+'.js');
const logic=String.raw`
const assert=require('node:assert/strict');
const sorted=x=>Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b,'en')));
const toPlain=x=>JSON.parse(JSON.stringify(x,(k,v)=>{if(typeof v==='function'||typeof v==='bigint'||typeof v==='number'&&!Number.isFinite(v))throw Error('unsupported non-JSON field '+k);return v;}));
newGame('engineer');hideModal();
const propellants=sorted(Object.fromEntries(Object.entries(FUELS).map(([id,f])=>{
 const density=fuelDense(id),room=fuelRoom(id),tank=fuelTank(id);
 assert(density>0&&room>0&&tank>=1&&f.of.length>0);
 return [id,{name:f.name,components:f.of.map(([name,massParts,densityKgM3])=>({name,massParts,densityKgM3})),densityKgM3:density,volumeFactor:room,tankMassFactor:tank,boiloffRelative:f.boil,priceUsdPerKg:f.price*1000,stored:!!f.stored,hypergolic:!!f.lights,catalyticIgnition:!!f.cat,toxic:!!f.poison,skin:f.skin,bell:f.bell,flame:f.flame}];
})));
const gate={};for(const r of RESEARCH)for(const e of new Set([...(r.effect?.engines||[]),...(r.effect?.engine?[r.effect.engine]:[])])){assert(Object.hasOwn(ENGINES,e),"unknown engine in research "+r.id);(gate[e]=gate[e]||[]).push(r.id);}
const research=sorted(Object.fromEntries(RESEARCH.map(r=>[r.id,{name:r.name,track:r.track,era:r.eraMin??0,requires:r.req||[],effect:toPlain(r.effect||{})}])));
const choice=T=>sorted(Object.fromEntries(Object.entries(T).map(([id,q])=>[id,{name:q.name,dryMassFactor:q.sigmaMult,costFactor:q.costMult,hazardFactor:q.haz,onlyMaterials:q.only??null,requires:q.research??null}])));
const tankStructure={materials:choice(TANK_MATERIALS),walls:choice(TANK_WALLS),domes:choice(TANK_DOMES)};
const engines=sorted(Object.fromEntries(Object.entries(ENGINES).map(([id,e])=>{
 assert.equal(e.id,id);assert(Object.hasOwn(propellants,e.fuel),'unknown explicit fuel '+id);
 return [id,{name:e.name,fuelId:e.fuel,massKg:e.mass*1000,thrustSeaLevelN:e.thrustSL*1000,thrustVacuumN:e.thrustVac*1000,ispSeaLevelS:e.ispSL,ispVacuumS:e.ispVac,gimbalRad:(e.swing||0)*Math.PI/180,minThrottle:e.minThrottle??null,deepThrottle:e.deepThrottle??null,nominalReliability:e.rel,priceUsd:e.cost*1e6,solid:!!e.solid,noThrottle:!!e.noThrottle,chambers:e.chambers??1,vacuumNozzle:!!e.wide,requiresAnyOf:gate[id]||[],availableAtStart:!!e.base,transferOnly:!!e.transferOnly,lowThrust:!!e.lowThrust,solarElectric:!!e.solarElectric,selfPowered:!!e.selfPowered,vanes:!!e.vanes,modeledSpec:!!e.modeledSpec,truth:e.truth??null,sources:e.sources??[]}];
})));
const materials=sorted(Object.fromEntries(Object.entries(HEAT_METAL).map(([id,[specificHeatJkgK,softeningC,latentHeatJkg]])=>[id,{specificHeatJkgK,softeningC,latentHeatJkg}])));
const pieces=sorted(Object.fromEntries(Object.entries(HEAT_PIECES).map(([id,p])=>{
 assert(Object.hasOwn(materials,p.metal));return [id,{name:p.name,materialId:p.metal,skinKgM2:p.skin,faceFactor:p.face,coldFailurePa:p.bears,massShare:p.share,foamEnergyJm2:p.foam||0,wholeRecovery:!!p.whole,multiple:!!p.many}];
})));
const shields=sorted(Object.fromEntries(Object.entries(SHIELDS).map(([id,p])=>[id,{name:p.name,absorbedJkg:p.eats,insulationKgM2:p.soak,maxFluxWm2:p.flux,frameKgM2:p.frame,diameterFactor:p.wide,priceUsdKg:p.price*1e6,requires:p.needs??null}])));
const canopies=sorted(Object.fromEntries(Object.entries(CANOPIES).map(([id,p])=>[id,{name:p.name,clothKgM2:p.kg,maxPressurePa:p.holds,priceUsdKg:p.price*1e6,requires:p.needs??null}])));
const benchParts=sorted(Object.fromEntries(Object.entries(PART_DEFS).map(([id,p])=>[id,{id:p.id,name:p.name,category:p.cat,engineId:p.engId??null,nodes:p.nodes??[],sourcePhys:p.phys??{},definition:toPlain(p)}])));
const outsideParts=sorted(Object.fromEntries(Object.entries(OUT_PARTS).map(([id,p])=>[id,{name:p.name,referenceWidthM:p.w,referenceHeightM:p.h,referenceMassKg:p.mass*1000,referenceFuelKg:(p.fuel||0)*1000,pressureTolerancePa:p.tol==null?null:p.tol*1000,definition:toPlain(p)}])));
const ship=(crew,eng,prop=4)=>({crew,days:20,cap:crew?{shield:60,chute:70*crew+40,brake:0,lift:crew>1}:null,go:eng?{eng,prop}:null,body:DEFAULT_LIVERY.body,accent:DEFAULT_LIVERY.accent});
const nozzleLayouts=[['capsule','capsule',ship(3,'hyper_storable')],['supply','pod',ship(0,'hydrolox_rl10')],['tug','tug',ship(0,'methalox_vac')],['lander','lander',LANDER_STOCK],['suit','suit','jet_2']].map(([id,kind,design])=>{
 const A=rcsNozzles(kind,design);assert(A.list.length>0);
 return {id,kind,design:toPlain(design),gas:A.gas,referenceMidM:A.mid,referenceArmM:A.arm,nozzles:A.list.map(q=>({positionM:q.p,exhaustDirection:q.n,mouthRadiusM:q.r}))};
});
const rcs={shortestPulseS:RCS_PULSE,referenceTranslationMps2:RCS_FULL,referenceAngularAccelerationDegS2:RCS_SPIN,maxNozzles:RCS_MOST,layouts:nozzleLayouts};
const atmosphericGases=toPlain(AIR_GAS);
const catalog={protocol:'ov-engineering-catalog-v1',schema:1,sourceCommit:revision,sourceSaveVersion:SAVE_VERSION,sourceModuleSha256:moduleSha,sourceFiles:sourceHashes,units:{length:'m',mass:'kg',force:'N',time:'s',pressure:'Pa',heatFlux:'W/m2',temperature:'C (absolute radiation uses original 273 K offset)',currency:'USD',angle:'rad except RCS reference angular acceleration; sourcePhys/definition are explicitly original game units'},engineeringSemantics:{engineRatings:"nameplate-whole-engine; flight uses resolved flightPhysicsSpec",rcsReferenceMid:"model origin, not center of mass",rcsReferenceAcceleration:"visual animation only; no thrust rating",benchSourcePhys:"legacy bench coefficients, not measured aerodynamic area"},referenceFuelId:FUEL_MEASURE,boiloff:{basePerMonth:BOILOFF_RATE_BASE,controlledPerMonth:BOILOFF_RATE_CONTROLLED},propellants,engines,thermal:{materials,pieces,tankBurstC:HEAT_BURST,tankWetHeatCapacityJm2K:HEAT_WET,shields,canopies,atmosphericGases},benchParts,outsideParts,research,tankStructure,rcs,assetFiles:assetHashes};
const dip=peri=>{const A=FM_RE+350e3,P=FM_RE+peri*1e3;return ocPlaced(A,0,Math.sqrt(2*FM_MU*P/(A*(A+P))),28.5,20,0);};
function thermalCase(id,kind,crew,engine,fuel,peri,rest=false){
 const a={id:'fixture_'+id,kind,bodyId:'earth',vehicleSnapshot:{ship:ship(crew,engine)},resources:{dry:5,fuel,seats:crew}};
 const B=airBare(a,rest), s=dip(peri), start=ocAt(s,airIn(s)), inputs=[];
 const initial=toPlain({pieces:B.pieces,cap:{kg:B.cap.kg,area:B.cap.area,nose:B.cap.nose},root:B.root??null,tied:B.tied??[]});
 B.cap.each=(L,H,t)=>{inputs.push([t,H,L.alt,L.heat,L.q]);return heatRun(B,L,H,t);};
 const F=airFall(B,start);
 assert(inputs.length>0&&B.off.length>0,'no thermal samples in '+id);
 return {id,kind,periapsisKm:peri,initial,inputs,expected:{events:toPlain(B.off),heat:toPlain(B.heat),finalMassKg:B.cap.kg,finalAreaM2:B.cap.area,finalPieces:toPlain(B.pieces.map(p=>({id:p.id,T:p.T,foam:p.foam,left:p.left,gone:!!p.gone}))),entryEnd:F.E.end??null}};
}
const thermalCases=[thermalCase('wet_pod','pod',0,'hydrolox_rl10',3,60),thermalCase('dry_pod','pod',0,'hydrolox_rl10',0,60),thermalCase('capsule_service','capsule',3,'hyper_storable',2,60,true)];
// Disposable controlled engineering examples. No real save; authoritative resolved stage values from main.
function resolvedReference(id,advanced){
 newGame('engineer');hideModal();
 const grant=id=>{if(state.research[id])return;const r=research[id];assert(r,'unknown research '+id);for(const need of r.requires)grant(need);state.research[id]=true;};
 const stageDesign=[{eng:'rd107',count:2,prop:80,dia:1},{eng:'rd0110',count:1,prop:12,dia:1}];
 for(const st of stageDesign){for(const r of gate[st.eng])grant(r);state.unlocked[st.eng]=true;}
 if(advanced)for(const id of Object.keys(research))grant(id);
 state.activeMission='first_sat';state.stages=stageDesign;state.boosters={count:0,prop:0,eng:'solid_srb'};state.outside=null;state.benchBuild=null;state.build=null;
 state.parts={...defaultParts(),...(advanced?{tank:'alli',wall:'isogrid',dome:'common'}:{})};
 const m=curMission(),v=computeVehicle(),p=flightPhysicsSpec(m,v,{}),b=tankBuild();
 assert(p.stages.length===2&&p.body&&p.body.hulls.length===2&&!p.boosters,'resolved reference requires measured body and 2 core stages');
 return {id,missionId:m.id,researchIds:Object.keys(state.research).filter(k=>state.research[k]).sort(),tankChoice:{material:state.parts.tank,wall:state.parts.wall,dome:state.parts.dome},tankResolved:{structuralMassFactor:b.sigma,costFactor:b.cost},thrustMultiplier:thrustMult(),ispMultiplier:ispMult(),liftoffKg:p.liftoff*1000,payloadKg:p.payload*1000,stages:p.stages.map(s=>({engineId:s.engine,engineCount:s.count,propellantKg:s.prop*1000,dryKg:s.dry*1000,wetKg:s.wet*1000,diameterM:s.diameterM,resolvedThrustSeaLevelN:s.thrustSL*1000,resolvedThrustVacuumN:s.thrustVac*1000,resolvedIspSeaLevelS:s.ispSL,resolvedIspVacuumS:s.ispVac}))};
}
catalog.resolvedReferences=[resolvedReference('basic_rd107',false),resolvedReference('advanced_rd107',true)];
return {catalog:toPlain(catalog),thermalCases:toPlain(thermalCases)};
`;
const sourceHashes=Object.fromEntries(['build.js','tests/harness.js',...modules.map(m=>'src/'+m)].map(f=>[f,hash(fs.readFileSync(path.join(root,f)))]));
const assets=git('ls-files','assets','tools/blender').split('\n').filter(f=>/^(assets\/(rocket-kit|ship-kit|outpost-kit|lander-kit|craft-kit|fairing-kit|release-kit|station-kit|part-art|landing-art)\.js|tools\/blender\/.*\.py)$/.test(f));
const assetHashes=Object.fromEntries(assets.map(f=>{const b=fs.readFileSync(path.join(root,f));return [f,{sha256:hash(b),bytes:b.length}]}));
const run=new Function('require','revision','moduleSha','sourceHashes','assetHashes',[read('tests/harness.js'),read('vendor/three.min.js'),'global.THREE=__OV_THREE__;',body,...kitFiles.map(read),logic].join('\n'));
const {catalog,thermalCases}=run(require,pin,hash(Buffer.from(body)),sourceHashes,assetHashes);
const data=Buffer.from(JSON.stringify(catalog)+'\n');const catalogSha256=hash(data);
const thermal=Buffer.from(JSON.stringify({protocol:'ov-thermal-reference-v1',sourceCommit:pin,catalogSha256,inputColumns:['timeS','stepS','altitudeM','heatFluxWm2','dynamicPressurePa'],cases:thermalCases})+'\n');
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'engineering.ovdata'),data);fs.writeFileSync(path.join(out,'thermal-reference.ovdata'),thermal);
const manifest={protocol:'ov-integration-manifest-v1',sourceCommit:pin,sourceSaveVersion:catalog.sourceSaveVersion,catalogSha256,thermalSha256:hash(thermal),counts:{resolvedReferences:catalog.resolvedReferences.length,research:Object.keys(catalog.research).length,tankMaterials:Object.keys(catalog.tankStructure.materials).length,tankWalls:Object.keys(catalog.tankStructure.walls).length,tankDomes:Object.keys(catalog.tankStructure.domes).length,propellants:Object.keys(catalog.propellants).length,engines:Object.keys(catalog.engines).length,benchParts:Object.keys(catalog.benchParts).length,outsideParts:Object.keys(catalog.outsideParts).length,thermalMaterials:Object.keys(catalog.thermal.materials).length,thermalPieces:Object.keys(catalog.thermal.pieces).length,shields:Object.keys(catalog.thermal.shields).length,canopies:Object.keys(catalog.thermal.canopies).length,rcsLayouts:catalog.rcs.layouts.length,nozzles:catalog.rcs.layouts.reduce((n,x)=>n+x.nozzles.length,0),thermalCases:thermalCases.length,thermalSteps:thermalCases.reduce((n,x)=>n+x.inputs.length,0)}};
fs.writeFileSync(path.join(out,'manifest.ovdata'),JSON.stringify(manifest,null,2)+'\n');
console.log('I1_EXPORT '+JSON.stringify(manifest));
