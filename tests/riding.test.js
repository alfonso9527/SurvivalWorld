import test from 'node:test';
import assert from 'node:assert/strict';
import { contractTrial, readyTrial, trialStore } from '../src/contract-trial.js';
import { castContract } from '../src/contract-cast.js';
import { ridingHint, contractTree } from '../src/contract-data.js';
import { validPack } from '../src/contract-save.js';
import { summonAction, fallSpirits } from '../src/contract.js';
import { saddleId, saddleUnit, saddlePulse } from '../src/cavalry.js';
import { courtOrder, courtSeat, courtStats } from '../src/sovereign.js';
import { reaperTrial } from '../src/reaper-trial.js';
import { keepSoul, soulLoad, legionOrder, validLegion, leaveAdamSoul, commandSouls, soulPrice } from '../src/legion.js';
import { legionDefense, graveField } from '../src/legion-battle.js';
import { reaperContext, reaperUpdate } from '../src/reaper-combat.js';
import { adamSpec, adamHP, adamFee } from '../src/adam-data.js';
import { fighterStep } from '../src/game.js';
import { storage, validMailSave } from '../src/save.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';
import { errandStories } from '../src/errand-data.js';
import { beginRaid } from '../src/raid.js';
import { raidTrial } from '../src/promotion-trial.js';
import { BASE, GATE, STEP, monster } from '../src/data.js';

