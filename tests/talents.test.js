import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step, successor, healing } from '../src/game.js';
import { STEP, BASE, floorState } from '../src/data.js';
import { storage } from '../src/save.js';
import { fixtureJob } from './role-fixture.js';
import { newArrival, routeAction } from '../src/routes.js';
import { GENES, ROLLS, talentStat, effectText } from '../src/talent-data.js';
import {
  drawTalents, drawGrade, openPool, fusionOptions, evolveGene, fuseGenes, changeGene, changePlan,
  spendDraw, taipeiDay, rankLife, sacrificeCost,
} from '../src/talents.js';
import { previewTalent, applyTalent } from '../src/talent-actions.js';
import { hazardPlan, joinTrial } from '../src/talent-events.js';
import { attackPower, speedOf, pulsePower } from '../src/workshop.js';
import { talentPage } from '../src/talent-ui.js';

const rng=()=>.3;
const key='survivalworld:prototype:v1';
function sample(ids=[0],ranks=[]) {
  const s=start(rng,true),p=s.hero;
  p.traits=[...ids];
  p.traits.forEach((id,j)=>{
    p.talent.grades[id]=ranks[j]??GENES[id].min;
    if(GENES[id].extra) p.talent.used.push(id);
  });
  rankLife(p);
  p.career.stage='job';
  assert.ok(fixtureJob(s,0));
  for(const cmd of ['route-0','start']) assert.ok(newArrival(s,cmd));
  return s;
}
function database(value) {
  const map=new Map(),warnings=[];
  if(value) map.set(key,value);
  const db=storage(()=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}),m=>warnings.push(m));
  return {db,map,warnings};
}
function reload(s) {
  const {db,warnings}=database();
  db.write(s);const saved=db.read();
  assert.deepEqual(warnings,[]);assert.deepEqual(saved,s);
  return saved;
}
function issue(s,cmd) {
  const plan=previewTalent(s,cmd);
  assert.ok(plan,cmd);
  const result=applyTalent(s,plan,rng);assert.ok(result);
  assert.equal(applyTalent(s,plan,rng),'');
  return result;
}
function pick(p,id) {
  const pool=openPool(p);
  const sum=a=>a.reduce((n,g)=>n+g.weight,0);
  return (sum(pool.filter(g=>g.id<id))+GENES[id].weight/2)/sum(pool);
}
test('七個最低階各有獨立表，權重邊界正確且只能出現合法階級',()=>{
  assert.equal(ROLLS.length,7);
  ROLLS.forEach((row,min)=>{
    assert.equal(row.length,7-min);
    assert.equal(drawGrade(min,()=>0),min);
    assert.equal(drawGrade(min,()=>.999999),6);
    let offset=0;
    row.forEach((w,i)=>{
      assert.ok(w>0);
      assert.equal(drawGrade(min,()=>(offset+w/2)/row.reduce((a,b)=>a+b)),min+i);
      offset+=w;
    });
  });
  GENES.forEach((g,i)=>{
    assert.equal(g.id,i);if(g.extra) assert.equal(g.min,6);
    for(let r=g.min;r<=6;r++) assert.ok(effectText(i,r));
  });
});
test('連鎖追加可以抽到另一個追加天賦，普通池抽完自動停止，限定天賦不入池',()=>{
  const s=start(rng,true),p=s.hero;
  let i=0;
  const rolls=()=>[pick(p,6),0,pick(p,13),0][i++]??0;
  assert.ok(newArrival(s,'birth',rolls));
  assert.deepEqual(p.traits.slice(0,2),[6,13]);assert.equal(p.traits.length,6);
  assert.equal(p.talent.grades[6],6);assert.equal(p.talent.grades[13],6);
  assert.deepEqual(p.talent.used,[6,13]);assert.ok(p.talent.log.some(m=>m.includes('連鎖追加')));
  drawTalents(p,999,'測試',rng);
  assert.equal(new Set(p.traits).size,16);assert.equal(p.traits.length,16);
  assert.ok(p.traits.every(i=>GENES[i].weight>0));assert.equal(openPool(p).length,0);
  p.talent.crystals=1;assert.equal(spendDraw(p,'crystal'),'');assert.equal(p.talent.crystals,1);
  reload(s);
});
test('已消耗的追加天賦可以重抽，同一角色只觸發一次，換人清除個人紀錄',()=>{
  const s=sample([6,13]);const p=s.hero;
  issue(s,'fuse-6-13-22');assert.deepEqual(p.traits,[22]);
  const restored=reload(s),q=restored.hero;
  assert.deepEqual(drawTalents(q,1,'測試',()=>pick(q,6)),[6]);
  assert.equal(q.talent.used.length,2);assert.equal(q.traits.length,2);
  restored.dead='測試';successor(restored,rng,true);
  assert.deepEqual(restored.hero.talent.used,[]);assert.equal(restored.hero.talent.seq,0);
});
test('卡片與試煉獎勵分開扣除，預覽不扣款，最高階不消耗，效果確實套用',()=>{
  const s=sample([0]),p=s.hero;
  issue(s,'supply');assert.equal(previewTalent(s,'supply'),null);
  const n=speedOf(p);const plan=previewTalent(s,'cards-0');
  assert.equal(p.talent.cards,1);assert.equal(plan.result.grade,1);
  assert.ok(applyTalent(s,plan));assert.equal(speedOf(p),n+6);
  assert.equal(evolveGene(p,0,'cards'),'');assert.equal(p.talent.cards,0);
  p.talent.passes=6;
  for(let i=0;i<5;i++) issue(s,'passes-0');
  assert.equal(p.talent.grades[0],6);assert.equal(p.talent.passes,1);
  assert.equal(evolveGene(p,0,'passes'),'');assert.equal(p.talent.passes,1);
  assert.equal(evolveGene(p,4,'passes'),'');reload(s);
});
test('融合僅消耗材料，符合配方會提示，結果保底、取最高加一、封頂，支援再融合',()=>{
  const s=sample([0]),p=s.hero;
  const n=pick(p,1);drawTalents(p,1,'測試',()=>n);
  assert.ok(p.talent.log.some(m=>m.includes('發現融合')));
  assert.ok(fusionOptions(p).some(o=>o.out===16));
  assert.equal(fuseGenes(p,0,0,16),'');assert.equal(fuseGenes(p,0,1,22),'');
  assert.ok(fuseGenes(p,0,1,16));assert.deepEqual(p.traits,[16]);assert.equal(p.talent.grades[16],2);
  const high=sample([2,8,10],[2,5,3]);
  issue(high,'fuse-2-8-17');assert.equal(high.hero.talent.grades[17],6);
  issue(high,'fuse-17-10-21');assert.equal(high.hero.talent.grades[21],6);
  assert.equal(high.hero.traits.length,1);
  assert.ok(openPool(high.hero).some(o=>o.id===2));assert.ok(!openPool(high.hero).some(o=>o.id===17));
  const capped=sample([1,2]);assert.ok(fuseGenes(capped.hero,1,2,18));assert.equal(capped.hero.talent.grades[18],3);
  const duplicate=sample([0,1,16]);assert.equal(fuseGenes(duplicate.hero,0,1,16),'');
  reload(high);
});
test('同一顆天賦升階後合成，舊效果移除，生命上限隨天賦重新計算',()=>{
  const s=sample([2,7]),p=s.hero;
  assert.equal(p.max,125);
  p.talent.cards=1;issue(s,'cards-2');assert.equal(p.max,133);
  p.career.bonus.push(2);issue(s,'fuse-7-2-16');
  assert.equal(p.max,100);assert.equal(p.hp,100);assert.equal(talentStat(p,'wood'),0);
  assert.deepEqual(p.career.bonus,[16]);reload(s);
});
test('持續型 SSS 依台灣日期限領，獻祭向上取整且保留上限債務，抽池不足不扣',()=>{
  const before=Date.parse('2026-12-17T15:59:59Z'),day=taipeiDay(before);
  assert.equal(taipeiDay(before+1000),day+1);
  const s=sample([14,15,2]);const p=s.hero;
  assert.equal(p.max,125);assert.equal(sacrificeCost(p),32);
  assert.ok(spendDraw(p,'blood',()=>0));assert.equal(p.max,93);assert.equal(p.hp,93);
  assert.ok(spendDraw(p,'daily',()=>0,day));assert.equal(spendDraw(p,'daily',rng,day),'');
  const q=reload(s).hero;
  assert.equal(spendDraw(q,'daily',rng,day-1),'');assert.ok(spendDraw(q,'daily',()=>0,day+1));
  assert.ok(fuseGenes(q,0,2,16));assert.equal(q.max,68);
  drawTalents(q,99,'測試',rng);const max=q.max;
  assert.equal(spendDraw(q,'blood'),'');assert.equal(max,q.max);
});
test('診所正常變異可以拒絕，確認後替換並記錄，變異產物還可再次變異、融合',()=>{
  const s=sample([0,9]),p=s.hero;p.x=900;
  step(s,{door:true},STEP);assert.ok(p.talent.choice);
  issue(s,'decline');assert.deepEqual(p.traits,[0,9]);assert.equal(changeGene(p,0),'');
  step(s,{door:true},STEP);step(s,{door:true},STEP);assert.ok(!p.talent.choice);
  s.floor=floorState(2,rng);step(s,{door:true},STEP);
  issue(s,'change-0');assert.deepEqual(p.traits,[9,23]);assert.equal(p.talent.grades[23],3);
  assert.ok(openPool(p).some(g=>g.id===0));assert.equal(talentStat(p,'speed'),0);
  assert.ok(pulsePower(p)>3);
  assert.ok(changeGene(p,23,true));assert.ok(p.traits.includes(25));
  assert.ok(changeGene(p,25,true));assert.ok(p.traits.includes(26));assert.ok(healing(s)<30);
  assert.ok(fuseGenes(p,9,26,20));assert.deepEqual(p.traits,[20]);reload(s);
});
test('污染密室開箱強制變異，結晶與每個箱子的變異都不重複結算',()=>{
  const s=sample([0,4]),p=s.hero;
  const r=s.floor.rooms.find(o=>o.secret);s.floor.room=s.floor.rooms.indexOf(r);
  assert.equal(hazardPlan(s).id,4);assert.equal(changePlan(p,4,true).grade,5);
  p.x=r.sites[1].x;step(s,{door:true},STEP);assert.ok(p.traits.includes(25));assert.ok(!p.traits.includes(4));
  assert.equal(attackPower(p),1);assert.equal(p.talent.crystals,1);
  const q=reload(s);step(q,{door:true},STEP);assert.deepEqual(q.hero.traits,p.traits);
  q.hero.x=r.sites[2].x;step(q,{door:true},STEP);assert.equal(q.hero.talent.crystals,1);
  assert.ok(q.hero.traits.includes(26));assert.ok(q.hero.talent.log.some(t=>t.includes('強制變異')));
});
test('奇數樓活動報名與實際戰鬥，兩個守衛同一擊倒下只發一次，獎勵可跨樓',()=>{
  const s=sample([11,2]),p=s.hero;assert.ok(routeAction(s,'equip-0-echo'));
  issue(s,'join');assert.equal(joinTrial(s),'');p.x=900;
  step(s,{door:true},STEP);assert.equal(s.floor.room,0);
  const r=s.floor.rooms[0];assert.equal(r.enemies.filter(m=>m.trial).length,2);
  for(const m of r.enemies.filter(o=>o.trial)) {m.x=p.x+Math.sign(m.x-p.x)*90;m.hp=3;}
  step(s,{skill:true},STEP);assert.equal(r.enemies.filter(m=>m.trial).length,0);
  assert.equal(s.floor.gifts.trial,'done');assert.equal(p.talent.passes,1);
  const after=reload(s);after.floor=floorState(2,rng);after.hero.x=140;
  assert.equal(joinTrial(after),'');issue(after,'passes-2');assert.equal(after.hero.talent.grades[2],3);
  assert.equal(after.hero.talent.passes,0);assert.equal(after.hero.talent.cards,0);
});
test('分支首獎走同一權重池，允許連鎖且換樓不再重領，寶庫發卡一次',()=>{
  const s=sample([0]),p=s.hero;
  s.floor.mission.counts[0]=3;
  let rolls=[pick(p,6),0];
  assert.ok(routeAction(s,'reward',()=>rolls.shift()??0));assert.equal(p.traits.length,4);
  s.floor=floorState(2,rng);s.floor.mission.counts[0]=3;
  assert.ok(routeAction(s,'reward',rng));assert.equal(p.traits.length,4);
  s.floor.enemies=[];p.x=s.floor.sites.at(-1).x;p.y=BASE;
  step(s,{door:true},STEP);step(s,{door:true},STEP);assert.equal(p.talent.cards,1);reload(s);
});
test('第 3 版遷移保留出生及成長天賦、舊職業、家具、角色及快照，重讀不會重抽',()=>{
  const s=sample([6,2,7,8]),p=s.hero;p.career.bonus=[8];p.hp=57;
  s.elevator.tier=1;s.elevator.decks=[1];s.elevator.items=[{id:'桌',x:100,rise:170,type:'bench'}];
  p.paths=[0,0,0,0,0];p.points=0;
  delete p.talent;delete s.floor.gifts;
  p.career.slots[0]='echo';
  const previous=structuredClone(s);
  previous.hero.career.slots=previous.hero.career.slots.slice(0,2);
  const value=JSON.stringify({version:3,state:previous});
  const {db,map,warnings}=database(value);
  const saved=db.read();assert.deepEqual(saved.hero.traits,p.traits);assert.deepEqual(saved.hero.career,{...p.career,legacyBasics:true});
  assert.deepEqual(saved.hero.talent.grades,{6:6,2:2,7:0,8:1});assert.deepEqual(saved.hero.talent.used,[6]);
  assert.equal(saved.hero.hp,57);assert.equal(saved.hero.max,125);assert.deepEqual(saved.home,s.home);
  db.write(saved);assert.equal(map.get(key+':backup-v3'),value);
  assert.deepEqual(db.read(),saved);assert.deepEqual(warnings,[]);
});
test('偽造等級、重複天賦、缺少一次性紀錄會保留原始快照，通知文字會跳脫',()=>{
  for(const mutate of [p=>p.traits.push(6),p=>p.talent.used=[],p=>p.talent.grades[6]=1,p=>p.talent.cards=-1]) {
    const s=sample([6,2]);mutate(s.hero);s.hero.career.slots=['echo',s.hero.career.slots[1]];
    const raw=JSON.stringify({version:5,state:s}),{db,map,warnings}=database(raw);
    assert.equal(db.read(),null);db.write(sample());assert.equal(map.get(key),raw);assert.equal(warnings.length,1);
  }
  const s=sample();s.hero.talent.log.push('<測試>');
  assert.ok(talentPage(s,'journal',v=>v.replaceAll('<','&lt;')).includes('&lt;測試'));
});

