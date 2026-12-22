import test from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../src/game.js';
import { GATE, BASE, floorState } from '../src/data.js';
import { fieldTrial } from '../src/disaster-trial.js';
import { farmTrial } from '../src/farm-trial.js';
import { advanceFarm } from '../src/farm.js';
import { fieldAction, fieldSites, secureSamples } from '../src/disaster.js';
import { fieldGuidePage } from '../src/field-guide-ui.js';
import { finishFieldStep, muteFieldTips } from '../src/field-progress.js';
import { journeyAdvice, guidePoint, companionPose, toggleTrack, tracking } from '../src/navigation.js';
import { guideDrone } from '../assets/navigation.js';

const pose=s=>companionPose(s,s.hero.x,s.hero.y,0,640,0);
test('首趟不重畫，二樓至下個世界完成四項實地教學後仍有引導機',()=>{
  assert.equal(pose(start(()=>.5)),null);
  const s=fieldTrial('outbreak');
  for(const id of ['scan','sample','bank','research']) finishFieldStep(s,id);
  assert.equal(pose(s).heading,-1);
  assert.equal(journeyAdvice(s).control,'door');
  s.floor=floorState(3,()=>.5);
  assert.ok(pose(s));
  assert.match(journeyAdvice(s,true).text,/點/);
  s.travel=1;
  assert.equal(pose(s),null);
  s.travel=0;s.dead=true;
  assert.equal(pose(s),null);
});

test('跟飛位置留在畫面內，無目標仍繪製機體，繪圖狀態平衡',()=>{
  const s=fieldTrial('outbreak');
  s.floor.mission.claimed=true;
  toggleTrack(s,'path-mission');
  const drone=companionPose(s,6,-20,0,320,42);
  assert.equal(drone.heading,null);
  assert.ok(drone.x>24 && drone.y+42>=64);
  let balance=0,rects=0;
  const c={save(){balance++;},restore(){balance--;},translate(){},scale(){},fillRect(){rects++;},
    createRadialGradient(){return {addColorStop(){}};}};
  guideDrone(c,6,drone.x,drone.y,0,320,1,false,drone.heading);
  assert.ok(rects>10);
  assert.equal(balance,0);
});

test('探勘只追蹤未訪入口，進室內後追蹤出口，達標回艙領取',()=>{
  const s=fieldTrial('outbreak'),p=s.hero,f=s.floor;
  p.career.branch=1;f.open=f.started=true;
  toggleTrack(s,'path-mission');
  const a=f.sites.find(o=>o.type==='enter' && o.x===guidePoint(s));
  p.x=a.x;
  assert.equal(journeyAdvice(s).control,'door');
  f.room=a.to;f.rooms[a.to].visited=true;
  p.x=f.rooms[a.to].center+60;
  assert.equal(pose(s).heading,1);
  assert.match(journeyAdvice(s).text,/出口/);
  f.room=-1;p.x=a.x;
  assert.notEqual(guidePoint(s),a.x);
  f.mission.counts[1]=2;
  assert.equal(guidePoint(s),GATE);
  p.x=140;
  assert.equal(journeyAdvice(s),null);
  f.mission.claimed=true;
  assert.equal(journeyAdvice(s).page,'help');
});

test('世界調查可從取樣、入庫接續訪客，危險訊號不代為挑戰',()=>{
  const s=fieldTrial('outbreak'),p=s.hero,f=s.floor;
  f.started=f.open=true;
  toggleTrack(s,'path-world');
  for(const index of [0,1]) {
    const site=fieldSites(f)[0];
    assert.equal(site.index,index);
    assert.equal(guidePoint(s),site.x);
    p.x=site.x;p.y=BASE;p.grounded=true;
    assert.equal(journeyAdvice(s).control,'door');
    fieldAction(s,site,()=>{});
    assert.equal(guidePoint(s),GATE);
    p.x=140;secureSamples(s);
  }
  assert.match(journeyAdvice(s).title,/選修/);
  assert.equal(journeyAdvice(s).control,undefined);
  assert.equal(f.disaster.boss,'sealed');
});

test('經營路線隨倉庫、擴建、建地、成長與成熟狀態改變',()=>{
  const s=fieldTrial('outbreak');
  toggleTrack(s,'path-home');
  assert.equal(journeyAdvice(s).control,'door');
  s.home.gear=s.home.wood=2;
  assert.equal(journeyAdvice(s).control,'door');
  s.home.packed.push({type:'box',id:'木箱',x:80});
  assert.match(journeyAdvice(s).text,/安置/);
  s.elevator.items.push(s.home.packed.pop());
  assert.equal(journeyAdvice(s).page,'home');
  s.elevator.tier=1;
  assert.match(journeyAdvice(s).text,/土地/);
  s.home.farmSites={'0:1':{plot:true}};
  assert.match(journeyAdvice(s).text,/播種/);
  const demo=farmTrial();
  toggleTrack(demo,'path-home');
  assert.match(journeyAdvice(demo).text,/換樓/);
  advanceFarm(demo.home);
  assert.match(journeyAdvice(demo).title,/收成/);
});

test('路線不改存檔，略過可在四項操作完成後恢復，撤離優先',()=>{
  const s=fieldTrial('outbreak');
  for(const id of ['scan','sample','bank','research']) finishFieldStep(s,id);
  const copy=structuredClone(s);
  for(const id of ['world','home','mission']) {
    toggleTrack(s,'path-'+id);
    assert.match(fieldGuidePage(s),/track-path-world/);
    assert.equal(tracking(s.hero).path,id);
  }
  assert.deepEqual(copy,s);
  assert.equal(tracking(copy.hero).path,'auto');
  muteFieldTips(s,true);
  assert.equal(journeyAdvice(s),null);
  assert.equal(pose(s),null);
  assert.match(fieldGuidePage(s),/field-resume/);
  muteFieldTips(s,false);
  s.floor.started=true;s.floor.elapsed=s.floor.limit-.2;s.hero.x=800;
  assert.equal(journeyAdvice(s),null);
  assert.equal(guidePoint(s),GATE);
  assert.equal(pose(s).heading,1);
});

test('世界調查先指引室內補給，開箱留給玩家，崩塌時立刻改指出口',()=>{
  const s=fieldTrial('outbreak'),f=s.floor;
  toggleTrack(s,'path-world');
  f.started=f.open=true;f.room=0;
  const room=f.rooms[0],box=room.sites.find(o=>o.type==='cache');
  s.hero.x=box.x;
  assert.equal(guidePoint(s),box.x);
  assert.equal(journeyAdvice(s).control,undefined);
  assert.match(journeyAdvice(s).text,/風險/);
  box.done=true;
  assert.equal(guidePoint(s),room.center);
  box.done=false;
  f.disaster.dose=88;
  assert.equal(guidePoint(s),room.center);
  f.elapsed=f.limit-.1;
  assert.equal(guidePoint(s),undefined);
});

test('流浪商人先帶去撿罐頭，靠近後提示代價，不代為消費',()=>{
  const s=fieldTrial('outbreak',18),f=s.floor;
  toggleTrack(s,'path-world');
  f.started=f.open=f.disaster.linked=true;
  s.hero.food=0;
  assert.match(journeyAdvice(s).text,/罐頭/);
  s.hero.food=1;s.hero.x=fieldSites(f)[0].x;
  const hint=journeyAdvice(s,true);
  assert.match(hint.text,/罐頭/);
  assert.equal(hint.control,undefined);
  assert.equal(s.hero.food,1);
  assert.equal(f.disaster.met,false);
});
