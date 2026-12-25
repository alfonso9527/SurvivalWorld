import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step, successor } from '../src/game.js';
import { STEP, GATE } from '../src/data.js';
import { newArrival, prepareRecreation, routeAction } from '../src/routes.js';
import { equipArt, known } from '../src/careers.js';
import { arrange } from '../src/building.js';
import { pack, unpack, salvage, craft } from '../src/workshop.js';
import { previewTalent } from '../src/talent-actions.js';
import { talentPage } from '../src/talent-ui.js';
import { arrivalPage } from '../src/role-ui.js';
import { storage } from '../src/save.js';
import { employed } from './role-fixture.js';

const rng=()=>.31;
const key='survivalworld:prototype:v1';
function run(s,i={},frames=1) {
  for(let n=0;n<frames;n++) step(s,i,STEP,()=>{},rng);
}
function departReady(s) {
  run(s,{door:true});run(s,{},22);
  run(s,{door:true});run(s,{},22);
  // 只驗證空手換樓的職業條件，同步推進兩個時鐘，避免第二層巨獸撞門干擾。
  s.floor.elapsed=s.floor.stay.elapsed=s.floor.stay.required;
  run(s,{next:true});run(s,{},85);
}
function database(raw=null) {
  const files=new Map([[key,raw]]),warnings=[];
  const open=()=>storage(()=>({getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)}),m=>warnings.push(m));
  return {open,files,warnings};
}
function reload(s) {
  const {open}=database();
  assert.ok(open().write(s));
  const restored=open().read();
  assert.deepEqual(restored,s);
  return restored;
}
function walk(s,target) {
  const axis=Math.sign(target-s.hero.x);
  for(let n=0;n<190 && (target-s.hero.x)*axis>0;n++) run(s,{axis});
  run(s,{},8);
  assert.ok(Math.abs(target-s.hero.x)<18);
}
test('先抽天賦看結果，開始探索時沒有職業、技能、分支、活動與試玩補給',()=>{
  let s=start(rng,true);
  assert.doesNotMatch(arrivalPage(s),/職業|分支/);
  assert.ok(newArrival(s,'birth',rng));
  assert.equal(s.hero.career.stage,'ready');
  assert.match(arrivalPage(s),/搬一件家具/);
  s=reload(s);
  assert.ok(!newArrival(s,'job-5'));
  assert.ok(!newArrival(s,'birth'));
  assert.ok(newArrival(s,'start'));
  const p=s.hero;
  assert.equal(p.career.job,null);
  assert.equal(p.career.branch,null);
  assert.deepEqual(p.career.slots,[]);
  assert.ok(!known(p,'echo') && !equipArt(p,1,'sprint'));
  run(s,{skill:true,second:true});
  assert.equal(p.skill,0);
  assert.equal(p.career.sprint,0);
  assert.equal(routeAction(s,'route-2'),'');
  assert.equal(newArrival(s,'job-5'),false);
  assert.equal(previewTalent(s,'supply'),null);
  assert.equal(previewTalent(s,'join'),null);
  s.home.gear=s.home.wood=10;
  assert.ok(!craft(s,'tier'));
  assert.doesNotMatch(talentPage(s,'talents',String),/自選職業|試玩補給|參加試煉|tab-fusion/);
});

test('從出生位置實走搬回木箱，交貨才練習攻擊，換樓抵達才自選職業，重整時不能重選',()=>{
  let s=start(rng);
  const {traits,hp}=s.hero;
  run(s,{door:true});run(s,{},22);walk(s,334);
  run(s,{moveItem:true});assert.equal(s.hero.carry.type,'box');
  walk(s,135);s=reload(s);
  assert.equal(s.hero.career.stage,'haul');
  run(s,{moveItem:true});assert.equal(s.elevator.items[0].type,'box');
  assert.equal(s.hero.career.stage,'loaded');
  assert.ok(!newArrival(s,'job-5'));
  s=reload(s);run(s,{attack:true},110);run(s,{door:true});run(s,{},22);assert.ok(s.floor.stay.elapsed<s.floor.stay.required);run(s,{next:true});
  assert.ok(s.travel);assert.ok(!newArrival(s,'job-5'));
  s=reload(s);run(s,{},85);
  assert.equal(s.floor.n,2);assert.equal(s.hero.career.stage,'job');
  assert.equal(s.hero.kills,0);assert.equal(s.hero.hp,hp);
  assert.deepEqual(s.hero.traits,traits);assert.equal(s.elevator.items.length,1);
  s=reload(s);
  assert.ok(newArrival(s,'job-8'));
  s=reload(s);assert.ok(!newArrival(s,'job-5'));
  assert.ok(!newArrival(s,'start'));
  assert.ok(newArrival(s,'route-1'));assert.ok(newArrival(s,'start'));
  run(s,{skill:true});assert.equal(s.hero.skill,0);
  assert.deepEqual(s.hero.career.slots,['veil','ambush','knifeDance','mistStep',null]);
  assert.ok(previewTalent(s,'supply'));
  assert.deepEqual(reload(s).hero.traits,traits);
});

