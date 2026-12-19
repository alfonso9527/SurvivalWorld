import { employed } from './role-fixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step } from '../src/game.js';
import { STEP, BASE, monster } from '../src/data.js';
import { firstTripGuide, manualDepartureTip } from '../src/guide.js';
import { prepareRecreation, newArrival } from '../src/routes.js';
import { storage } from '../src/save.js';
import { pack, salvage } from '../src/workshop.js';
import { arrange } from '../src/building.js';
import { stayLabel } from '../src/elevator.js';

const rng=()=>.51;
function run(s,input={},frames=1) {
  for(let i=0;i<frames;i++) step(s,input,STEP,()=>{},rng);
}
function reload(s) {
  let raw=null;
  const store=storage(()=>({getItem:()=>raw,setItem:(_,v)=>{raw=v;}}),assert.fail);
  assert.ok(store.write(s));
  return store.read();
}
test('新手照著六步指引搬箱、練習攻擊、關門和換樓，等候與重讀都不引導重新開門',()=>{
  let s=start(rng,true);
  assert.equal(firstTripGuide(s),null);
  assert.ok(newArrival(s,'birth',rng));
  assert.ok(newArrival(s,'start',rng));
  const check=(n,control,action)=>{
    const g=firstTripGuide(s);
    assert.equal(g.step,n);assert.equal(g.control,control);assert.equal(g.action?.[1],action);
  };
  check(1,'door','door');
  run(s,{door:true});run(s,{axis:1},36);
  check(2,'right');
  assert.equal(firstTripGuide(s).target,s.floor.objects[0]);
  run(s,{axis:1},32);check(2,'moveItem','moveItem');
  run(s,{moveItem:true});check(3,'left');
  run(s,{axis:-1},103);check(3,'moveItem','moveItem');
  run(s,{moveItem:true});check(4,'attack','attack');
  run(s,{attack:true},110);check(5,'door','door');
  run(s,{door:true});check(5,null);
  run(s,{},22);s=reload(s);
  assert.ok(s.floor.stay.elapsed<s.floor.stay.required);
  check(6,'next','next');
  assert.doesNotMatch(firstTripGuide(s).text,/再等|開門/);
  assert.equal(s.travel,0);
  assert.equal(s.hero.hp,s.hero.max);
  run(s,{next:true});assert.equal(firstTripGuide(s),null);
  run(s,{},85);
  assert.equal(s.floor.n,2);assert.equal(s.hero.career.stage,'job');assert.equal(firstTripGuide(s),null);
});
test('提示反映原有家產、空位不足、收納或自由安置、重新創角與空手換樓',()=>{
  for(const build of [true,false]) {
    let s=start(rng);
    s.elevator.items=[{type:'box',x:140,id:'原有'}];
    run(s,{moveItem:true});assert.match(firstTripGuide(s).text,/原有/);
    run(s,{moveItem:true});run(s,{door:true});run(s,{},22);
    s.hero.carry=s.floor.objects.shift();
    assert.equal(firstTripGuide(s).action[1],'inventory');
    assert.ok(build?arrange(s,'hand',0,65,0):pack(s));
    assert.equal(firstTripGuide(s).step,4);
    run(s,{attack:true},110);
    run(s,{door:true});run(s,{},1820);
    s=prepareRecreation(s,rng);
    newArrival(s,'birth',rng);newArrival(s,'start');
    assert.match(firstTripGuide(s).text,/空手換樓/);
    run(s,{next:true});run(s,{},85);
    assert.equal(s.floor.n,2);assert.equal(s.hero.career.stage,'haul');
    assert.equal(firstTripGuide(s).step,1);
  }
});
test('拆錯箱子會改指下一件家具，站在家具上時引導下穿，崩塌時讓位給逃生提示',()=>{
  const s=start(rng),f=s.floor,p=s.hero;
  run(s,{door:true});run(s,{},22);
  p.carry=f.objects.shift();assert.ok(salvage(s));
  assert.equal(firstTripGuide(s).target,f.objects[0]);
  p.x=f.objects[0].x;p.y=BASE-65;
  assert.equal(firstTripGuide(s).control,'down');
  f.elapsed=f.limit-10;
  assert.equal(firstTripGuide(s),null);
  assert.doesNotMatch(stayLabel(f),/可主動/);
});
test('等候時發生入侵或門縫受阻，先教玩家自衛，清除後回到關門提示',()=>{
  const s=start(rng);
  run(s,{door:true});run(s,{},22);
  s.hero.carry=s.floor.objects.shift();pack(s);
  run(s,{attack:true},110);
  const m=monster(150);s.floor.enemies.push(m);
  for(const x of [150,211]) {
    m.x=x;
    assert.equal(firstTripGuide(s).action[1],'attack');
  }
  m.x=250;
  assert.equal(firstTripGuide(s).action[1],'door');
});