const quiet=()=>{},rng=()=>.99;
const king=(tier=9)=>reaperTrial(tier,true,false,true);
function roundTrip(s){
  assert.ok(validMailSave({version:25,state:s}));
  const mem=trialStore(),db=storage(()=>mem,assert.fail);
  db.read();assert.ok(db.write(s));return db.read();
}
function ride(id){
  const s=contractTrial(9),p=s.hero;
  summonAction(p,'on',id);summonAction(p,'saddle',id);return s;
}
function openRoad(s){
  Object.assign(s.floor,{open:true,aperture:1,started:true,blocks:[],objects:[],ledges:[],enemies:[]});
  s.hero.x=410;
}
const move=(s,i={},n=1)=>{for(let j=0;j<n;j++)fighterStep(s,i,STEP,quiet,rng);};
const damage=(p,n=1e15)=>legionDefense(p,n,quiet,null,false,rng);
test('十一種契約獸共用出戰本體，存讀、收回、死亡都維持正確的騎乘狀態',()=>{
  for(let id=0;id<=10;id++){
    const s=ride(id),p=roundTrip(s).hero,u=p.pack.units[id];
    assert.equal(saddleId(p),id);assert.ok(saddleUnit(p,u));assert.ok(!saddleUnit(p,{...u}));
    summonAction(p,'off',id);assert.equal(saddleId(p),-1);assert.ok(validPack(p));
    summonAction(p,'on',id);summonAction(p,'saddle',id);fallSpirits(p,[u]);
    assert.equal(saddleId(p),-1);assert.ok(validPack(p));assert.equal(p.pack.saddle,id);
  }
});
test('零階可騎雙犬，未出戰或搬運時禁止上騎。舊版七彩馬存檔沿用，靈魂爆發下騎',()=>{
  const p=readyTrial(0).hero;
  summonAction(p,'saddle',0);assert.equal(saddleId(p),0);
  summonAction(p,'saddle',1);assert.equal(saddleId(p),1);
  summonAction(p,'off',1);summonAction(p,'saddle',1);assert.equal(saddleId(p),-1);
  p.carry={};summonAction(p,'saddle',0);assert.equal(p.pack.riding,false);
  const s=ride(4);delete s.hero.pack.saddle;
  const q=roundTrip(s).hero;
  assert.equal(saddleId(q),4);
  castContract(q,'soulBurst',contractTree.soulBurst,{foes:[monster(400)],hit:quiet});
  assert.equal(saddleId(q),-1);assert.equal(q.pack.units[4].hp,0);
});
test('飛行可升降與懸停，停飛恢復重力；玉兔三跳與七彩馬二跳',()=>{
  for(const id of [9,10,11,12]){
    const s=id<11?ride(id):king(),p=s.hero;
    if(id>=11){courtOrder(p,'merge');courtOrder(p,'seat',id-8);}
    openRoad(s);move(s,{jumpHeld:true},32);assert.ok(p.y<BASE-30,id);
    const y=p.y;move(s,{},16);assert.ok(Math.abs(p.y-y)<1);
    move(s,{down:true},10);assert.ok(p.y>y);
    if(id<11)summonAction(p,'off',id);else courtOrder(p,'seat',0);
    move(s,{},65);assert.ok(p.grounded);
  }
  for(const id of [4,6]){
    const s=ride(id);openRoad(s);move(s);
    for(let j=0;j<(id===4?2:3);j++){
      move(s,{jump:true,jumpHeld:true});assert.ok(s.hero.vy<-420,id+' 第 '+(j+1)+' 跳');move(s,{jumpHeld:true},9);
    }
    const vy=s.hero.vy;move(s,{jump:true,jumpHeld:true});assert.ok(s.hero.vy>vy);
  }
});
test('騎乘本體持續出招，土螻吞噬不作用於首領、競技目標及精英',()=>{
  const s=ride(0),p=s.hero;openRoad(s);
  const target=monster(439);s.floor.enemies=[target];move(s,{},8);
  assert.ok(target.hp<target.max);assert.equal(p.pack.units[0].dx,0);
  const q=ride(8).hero;
  const foes=[{}, {big:true},{kind:'king'},{elite:true},{duel:true},{clockCore:0},{adam:true}].map(o=>({x:q.x,hp:1,max:100,...o}));
  saddlePulse({p:q,foes,hit:o=>o.hp=0});
  assert.deepEqual(foes.map(o=>o.hp),[0,1,1,1,1,1,1]);
});
test('七階開放三座，九階真身必須融合。按槽數成長，保留鎖定與分量',()=>{
  assert.equal(courtOrder(king(6).hero,'seat',1),'');
  const q=king(7).hero;
  for(const k of [1,2,3]){assert.ok(courtOrder(q,'seat',k));assert.ok(validLegion(q));}
  assert.equal(courtOrder(q,'merge'),'');assert.equal(courtOrder(q,'seat',4),'');
  const s=king(),p=s.hero,a=p.legion;
  assert.equal(courtOrder(p,'seat',4),'');
  const row=a.rows.find(r=>r.n===6),load=soulLoad(a);
  courtOrder(p,'merge',row.id,2);assert.equal(row.n,4);assert.equal(soulLoad(a),load-2);
  legionOrder(p,'lock',row.id);courtOrder(p,'merge');assert.equal(soulLoad(a),4);
  assert.ok(courtOrder(p,'seat',4));assert.ok(validLegion(p));
  courtOrder(p,'record');const plan=structuredClone(a.court.plan);
  assert.equal(courtOrder(p,'repeat'),'');damage(p);
  assert.deepEqual(a.court.plan,plan);assert.equal(soulLoad(a),4);
  assert.equal(a.rows.filter(r=>r.bound==='lost').length,2);
  assert.ok(a.rows.every(r=>r.lock || r.d.grade>=2));roundTrip(s);
});
test('移入亞當釋放兩萬槽，可再呼喊。重複屬性累加，真身只繼承一招，破碎後分批復活再融合',()=>{
  const s=king(),p=s.hero,a=p.legion;
  const initial=soulLoad(a);
  assert.ok(keepSoul(p,adamSpec()));assert.equal(keepSoul(p,adamSpec()),false);
  courtOrder(p,'best');assert.equal(soulLoad(a),initial);const first=courtStats(a);
  leaveAdamSoul(p,{hp:0,x:510,adam:true},s.floor,adamHP);
  assert.equal(a.souls.length,1);commandSouls(s,a.souls[0].id,false,rng);
  assert.equal(soulLoad(a),initial+adamFee);courtOrder(p,'best');
  const v=courtStats(a);
  assert.equal(v.load,40000);assert.equal(v.stage,4);assert.equal(v.count,2);
  assert.equal(v.max,adamHP*.6);assert.equal(v.atk,2*first.atk);assert.equal(v.spells.length,1);
  courtOrder(p,'seat',4);damage(p,100);courtOrder(p,'royal');courtOrder(p,'royal');
  assert.equal(courtStats(roundTrip(s).hero.legion).hp,v.max-100);
  assert.equal(damage(p),0);assert.equal(courtSeat(p),0);assert.equal(soulLoad(a),initial);
  legionOrder(p,'revive');assert.equal(courtOrder(p,'reforge'),'');
  a.mp=0;assert.equal(courtOrder(p,'restore'),'');
  a.mp=soulPrice(p,adamSpec(),true);courtOrder(p,'restore');assert.equal(a.mp,0);
  assert.equal(courtOrder(p,'seat',4),'');assert.equal(courtStats(a).count,0);
  const next=roundTrip(s).hero;
  courtOrder(next,'reforge');assert.deepEqual(courtStats(next.legion),first);
  assert.ok(next.legion.rows.some(r=>r.bound==='lost' && r.n===1));
  assert.ok(courtOrder(next,'seat',4));assert.ok(validLegion(next));
});
test('超過一百萬槽仍可融合。投入者能免費出征，陣亡自動復生，魔力不足巨劍停手',()=>{
  const s=king(),p=s.hero,a=p.legion;
  for(let j=0;j<51;j++){assert.ok(keepSoul(p,adamSpec()));courtOrder(p,'best');}
  assert.equal(courtStats(a).stage,8);assert.equal(courtStats(a).load,1020000);
  const r=a.rows.find(o=>o.bound);a.mp=0;legionOrder(p,'send',r.id);
  assert.ok(r.out);damage(p);assert.ok(r.out && r.hp===r.d.max);
  legionOrder(p,'back');courtOrder(p,'seat',4);openRoad(s);s.floor.enemies=[monster(456)];
  const m=graveField(p,s.floor);m.auto=Infinity;
  const attack=()=>reaperUpdate(reaperContext(s,0,quiet,rng,quiet),false,false);
  a.mp=0;attack();assert.equal(m.sword,undefined);assert.equal(courtSeat(p),4);
  a.mp=30;attack();assert.equal(m.sword,0);assert.equal(a.mp,0);
  assert.ok(validLegion(p));
});
test('正式副本傷勢與崩解回寫原角色，隔離試打不動用庫存',()=>{
  const s=raidTrial(9,null,'reaper',true),p=s.hero;
  courtOrder(p,'merge');courtOrder(p,'seat',4);
  damage(beginRaid(s,{tier:9}).battle.hero);assert.equal(courtSeat(p),4);
  const copy=beginRaid(s,{tier:9},()=>true).battle.hero;
  damage(copy,3);assert.equal(p.legion.court.loss,3);
  damage(copy);assert.equal(courtSeat(p),0);assert.ok(validLegion(p));
});
test('讀檔拒絕無核心的真身、非法遺契與偽造坐騎。教學與回顧同步',()=>{
  const s=king(),p=s.hero;courtOrder(p,'seat',3);p.legion.court.seat=4;assert.ok(!validLegion(p));
  p.legion.court.seat=0;p.legion.rows[0].bound='lost';assert.ok(!validLegion(p));
  const other=ride(0);other.hero.pack.saddle=78;assert.ok(!validPack(other.hero));
  const note=floorCourses.flatMap(c=>c.steps).find(t=>t.id==='keys');
  for(const line of [note.text,errandStories[2].ask,noteAction(king(),note).line,noteAction(ride(4),note).line])assert.ok(line.includes(ridingHint));
});
test('各契約特性只在騎乘時生效，跑動冰徑、焰尾與雷雲依相對位置命中',()=>{
  for(const id of [1,9,10]){
    const p=ride(id).hero;p.vx=100;p.dir=1;
    const foes=[-20,20,200].map(dx=>({...monster(p.x+dx),hp:999,ice:0}));
    const ctx={p,foes,hit:(o,amount)=>o.hp-=amount};
    saddlePulse(ctx);
    if(id===1)assert.deepEqual(foes.map(o=>o.ice),[.7,0,0]);
    else assert.deepEqual(foes.map(o=>o.hp),id===9?[909,999,999]:[889,889,999]);
    const before=structuredClone(foes);summonAction(p,'saddle',id);
    saddlePulse(ctx);assert.deepEqual(foes,before);
  }
});
test('融合配置只補缺額，出征與收回不重複計算屬性，崩解後保留自訂配置',()=>{
  const s=king(),p=s.hero,a=p.legion;
  const row=a.rows.find(r=>r.n===6);
  courtOrder(p,'merge',row.id,2);courtOrder(p,'record');
  const stats=courtStats(a);legionOrder(p,'send');legionOrder(p,'back');
  assert.deepEqual(courtStats(a),stats);
  courtOrder(p,'merge',row.id,1);courtOrder(p,'seat',4);damage(p);
  assert.equal(a.court.plan[0].n,2);assert.equal(row.n,3);
  assert.ok(courtOrder(p,'repeat'));assert.equal(row.n,1);
  assert.deepEqual(courtStats(a),stats);assert.equal(courtOrder(p,'repeat'),'');
});
test('黑犬奔襲、鶴滑翔、窮奇空衝。蟒與夔牛不能穿過電梯門',()=>{
  for(const id of [0,2,3,5,7]){
    const s=ride(id),p=s.hero;openRoad(s);
    if(id===0){move(s,{axis:1,jump:true});assert.ok(p.vx>400);}
    if(id===2){p.y=150;p.grounded=false;p.vy=210;move(s,{jumpHeld:true});assert.ok(p.vy<60);}
    if(id===5){move(s,{axis:1,jump:true});assert.ok(p.vx<400);move(s,{axis:1,jump:true});assert.ok(p.vx>500);}
    if(id===3 || id===7){
      s.floor.aperture=0;s.floor.open=false;p.x=110;move(s,{axis:1},110);
      assert.ok(p.x<GATE);
    }
  }
});
