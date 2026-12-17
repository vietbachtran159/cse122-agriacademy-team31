const assert=require("node:assert/strict");
const store=new Map();
global.window={localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}};
for (const name of ["data","events","simulation","save","field","ui"]) require("../js/modules/tomato-"+name+".js");
const {Sim:S,Save,Field,UI}=window.VuonAo;
const create=(seed=17,soilType="phu-sa")=>S.createSeason({seed,soilType});
let s=create();
s.day=43;s.growth=38.72;s.inventory.water=65;
assert(Save.saveCurrent(s));
assert.equal(Save.loadCurrent().growth,38.72);
assert.equal(Save.validateState({...s,growth:-1}),null);
let money=s.money;
assert(S.buySupply(s,"water").ok);
assert.equal(s.inventory.water,100);
assert.equal(money-s.money,5600);
assert(!S.buySupply(s,"water").ok);
s.hidden.pest=99;s.hidden.disease=70;
assert(!S.applyAction(s,"inspect_plant").message.includes("phát hiện sớm"));
s.inventory.pesticide=1;
assert(S.applyAction(s,"pest_control").ok);
assert.equal(s.hidden.disease,70);
assert(s.hidden.pest>60);
assert(S.applyAction(s,"care_fungus").ok);
assert(s.hidden.disease<70);
assert(!S.applyAction(s,"care_fungus").ok);
s.inventory.water=5;
assert(!S.applyAction(s,"water").ok);
assert(S.applyAction(s,"water_small").ok);
assert.equal(s.inventory.water,0);
assert.equal(Field.skip(s,3).days,0);
s=create(); s.weather[0].temp=25;s.weather[0].type="sunny";
assert(Field.skip(s,3).days>0);
const totals={};
for(const soil of window.VuonAo.SOIL_ORDER){
 const scores=totals[soil]={};
 for(let seed=1;seed<=25;seed++){
  s=create(seed,soil);
  for(let k=0;k<71 && s.status==="active";k++){
    assert(Save.saveCurrent(s));let r=Save.loadCurrent();
    assert(r,"reload "+s.day);
    assert.equal(r.growth,s.growth);
    assert.equal(r.events.pending?.id,s.events.pending?.id);
    s=r;
    if(s.events.pending){
      let ev=window.VuonAo.getEvent(s.events.pending.id);
      let priority=seed%5===0?["ignore","skip","rest"]:["manual","bio","cut","quick_drain","skip","rest","deep_water","repair",s.phase===3?"shade":"ignore","ignore"];
      const rank=c=>priority.includes(c.id)?priority.indexOf(c.id):99;
      let choice=[...ev.choices].sort((a,b)=>rank(a)-rank(b)).find(c=>!c.harvestNow&&(!c.disabled||!c.disabled(s))&&c.cost<=s.money);
      assert(S.applyEventChoice(s,choice.id).ok);
    }
    if(s.status!=="active")break;
    if(S.canHarvest(s)&&s.plant.ripeness>=85){S.harvest(s,{});break}
    let act=id=>S.applyAction(s,id);
    if(seed%5!==0){
      act("inspect_plant");
      if(soil==="set" && s.day===1){act("lime");act("drain")}
      if(soil==="cat" && s.soil.moisture<51 && s.phase>=2 && s.inventory.water>=30) act("water");
      if(s.hidden.pest>28){if(!s.inventory.pesticide)S.buySupply(s,"pesticide");act("pest_control")}
      if(s.hidden.disease>25)act("care_fungus");
      if(s.phase===2&&!s.flags.trellis)assert(act("prune").ok);
      if(s.soil.moisture<53){if(s.inventory.water<15)S.buySupply(s,"water");act("water")}
      if(s.soil.nutrients<28){if(!s.inventory.npk)S.buySupply(s,"npk");act("fertilize_npk")}
      if(s.day===16)act("fertilize_organic");
    }
    assert(S.advanceDay(s).ok);
  }
  assert(s.result);assert.equal(s.result.profit,s.result.revenue-s.result.costs.total);
  assert(!UI.resultScreen(s).includes("quả sạch tồn dư"));
  assert(Save.saveCurrent(s));assert(Save.loadCurrent()?.result);
  const key=s.result.harvested?"harvest":s.result.reason;
  scores[key]=(scores[key]||0)+1;
  if(s.result.profit>0)scores.profitable=(scores.profitable||0)+1;
 }
}
console.log(totals);
for (const result of Object.values(totals)) {
 assert(result.harvest>0 && result.dead>0 && result.profitable>0);
}
s=create();
s.health=0;
S.finishUnharvested(s,"dead");
assert(Save.recordResult(s,s.result));
Save.recordResult(s,s.result);
assert.equal(Save.getHistory().length,1);
const report=UI.resultScreen(s);
assert(!report.includes("Cây luôn khỏe mạnh"));
assert(report.includes("0 / 0 quả"));
s=create();
s.soil.moisture=96;
S.endDay(s);
assert(s.issues.waterlog.days>0);
s=create();
s.soil.moisture=32;
assert.equal(Field.skip(s,70).days,0);
assert.equal(s.day,1);
console.log("OK");
