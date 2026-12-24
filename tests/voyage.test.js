import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldTrial } from '../src/disaster-trial.js';
import { BASE, STEP } from '../src/data.js';
import { step } from '../src/game.js';
import { deposit } from '../src/workshop.js';
import { stockOf } from '../src/pantry.js';
import { area } from '../src/regions.js';
import { summonTierEnd } from '../src/summon-data.js';
import { fieldCommand, hazardRate, fieldTick } from '../src/disaster.js';
import { interact, portal } from '../src/expedition.js';
import { roomClock, roomObjective } from '../src/world-actions.js';
import { routePosition, worldRooms } from '../src/world-rooms.js';
import { voyageSpec, voyageTicket, liveRules, voyageRules, squall } from '../src/voyage.js';
import { voyageReport } from '../src/voyage-ui.js';
import { knownWorlds, travelWorlds, mapRandom, planDestination, canNavigate } from '../src/destinations.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { questInteraction } from '../src/quest-route.js';
import { courseFor } from '../src/course-progress.js';

const silent=()=>{};
function restore(s) {
  const db=trialStore(),save=()=>storage(()=>db,assert.fail);
  assert.ok(save().write(s));
  const copy=save().read();
  assert.deepEqual(copy,s);
  return copy;
}
const tick=(s,n=1,input={})=>{for(let i=0;i<n;i++) step(s,input,STEP,silent,()=>.5);};
function stand(s,x) {
  Object.assign(s.hero,{x,y:BASE,grounded:true,vy:0,vx:0});
  return portal(s);
}
function use(s) {
  const target=stand(s,routePosition(s.floor));
  assert.equal(target?.type,'explore');
  interact(s,target,silent);
  return target;
}
test('所有職業按出發階級抽相鄰世界，兩端不越界，電梯等級不參與',()=>{
  const s=fieldTrial('market'),rng=mapRandom(288);
  for(let tier=0;tier<10;tier++) {
    s.hero.rank=tier?summonTierEnd(tier-1)+1:1;
    const found=new Set();
    for(let j=0;j<400;j++) {
      const d=planDestination(s,rng);
      assert.equal(d.ticket.playerTier,tier);
      found.add(d.ticket.tier);
    }
    assert.deepEqual([...found].sort(),[tier-1,tier,tier+1].filter(n=>n>=0 && n<=9));
  }
});
test('八世界與兩座特殊站各十種配置，隨機時限、種群、建築、事件可讀回，出口在第一道牆前',()=>{
  const sizes=new Set(),durations=new Set(),waits=new Set(),types=new Set(),events=new Set();
  assert.equal(travelWorlds.length,8);assert.equal(knownWorlds.length,10);
  for(const w of knownWorlds) for(let tier=0;tier<=9;tier++) {
    const s=fieldTrial(w.id,17+knownWorlds.indexOf(w)*1000+tier,tier),f=s.floor,v=f.exploration;
    assert.equal(v.tier,tier);assert.equal(v.rules.length,1+Math.floor(tier/3));
    assert.equal(f.sites.at(-1).type,'vault');
    assert.equal(f.rooms[0].name,'地下診所');
    assert.equal(f.rooms.length,v.districts+2);
    assert.ok(f.rooms[v.room].center+42<f.blocks[0].x-25);
    if(w.limit===null) assert.equal(f.limit,null);
    else assert.ok(f.limit>f.world.collapse.outer+f.world.collapse.inner+v.stay);
    sizes.add(v.districts);durations.add(v.limit);waits.add(v.stay);types.add(v.species);events.add(f.events.join());
    assert.ok(f.loot.length>=v.richness*v.districts);
    if(w.id==='harvest') assert.ok(!f.events.includes(1) && !f.enemies.length);
    restore(s);
  }
  assert.equal(sizes.size,5);assert.ok(durations.size>5 && waits.size>2 && types.size>=4 && events.size>5);
});
test('各世界每區保底份數逐階增加，箱子、裝備與幸運不參與分級',()=>{
  for(const w of knownWorlds) {
    let max=0;
    for(let tier=0;tier<=9;tier++) {
      const rolls=Array.from({length:30},(_,n)=>{
        const seed=1500000000+n*18000000+(tier===9?800000000:0);
        const ticket=voyageTicket(seed,tier);
        assert.equal(ticket.tier,tier);
        return voyageSpec(ticket,w).richness;
      });
      assert.ok(Math.min(...rolls)>max);max=Math.max(...rolls);
    }
  }
});
test('隨機豐收站與條件密庫分離。未達條件不可導航，安全層優先，到站只扣一次電',()=>{
  const s=fieldTrial('warehouse',17,4),f=s.floor,c=s.elevator;
  assert.notEqual(planDestination(s,()=>.99).id,'harvest');
  f.n=12;
  assert.equal(planDestination(s,()=>.99).id,'harvest');
  Object.assign(c,{radar:2,power:3,logbook:['market','warehouse','frost','harvest']});
  assert.equal(canNavigate(c,f.world,'harvest'),false);
  assert.equal(fieldCommand(s,'course-relic'),'');
  c.logbook.push('dunes');assert.ok(fieldCommand(s,'course-relic'));
  f.n=20;assert.equal(planDestination(s,()=>.99).id,'haven');
  f.n=12;assert.notEqual(planDestination(s,()=>.2,true).id,'relic');
  f.started=true;f.elapsed=f.stay.elapsed=f.stay.required;
  tick(s,1,{next:true});assert.equal(s.destination.id,'relic');assert.equal(c.power,2);
  const copy=restore(s);
  tick(s,80);tick(copy,80);
  assert.deepEqual(copy,s);assert.equal(s.floor.world.id,'relic');assert.equal(s.elevator.power,2);
  assert.ok(Math.abs(s.floor.exploration.tier-4)<=1);
  restore(s);
});
test('隱藏規則未解析不洩漏。可提前偵測，開門計時新增、替換和移除，開箱依生效規則結算一次',()=>{
  const s=fieldTrial('market',17,4,true),f=s.floor,v=f.exploration;
  const report=()=>voyageReport(s,{sectionTitle:x=>x,row:(k,x)=>k+x,intro:x=>x});
  assert.equal(report().split('未解析').length-1,2);
  s.elevator.radar=1;
  for(const id of v.hidden) assert.ok(report().includes(voyageRules[id][0]));
  for(const [time,index] of [[29,-1],[30,0],[74,0],[75,1],[119,1],[120,-1]]) {
    f.elapsed=time;
    assert.deepEqual(liveRules(f),index<0?v.rules:v.rules.concat(v.hidden[index]));
  }
  f.room=0;
  const o=area(f).sites.find(o=>o.type==='cache');
  stand(s,o.x);
  const before=s.hero.gear;
  interact(s,o,silent,()=>.99);interact(s,o,silent,()=>.99);
  assert.equal(s.hero.gear-before,v.rules.includes('parts')?4:2);
  restore(s);
});
for(const w of knownWorlds) test(w.name+'實際進出、支線中繼存檔、阻擋重領及返艙',()=>{
  let s=fieldTrial(w.id,18,1),f=s.floor;
  Object.assign(f,{open:true,aperture:1,started:true,rich:false});
  const center=f.rooms[f.exploration.room].center;
  interact(s,stand(s,center),silent);assert.equal(f.room,f.exploration.room);
  assert.equal(portal(s).type,'exit');
  const old=use(s);assert.equal(f.exploration.step,1);
  interact(s,old,silent);assert.equal(f.exploration.step,1);
  s=restore(s);f=s.floor;
  if(['warehouse','harvest','frost'].includes(w.id)) {
    use(s);assert.equal(f.exploration.step,1);roomClock(f,7,silent);
  }
  if(['outbreak','fallout'].includes(w.id)) {
    const enemies=area(f).enemies;
    if(w.id==='outbreak') assert.ok(enemies.filter(e=>e.undead).length>=3);
    else assert.ok(enemies.every(m=>m.mutant));
    use(s);assert.equal(f.exploration.step,1);
    area(f).enemies=[];
  }
  if(w.id==='twilight') {
    s.hero.gear=1;use(s);assert.equal(f.exploration.step,1);
    s.hero.gear=s.hero.keep.gear=2;
  }
  use(s);
  if(w.id==='relic') use(s);
  assert.equal(roomObjective(f),undefined);
  assert.equal(f.exploration.step,worldRooms[w.id].actions.length);
  const held=structuredClone(s.hero);
  interact(s,old,silent);
  assert.deepEqual(s.hero,held);
  if(w.id==='market') assert.equal(s.hero.food,9);
  if(w.id==='twilight') assert.equal(s.hero.gear,0);
  if(w.id==='dunes') assert.equal(s.hero.needs.drink,100);
  if(w.id==='frost') assert.equal(f.disaster.shield,45);
  interact(s,stand(s,center),silent);
  assert.equal(f.room,-1);
  stand(s,140);deposit(s);
  if(w.id==='outbreak') assert.equal(s.home.residents,1);
  if(w.id==='warehouse') assert.equal(stockOf(s.home,'fish'),3);
  if(w.id==='harvest') assert.equal(stockOf(s.home,'carrot'),6);
  restore(s);
});
test('洪水支線可游出水面、向下潛、閥口換氣。一般房間沿用舊規則',()=>{
  const s=fieldTrial('flood',17,0,true),d=s.floor.disaster;
  assert.ok(hazardRate(s)>0);
  fieldTick(s,2,silent);assert.equal(d.dose,24);
  tick(s,1,{jump:true});tick(s,30);assert.ok(s.hero.y<BASE-85 && hazardRate(s)<0);
  tick(s,40,{down:true});assert.equal(s.hero.y,BASE);
  use(s);assert.ok(hazardRate(s)<0);
  s.floor.room=0;assert.equal(hazardRate(s),-16);restore(s);
});
test('風暴只加劇室外危害，防輻射服只減輕當層劑量',()=>{
  for(const id of ['frost','dunes','fallout']) {
    const s=fieldTrial(id,17,0,true),f=s.floor;
    f.room=-1;stand(s,310);
    const before=hazardRate(s);
    if(id==='fallout') {
      f.room=f.exploration.room;use(s);f.room=-1;
      assert.equal(hazardRate(s),before/2);
    } else {
      f.elapsed=25;
      assert.ok(squall(f));assert.equal(hazardRate(s),before*1.75);
      f.room=f.exploration.room;assert.ok(hazardRate(s)<0);
    }
  }
});
test('密庫超時重置、崩塌時仍可撤出，不可開新機關',()=>{
  const s=fieldTrial('relic',17,3,true),f=s.floor;
  use(s);roomClock(f,12,silent);assert.equal(f.exploration.step,0);
  f.elapsed=f.limit-95;
  assert.equal(stand(s,routePosition(f)),undefined);
  assert.equal(stand(s,area(f).center).type,'exit');
});
test('第八章與生存筆記說明分階，支線入口不遮蔽任務物',()=>{
  const s=fieldTrial('warehouse',17,1,true);
  s.floor.room=-1;
  const site=stand(s,s.floor.rooms[s.floor.exploration.room].center);
  const q={close:true,phase:'take',n:7};
  assert.equal(questInteraction(s,q,null,site),q);
  assert.match(JSON.stringify(courseFor(8)),/星蝕密庫/);
});
test('不接受越階、改種子、無效規則、錯誤房號、偽造倒數與重領進度',()=>{
  const reject=s=>assert.equal(storage(()=>trialStore(),silent).write(s),false);
  for(const patch of [{tier:9},{seed:1},{rules:['???']},{room:0},{timer:10},{step:3}]) {
    const s=fieldTrial('twilight',17,1,true);
    Object.assign(s.floor.exploration,patch);reject(s);
  }
  const s=fieldTrial('flood',17,4);
  s.floor.started=true;s.floor.stay.elapsed=s.floor.elapsed=s.floor.stay.required;
  tick(s,1,{next:true});s.destination.ticket.playerTier=9;reject(s);
});
test('保留無分階資料的第 24 版在途行程，下次出發才套用階級及地圖',()=>{
  const s=fieldTrial('outbreak');
  s.floor.started=true;s.floor.stay.elapsed=s.floor.elapsed=30;
  tick(s,1,{next:true});delete s.destination.ticket;
  const copy=restore(s);tick(copy,80);
  assert.equal(copy.floor.exploration,undefined);assert.equal(copy.floor.zones.length,8);
  copy.floor.started=true;copy.floor.stay.elapsed=copy.floor.elapsed=30;
  tick(copy,1,{next:true});assert.equal(copy.destination.ticket.playerTier,0);
  tick(copy,80);assert.equal(copy.floor.exploration.version,1);restore(copy);
});
test('新房間守住原地換人及永久死亡的界線，保留家產，不帶走前人的物資',async()=>{
  const { prepareRecreation }=await import('../src/routes.js');
  const s=fieldTrial('warehouse',17,0,true);
  s.home.herb=8;
  use(s);roomClock(s.floor,5,silent);use(s);
  const again=prepareRecreation(s,()=>.5);
  assert.ok(again.floor.tutorial);
  assert.deepEqual(again.floor.exploration,s.floor.exploration);
  assert.equal(again.hero.finds,undefined);restore(again);
  s.floor.elapsed=s.floor.limit-STEP/2;tick(s);
  assert.ok(s.dead);assert.equal(s.hero.finds,undefined);
  assert.equal(s.home.herb,8);assert.equal(s.deathWorld.id,'warehouse');restore(s);
});
test('支線站位、出口與首道牆可步行往返。無須跳過障礙或搬家具',()=>{
  for(const w of knownWorlds) for(let seed=17;seed<27;seed++) {
    const s=fieldTrial(w.id,seed,0),f=s.floor;
    f.open=true;f.started=true;f.aperture=1;f.rich=false;
    // 單獨測通行性，消除受傷擊退。支線的戰鬥門檻由各世界獨立測試。
    f.enemies=[];for(const r of f.rooms) r.enemies=[];
    const center=f.rooms[f.exploration.room].center;
    for(let i=0;i<320 && s.hero.x<center-12;i++) tick(s,1,{axis:1});
    assert.equal(portal(s)?.to,f.exploration.room);
    tick(s,1,{door:true});assert.equal(f.room,f.exploration.room);
    tick(s,1,{door:true});assert.equal(f.room,-1);
    for(let i=0;i<320 && s.hero.x>160;i++) tick(s,1,{axis:-1});
    assert.ok(s.hero.x<=160 && !s.dead,w.id);
  }
});
