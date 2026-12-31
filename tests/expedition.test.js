import { GENES } from '../src/talent-data.js';
import test from 'node:test';
import { employed } from './role-fixture.js';
import assert from 'node:assert/strict';
import { STEP, LENGTH, GATE, BASE, floorState, newHero, monster } from '../src/data.js';
import { start, step, successor, edge, placement } from '../src/game.js';
import { area, adventure, baseCamp } from '../src/regions.js';
import { portal, recall } from '../src/expedition.js';
import { craft, transfer, stored, award, pack, unpack, salvage } from '../src/workshop.js';
import { storage } from '../src/save.js';
import { menuCommand } from '../src/menus.js';

const rng=()=>.3;
// 探索與戰鬥案例使用有守衛及定時追擊的普通樓層。
const fresh=()=>({...start(rng),floor:floorState(1,rng)});
const run=(s,i={},frames=1)=>{ for(let j=0;j<frames;j++) step(s,i,STEP,()=>{},rng); };
function open(s) { run(s,{door:true});run(s,{},20); }
function walk(s,x) {
  const axis=Math.sign(x-s.hero.x);
  for(let i=0;i<900 && (x-s.hero.x)*axis>0;i++) run(s,{axis});
  run(s,{},10);
  assert.ok(Math.abs(s.hero.x-x)<18,'未抵達 '+x);
}
function place(s,k,x) {
  s.hero.x=x;
  assert.ok(craft(s,k));
  assert.ok(placement(s));
  run(s,{moveItem:true});
  assert.equal(s.hero.carry,null);
}
function io() {
  const map=new Map(),alerts=[];
  const db=()=>storage(()=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}),m=>alerts.push(m));
  return {map,alerts,db};
}

