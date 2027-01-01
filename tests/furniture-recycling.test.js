import test from 'node:test';
import assert from 'node:assert/strict';
import { assemblyTrial } from '../src/living-trial.js';
import { trialStore } from '../src/contract-trial.js';
import { storage, validMailSave } from '../src/save.js';
import { furnitureList, spareFurniture, saleQuote, settleSale } from '../src/recycling.js';
import { salvage } from '../src/workshop.js';
import { supplyCases } from '../src/supplies.js';
import { rackCapacity, stackLimit } from '../src/warehouse.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';
import { lessonFor } from '../src/field-guide.js';

const accept=()=>true;
const all=s=>furnitureList(s).map(r=>({key:r.key,n:r.count}));
const amount=(s,k)=>s.home[k]+s.hero[k];

test('工作台批量拆解只扣收納家具，保留手持、已放置與未選取的物件，整單只存一次',()=>{
  const s=assemblyTrial(true),mem=trialStore(),save=storage(()=>mem,assert.fail);
  s.hero.carry={id:'手中',type:'box',x:420};
  const before=structuredClone(s),rows=furnitureList(s),order=spareFurniture(rows);
  const q=saleQuote(s,order,'furniture');
  assert.deepEqual([q.count,q.wood,q.gear],[17,15,5]);
  assert.deepEqual(s,before);
  let writes=0;
  assert.ok(settleSale(s,order,'furniture',next=>{writes++;return save.write(next);},q));
  assert.equal(writes,1);
  assert.deepEqual(s.hero.carry,before.hero.carry);
  assert.deepEqual(s.elevator,before.elevator);
  assert.equal(s.home.marketStamp,1);
  assert.equal(s.home.elevatorCoins,before.home.elevatorCoins);
  assert.equal(s.home.packed.length,5);
  assert.equal(s.home.packed.find(o=>o.type==='generator').grade,3);
  assert.equal(amount(s,'wood'),amount(before,'wood')+15);
  assert.equal(amount(s,'gear'),amount(before,'gear')+5);
  assert.deepEqual(spareFurniture(furnitureList(s)),[]);
  const loaded=save.read();
  assert.deepEqual(loaded.home.packed,s.home.packed);
  assert.equal(settleSale(loaded,order,'furniture',assert.fail,q),false);
});
test('留一件會跳過損壞品，先留可用高品級、同級高耐久，單件不選',()=>{
  const s=assemblyTrial(true);
  s.home.packed=[[4,0],[1,11],[2,3],[2,17],[2,17]].map(([grade,life],i)=>({type:'generator',x:290,id:i,grade,life}));
  s.home.packed.push({type:'chair',x:300});
  assert.ok(settleSale(s,spareFurniture(furnitureList(s)),'furniture',accept));
  assert.deepEqual(s.home.packed.map(i=>[i.type,i.life]),[['generator',17],['chair',undefined]]);
});
test('野外、工坊編號和手製家具分列，拾荒和機巧師加成與逐件拆解一致',()=>{
  const s=assemblyTrial(true),p=s.hero;
  s.home.manualStorage=true;
  p.traits=[7];p.talent.grades={7:1};p.career.job=4;
  s.home.packed=[{type:'box',id:'工坊-1',x:240},{type:'box',id:'野外',x:250},{type:'box',crafted:true,x:260},
    {type:'bench',id:'工坊-2',x:270},{type:'shelf',id:'野外貨架',x:300}];
  const rows=furnitureList(s),q=saleQuote(s,all(s),'furniture');
  assert.equal(rows.length,4);
  assert.deepEqual(rows.find(r=>r.id==='propbox' && r.made).materials,{wood:1,gear:0});
  assert.deepEqual(rows.find(r=>r.id==='propbox' && !r.made).materials,{wood:3,gear:1});
  const single=structuredClone(s);
  for(const item of single.home.packed){single.hero.carry=item;assert.ok(salvage(single));}
  assert.ok(settleSale(s,all(s),'furniture',accept,q));
  for(const k of ['wood','gear'])assert.equal(s.hero[k],single.hero[k]);
  assert.equal(s.home.packed.length,0);
});
test('整單拒絕負數、超量、重複、混單、越權、缺工作台、報價過期與存檔失敗',()=>{
  const s=assemblyTrial(true),order=all(s),before=structuredClone(s);
  for(const n of [-1,0,1.5,Infinity,NaN,9,'2'])assert.equal(saleQuote(s,[{...order[0],n}],'furniture'),null);
  for(const bad of [[],[null],[...order,order[0]],[...order,{key:'bag-wood',n:1}],[{key:'__proto__',n:1}]])
    assert.equal(settleSale(s,bad,'furniture',assert.fail),false);
  for(const op of ['sell','parts'])assert.equal(settleSale(s,order,op,assert.fail),false);
  for(const change of [t=>t.elevator.items=[],t=>t.elevator.items[0].life=0,t=>t.hero.x=400,t=>t.hero.guild={level:1},
    t=>t.dead=true,t=>t.travel=1,t=>t.duel={},t=>t.hero.wood=Number.MAX_SAFE_INTEGER]){
    const t=structuredClone(s);change(t);
    assert.equal(settleSale(t,order,'furniture',assert.fail),false);
  }
  const line=[{...order[0],n:1}],quote=saleQuote(s,line,'furniture');
  const changed=structuredClone(s);changed.home.packed.shift();
  assert.equal(settleSale(changed,line,'furniture',assert.fail,quote),false);
  assert.equal(settleSale(s,order,'furniture',()=>false),false);assert.deepEqual(s,before);
  s.home.packed.push({type:Object.keys(supplyCases)[0],x:350});
  assert.deepEqual(all(s),order);
});
test('手動存入留在背包，自動存入先釋出格位，超過容量的材料留在背包',()=>{
  for(const manual of [true,false]){
    const s=assemblyTrial(true),h=s.home;
    h.manualStorage=manual;
    h.packed=[{type:'shelf',x:290},{type:'shelf',x:270}];
    for(const k of ['wood','gear','food','water','herb','gem'])h[k]=0;
    h.wood=(rackCapacity(h)-1)*stackLimit;
    const before=structuredClone(s);
    assert.ok(settleSale(s,[{...all(s)[0],n:1}],'furniture',accept));
    assert.equal(s.hero.wood,before.hero.wood+1);assert.equal(s.hero.gear,before.hero.gear+1);
    assert.ok(settleSale(s,all(s),'furniture',accept));
    assert.equal(s.home.wood,before.home.wood+(manual?0:1));
    assert.equal(s.hero.gear,before.hero.gear+2);
    assert.ok(validMailSave({version:25,state:s}));
  }
});
test('第四層工作台教學、回顧和操作說明包含批量拆解',()=>{
  const step=floorCourses.find(c=>c.n===4).steps.find(t=>t.id==='bench');
  assert.equal(noteAction(assemblyTrial(true),step).target,'[data-act="salvage-stock"]');
  for(const line of [step.text,noteAction(assemblyTrial(true),step).line,lessonFor('craft').hint])assert.match(line,/批量拆解家具/);
});