test('首趟只等門關妥，關門動畫期間不能提前換樓，讀檔後立即可選擇出發',()=>{
  let s=start(rng);
  s.hero.career.stage='loaded';
  Object.assign(s.floor,{started:true,open:true,aperture:1,rich:false,elapsed:6});
  s.floor.stay.elapsed=6;
  run(s,{next:true});assert.equal(s.travel,0);
  run(s,{door:true});
  assert.equal(firstTripGuide(s).control,null);
  run(s,{next:true},5);
  assert.equal(s.travel,0);
  run(s,{},16);
  s=reload(s);
  const ready=firstTripGuide(s);
  assert.equal(ready.preview,undefined);
  assert.match(ready.text,/按 R 或點頭頂提示自行換樓/);
  assert.deepEqual(ready.action,['R','next','前往下一層']);
  assert.equal(ready.control,'next');
  assert.equal(s.travel,0);
  assert.ok(s.floor.stay.elapsed<7);
  assert.equal(s.floor.stay.elapsed,s.floor.elapsed);
  run(s,{next:true});assert.ok(s.travel>0);
  assert.equal(firstTripGuide(s),null);
  run(s,{},85);assert.equal(s.floor.n,2);
});
test('沒有可搬家具且尚未交貨的舊樓層仍需停留，換樓後繼續教學',()=>{
  const s=start(rng);
  Object.assign(s.floor,{objects:[],started:true,open:false,aperture:0,elapsed:29});
  s.floor.stay.elapsed=29;
  assert.equal(firstTripGuide(s).preview[2],'換樓鎖定 · 1 秒');
  run(s,{next:true});assert.equal(s.travel,0);
  run(s,{},65);assert.equal(firstTripGuide(s).control,'next');
  run(s,{next:true});run(s,{},85);assert.equal(s.hero.career.stage,'haul');
});
test('最低停留已滿才關門，關妥立即開放 R，未交貨的角色仍需搬運',()=>{
  for(const loaded of [false,true]) {
    const s=start(rng);
    if(loaded) s.hero.career.stage='loaded';
    Object.assign(s.floor,{started:true,open:true,aperture:1,rich:false,elapsed:40});
    s.floor.stay.elapsed=s.floor.stay.required;
    run(s,{door:true});run(s,{},20);
    const g=firstTripGuide(s);
    assert.equal(g.preview,undefined);
    assert.equal(g.control,loaded?'next':'door');
  }
});
test('一般樓層關門提示說明手動換樓，倒數到點可選擇重開電梯繼續探索',()=>{
  const s=start(rng);
  employed(s);
  Object.assign(s.floor,{started:true,open:false,aperture:0,rich:false,elapsed:29.5});
  s.floor.stay.elapsed=29.5;
  assert.equal(manualDepartureTip(s),'再等 1 秒可按 R 自行換樓');
  run(s,{},60);
  assert.equal(manualDepartureTip(s),'按 R 自行換樓，或按 E 繼續探索');
  assert.equal(s.travel,0);
  run(s,{door:true});
  assert.ok(s.floor.open);
  assert.equal(s.floor.n,1);
});

test('觸控引導指向畫面按鈕，首趟不提示重開門，一般樓層保留探索選項',()=>{
  const s=start(rng),f=s.floor;
  f.started=true;
  f.stay.elapsed=11;
  s.hero.career.stage='loaded';
  assert.equal(manualDepartureTip(s,true),'點右下「換樓」前往下一層');
  const normal=employed(start(rng));
  normal.floor.started=true;
  normal.floor.stay.elapsed=11;
  assert.equal(manualDepartureTip(normal,true),'再等 19 秒，換樓鍵會亮起');
  normal.floor.stay.elapsed=normal.floor.stay.required;
  assert.equal(manualDepartureTip(normal,true),'點「換樓」出發，或點「開門」繼續探索');
});
