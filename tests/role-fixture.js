import { becomeReaper } from '../src/legion.js';
import assert from 'node:assert/strict';
import { jobCombat } from '../src/job-combat.js';
import { newArrival } from '../src/routes.js';
import { arriveForJob } from '../src/progression.js';
import { pack } from '../src/workshop.js';
import { GATE } from '../src/data.js';

// 單獨測試後期系統時，用獨立的收納清單模擬上一層交貨，保留案例本身的樓層與物資。
export function jobScreen(s) {
  if(s.hero.career.stage==='ready') assert.ok(newArrival(s,'start'));
  assert.equal(s.hero.career.stage,'haul');
  s.hero.carry={type:'box',id:'上一層',x:GATE+120};
  assert.ok(pack({...s,home:{packed:[]}}));
  assert.equal(s.hero.career.stage,'loaded');
  arriveForJob(s.hero);
  return s;
}
// 僅在測試中重建 v0.62.0 已就職的舊角色，保留舊技能、裝備與存檔回歸案例。
export function fixtureJob(s,id) {
  if(id===10) return becomeReaper(s.hero);
  if(![0,1,2,3,4].includes(id)) return newArrival(s,'job-'+id);
  const a=s.hero.career;
  assert.equal(a.stage,'job');assert.equal(a.job,null);
  Object.assign(a,{stage:'route',job:id,slots:[...jobCombat[id].arts]});
  return true;
}
// 用既有試演搭配舊職業時，移除該版本尚未出現的刀客資料。
export function legacyTrial(s,id=0) {
  const p=s.hero;
  assert.equal(p.career.job,6);
  assert.ok([0,1,2,3,4].includes(id));
  delete p.swordplay;
  Object.assign(p.career,{job:id,slots:[...jobCombat[id].arts]});
  return s;
}
export function employed(s) {
  if(s.hero.career.stage!=='job') jobScreen(s);
  assert.ok(fixtureJob(s,0));
  for(const cmd of ['route-2','start']) assert.ok(newArrival(s,cmd));
  return s;
}
