// 執行：node tools/check-v13-summons.js /path/to/v0.12.2
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { storage } from '../src/save.js';
import { jobCombat } from '../src/job-combat.js';
import { mapRandom } from '../src/destinations.js';
const old=process.argv[2];
if(!old) throw Error('請提供 v0.12.2 原始碼目錄');
const load=file=>import(pathToFileURL(resolve(old,'src',file)));
const {VERSION}=await load('data.js');
const {start}=await load('game.js');
const {newArrival}=await load('routes.js');
const {storage:legacy}=await load('save.js');
assert.equal(VERSION,'0.12.2');
const rng=mapRandom(512),key='survivalworld:prototype:v1';
for(let i=0;i<256;i++) {
  const s=start(rng,true),phase=i%6,p=s.hero;
  s.home.gear=i;s.home.wood=i%7;
  if(phase>0) newArrival(s,'birth',rng);
  if(phase>1) newArrival(s,'start');
  if(phase>2) p.career.stage='job';
  if(phase>3) {
    newArrival(s,'job-'+i%5,rng);
    const a=p.career;
    a.timers[jobCombat[a.job].arts[1]]=2.75;
    if(i%3===0) {a.learned=['heal','ward'];a.slots[2]=a.slots.includes('heal')?'ward':'heal';}
    if(i%4===0) [a.slots[0],a.slots[1]]=[a.slots[1],a.slots[0]];
  }
  if(phase>4) {newArrival(s,'route-'+i%3);newArrival(s,'start');p.lessons=['arts'];}
  const entries=new Map(),get=()=>({getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)});
  const fail=m=>assert.fail('第 '+i+' 份快照：'+m);
  assert.ok(legacy(get,fail).write(s));const raw=entries.get(key);
  const db=storage(get,fail),next=db.read();
  assert.deepEqual(next,s);
  assert.ok(db.write(next));
  assert.equal(entries.get(key+':backup-v13'),raw);
  assert.deepEqual(storage(get,fail).read(),next);
}
console.log('256 份 v0.12.2 快照通過，舊角色、原技能、冷卻與家產不變，重寫及重讀一致。');