test('取得職業後實走第一段，取材擴建、走進新艙放下家具再換樓',()=>{
  const s=employed(fresh());open(s);
  walk(s,338);run(s,{attack:true},110);walk(s,645);walk(s,130);
  assert.equal(s.home.gear,2);assert.equal(s.home.wood,2);
  assert.equal(menuCommand(s,'make-tier'),'');
  walk(s,350);run(s,{moveItem:true});walk(s,130);run(s,{moveItem:true});
  assert.ok(menuCommand(s,'make-tier'));assert.equal(s.elevator.tier,1);
  assert.equal(s.home.gear+s.home.wood,0);assert.equal(craft(s,'tier'),false);
  run(s,{moveItem:true});walk(s,-90);
  run(s,{moveItem:true});assert.ok(s.elevator.items[0].x<0);
  run(s,{door:true});run(s,{},25);s.floor.stay.elapsed=s.floor.stay.required;run(s,{next:true});run(s,{},85);
  assert.equal(s.floor.n,2);assert.equal(s.elevator.tier,1);assert.ok(s.elevator.items[0].x<0);
});
test('材料倉滿時溢出保留，擴建後入庫，提領不會立即存回',()=>{
  const s=employed(fresh()),p=s.hero,h=s.home;
  h.wood=12;h.gem=99*10;p.gear=9;p.herb=4;run(s);
  assert.equal(p.herb,4);assert.equal(stored(h),12);assert.equal(h.gear,9);
  assert.ok(craft(s,'store'));assert.equal(h.herb,4);assert.equal(p.herb,0);
  assert.ok(transfer(s,'wood',true));run(s,{},40);assert.equal(p.wood,1);
  open(s);walk(s,280);assert.equal(transfer(s,'wood',true),false);
  walk(s,145);assert.equal(p.wood,0);assert.equal(h.wood,10);
  h.food=1;assert.ok(transfer(s,'food',true));p.hp=2;run(s,{eat:true});
  assert.equal(p.food,0);assert.equal(h.food,0);
});
test('設備需放下才生效，回程消耗本層機會並同步入庫',()=>{
  const s=employed(fresh()),h=s.home;
  Object.assign(h,{gear:12,wood:2,gem:3});
  assert.ok(!craft(s,'generator'));assert.equal(h.gear,12);
  place(s,'bench',45);place(s,'generator',108);place(s,'beacon',161);
  open(s);s.floor.room=0;s.hero.x=900;s.hero.wood=4;
  assert.ok(recall(s));assert.equal(s.floor.room,-1);assert.equal(h.wood,4);
  s.hero.x=310;assert.equal(recall(s),false);assert.equal(h.wood,4);
});
test('收納家具、取出、拆解防止重複結算，死亡保留已收納品',()=>{
  const s=employed(fresh());s.home.wood=4;
  assert.ok(craft(s,'box'));assert.ok(pack(s));assert.ok(!pack(s));
  assert.ok(unpack(s,0));assert.ok(!unpack(s,0));
  assert.ok(salvage(s));assert.ok(!salvage(s));assert.equal(s.home.wood,3);
  assert.ok(craft(s,'box'));assert.ok(pack(s));assert.ok(unpack(s,0));
  s.hero.hp=1;s.floor.enemies=[monster(150)];run(s,{},100);assert.ok(s.dead);
  successor(s,rng);assert.equal(s.home.packed.length,1);
});
test('地圖有五種區域、九間支線、不同配置與可揭露密室',()=>{
  const s=fresh(),f=s.floor;open(s);
  assert.equal(new Set(f.zones.map(z=>z.kind)).size,5);assert.equal(f.rooms.length,9);
  assert.notDeepEqual(f.zones,start(()=>.88).floor.zones);
  assert.ok(f.end>6*LENGTH);
  const b=f.blocks.find(o=>o.secret);
  f.enemies=[];s.hero.x=b.x-30;assert.ok(!portal(s));
  run(s,{attack:true},105);assert.equal(b.hp,0);
  assert.equal(portal(s).type,'enter');run(s,{door:true});
  assert.ok(area(f).secret);assert.ok(area(f).visited);
  run(s,{door:true});assert.equal(f.room,-1);
});
test('支線有獨立碰撞、物資與敵人，進出、存讀不會再生補給箱',()=>{
  const s=fresh();open(s);s.hero.x=900;
  const main=s.floor.enemies.length;run(s,{door:true});assert.equal(s.floor.room,0);
  const a=area(s.floor);
  assert.equal(a.enemies.length,4);a.enemies=[];
  walk(s,a.left+1090);run(s,{door:true});const n=s.hero.gear;
  run(s,{door:true});assert.equal(s.hero.gear,n);
  const {db,alerts}=io();db().write(s);const restored=db().read();
  assert.deepEqual(restored,s);assert.equal(alerts.length,0);
  walk(restored,a.center);run(restored,{door:true});
  assert.equal(restored.floor.enemies.length,main);
  run(restored,{door:true});assert.equal(area(restored.floor).enemies.length,0);
  assert.equal(area(restored.floor).sites[1].done,true);
});
test('停用維修師與星狐，舊招募紀錄保留但不再修門、扣食物或提供互動',()=>{
  const s=fresh();open(s);s.floor.room=0;
  assert.ok(s.floor.rooms.every(r=>r.sites.every(o=>o.type!=='crew' && o.type!=='pet')));
  area(s.floor).sites.push({type:'crew',x:400});
  s.hero.x=400;assert.equal(portal(s),undefined);run(s,{door:true});assert.ok(!s.home.crew);
  s.floor.room=1;s.hero.x=area(s.floor).left+100;
  area(s.floor).sites.push({type:'pet',x:s.hero.x});
  run(s,{door:true});assert.ok(!s.home.pet);s.hero.food=2;
  run(s,{door:true},2);assert.ok(!s.home.pet);assert.equal(s.hero.food,2);
  s.home.crew=s.home.pet=true;
  s.hero.career.learned=['frost'];s.hero.kits=3;s.floor.elapsed=299;run(s);
  assert.ok(s.dead);successor(s,rng);assert.ok(s.home.crew && s.home.pet);
  assert.deepEqual(s.hero.career.learned,[]);assert.equal(s.hero.kits,0);
  s.elevator.door=40;open(s);run(s,{door:true});run(s,{},20);s.floor.stay.elapsed=s.floor.stay.required;run(s,{next:true});run(s,{},85);assert.equal(s.elevator.door,40);
});
test('共鳴受牆壁與充能限制，角色可升級、製作與穿脫裝備',()=>{
  const s=employed(start(()=>.89)),p=s.hero,h=s.home;assert.ok(menuCommand(s,'equip-0-echo'));
  Object.assign(h,{wood:5,gear:12,gem:1,herb:1});
  assert.ok(!craft(s,'coat'));place(s,'bench',50);
  for(const k of ['coat','boots','focus']) {assert.ok(craft(s,k));assert.ok(!craft(s,k));}
  assert.ok(menuCommand(s,'wear-boots'));assert.ok(!p.wear.boots);
  assert.ok(menuCommand(s,'dye-2'));assert.equal(p.color,2);
  p.x=180;s.floor.enemies=[monster(256)];run(s,{skill:true});
  assert.equal(s.floor.enemies[0].hp,3);
  open(s);run(s,{skill:true});assert.equal(s.floor.enemies.length,1);
  p.skill=0;run(s,{skill:true});assert.equal(s.floor.enemies.length,0);assert.ok(p.kills);
  const hp=p.max,level=p.rank;
  assert.ok(award(p,50));assert.ok(p.rank>level);
  assert.equal(menuCommand(s,'path-3'),'');assert.ok(!('points' in p) && !('paths' in p));
  assert.equal(p.max,hp);assert.equal(p.hp,p.max);
});
test('守衛未倒不能開寶庫，擊破後只領一次',()=>{
  const s=employed(start(()=>.89));assert.ok(menuCommand(s,'equip-0-echo'));s.floor=floorState(1,()=>.89);open(s);
  const a=s.floor.sites.at(-1);s.hero.x=a.x;run(s,{door:true});
  assert.ok(!a.done);const boss=s.floor.enemies.find(m=>m.kind==='king');
  s.hero.x=boss.x-40;boss.hp=3;run(s,{skill:true});assert.equal(boss.hp,0);
  s.hero.x=a.x;run(s,{door:true});assert.ok(a.done);
  const n=s.hero.gear;run(s,{door:true});assert.equal(s.hero.gear,n);
});
test('定期事件、外圍崩塌、舊入口崩塌的邊界與死亡',()=>{
  const s=fresh(),f=s.floor;open(s);
  f.events=[0,1,2,3];f.elapsed=45;const before=f.loot.length;
  run(s);assert.equal(f.loot.length,before+2);f.elapsed=90;const n=f.enemies.length;
  run(s);assert.equal(f.enemies.length,n+2);f.elapsed=135;run(s);assert.ok(f.float);
  f.elapsed=180;run(s);assert.equal(s.elevator.door,88);assert.ok(edge(f)<f.end);
  f.elapsed=f.limit-45;assert.equal(edge(f),LENGTH);
  f.room=2;s.hero.x=area(f).center;run(s);assert.ok(s.dead);
});
test('出生抽取涵蓋所有普通池天賦，連鎖不重複且不會抽中融合或變異限定',()=>{
  const pool=GENES.filter(g=>g.weight);
  assert.equal(pool.length,16);
  const total=pool.reduce((n,g)=>n+g.weight,0);
  let offset=0;
  for(const g of pool) {
    const rolls=[...Array(7).fill(0),(offset+g.weight/2)/total,0];
    const p=newHero(1,()=>rolls.shift()??0);
    assert.equal(p.traits[0],g.id);assert.equal(p.talent.grades[g.id],g.min);
    assert.equal(new Set(p.traits).size,p.traits.length);
    assert.equal(p.traits.length,1+g.extra);
    assert.ok(p.traits.every(i=>GENES[i].weight>0));
    offset+=g.weight;
  }
});
test('舊版進行中存檔先備份，保留角色、家具、倉庫、倒數，下一層展開地圖',()=>{
  const {map,db,alerts}=io(),s=fresh();open(s);
  for(const k of Object.keys(adventure())) delete s.hero[k];
  for(const k of Object.keys(baseCamp())) delete s.home[k];
  s.hero.traits=[5];s.hero.x=140;s.hero.y=BASE;s.elevator.armor=2;s.home.gear=13;
  s.elevator.items=[{id:'1-0',type:'box',x:130}];
  const f=s.floor;
  for(const k of ['zones','events','end','ev','float','room','recalled','rooms','sites']) delete f[k];
  for(const k of ['enemies','blocks','objects','loot','ledges']) f[k]=f[k].filter(o=>o.x<LENGTH);
  f.limit=150;f.elapsed=88;f.open=false;f.aperture=0;
  const key='survivalworld:prototype:v1',raw=JSON.stringify({version:1,state:s});
  map.set(key,raw);const file=db(),restored=file.read();
  assert.equal(restored.floor.limit,150);assert.equal(restored.floor.elapsed,88);
  assert.equal(restored.floor.end,LENGTH);assert.deepEqual(restored.hero.traits,[5]);
  assert.equal(restored.home.gear,13);assert.equal(restored.elevator.items.length,1);
  file.write(restored);assert.equal(map.get(key+':backup-v1'),raw);
  assert.deepEqual(db().read(),restored);assert.equal(alerts.length,0);
  employed(restored);run(restored,{next:true});run(restored,{},85);assert.ok(restored.floor.end>LENGTH);
  assert.equal(restored.elevator.armor,2);assert.ok(restored.hero.x<GATE);
});
test('守衛蓄力後有地面衝擊，原地受傷，跳起可避開',()=>{
  for(const jump of [true,false]) {
    const s=fresh(),f=s.floor;
    open(s);const boss=f.enemies.find(m=>m.kind==='king');
    s.hero.x=boss.x-120;
    run(s,{},43);assert.equal(boss.target,'shock');assert.ok(boss.wind>0);
    run(s,{jump});run(s,{},14);
    assert.ok(boss.burst>0);
    assert.equal(s.hero.hp,s.hero.max-(jump?0:30));
  }
});
test('不改座標，以移動和攻擊實際走到主街末端再撤回電梯',()=>{
  const s=employed(fresh()),p=s.hero,f=s.floor;open(s);let returning=false;
  for(let j=0;j<17000 && !s.dead;j++) {
    const attack=f.enemies.some(o=>Math.abs(o.x-p.x)<70)||f.blocks.some(b=>b.hp>0&&Math.abs(b.x-p.x)<69);
    run(s,{axis:returning?-1:1,attack,skill:attack&&!p.skill,eat:p.hp<70 && !!p.food});
    if(p.x>f.end-65) returning=true;
    if(returning && p.x<180) break;
  }
  assert.ok(returning && !s.dead && p.x<180);
  assert.ok(s.home.gear>=5);
});
