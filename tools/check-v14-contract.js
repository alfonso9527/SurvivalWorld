// 執行方式為 node tools/check-v14-contract.js 舊版目錄
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { storage } from '../src/save.js';
import { mapRandom } from '../src/destinations.js';
import { summonAction } from '../src/contract.js';
import { trialStore } from '../src/contract-trial.js';
const root=process.argv[2];
if(!root) throw Error('請提供 v0.13.4 原始碼目錄');
const load=file=>import(pathToFileURL(resolve(root,'src',file+'.js')));
const {VERSION}=await load('data'),{start}=await load('game');
const {newArrival}=await load('routes'),{storage:legacy}=await load('save');
assert.equal(VERSION,'0.13.4');
const rng=mapRandom(512),key='survivalworld:prototype:v1';
for(let i=0;i<512;i++) {
  const s=start(rng),p=s.hero,t=i%10;
  s.home.wood=i;p.rank=1+99*t+50*t*(t-1);
  p.career.stage='job';
  for(const cmd of ['job-'+(i%7===0?i%5:5),'route-'+i%3,'start']) assert.ok(newArrival(s,cmd,rng));
  if(p.pack) {
    const u=p.pack.units[0];
    u.attack=.4;u.skill=3;u.hp--;u.dx=40;
    if(i%3===1) {u.hp=0;u.rest=6;}
    p.pack.active=i%3!==0&&p.pack.units.some(v=>v.hp);
    p.career.timers.recallPack=.6;p.career.timers.summon=.25;
    if(i%2) [p.career.slots[0],p.career.slots[1]]=[p.career.slots[1],p.career.slots[0]];
  }
  const db=trialStore(),get=()=>db,fail=m=>assert.fail(i+' '+m);
  assert.ok(legacy(get,fail).write(s));const raw=db.getItem(key);
  const now=storage(get,fail),next=now.read(),hero=next.hero;
  assert.equal(db.getItem(key),raw);
  if(p.pack) {
    const id=t?t+1:0,u=hero.pack.units[id],old=p.pack.units[0];
    assert.equal(hero.pack.units.length,t+2);
    for(const k of ['hp','attack','skill','dx']) assert.equal(u[k],old[k]);
    assert.equal(hero.pack.active,p.pack.active);
    assert.equal(hero.career.timers.summon,.6);
    assert.deepEqual(hero.career.slots,p.career.slots.map(k=>k==='recallPack'?null:k));
    assert.deepEqual({...hero,pack:p.pack,career:p.career},p);
    if(old.rest) {
      assert.equal(hero.pack.buff['legacy'+id],6);
      assert.match(summonAction(hero,'revive',id),/無法/);
    }
  } else assert.deepEqual(next,s);
  assert.ok(now.write(next));
  assert.equal(db.getItem(key+':backup-v13'),raw);
  assert.equal(JSON.parse(db.getItem(key)).version,14);
  assert.deepEqual(storage(get,fail).read(),next);
}
console.log('512 份 v0.13.4 快照均通過轉換、備份及重讀。');
