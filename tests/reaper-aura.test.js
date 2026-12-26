import test from 'node:test';
import assert from 'node:assert/strict';
import { sovereignPose } from '../assets/reaper-aura.js';
import { wearsDeathCrown } from '../assets/reaper-regalia.js';
import { step, start, fighterStep } from '../src/game.js';
import { STEP } from '../src/data.js';
import { reaperTrial } from '../src/reaper-trial.js';
import { reaperHint, reaperPathHint, reaperTransferHint } from '../src/reaper-data.js';
import { bloodTrial } from '../src/blood-trial.js';
import { jobScreen } from './role-fixture.js';
import { newArrival } from '../src/routes.js';
import { arrivalPage, artsPage } from '../src/role-ui.js';
import { graveVictory, becomeReaper, soulCount } from '../src/legion.js';
import { noteAction } from '../src/quest-notes.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';

const quiet=()=>{},poor=()=>.99;
test('常駐虛影只看本人的九階死靈身分，不需要軍團、裝配、技能或 MP',()=>{
  for(let n=0;n<9;n++) {
    const p=reaperTrial(n).hero;
    p.raidForm={tier:9};
    assert.equal(sovereignPose(p,1),null);
    assert.equal(wearsDeathCrown(p),false);
  }
  const p=bloodTrial(9).hero;
  assert.equal(sovereignPose(p,1),null);
  assert.ok(becomeReaper(p));
  p.legion.mp=0;
  const before=structuredClone(p);
  assert.ok(wearsDeathCrown(p));
  const pose=sovereignPose(p,0);
  assert.ok(pose.grounded && !pose.compact);
  assert.notEqual(sovereignPose(p,.5).y,pose.y);
  assert.ok(sovereignPose(p,0,false,false,1).x<pose.x);
  assert.ok(sovereignPose({...p,dir:-1},0,false,false,1).x>pose.x);
  assert.deepEqual(p,before);
});
test('搬運、死亡與換樓隱去虛影，跳躍收起法陣，公會與副本縮小',()=>{
  const p=reaperTrial(9).hero;
  assert.equal(sovereignPose({...p,carry:{type:'box'}},1),null);
  assert.equal(sovereignPose(p,1,true,false),null);
  assert.equal(sovereignPose(p,1,false,true),null);
  assert.equal(sovereignPose({...p,grounded:false},1).grounded,false);
  for(const k of ['duel','guild']) assert.ok(sovereignPose({...p,[k]:{}},1).size<sovereignPose(p,1).size);
});
test('施法激發與歸墟淡出不改變戰鬥、傷害或資源',()=>{
  for(const btn of ['skill','fifth']) {
    const a=reaperTrial(9),b=structuredClone(a);
    for(let j=0;j<14;j++) {
      for(const s of [a,b]) fighterStep(s,{[btn]:j===0},STEP,quiet,poor);
      const pose=sovereignPose(a.hero,j*STEP);
      if(j===13) {
        assert.ok(pose.power>0);
        if(btn==='fifth') assert.ok(pose.opacity<.5);
      }
    }
    assert.deepEqual(a,b);
  }
});
test('外觀預覽不派兵、不生成試打目標，低階、滿編及試招原樣保留',()=>{
  const s=reaperTrial(9,true,false,true);
  assert.equal(s.floor.enemies.length,0);
  assert.equal(s.hero.legion.souls.length,0);
  assert.equal(soulCount(s.hero.legion),0);
  step(s,{},STEP,quiet,poor);
  assert.ok(sovereignPose(s.hero,0));
  for(const [n,army,preview] of [[8,false,true],[9,true,true],[9,false,false]]) {
    const normal=reaperTrial(n,true,army,preview);
    assert.ok(normal.floor.enemies.length && soulCount(normal.hero.legion));
  }
});
test('首次選職不重複顯示舊入口，已就職者可用舊版覺醒、正式首領或信物轉職',()=>{
  const s=start(poor,true);
  assert.ok(newArrival(s,'birth',()=>0));jobScreen(s);
  s.hero.graveSeal={birth:true,bosses:0};
  assert.match(arrivalPage(s),/name="job" value="10".*死靈君王/);
  assert.doesNotMatch(arrivalPage(s),/隱藏職業|出生覺醒|data-necro="accept"/);
  for(const cmd of ['job-5','route-0','start']) assert.ok(newArrival(s,cmd));
  assert.match(artsPage(s.hero),/出生覺醒.*data-necro="accept"/);
  const p=bloodTrial(5).hero;
  for(const m of [{practice:true,boss:true},{trial:true,boss:true}]) graveVictory(p,m,poor,quiet);
  assert.ok(artsPage(p).includes(reaperTransferHint));
  for(let n=0;n<3;n++) {
    const page=artsPage(p);
    assert.ok(page.includes('討伐首領 '+n+' / 3'));
    assert.doesNotMatch(page,/data-necro="accept"/);
    graveVictory(p,{boss:true},poor,quiet);
  }
  assert.match(artsPage(p),/討伐首領 3 \/ 3.*永久失去.*data-necro="accept"/);
  assert.ok(becomeReaper(p));
  assert.doesNotMatch(artsPage(p),/data-necro="accept"|data-skill-fold="grave"/);
  const q=bloodTrial(0).hero;
  graveVictory(q,{elite:true},()=>0,quiet);
  assert.match(artsPage(q),/持有冥王信物.*data-necro="accept"/);
});
test('前兩層委託、生存筆記與回顧共用解鎖指引和常駐外觀說明',()=>{
  const s=reaperTrial(9);
  for(const line of [JSON.stringify(floorCourses.slice(0,2)),JSON.stringify(errandStories.slice(0,3)),
      noteAction(s,{id:'departure'}).line+noteAction(s,{id:'keys'}).line]) {
    assert.ok(line.includes(reaperPathHint));
    assert.match(line,/死靈君王和請神使都能直接選/);
    assert.ok(line.includes(reaperHint));
  }
});
