/* ---------- OV-F1: what a fuel is ----------
   One row for each propellant, and an engine says which one it burns (ENGINES[x].fuel). How large and heavy a tank is, what boils away, what it costs, how the flame looks and which craft can share their tanks all come from here; nothing else may guess it from a name.
   of: what is in the tanks, each with its weight by parts and its density in kg a cubic metre, as it is carried; the density of the whole follows from that.
   boil: how fast it boils away in space, against liquid hydrogen. lights: catches fire by itself when its two parts meet. cat: one part breaks up into hot gas on a catalyst, and that gas lights the other. poison: crews need suits. price: $M a tonne. flame: a row of PLUMES and ENGINE_PLUME_STYLES. skin, bell: how its tank and engine look on a ship of your own.
   Densities: Dunn's table (National Space Society) for hydrogen and methane, and the usual handbook figures. Mixtures: what the engines named in the game really ran on. Prices: relative to kerosene and oxygen they follow the lists of the US Defense Logistics Agency, which charged some 60 to 180 dollars a pound for hydrazine fuels and 3 to 4 for liquid hydrogen; the steps here are milder than those, because fuel was cheaper when it was made in bulk.
   Kerosene and oxygen is the measure: a rocket that burns it weighs, costs and measures what it always did. */
const FUELS={
  alcolox:{name:'Ethanol/LOX',say:'alcohol and oxygen',short:'Alcohol/LOX',of:[['alcohol, a quarter water',1,860],['liquid oxygen',1.25,1141]],boil:.4,price:.02,flame:'kerolox',skin:'steel',bell:'warm',find:'alcohol'},
  kerolox:{name:'RP-1/LOX',say:'kerosene and oxygen',short:'RP-1/LOX',of:[['kerosene',1,810],['liquid oxygen',2.27,1141]],boil:.4,price:.02,flame:'kerolox',skin:'steel',bell:'warm',find:'kerosene'},
  acid:{name:'UDMH/IRFNA',say:'UDMH and nitric acid',short:'UDMH/IRFNA',of:[['UDMH',1,790],['red fuming nitric acid',2.57,1570]],boil:0,lights:true,poison:true,price:.05,flame:'hypergolic',skin:'foil',bell:'storable',find:'storable hypergolic nitric acid udmh'},
  aerozine:{name:'Aerozine 50/N₂O₄',say:'storable propellant',short:'Aerozine/N₂O₄',of:[['Aerozine 50',1,900],['nitrogen tetroxide',1.6,1440]],boil:0,lights:true,poison:true,price:.08,flame:'hypergolic',skin:'foil',bell:'storable',find:'storable hypergolic'},
  aniline:{name:'Aniline/RFNA',say:'aniline and nitric acid',short:'RFNA/Aniline',of:[['aniline and furfuryl alcohol',1,1030],['red fuming nitric acid',2.65,1550]],boil:0,lights:true,poison:true,price:.05,flame:'hypergolic',skin:'foil',bell:'storable',find:'storable hypergolic nitric acid'},
  htp:{name:'RP-1/HTP',say:'kerosene and peroxide',short:'RP-1/HTP',of:[['kerosene',1,810],['hydrogen peroxide, 85%',8,1370]],boil:0,cat:true,price:.03,flame:'hydrolox',skin:'steel',bell:'warm',find:'peroxide htp kerosene storable'},
  udmhlox:{name:'UDMH/LOX',say:'UDMH and oxygen',short:'UDMH/LOX',of:[['UDMH',1,790],['liquid oxygen',1.5,1141]],boil:.4,poison:true,price:.045,flame:'hypergolic',skin:'steel',bell:'warm',find:'udmh'},
  udmhnto:{name:'UDMH/N₂O₄',say:'UDMH and nitrogen tetroxide',short:'UDMH/N₂O₄',of:[['UDMH',1,790],['nitrogen tetroxide',2.67,1440]],boil:0,lights:true,poison:true,price:.075,flame:'hypergolic',skin:'foil',bell:'storable',find:'storable hypergolic udmh'},
  hydrolox:{name:'LH₂/LOX',say:'hydrogen and oxygen',short:'LH₂/LOX',of:[['liquid hydrogen',1,70.8],['liquid oxygen',5.5,1141]],boil:1,price:.035,flame:'hydrolox',skin:'foam',bell:'cold',find:'hydrogen'},
  methalox:{name:'CH₄/LOX',say:'methane and oxygen',short:'CH₄/LOX',of:[['liquid methane',1,423],['liquid oxygen',3.6,1141]],boil:.5,price:.02,flame:'methalox',skin:'steel',bell:'warm',find:'methane'},
  solid:{name:'Solid propellant',say:'solid propellant',short:'Solid',of:[['solid propellant',1,1750]],boil:0,stored:true,price:.03,flame:'solid',skin:'steel',bell:'solid',find:'solid'},
  hydrogen:{name:'LH₂, reactor-heated',say:'hydrogen',short:'LH₂',of:[['liquid hydrogen',1,70.8]],boil:1,price:.08,flame:'hydrolox',skin:'foam',bell:'reactor',find:'hydrogen'},
  xenon:{name:'Xenon',say:'xenon',short:'Xe',of:[['xenon under high pressure',1,1500]],boil:0,stored:true,price:.5,flame:'electric',skin:'gas',bell:'ion',find:'xenon'},
  dhe3:{name:'Deuterium/helium-3',say:'deuterium and helium-3',short:'D–He₃ plasma',of:[['deuterium and helium-3, frozen',1,140]],boil:.2,stored:true,price:1,flame:'fusion',skin:'foam',bell:'torch',find:'fusion'}
};
const FUEL_MEASURE='kerolox';
/* The fuel of an engine, or a row by its own name. */
const fuelOf=x=>FUELS[x]||FUELS[(ENGINES[x]||{}).fuel]||FUELS[FUEL_MEASURE];
const fuelKey=x=>FUELS[x]?x:(ENGINES[x]||{}).fuel||FUEL_MEASURE;
/* kg a cubic metre, all parts together. */
function fuelDense(x){ const f=fuelOf(x); return f.rho||(f.rho=f.of.reduce((a,p)=>a+p[1],0)/f.of.reduce((a,p)=>a+p[1]/p[2],0)); }
/* How much room a tonne takes, against kerosene and oxygen. */
const fuelRoom=x=>fuelDense(FUEL_MEASURE)/fuelDense(x);
/* How much heavier a tank is than one that carries as many tonnes of kerosene and oxygen. A light fuel needs a larger tank, but a larger tank holds less weight and can be thinner, so it does not grow in step: a third stage of a Saturn V comes out right. Denser fuels gain nothing here. `stored`: in a casing or a pressure bottle, whose weight does not follow the room. */
const fuelTank=x=>fuelOf(x).stored||fuelRoom(x)<1.05?1:Math.pow(fuelRoom(x),.4);
const fuelPrice=(x,t)=>fuelOf(x).price*(t||0);
/* What is lost in a month in space, of all that is there. */
const fuelBoils=x=>!ENGINES[x]&&!FUELS[x]?0:fuelOf(x).boil*(state.research.cryo_boiloff_control?BOILOFF_RATE_CONTROLLED:BOILOFF_RATE_BASE);
/* How long it keeps in space, in words. */
const fuelKeeps=x=>{ const b=fuelOf(x).boil; return b>=.9?'high boil-off':b>0?'low boil-off':'storable, no boil-off'; };
/* A tank remembers what it was made for, so that it keeps its size when it is lifted off the engine that burns it. Writes it on the tanks of a build. */
function fuelStamp(build){ for(const p of build.parts){ const d=partDef(p.defId); if(!d||!d.phys||!d.phys.propMass||d.engId) continue; let u=p.uid; for(let i=0;i<40;i++){ const l=build.links.find(q=>q.parent===u&&q.parentNode==='bot'), c=l&&buildPart(build,l.child), e=c&&partDef(c.defId); if(!c||!e||e.phys.isDecoupler) break; if(e.engId){ p._fuel=fuelKey(c._engOverride||e.engId); break; } u=c.uid; } } return build; }
