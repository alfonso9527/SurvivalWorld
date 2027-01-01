import test from 'node:test';
import assert from 'node:assert/strict';
import { horizonTrial } from '../src/horizon-trial.js';
import { bloodTrial } from '../src/blood-trial.js';
import { bloodScene } from '../src/blood-state.js';
import { stepCabinVisit, knockCabin } from '../src/cabin-visit.js';
import { quartersPanel } from '../src/quarters.js';
import { advanceUprising, counterRebel, rebelReceipt } from '../src/uprising.js';
import { changeLodging } from '../src/lodging.js';
import { advanceLodging, careDay } from '../src/resident-care.js';
import { validMailSave } from '../src/save.js';
import { BASE } from '../src/data.js';
import { DECK } from '../src/building.js';

function setup(id=2){
  const s=horizonTrial();
  for(const cmd of ['open-1','open-2','move-'+id+'-0'])assert.ok(changeLodging(s,cmd,()=>true));
  return s;
}
const render=(s,room,visit)=>quartersPanel(s,{room,visit},(k,text)=>k+' '+text,k=>k);
test('空艙可見，入住遮黑，獲准自動進房，離開與讀檔皆重新上鎖',()=>{
  const s=setup(),before=structuredClone(s);
  assert.match(render(s,1),/data-closed="no"/);
  assert.match(render(s,0),/data-closed="yes"/);
  const {visit}=knockCabin(s,0);assert.ok(visit);assert.deepEqual(s,before);
  assert.doesNotMatch(render(s,0,visit),/berth-talk/);
  assert.equal(stepCabinVisit(s,visit).entered,false);
  const entering=stepCabinVisit(s,visit,.3);
  assert.equal(entering.entered,false);assert.equal(s.hero.x,visit.x);
  const active=stepCabinVisit(s,entering,.3);
  assert.equal(s.hero.x,visit.x);assert.equal(s.hero.vx,0);
  assert.equal(active.entered,true);assert.match(render(s,0,active),/berth-talk/);
  assert.match(render(structuredClone(s),0),/data-closed="yes"/);
  s.hero.x+=100;assert.equal(stepCabinVisit(s,active),null);
});
test('站在門口不按方向也能進入，值班、飢渴、造反會拒絕，補給後能重新詢問',()=>{
  const s=setup();s.hero.x=-72;
  const {visit}=knockCabin(s,0);assert.equal(stepCabinVisit(s,visit).entered,false);
  assert.ok(stepCabinVisit(s,visit,.6).entered);assert.equal(s.hero.x,-72);
  advanceLodging(s.home,careDay);
  assert.equal(stepCabinVisit(s,visit),null);assert.match(knockCabin(s,0).message,/補/);
  Object.assign(s.home,{food:1,water:1});assert.ok(changeLodging(s,'stock-both-3',()=>true));
  assert.ok(knockCabin(s,0).visit);
  advanceLodging(s.home,2*careDay);assert.equal(knockCabin(s,0).visit,undefined);
  assert.match(knockCabin(setup(1),0).message,/值班/);
});
test('上層訪客不能從樓下偷看，許可不能沿用至換房或換人後',()=>{
  const s=setup(),first=knockCabin(s,0).visit;
  assert.ok(changeLodging(s,'move-2-1',()=>true));
  assert.ok(changeLodging(s,'move-3-0',()=>true));
  assert.equal(stepCabinVisit(s,first),null);
  const upstairs=knockCabin(s,1).visit;
  s.hero.x=98;
  assert.equal(stepCabinVisit(s,upstairs).entered,false);
  const active=stepCabinVisit(s,upstairs,.6);assert.equal(s.hero.y,BASE-DECK);
  assert.equal(active.entered,true);assert.match(render(s,0,active),/data-closed="yes"/);
  s.hero.y=BASE;assert.equal(stepCabinVisit(s,active),null);
});
test('試演造反不能快轉跳過，攻擊結果保存，逃離只結算一次',()=>{
  const s=setup(),day=()=>changeLodging(s,'day',()=>true,true);
  assert.ok(day());assert.match(day(),/造反/);assert.equal(day(),'');
  const hp=s.hero.hp;
  for(let i=0;i<50;i++)advanceUprising(s,.1,()=>{});
  const e=s.home.lodging.lastEscape;
  assert.equal(e.result,'命中');assert.equal(e.damage,Math.ceil(s.hero.max*.15));
  assert.equal(s.hero.hp,hp-e.damage);assert.match(rebelReceipt(e),/生命 −/);
  assert.ok(validMailSave({version:25,state:s}));
  e.result='不合法';assert.equal(validMailSave({version:25,state:s}),false);
});
test('噬血者未開防禦會扣血，血霧和守界可抵擋，跳開會記錄閃避',()=>{
  for(const mode of ['none','mist','ward','jump']){
    const s=setup(),p=s.hero=bloodTrial(0).hero;
    p.x=140;advanceLodging(s.home,2*careDay);
    if(mode==='mist')bloodScene(p,s.floor).buff.bnMist=1;
    if(mode==='ward')p.career.ward=1;
    const hp=p.hp;
    advanceUprising(s,.1,()=>{});
    if(mode==='jump')p.y-=70;
    advanceUprising(s,3,()=>{});
    const e=s.home.lodging.lastEscape;
    assert.equal(e.result,mode==='jump'?'閃避':mode==='none'?'命中':'抵擋');
    assert.equal(p.hp,mode==='none'?hp-Math.ceil(p.max*.15):hp);
  }
});
test('造反可致死，沿用復活卡與陣亡存檔，搶物僅一次',()=>{
  for(const cards of [0,1]){
    const s=setup();s.hero.hp=4;s.hero.reviveCards=cards;s.home.food=2;
    advanceLodging(s.home,2*careDay);
    advanceUprising(s,.1,()=>{});advanceUprising(s,2,()=>{});advanceUprising(s,3,()=>{});
    assert.equal(s.hero.hp,0);assert.equal(s.hero.reviveCards,0);assert.equal(s.home.food,1);
    assert.match(s.dead,cards?/復活卡/:/造反/);assert.equal(!!s.reviveAt,!!cards);
    assert.ok(validMailSave({version:25,state:s}));assert.equal(s.home.lodging.uprising,undefined);
  }
});
test('近距離反擊兩次擊殺造反者，遠處和連點無效，保住物資且安葬後可入住',()=>{
  const s=setup();advanceLodging(s.home,2*careDay);s.home.water=3;
  advanceUprising(s,.1,()=>{});const x=s.hero.x;
  s.hero.x=-135;assert.equal(counterRebel(s,assert.fail),false);s.hero.x=x;
  assert.ok(counterRebel(s,()=>{}));assert.equal(counterRebel(s,assert.fail),false);
  assert.ok(validMailSave({version:25,state:s}));
  advanceUprising(s,.5,()=>{});assert.ok(counterRebel(s,()=>{}));
  assert.equal(s.home.lodging.fallen[2],'戰死');assert.equal(s.home.lodging.uprising,undefined);
  assert.equal(advanceUprising(s,4,assert.fail),false);assert.equal(s.home.water,3);
  assert.ok(validMailSave({version:25,state:s}));assert.ok(changeLodging(s,'bury-2',()=>true));
  assert.ok(changeLodging(s,'move-3-0',()=>true));
});
