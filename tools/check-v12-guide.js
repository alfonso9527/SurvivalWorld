// 執行：node tools/check-v12-guide.js /path/to/v0.12.0
// 從上一版真實程式生成隔離快照，不使用或修改玩家本機資料。
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { storage } from '../src/save.js';
import { fillJobArts } from '../src/job-combat.js';
import { markLesson } from '../src/field-guide.js';
import { mapRandom } from '../src/destinations.js';

const old=process.argv[2];
if(!old) throw Error('請提供 v0.12.0 原始碼目錄');
const load=file=>import(pathToFileURL(resolve(old,'src',file)));
const {VERSION}=await load('data.js');
const {start}=await load('game.js');
const {newArrival}=await load('routes.js');
const {storage:legacy}=await load('save.js');
assert.equal(VERSION,'0.12.0');
const rng=mapRandom(411),key='survivalworld:prototype:v1';
for(let i=0;i<256;i++) {
  const s=start(rng,true),phase=i%6;
  s.home.gear=i;s.home.wood=i%7;
  s.hero.story={wake:phase===0?1:2};
  if(phase>0) newArrival(s,'birth',rng);
  if(phase>1) {s.hero.story.awakened=2;newArrival(s,'start');}
  if(phase>2) {s.hero.story.gate=2;s.hero.career.stage='job';}
  if(phase>3) newArrival(s,'job-'+i%5,rng);
  if(phase>4) {newArrival(s,'route-'+i%3);newArrival(s,'start');s.hero.story.route=1;}
  const entries=new Map(),get=()=>({getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)});
  const fail=m=>assert.fail('第 '+i+' 份快照：'+m);
  assert.ok(legacy(get,fail).write(s));const raw=entries.get(key);
  const db=storage(get,fail),next=db.read();
  fillJobArts(s.hero);assert.deepEqual(next,s);assert.ok(db.write(next));assert.equal(entries.get(key+':backup-v12'),raw);
  if(phase===5) {
    assert.ok(markLesson(next,'arts','arts'));assert.ok(db.write(next));assert.deepEqual(storage(get,fail).read(),next);
    delete next.hero.lessons;assert.deepEqual(next,s);
  }
}
console.log('256 份 v0.12.0 第 12 版快照：原資料不變、重讀及生存指引持久化通過。');
