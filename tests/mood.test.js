import { legacyTrial } from './role-fixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { provisionAction, provisionReason } from '../src/kitchen.js';
import { provisionPanel } from '../src/kitchen-ui.js';
import { livingTrial } from '../src/living-trial.js';
import { havenTrial } from '../src/haven-trial.js';
import { havenAction, havenQuote } from '../src/haven.js';
import { trialStore } from '../src/contract-trial.js';
import { provisions } from '../src/provision-data.js';
import { storage } from '../src/save.js';
import { successor, step } from '../src/game.js';
import { STEP } from '../src/data.js';

const taste=()=>livingTrial(false,true);
const use=(s,id)=>provisionAction(s,'use-'+id,()=>true);
const key='survivalworld:prototype:v1';
const save=store=>storage(()=>store,assert.fail);
test('所有即食食品與料理有心情加成，水、普通罐頭與藥包保留原效果',()=>{
  for(const [id,item] of Object.entries(provisions)) {
    const s=taste();
    s.hero[id]=1;
    assert.equal(s.hero.needs.mood,50);
    assert.ok(use(s,id));
    if(['water','food'].includes(id)) assert.equal(s.hero.needs.mood,50);
    else {
      assert.ok(item.mood>0);
      assert.equal(s.hero.needs.mood,50+item.mood);
    }
    assert.equal(s.hero[id],0);
  }
  const s=taste();
  s.home.food=0;s.hero.kits=1;
  step(s,{eat:true},STEP);
  assert.equal(s.hero.kits,0);
  assert.equal(s.hero.needs.mood,50);
});
test('吃飽還能享用漢堡與可樂，預覽及回饋依心情上限裁切，已滿不再扣庫存',()=>{
  const s=taste();
  s.hero.needs.full=s.hero.needs.drink=100;
  assert.match(use(s,'burger'),/心情 \+10/);
  assert.match(use(s,'cola'),/心情 \+6/);
  s.hero.needs.mood=98;
  const html=provisionPanel(s,{action:()=>'',entry:(name,info)=>name+info,intro:()=>''});
  assert.match(html,/漢堡[^<]*心情 \+2/);
  assert.match(use(s,'steak'),/心情 \+2（100 \/ 100）/);
  assert.equal(provisionReason(s,'use-steak'),'已滿');
  assert.equal(use(s,'steak'),'');
  assert.equal(s.home.steak,1);
  s.hero.needs.full=10;
  assert.ok(use(s,'steak'));
  assert.equal(s.hero.needs.full,90);assert.equal(s.hero.needs.mood,100);
});
test('提領與製作不加心情，存檔失敗不扣餐點，離艙只能使用背包',()=>{
  const s=taste();
  s.home.water=1;
  for(const cmd of ['take-burger','cook-stew']) assert.ok(provisionAction(s,cmd,()=>true));
  s.hero.x=320;
  assert.equal(use(s,'stew'),'');
  const old=structuredClone(s);
  assert.match(provisionAction(s,'use-burger',()=>false),/失敗/);
  assert.deepEqual(s,old);
  assert.equal(s.hero.needs.mood,50);
  assert.ok(use(s,'burger'));assert.equal(s.hero.needs.mood,60);
});
test('餐廳套餐保留補滿能力，寫檔成功才提升心情並扣幣',()=>{
  const s=havenTrial();
  assert.match(havenQuote(s,'supper').detail,/心情 \+15/);
  assert.equal(havenAction(s,'supper',()=>false),'');
  assert.equal(s.home.elevatorCoins,25);assert.equal(s.hero.needs.mood,50);
  assert.match(havenAction(s,'supper',()=>true),/心情 \+15/);
  assert.equal(s.home.elevatorCoins,22);assert.equal(s.hero.needs.mood,65);
  assert.equal(s.hero.needs.full,100);assert.equal(s.hero.needs.drink,100);
  s.hero.needs.mood=100;
  assert.equal(havenAction(s,'supper',assert.fail),'');
});
test('第 17 版原文備份、心情讀檔與接替角色獨立，拒絕不合法數值',()=>{
  const s=legacyTrial(taste()),store=trialStore();
  delete s.hero.needs.mood;
  const raw=JSON.stringify({version:17,state:s});store.setItem(key,raw);
  const io=save(store),next=io.read();
  assert.equal(next.hero.needs.mood,50);
  assert.ok(provisionAction(next,'use-burger',io.write));
  assert.equal(store.getItem(key+':backup-v17'),raw);
  const copy=save(store).read();
  assert.equal(copy.hero.needs.mood,60);
  for(const bad of [-1,101,null,1.2,undefined,'50']) {
    copy.hero.needs.mood=bad;
    assert.equal(storage(()=>trialStore(),()=>{}).write(copy),false);
  }
  copy.hero.needs.mood=60;copy.dead='測試';successor(copy,()=>.5);
  assert.equal(copy.hero.needs.mood,50);assert.equal(copy.home.burger,1);
});
