import assert from 'node:assert/strict';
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
export function employed(s) {
  if(s.hero.career.stage!=='job') jobScreen(s);
  for(const cmd of ['job','route-2','start']) assert.ok(newArrival(s,cmd,()=>0));
  return s;
}
