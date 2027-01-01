import test from 'node:test';
import assert from 'node:assert/strict';
import { horizonTrial } from '../src/horizon-trial.js';
import { bloodTrial } from '../src/blood-trial.js';
import { bloodScene } from '../src/blood-state.js';
import { stepCabinVisit, knockCabin } from '../src/cabin-visit.js';
import { quartersPanel } from '../src/quarters.js';
import { advanceUprising, rebelReceipt } from '../src/uprising.js';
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
test('空艙可見，入住遮黑，獲准仍須走入，離開與讀檔皆重新上鎖',()=>{
  const s=setup(),before=structuredClone(s);
  assert.match(render(s,1),/data-closed="no"/);
  assert.match(render(s,0),/data-closed="yes"/);
  const {visit}=knockCabin(s,0);assert.ok(visit);assert.deepEqual(s,before);
  assert.doesNotMatch(render(s,0,visit),/berth-talk/);
  assert.equal(stepCabinVisit(s,visit).entered,false);
  s.hero.x=visit.x;s.hero.grounded=false;
  assert.equal(stepCabinVisit(s,visit).entered,false);
  s.hero.grounded=true;
  const active=stepCabinVisit(s,visit);
  assert.equal(active.entered,true);assert.match(render(s,0,active),/berth-talk/);
  assert.match(render(structuredClone(s),0),/data-closed="yes"/);
  s.hero.x+=100;assert.equal(stepCabinVisit(s,active),null);
});
test('在門口也要再走一步，值班、飢渴、造反會拒絕，補給後能重新詢問',()=>{
  const s=setup();s.hero.x=-72;
  const {visit}=knockCabin(s,0);assert.equal(stepCabinVisit(s,visit).entered,false);
  s.hero.x-=5;assert.ok(stepCabinVisit(s,visit).entered);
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
  s.hero.y=BASE-DECK;
  const active=stepCabinVisit(s,upstairs);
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