test('第 4 版封存舊點數，保留已學技能、裝備欄、冷卻、備份與生命獻祭',()=>{
  const s=sample([2,15]),p=s.hero;
  p.points=7;p.paths=[3,2,5,4,6];
  delete p.career.learned;
  p.career.slots=['heal','frost'];p.career.timers={heal:3.5,frost:.75};
  p.talent.debt=31;p.max=p.hp=134;
  const raw=JSON.stringify({version:4,state:s});
  const {db,map,warnings}=database(raw),restored=db.read(),q=restored.hero;
  assert.equal(q.max,94);assert.equal(q.hp,94);assert.equal(q.talent.debt,31);
  assert.deepEqual(q.legacyTraining,{paths:p.paths,points:7});
  assert.ok(!('paths' in q) && !('points' in q));
  assert.deepEqual(q.career.learned,['wave','heal','frost','ward','pull']);
  assert.deepEqual(q.career.slots,[...p.career.slots,'whirl','rushCut','quake']);assert.deepEqual(q.career.timers,p.career.timers);
  assert.equal(attackPower(q),1);assert.equal(speedOf(q),182);assert.equal(pulsePower(q),3);
  assert.equal(map.get(key),raw);db.write(restored);
  assert.equal(map.get(key+':backup-v4'),raw);assert.equal(JSON.parse(map.get(key)).version,25);
  assert.deepEqual(db.read(),restored);assert.deepEqual(warnings,[]);
  assert.ok(routeAction(restored,'equip-0-ward'));assert.ok(routeAction(restored,'equip-0-heal'));
  q.career.timers.heal=0;q.hp=15;
  step(restored,{skill:true},STEP);assert.equal(q.hp,45);
  q.talent.cards=1;issue(restored,'cards-2');assert.equal(q.max,102);
  assert.deepEqual(q.legacyTraining,{paths:p.paths,points:7});
  restored.dead='測試';successor(restored,rng);
  assert.equal(restored.hero.legacyTraining,undefined);assert.deepEqual(restored.hero.career.learned,[]);
});

