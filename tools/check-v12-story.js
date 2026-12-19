// 執行：node tools/check-v12-story.js /path/to/v0.11.9
// 使用未修改的上一版產生快照，所有資料只保存在隔離記憶體。
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { storage } from '../src/save.js';
import { fillJobArts } from '../src/job-combat.js';
import { mapRandom } from '../src/destinations.js';
import { currentStory, turnStory } from '../src/story.js';
import { openingGuide } from '../src/guide.js';
const old=process.argv[2];
if(!old) throw Error('請提供 v0.11.9 原始碼目錄');
const load=file=>import(pathToFileURL(resolve(old,'src',file)));
const {start,step}=await load('game.js');
const {VERSION,STEP,floorState}=await load('data.js');
const {newArrival}=await load('routes.js');
const {storage:legacy}=await load('save.js');
assert.equal(VERSION,'0.11.9');
const rng=mapRandom(128),key='survivalworld:prototype:v1';
for(let i=0;i<256;i++) {
  const phase=i%8,s=start(rng,true);
  s.home.wood=i;s.home.gear=i%5;s.elevator.items=[{type:'box',id:'原有家具',x:90,rise:0}];
  if(phase>0) newArrival(s,'birth',rng);
  if(phase>1) newArrival(s,'start');
  if(phase>2) s.hero.career.stage='job';
  if(phase>3) newArrival(s,'job-'+i%5,rng);
  if(phase>4) {newArrival(s,'route-'+i%3);newArrival(s,'start');}
  if(phase>5) {
    s.floor=floorState(2,rng);
    step(s,{door:true},STEP,undefined,rng);
    s.floor.elapsed=40;s.floor.stay.elapsed=30;
    if(phase===6) {s.floor.open=false;s.floor.aperture=0;step(s,{next:true},STEP,undefined,rng);assert.ok(s.travel);}
    if(phase===7) {s.dead='測試陣亡';s.hero.hp=0;}
  }
  const entries=new Map(),get=()=>({getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)});
  const notify=m=>assert.fail('第 '+i+' 份快照：'+m);
  assert.ok(legacy(get,notify).write(s));
  const raw=entries.get(key),db=storage(get,notify),next=db.read();
  fillJobArts(s.hero);assert.deepEqual(next,s);assert.ok(db.write(next));assert.equal(entries.get(key+':backup-v12'),raw);
  const scene=currentStory(next,openingGuide(next));
  if(scene) {
    assert.ok(turnStory(next.hero,scene,1));assert.ok(db.write(next));
    assert.deepEqual(storage(get,notify).read(),next);
    delete next.hero.story;assert.deepEqual(next,s);
  } else assert.deepEqual(next,s);
}
console.log('256 份 v0.11.9 第 12 版快照：原檔重讀、逐句保存及既有資料不變。');
