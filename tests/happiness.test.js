import { menuCommand } from '../src/menus.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { GOODS, STEP, monster } from '../src/data.js';
import { isSupplyCase } from '../src/supplies.js';
import { cabinHappiness, happinessGroups, happinessPreview } from '../src/happiness.js';
import { happinessPanel, placementBenefit } from '../src/happiness-ui.js';
import { inspectPanel } from '../src/living-ui.js';
import { contextAction } from '../src/living.js';
import { happinessTrial } from '../src/living-trial.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { arrange, putAway, DECK } from '../src/building.js';
import { step, successor } from '../src/game.js';

const rate=s=>cabinHappiness(s.elevator).score;
const tick=(s,input={})=>step(s,input,STEP,()=>{},()=>.22);
const move=s=>tick(s,{moveItem:true});
const inspect=s=>inspectPanel(s,{sectionTitle:x=>x,intro:x=>x,action:(k,x)=>x,entry:x=>x});
function saved(s) {
  const db=trialStore();
  assert.ok(storage(()=>db,assert.fail).write(s));
  return storage(()=>db,assert.fail).read();
}

test('所有可安置物各屬一類，五類各有上限，補給箱和相同種類不重複計分',()=>{
  const types=Object.keys(GOODS).filter(type=>!isSupplyCase({type}));
  assert.deepEqual(happinessGroups.flatMap(g=>g.types).sort(),types.sort());
  const c={items:[{type:'burgerCase'}]};
  assert.equal(cabinHappiness(c).score,0);
  for(const {types} of happinessGroups) {
    const initial=cabinHappiness(c).score;
    for(const [i,type] of types.entries()) {
      const estimate=happinessPreview(c,type);
      assert.equal(estimate.delta,i<4?5:0);
      c.items.push({type},{type});
      const current=cabinHappiness(c);
      assert.equal(current.score,initial+Math.min(20,(i+1)*5));
      assert.equal(estimate.score,current.score);
      assert.equal(estimate.mood,current.mood);
      assert.equal(current.bonus,Math.floor(current.score/20));
      assert.match(placementBenefit(happinessPreview(c,type)),/同款/);
    }
  }
  assert.equal(cabinHappiness(c).score,100);
  assert.equal(cabinHappiness(c).mood,10);
});

test('手持、預覽和擺放失敗不加分，跨樓層搬動、收納及取出均以實際布置為準',()=>{
  const s=happinessTrial();
  assert.equal(rate(s),15);assert.match(happinessPanel(s),/放下手中的雙人沙發/);
  s.elevator.decks=[1];
  assert.equal(arrange(s,'hand',0,45,0),false);
  assert.equal(rate(s),15);
  assert.ok(arrange(s,'hand',0,90,DECK));assert.equal(rate(s),20);
  assert.ok(arrange(s,'room',3,130,0));assert.equal(rate(s),20);
  assert.ok(putAway(s,3));assert.equal(rate(s),15);
  assert.match(happinessPanel(s),/取出並安置雙人沙發/);
  assert.ok(arrange(s,'packed',0,130,0));
  for(let i=0;i<3;i++) {
    move(s);assert.equal(rate(s),15);
    move(s);assert.equal(rate(s),20);
  }
  assert.equal(s.hero.needs.mood,50);
});

test('試演安置跨過門檻，放鬆預覽與實際收益一致，寫入失敗、讀檔及重擺無法重複領取',()=>{
  let s=saved(happinessTrial());
  move(s);
  assert.match(happinessPanel(s),/幸福度　20 \/ 100/);
  assert.match(inspect(s),/心情 \+6/);
  assert.equal(contextAction(s,'relax',()=>false),'');
  assert.equal(s.hero.needs.mood,50);
  assert.match(contextAction(s,'relax',()=>true),/心情 \+6/);
  s=saved(s);move(s);move(s);
  assert.equal(contextAction(s,'relax',assert.fail),'');
  assert.equal(s.hero.needs.mood,56);
  assert.equal(rate(s),20);
});

test('角色心情接近滿值時只顯示能取得的點數，滿值不消耗機會',()=>{
  const s=happinessTrial();move(s);
  s.hero.needs.mood=100;
  assert.equal(contextAction(s,'relax',assert.fail),'');
  s.hero.needs.mood=98;
  assert.match(inspect(s),/心情 \+2/);
  assert.match(contextAction(s,'relax',()=>true),/心情 \+2/);
  assert.equal(s.hero.needs.mood,100);
});

test('既有第 18 版存檔直接由家具得分，正常換樓及角色接替均保留電梯幸福度',()=>{
  let s=happinessTrial();move(s);
  assert.ok(contextAction(s,'relax',()=>true));
  assert.ok(!Object.hasOwn(s.elevator,'happiness'));
  s=saved(s);assert.equal(rate(s),20);
  const f=s.floor;
  f.open=false;f.aperture=0;f.stay.elapsed=f.elapsed=f.stay.required;
  tick(s,{next:true});assert.ok(s.travel);
  s=saved(s);
  for(let i=0;i<90 && s.travel;i++) tick(s);
  assert.equal(s.floor.n,3);assert.equal(rate(s),20);
  assert.ok(!s.floor.relaxed);
  s.hero.hp=1;s.floor.enemies=[monster(s.hero.x)];
  for(let i=0;i<120 && !s.dead;i++) tick(s);
  assert.ok(s.dead);
  successor(s,()=>.35);
  assert.equal(s.hero.needs.mood,50);
  assert.equal(rate(saved(s)),20);
});

test('向左、向上擴建都看實際幸福度，達標只扣材料，收納和讀檔不降級',()=>{
  for(const cmd of ['make-tier','upper']) {
    const s=happinessTrial(),before=structuredClone(s);
    assert.match(happinessPanel(s),/還差 5 分/);
    assert.equal(menuCommand(s,cmd),'');
    assert.deepEqual(s,before);
    move(s);
    assert.match(happinessPanel(s),/需幸福度 20 · 已達標/);
    assert.ok(menuCommand(s,cmd));
    assert.equal(s.home.gear,0);assert.equal(s.home.wood,3);
    assert.equal(rate(s),20);assert.equal(s.elevator.tier,4);
    assert.ok(putAway(s,3));
    const copy=saved(s);
    assert.equal(copy.elevator.tier,4);assert.equal(rate(copy),15);
    copy.home.gear=6;
    assert.match(happinessPanel(copy),/還差 10 分/);
    assert.equal(menuCommand(copy,cmd),'');
    assert.equal(copy.home.gear,6);
  }
});
