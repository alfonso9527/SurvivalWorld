// 指定未修改的 v0.9.0 原始碼目錄，產生真正第 10 版隔離快照。
// 執行：node tools/check-v10-migration.js /path/to/v0.9.0
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { storage } from '../src/save.js';
import { TRIAL_STAY } from '../src/world.js';
const old=process.argv[2];
if(!old) throw Error('請提供 v0.9.0 原始碼目錄');
const load=file=>import(pathToFileURL(resolve(old,'src',file)));
const {start,step}=await load('game.js');
const {floorState}=await load('data.js');
const {newArrival}=await load('routes.js');
const {arriveForJob}=await load('progression.js');
const {storage:oldStorage}=await load('save.js');
const key='survivalworld:prototype:v1';
let seed=121;
const rng=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
for(let i=0;i<256;i++) {
  const s=start(rng,true);
  if(i%8!==0) newArrival(s,'birth',rng);
  if(i%8>=2) newArrival(s,'start',rng);
  if(i%8>=3) {s.hero.career.stage='loaded';arriveForJob(s.hero);}
  if(i%8>=4) newArrival(s,'job',rng);
  if(i%8>=5) newArrival(s,'route-'+i%3,rng);
  if(i%8>=6) newArrival(s,'start',rng);
  s.floor=floorState(i%9+1,rng);
  s.home.tier=i%3;s.home.decks=i%3?[1]:[];
  s.home.items=[{type:'box',x:95,id:'old-'+i}];
  s.home.packed=[{type:'fridge',x:400,id:'packed-'+i}];
  s.home.door=10+i%90;s.home.armor=i%4;s.home.food=i;s.home.gear=i+1;
  s.home.wardrobe.owned=['fox'];s.home.wardrobe.tickets=5;
  s.hero.food=i%3;
  if(i%8>=6) {
    step(s,{door:true},1/60,()=>{},rng);
    s.floor.elapsed=i%300;s.floor.ev=Math.min(5,Math.floor(s.floor.elapsed/45));
    if(i%8===7) {s.dead='測試陣亡';s.hero.hp=0;s.hero.food=0;}
    else if(i%16===6) {s.floor.open=false;s.floor.aperture=0;s.travel=.8;}
  }
  const map=new Map(),alerts=[];
  const get=()=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)});
  assert.ok(oldStorage(get,m=>alerts.push(m)).write(s),'舊版寫入 '+i);
  const raw=map.get(key);assert.equal(JSON.parse(raw).version,10);
  const db=storage(get,m=>alerts.push(m)),next=db.read();assert.ok(next,'遷移 '+i+': '+alerts.join(','));
  const {decks,tier,items,armor,door,...home}=s.home;
  assert.deepEqual(next.home,home);assert.deepEqual(next.elevator,{decks,tier,items,armor,door});assert.deepEqual(next.hero,s.hero);
  const {world,stay,...floor}=next.floor;
  assert.deepEqual(floor,s.floor);assert.equal(stay.elapsed,s.floor.started?Math.min(TRIAL_STAY,s.floor.elapsed):0);
  assert.equal(next.travel,s.travel);assert.equal(next.dead,s.dead);
  assert.ok(db.write(next));assert.equal(map.get(key+':backup-v10'),raw);
  assert.deepEqual(storage(get,m=>alerts.push(m)).read(),next);assert.deepEqual(alerts,[]);
}
console.log('256 份 v0.9.0 真實第 10 版快照：遷移、原檔備份、重讀、玩家資料一致。');