test('舊版高額獻祭保留至少一點生命上限，受傷及陣亡者不被補血',()=>{
  for(const [hp,debt,max,expected] of [[12,129,11,1],[29,10,130,29],[0,10,130,0]]) {
    const s=sample([15]),p=s.hero;
    p.talent.debt=debt;p.points=0;p.paths=[0,0,0,4,0];p.hp=hp;p.max=max;
    if(!hp) s.dead='測試';
    p.career.slots=['echo',p.career.slots[1]];
    const {db}=database(JSON.stringify({version:4,state:s}));
    const after=db.read();assert.equal(after.hero.hp,expected);
    assert.equal(after.hero.max,Math.max(1,100-debt));assert.equal(after.dead,s.dead);reload(after);
  }
});

test('分支獎勵暫給經驗，沿用天賦加成，升級不發放舊五系點數，換樓不得重抽首獎',()=>{
  const s=sample([9]),p=s.hero;
  s.floor.mission.counts[0]=3;
  assert.match(routeAction(s,'reward',()=>0),/經驗 \+2.*抽中/);
  assert.equal(p.xp,2);assert.equal(p.traits.length,2);
  assert.equal(routeAction(s,'reward'),'');assert.equal(p.xp,2);
  s.floor=floorState(2,rng);s.floor.mission.counts[0]=3;
  assert.match(routeAction(s,'reward'),/經驗 \+2.*Lv.2/);
  assert.equal(p.rank,2);assert.equal(p.xp,0);assert.equal(p.traits.length,2);
  assert.ok(!('points' in p) && !('paths' in p));reload(s);
});

test('拒絕破損的舊投入紀錄和不存在的已學技能，原檔保持不變',()=>{
  for(const version of [4,5]) {
    const s=sample([4]);
    if(version===4) {s.hero.points=3;s.hero.paths=[1,-1,2,4,1];}
    else s.hero.career.learned=['invalid'];
    const raw=JSON.stringify({version,state:s}),{db,map,warnings}=database(raw);
    assert.equal(db.read(),null);db.write(sample());assert.equal(map.get(key),raw);assert.equal(warnings.length,1);
  }
});
