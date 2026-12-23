import { fieldGuidePage } from '../src/field-guide-ui.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP, BASE, GATE } from '../src/data.js';
import { step, eat, start } from '../src/game.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { provisionAction } from '../src/kitchen.js';
import { survivalTrial, survivalObjective } from '../src/kitchen-trial.js';
import { deposit } from '../src/workshop.js';
import { advanceNeeds, needsActive, needSeconds } from '../src/survival.js';
import { packPlan, suggestedMeal, localSupply } from '../src/survival-plan.js';
import { survivalAlert, survivalPanel } from '../src/survival-ui.js';
import { journeyAdvice, toggleTrack } from '../src/navigation.js';

const pack=s=>provisionAction(s,'pack',()=>true);
const panel=s=>survivalPanel(s,(cmd,label)=>cmd+label);
function field() {
  const s=survivalTrial();
  step(s,{door:true},STEP);
  s.hero.x=GATE+40;
  return s;
}

test('備糧預覽與實際扣帳一致，僅補缺項，手動備糧保留到離開門口',()=>{
  const s=survivalTrial(),p=s.hero;
  assert.deepEqual(packPlan(s),{take:['food','water'],missing:[]});
  assert.match(panel(s),/罐頭 × 1、飲用水 × 1/);
  const n=structuredClone(p.needs);
  assert.ok(pack(s));assert.deepEqual(p.needs,n);
  assert.equal(pack(s),'');assert.equal(deposit(s),0);
  assert.equal(s.home.food,1);assert.equal(s.home.water,0);
  assert.equal(p.food,1);assert.equal(p.water,1);
  assert.ok(provisionAction(s,'use-food',()=>true));
  assert.deepEqual(packPlan(s).take,['food']);
  p.x=GATE+30;deposit(s);p.x=120;assert.equal(deposit(s),1);
  assert.equal(p.water,0);assert.equal(s.home.water,1);
});

test('一碗湯兼顧兩項，背包有可樂時只拿餐點，缺貨時保留可用選項',()=>{
  const s=survivalTrial();
  s.home.stew=1;
  assert.deepEqual(packPlan(s).take,['stew']);assert.ok(pack(s));
  assert.equal(s.hero.stew,1);assert.equal(s.home.water,1);assert.equal(pack(s),'');
  s.hero.stew=0;s.hero.cola=1;
  assert.deepEqual(packPlan(s).take,['food']);
  s.hero.cola=0;s.home.food=0;
  assert.deepEqual(packPlan(s),{take:['water'],missing:['full']});
  assert.ok(pack(s));assert.match(panel(s),/還缺餐食/);assert.equal(pack(s),'');
});

test('死亡、運行、首趟、艙外和支線禁止備糧，整批寫入失敗時無變動',()=>{
  const room=survivalTrial();room.floor.room=0;room.hero.hp=1;room.hero.kits=0;
  for(const s of [start(()=>.4),field(),room,{...survivalTrial(),dead:true},{...survivalTrial(),travel:1}]) {
    assert.equal(provisionAction(s,'pack',assert.fail),'');
  }
  eat(room,()=>{});assert.equal(room.hero.hp,1);assert.equal(room.home.food,2);
  const s=survivalTrial(),before=structuredClone(s);
  assert.match(provisionAction(s,'pack',()=>false),/失敗/);assert.deepEqual(s,before);
  assert.equal(provisionAction(s,'pack-extra',assert.fail),'');
});

test('餘秒跨存檔連續計算，回艙暫停、再出艙按剩餘失血時間結算',()=>{
  const s=field(),db=trialStore(),save=storage(()=>db,assert.fail);
  advanceNeeds(s,7.5,()=>{});
  assert.deepEqual(needSeconds(s.hero.needs),{full:22.5,drink:.5});
  assert.equal(survivalAlert(s),'水分 0:01');
  advanceNeeds(s,3,()=>{});assert.equal(survivalAlert(s),'失血倒數 3秒');
  s.hero.x=130;advanceNeeds(s,60,assert.fail);assert.equal(survivalAlert(s),'');
  assert.ok(save.write(s));const next=save.read();
  assert.equal(next.hero.needs.exposure,2.5);
  next.hero.x=330;advanceNeeds(next,2.5,assert.fail);
  assert.equal(next.hero.hp,next.hero.max-1);
  next.hero.hp=1;assert.equal(survivalAlert(next),'生命保底');
});