test('空手換樓、只撿材料、拆解門外家具都不算交貨',()=>{
  const s=start(rng);
  s.hero.gear=1;departReady(s);
  assert.equal(s.home.gear,1);assert.equal(s.floor.n,2);
  s.hero.carry=s.floor.objects.shift();assert.ok(salvage(s));
  departReady(s);
  assert.equal(s.floor.n,3);assert.equal(s.hero.career.stage,'haul');
  assert.ok(!newArrival(s,'job-5'));
});

test('手中家具在電梯內成功收納或自由安置都算，預覽和放置失敗不算',()=>{
  for(const edit of [false,true]) {
    const s=start(rng);
    s.hero.carry=s.floor.rooms[0].objects.shift();
    assert.ok(!arrange(s,'hand',0,GATE,0));
    assert.equal(s.hero.career.stage,'haul');
    assert.ok(edit?arrange(s,'hand',0,78,0):pack(s));
    assert.equal(s.hero.career.stage,'loaded');
    assert.equal(s.elevator.items.length+s.home.packed.length,1);
    assert.ok(!newArrival(s,'job-5'));
    departReady(s);
    assert.equal(s.hero.career.stage,'job');
  }
});

test('重搬家產、從收納取出，或丟在門外再撿回均不能跳過首趟',()=>{
  let s=start(rng);
  s.elevator.items.push({x:140,type:'box',id:'原有'});
  run(s,{moveItem:true});assert.ok(pack(s));assert.ok(unpack(s,0));
  assert.ok(arrange(s,'hand',0,140,0));
  run(s,{moveItem:true});
  s.hero.x=258;run(s,{moveItem:true});
  s=reload(s);run(s,{moveItem:true});
  assert.equal(s.hero.carry.id,'原有');
  s.hero.x=140;assert.ok(pack(s));
  assert.equal(s.hero.career.stage,'haul');
});

test('電梯內倒數到期，手中家具會自動安置或收納，下一層正確開放職業',()=>{
  for(const full of [false,true]) {
    const s=start(rng);
    if(full) s.elevator.items=[{x:140,type:'box'}];
    s.hero.carry=s.floor.objects.shift();
    s.floor.started=true;s.floor.elapsed=s.floor.limit-STEP/2;
    run(s);
    assert.equal(s.floor.n,2);assert.equal(s.hero.career.stage,'job');
    assert.equal(s.home.packed.length,Number(full));
    assert.equal(s.hero.carry,null);
  }
});

test('已交貨後陣亡或主動換人，新人繼承家具，從自己的第一趟開始',()=>{
  for(const dead of [false,true]) {
    let s=start(rng);
    s.hero.carry=s.floor.objects.shift();assert.ok(pack(s));
    if(dead) {
      s.floor.started=true;s.floor.elapsed=s.floor.limit;s.hero.x=400;run(s);
      assert.ok(s.dead);successor(s,rng,true);
    } else s=prepareRecreation(s);
    assert.equal(s.hero.id,2);assert.equal(s.home.packed.length,1);
    assert.ok(newArrival(s,'birth',rng));assert.ok(newArrival(s,'start'));
    assert.equal(s.hero.career.stage,'haul');
    assert.ok(!newArrival(s,'job-5'));
  }
});

test('第 5 版保留舊角色職業、技能冷卻與家園，尚未抽天賦的存檔套用新流程',()=>{
  for(const unrolled of [false,true]) {
    const s=unrolled?start(rng,true):employed(start(rng));
    if(unrolled) s.hero.career.slots=['echo','sprint'];
    else {s.hero.skill=3.25;s.hero.career.slots[0]='echo';}
    s.home.food=16;
    const previous=structuredClone(s);
    previous.hero.career.slots=previous.hero.career.slots.slice(0,2);
    const raw=JSON.stringify({version:5,state:previous});
    const {open,files,warnings}=database(raw),db=open(),p=db.read();
    if(unrolled) {
      assert.deepEqual(p.hero.career.slots,[]);
      assert.ok(newArrival(p,'birth',rng));assert.equal(p.hero.career.stage,'ready');
    } else {s.hero.career.legacyBasics=true;assert.deepEqual(p,s);}
    assert.equal(files.get(key),raw);
    assert.ok(db.write(p));assert.equal(files.get(key+':backup-v5'),raw);
    assert.equal(JSON.parse(files.get(key)).version,25);
    assert.deepEqual(open().read(),p);assert.deepEqual(warnings,[]);
  }
});

test('拒絕提前混入職業、分支或技能欄的首趟存檔，不覆寫原檔',()=>{
  for(const extra of [{job:0},{branch:0},{slots:['echo','sprint']},{stage:'play'}]) {
    const s=start(rng);Object.assign(s.hero.career,extra);
    const raw=JSON.stringify({version:6,state:s});
    const {open,files}=database(raw),db=open();
    assert.equal(db.read(),null);assert.ok(!db.write(start(rng)));
    assert.equal(files.get(key),raw);
  }
});
