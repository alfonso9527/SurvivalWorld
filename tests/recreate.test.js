import test from 'node:test';
import { jobScreen } from './role-fixture.js';
import assert from 'node:assert/strict';
import { newHero } from '../src/data.js';
import { start, successor } from '../src/game.js';
import { newArrival, prepareRecreation, routeAction } from '../src/routes.js';
import { joinTrial } from '../src/talent-events.js';
import { storage } from '../src/save.js';

const rng=()=>.31;
function finish(s) {
  assert.ok(newArrival(s,'birth',rng));
  jobScreen(s);
  for(const cmd of ['job-7','route-0','start']) assert.ok(newArrival(s,cmd,rng));
  return s;
}
function active() {
  const s=finish(start(rng,true));
  Object.assign(s.elevator,{tier:2,decks:[1],door:41,armor:1,items:[{type:'fridge',x:90,rise:170}]});
  Object.assign(s.home,{crew:true,pet:true,store:2,food:3,gear:4,wood:5,herb:2,gem:1,serial:6,packed:[{type:'box',x:500}]});
  return s;
}
function records() {
  const data=new Map(),messages=[];
  const store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const open=()=>storage(()=>store,msg=>messages.push(msg));
  return {open,store,messages};
}

test('重新創角沿用永久家園，新人沒有舊角色的天賦、職業、裝備、隨身物資與封存資料',()=>{
  const s=active(),p=s.hero;
  Object.assign(p,{rank:7,food:4,gear:2,kits:3,keep:{gear:2},legacyTraining:{points:1,paths:[2,0,0,0,0]}});
  p.career.learned=['wave'];
  p.owned.coat=p.wear.coat=true;
  Object.assign(p.talent,{cards:3,crystals:4,passes:1,started:true,debt:10});
  const before=structuredClone(s),next=prepareRecreation(s,rng);
  assert.deepEqual(s,before);
  assert.deepEqual(next.home,before.home);
  assert.deepEqual(next.elevator,before.elevator);
  assert.deepEqual(next.hero,newHero(p.id+1,rng,true));
  assert.deepEqual(next.floor,before.floor);
});

test('創角各步驟立即存讀，重載不跳步、不重抽天賦，完成後才能再次換人',()=>{
  const {open,messages}=records();
  let s=prepareRecreation(active());
  for(const [cmd,stage] of [['birth','talent'],['job-7','job'],['route-2','route'],['start','route']]) {
    if(cmd==='job-7') jobScreen(s);
    const file=open();
    file.read();
    assert.equal(file.write(s),true);
    const read=open().read();
    assert.deepEqual(read,s);
    s=read;
    assert.equal(s.hero.career.stage,stage);
    assert.equal(prepareRecreation(s),null);
    assert.ok(newArrival(s,cmd,rng));
    assert.equal(newArrival(s,cmd,rng),false);
  }
  assert.equal(s.hero.career.branch,2);
  assert.equal(prepareRecreation(s).hero.id,3);
  assert.deepEqual(messages,[]);
});

test('從室內換人回同層電梯，保留倒數、開門、寶箱、進行中的試煉和已領獎紀錄',()=>{
  const s=active(),f=s.floor;
  assert.ok(joinTrial(s));
  Object.assign(f,{room:0,started:true,elapsed:77,open:true,aperture:1,recalled:true});
  f.rooms[0].sites.find(o=>o.type==='cache').done=true;
  f.gifts.cache=f.gifts.clinic=true;
  f.mission={counts:[3,0,0],claimed:true};
  s.hero.x=f.rooms[0].center;
  const next=prepareRecreation(s);
  const room=next.floor.rooms[0];
  assert.deepEqual(room.resting,f.rooms[0].enemies);
  assert.deepEqual(room.enemies,[]);
  assert.deepEqual(next.floor,{...f,room:-1,rooms:f.rooms.map((r,i)=>i?r:{...r,enemies:[],resting:r.enemies})});
  assert.equal(next.hero.x,newHero(2,rng,true).x);
  assert.equal(next.elevator.door,41);
  finish(next);
  assert.equal(routeAction(next,'reward',rng),'');
  assert.equal(joinTrial(next),'');
});

test('未領獎的個人任務重新累計，保留房間探索與已完成的樓層事件',()=>{
  const s=active();
  s.floor.mission.counts=[3,1,0];
  const room=s.floor.rooms[0];
  room.visited=room.surveyed=true;
  s.floor.gifts.trial='done';
  const next=finish(prepareRecreation(s));
  assert.deepEqual(next.floor.mission,{counts:[0,0,0],claimed:false});
  assert.equal(routeAction(next,'reward',rng),'');
  assert.equal(next.floor.rooms[0].surveyed,false);
  assert.equal(next.floor.rooms[0].visited,true);
  assert.equal(next.floor.gifts.trial,'done');
  assert.equal(room.surveyed,true);
});

test('搬運中換人依家具來源歸位或收納，無法放回時仍保留，野外物件不自動入庫',()=>{
  for(const [item,dest] of [
    [{type:'box',x:55},'items'],[{type:'box',x:90,rise:170},'packed'],
    [{type:'box',x:55,packed:true},'packed'],[{type:'bench',x:212,crafted:true},'packed'],
    [{type:'shelf',x:700},null],
  ]) {
    const s=active();
    s.hero.carry=item;
    const before=structuredClone(s),expected=structuredClone(s.home),cabin=structuredClone(s.elevator);
    if(dest) (dest==='items'?cabin:expected)[dest].push(item);
    const next=prepareRecreation(s);
    assert.deepEqual(s,before);
    assert.deepEqual(next.home,expected);
    assert.deepEqual(next.elevator,cabin);
    assert.equal(next.hero.carry,null);
    const {open}=records();
    assert.ok(open().write(next));
    assert.deepEqual(open().read(),next);
  }
});

test('換樓中或死亡時不可主動換人，死亡接替仍前進一樓並修復門板',()=>{
  const s=active();
  s.travel=.8;
  assert.equal(prepareRecreation(s),null);
  s.travel=0;
  s.dead='陣亡';
  assert.equal(prepareRecreation(s),null);
  successor(s,rng,true);
  assert.equal(s.hero.id,2);
  assert.equal(s.floor.n,2);
  assert.equal(s.elevator.door,100);
});

test('儲存空間不足時不能寫入新角色，原角色和搬運中的家具仍可讀取',()=>{
  const {open,store,messages}=records(),file=open(),s=active();
  s.hero.carry={type:'box',x:55};
  assert.ok(file.write(s));
  assert.ok(file.write(s));
  store.setItem=()=>{throw Error('空間不足');};
  assert.equal(file.write(prepareRecreation(s)),false);
  assert.equal(file.write(s),false);
  assert.deepEqual(open().read(),s);
  assert.equal(messages.length,1);
});

test('另一分頁已更新進度時，重新創角不覆寫最新角色與永久倉庫',()=>{
  const {open,messages}=records(),first=open(),s=active();
  assert.ok(first.write(s));
  const other=open(),newer=other.read();
  newer.home.food++;
  assert.ok(other.write(newer));
  assert.equal(first.write(prepareRecreation(s)),false);
  assert.deepEqual(open().read(),newer);
  assert.match(messages[0],/另一分頁/);
});