test('飽足、水分各自跨越警戒值會分別提醒，同時跨越只提示一次',()=>{
  const s=field(),n=s.hero.needs,notes=[];
  const run=dt=>advanceNeeds(s,dt,(_,m)=>notes.push(m));
  n.full=n.drink=26;
  run(4);run(2);run(.1);
  assert.equal(notes.length,2);assert.match(notes[0],/口渴/);assert.match(notes[1],/肚子餓/);
  n.full=n.drink=26;n.foodTime=n.waterTime=0;
  run(6);assert.equal(notes.length,3);assert.match(notes[2],/又餓又渴/);
});

test('安全層、試煉、教學和未出發時不倒數，預覽不改變狀態',()=>{
  for(const setup of [s=>s.floor.world.id='haven',s=>s.floor.arena='boar',s=>s.duel={},s=>s.floor.tutorial=true,s=>s.floor.started=false]) {
    const s=field();setup(s);const old=structuredClone(s);
    assert.equal(needsActive(s),false);assert.equal(survivalAlert(s),'');
    advanceNeeds(s,30,assert.fail);panel(s);assert.deepEqual(s,old);
  }
});

test('兩項歸零先推湯品，只有一項可補時仍提供選項，艙外不能使用倉庫',()=>{
  const s=field(),p=s.hero;
  p.needs.full=p.needs.drink=0;s.home.stew=1;
  assert.equal(suggestedMeal(s),null);assert.match(panel(s),/飲用水/);
  p.food=1;assert.equal(suggestedMeal(s).id,'food');
  p.water=p.stew=1;
  assert.equal(suggestedMeal(s).id,'stew');
  p.needs.full=p.needs.drink=100;
  assert.equal(suggestedMeal(s),null);
});

test('引導指向當前區域掉落物，無物資則回艙，玩家手選路線與崩塌提示優先',()=>{
  const s=field(),f=s.floor;
  assert.equal(journeyAdvice(s).x,342);
  toggleTrack(s,'path-mission');assert.notEqual(journeyAdvice(s)?.x,342);
  toggleTrack(s,'path-auto');
  f.room=0;f.rooms[0].loot=[{x:423,y:BASE,type:'juice'}];
  assert.equal(localSupply(s).id,'juice');
  f.room=-1;f.loot=[];assert.equal(journeyAdvice(s).title,'回艙補給');
  f.loot=[{type:'water',x:1180,y:BASE}];f.elapsed=f.limit-5;
  assert.equal(localSupply(s),null);assert.equal(journeyAdvice(s),null);
  assert.match(panel(s),/優先撤離/);
});

test('生存試演從空手出門、撿水進食到返艙，可以用正式操作完成並重新讀取',()=>{
  const s=survivalTrial(),db=trialStore(),save=storage(()=>db,assert.fail);
  assert.match(survivalObjective(s),/開門/);
  for(let i=0;i<115;i++) step(s,{door:i===0,axis:1},STEP);
  assert.equal(s.hero.water,1);assert.equal(s.hero.sandwich,1);
  assert.equal(journeyAdvice(s).page,'provisions');
  assert.match(fieldGuidePage(s),/tab-provisions"[^>]*>飲食補給/);
  for(const id of ['water','sandwich']) {
    assert.equal(suggestedMeal(s).id,id);
    assert.ok(provisionAction(s,'use-'+id,save.write));
  }
  assert.match(survivalObjective(s),/往左/);
  for(let i=0;i<125;i++) step(s,{axis:-1},STEP);
  assert.ok(save.write(s));assert.match(survivalObjective(save.read()),/安全返艙/);
});
