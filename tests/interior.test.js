import test from 'node:test';
import assert from 'node:assert/strict';
import { interiorIds } from '../src/interior-data.js';
import { bareInterior, validInterior, interiorQuote, applyInterior } from '../src/interior.js';
import { studioTrial } from '../src/living-trial.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { cabinHappiness } from '../src/happiness.js';
import { DECK, fitsCabin, putAway } from '../src/building.js';
import { provisionAction } from '../src/kitchen.js';
import { successor, step } from '../src/game.js';
import { STEP } from '../src/data.js';
import { workshopMade, hasDevice } from '../src/workshop.js';

const quote=(s,...args)=>interiorQuote(s,...args);
function use(s,...args) {
  const db=trialStore(),q=quote(s,...args);
  assert.ok(q);assert.equal(q.reason,'');
  assert.ok(applyInterior(s,q,storage(()=>db,assert.fail).write));
  assert.deepEqual(storage(()=>db,assert.fail).read(),s);
  return q.price;
}
const inventory=s=>[...s.home.packed,...s.elevator.items].map(o=>o.id).sort();

test('20 款背景和左右掛飾獨立保存，恢復原廠與重掛均免費',()=>{
  assert.equal(interiorIds.length,20);
  for(const id of interiorIds) {
    const s=studioTrial(),before=structuredClone(s.elevator);
    assert.equal(use(s,'wall',id),24);
    assert.equal(use(s,'decor',id),8);
    assert.equal(use(s,'decor',id,'right'),0);
    assert.equal(use(s,'wall',''),0);
    assert.equal(use(s,'wall',id),0);
    assert.equal(use(s,'decor',''),0);
    assert.equal(s.elevator.interior.right,id);
    assert.equal(s.elevator.interior.left,'');
    assert.equal(s.home.elevatorCoins,268);
    assert.deepEqual(s.elevator.items,before.items);
    assert.equal(cabinHappiness(s.elevator).score,5);
  }
});
test('所有標準與豪華樣板在單艙、左鄰或樓上實際安置，重套不增加物資',()=>{
  for(const id of interiorIds) for(const arrangement of ['單艙','向左','向上']) {
    const s=studioTrial(),basic=arrangement==='單艙',mode=basic?'standard':'deluxe';
    if(basic) s.elevator.tier=0;
    if(arrangement==='向上') s.elevator.decks=[1];
    const old=structuredClone(s.elevator.items);
    assert.equal(use(s,mode,id),basic?60:96);
    assert.deepEqual(s.home.packed,old);
    const c=s.elevator;
    assert.equal(c.items.length,basic?3:6);
    assert.ok(c.items.every((o,i)=>fitsCabin(c,o,i) && workshopMade(o)));
    assert.ok(c.items.slice(3).every(o=>arrangement==='向上'?o.rise===DECK:o.x<20));
    assert.ok(hasDevice(c,'bench') && hasDevice(c,'stove'));
    assert.equal(s.home.hearth,0);
    assert.equal(c.interior.right,basic?'':id);
    const ids=inventory(s);
    assert.equal(new Set(ids).size,ids.length);
    assert.ok(putAway(s,1));
    assert.equal(use(s,mode,id),0);
    assert.deepEqual(inventory(s),ids);
    s.elevator.items.pop();
    assert.match(quote(s,mode,id).reason,/缺少/);
    assert.equal(applyInterior(s,quote(s,mode,id),assert.fail),false);
  }
});
test('套裝扣除已買的背景及掛飾，換裝保留農場、其他艙、火力及原有家具',()=>{
  const s=studioTrial();
  s.elevator.tier=3;s.elevator.decks=[1];
  s.home.farmSites={'0:1':{plot:true,pen:true}};
  s.home.farm={carrot:[1,0]};
  s.elevator.items.push({type:'plant',id:'樓上盆栽',x:97,rise:DECK},{type:'box',id:'跨艙',x:-146});
  use(s,'wall','london');use(s,'decor','london','right');
  assert.equal(use(s,'standard','london'),28);
  assert.ok(provisionAction(s,'light',()=>true));
  const old=structuredClone(s),ids=inventory(s);
  assert.equal(use(s,'deluxe','london'),64);
  assert.equal(s.home.hearth,old.home.hearth);
  assert.deepEqual(s.home.farmSites,old.home.farmSites);assert.deepEqual(s.home.farm,old.home.farm);
  assert.ok(s.elevator.items.some(o=>o.id==='樓上盆栽' && o.rise===DECK));
  assert.ok(s.home.packed.some(o=>o.id==='跨艙'));
  assert.deepEqual(inventory(s).filter(id=>ids.includes(id)),ids);
  assert.equal(use(s,'standard','london'),0);
  assert.equal(use(s,'deluxe','london'),0);
  assert.equal(s.home.serial,9);
});
test('攔下無效商品、無效存檔、單艙買豪華版和不符條件的安裝',()=>{
  const s=studioTrial();
  for(const args of [['wall','constructor'],['deluxe',''],['decor','palace','back'],['__proto__','palace']])
    assert.equal(quote(s,...args),null);
  for(const bad of [null,{wall:'palace'},{left:'nile'},{plans:['deluxe-loft']},{decor:['fake']},{walls:['loft','loft']}]) {
    const d=bad===null?bad:{...bareInterior(),...bad};
    assert.equal(validInterior(d),false);
    s.elevator.interior=d;
    assert.equal(storage(()=>trialStore(),()=>{}).write(s),false);
  }
  for(const setup of [s=>s.elevator.tier=0,s=>s.dead=true,s=>s.travel=1,s=>s.hero.x=400,
    s=>s.hero.carry={type:'box'},s=>s.home.elevatorCoins=95,s=>s.hero.career.stage='haul',
    s=>s.home.serial=Number.MAX_SAFE_INTEGER,s=>s.floor.room=0]) {
    const a=studioTrial();setup(a);
    const before=structuredClone(a),q=quote(a,'deluxe','orbit');
    assert.ok(q.reason);assert.equal(applyInterior(a,q,assert.fail),false);
    assert.deepEqual(a,before);
  }
});
test('交易失敗、餘額變更與重複付款均不會多扣幣或多發家具',()=>{
  const s=studioTrial(),q=quote(s,'deluxe','bamboo'),before=structuredClone(s);
  assert.equal(applyInterior(s,q,()=>false),false);
  assert.deepEqual(s,before);
  s.home.elevatorCoins=1;
  assert.equal(applyInterior(s,q,assert.fail),false);
  s.home.elevatorCoins=96;
  assert.ok(applyInterior(s,q,()=>true));
  assert.equal(applyInterior(s,q,assert.fail),false);
  assert.equal(s.home.elevatorCoins,0);
  assert.equal(s.elevator.items.length,6);
});
test('換樓與接替保留電梯收藏，家園收納及電梯幣不重設',()=>{
  const s=studioTrial();
  use(s,'standard','palace');use(s,'decor','venice','right');
  const d=structuredClone(s.elevator.interior),items=inventory(s);
  s.floor.started=true;s.floor.stay.elapsed=s.floor.stay.required;
  step(s,{next:true},STEP,()=>{},()=>.4);
  assert.ok(s.travel);
  for(let i=0;i<90;i++) step(s,{},STEP,()=>{},()=>.4);
  assert.equal(s.floor.n,3);
  s.dead=true;successor(s,()=>.25);
  assert.deepEqual(s.elevator.interior,d);assert.deepEqual(inventory(s),items);
  assert.equal(s.home.elevatorCoins,232);
});
