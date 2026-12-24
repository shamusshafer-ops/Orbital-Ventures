// The bench's height line. It must agree with the rocket standing in the hangar, at believable sizes.
let pass=0, fail=0; function check(n,c){ if(c) pass++; else{ fail++; console.log('FAIL:',n); } }
newGame('engineer'); const S=(stages,boosters)=>{ state.stages=stages.map(s=>Object.assign({count:1,dia:1,eng:'a4'},s)); state.boosters=boosters||{eng:null,count:0,prop:0}; state.build=null; resetBenchTransients(); return vehicleScale(); };
const first=vehicleScale(); check('the first rocket is a few metres tall',first.height>5&&first.height<12&&first.wide>1&&first.wide<3);
const big=S([{prop:2100,count:5,eng:'f1_class'},{prop:450,count:5,eng:'hydrolox_up'},{prop:107,eng:'hydrolox_up'}]); check('a Saturn V class rocket is about 110 m, not 2 km',big.height>95&&big.height<125&&big.wide>7&&big.wide<12);
check('three stages, first to fire first, biggest at the bottom',big.stages.length===3&&big.stages[0]>big.stages[1]&&big.stages[1]>big.stages[2]&&big.stages.reduce((a,b)=>a+b,0)<big.height);
check('more propellant, taller',S([{prop:80}]).height>S([{prop:10}]).height); check('a wider tank is shorter',S([{prop:40,dia:1.4}]).stages[0]<S([{prop:40,dia:.8}]).stages[0]); check('and wider',S([{prop:40,dia:1.4}]).wide>S([{prop:40,dia:.8}]).wide);
const plain=S([{prop:40}]), strapped=S([{prop:40}],{eng:'solid_castor',count:2,prop:5}); check('strap-ons do not widen the figure',plain.wide===strapped.wide);
check('it matches the hangar',Math.abs(hangarNow().height-vehicleScale().height)<1e-9);
const b=benchBuild(), t=subTargets(b,newSub('tank_std'))[0]; benchReplace(placeSub(b,t,newSub('tank_std'))); check('also when built from several tanks',Math.abs(hangarNow().height-vehicleScale().height)<1e-9);
const shown=vehicleScale().height, eng=benchBuild().parts.find(p=>p.defId==='engine_a4').uid; benchReplace(takeSub(benchBuild(),eng).build); check('an unfinished rocket still shows the flown one',vehicleScale()!==null&&vehicleScale().height>0&&vehicleScale().stages.length===1);
S([{prop:8}]); check('line',/Vehicle scale: \d+ m tall · [\d.]+ m across</.test(vehicleScaleHTML())); S([{prop:20},{prop:8}]); check('line with stages',/\(stage 1: \d+ m, stage 2: \d+ m\)/.test(vehicleScaleHTML())); state.stages=[]; state.build=null; check('no rocket, no line',vehicleScaleHTML()==='');
console.log(pass+'/'+(pass+fail)+' checks passed'); process.exit(fail?1:0);
