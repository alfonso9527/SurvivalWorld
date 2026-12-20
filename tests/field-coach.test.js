import assert from 'node:assert/strict';
import test from 'node:test';
import { start, step } from '../src/game.js';
import { openingGuide } from '../src/guide.js';
import { BASE, STEP } from '../src/data.js';
import { fieldCoach } from '../src/field-coach.js';
import { fieldDone, finishFieldStep, muteFieldTips } from '../src/field-progress.js';
import { fieldGuidePage } from '../src/field-guide-ui.js';
import { fieldTrial } from '../src/disaster-trial.js';
import { disasterProfiles } from '../src/disaster-data.js';
import { fieldSites } from '../src/disaster.js';
import { menuCommand } from '../src/menus.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';

const frame=(s,i={})=>step(s,i,STEP,()=>{},()=>.53);
function reload(s) {
  const store=trialStore(),db=()=>storage(()=>store,assert.fail);
  assert.ok(db().write(s));
  const result=db().read();
  assert.deepEqual(result,s);
  return result;
}
function open(s) {
  s.floor.enemies=[];
  frame(s,{door:true});
  for(let i=0;i<24;i++) frame(s);
  return fieldSites(s.floor)[0].x;
}

test('五世界偵測、取樣、返艙、研發逐步讀檔，成功才記一次，功能閱讀獨立',()=>{
  for(const w of disasterProfiles) {
    let s=fieldTrial(w.id);
    assert.equal(fieldCoach(s).control,'map');
    assert.match(fieldCoach(s,true).text,/偵測卡/);
    finishFieldStep(s,'scan');
    finishFieldStep(s,'scan');
    s=reload(s);
    assert.equal(fieldCoach(s).control,'door');
    const x=open(s);
    assert.equal(fieldCoach(s).control,'right');
    s.hero.x=x+43;
    frame(s,{door:true});
    assert.equal(fieldCoach(s).control,'left');
    assert.deepEqual(s.hero.fieldTraining.done,['scan']);
    s.hero.x=x;
    assert.ok(fieldCoach(s,true).text.includes('啟動'+w.station));
    frame(s,{door:true});
    s=reload(s);
    assert.equal(fieldCoach(s).id,'bank');
    assert.equal(s.home.research,undefined);
    assert.equal(menuCommand(s,'research'),'');
    assert.deepEqual(s.hero.fieldTraining.done,['scan','sample']);
    s.hero.x=140;
    frame(s);
    s=reload(s);
    assert.equal(fieldCoach(s).control,'home');
    assert.equal(s.home.research,1);
    assert.ok(menuCommand(s,'research'));
    s=reload(s);
    assert.equal(fieldCoach(s),null);
    assert.deepEqual(s.hero.fieldTraining.done,['scan','sample','bank','research']);
    assert.equal(s.hero.lessons,undefined);
    assert.match(fieldGuidePage(s),/實地操作 4 \/ 4/);
    assert.match(fieldGuidePage(s),/回看偵測/);
    Object.assign(s.floor,{open:false,aperture:0,elapsed:31});
    s.floor.stay.elapsed=30;
    frame(s,{next:true});
    assert.ok(s.travel);
    for(let i=0;i<300&&s.travel;i++) frame(s);
    assert.equal(s.floor.n,3);
    assert.equal(fieldCoach(reload(s)),null);
  }
});

test('略過後正常取樣，仍可回看、恢復並從回艙接續',()=>{
  let s=fieldTrial('outbreak');
  muteFieldTips(s,true);
  s=reload(s);
  assert.equal(fieldCoach(s),null);
  s.hero.x=open(s);
  frame(s,{door:true});
  s=reload(s);
  assert.equal(fieldCoach(s),null);
  assert.ok(fieldDone(s,'sample'));
  assert.match(fieldGuidePage(s),/恢復提示/);
  muteFieldTips(s,false);
  assert.equal(fieldCoach(reload(s)).id,'bank');
});

test('首趟教學不被接管，危害、故障、崩塌、死亡及換樓都讓出提示',()=>{
  const first=start(()=>.5),guide=openingGuide(first);
  assert.ok(guide);
  muteFieldTips(first,true);
  finishFieldStep(first,'scan');
  assert.equal(first.hero.fieldTraining,undefined);
  assert.equal(fieldCoach(first),null);
  assert.deepEqual(openingGuide(first),guide);
  const s=fieldTrial('fallout'),f=s.floor;
  s.hero.x=open(s);
  assert.equal(fieldCoach(s).id,'sample');
  for(const [target,key,value] of [[f.disaster,'dose',65],[s.elevator,'door',0],[f,'elapsed',f.limit-1],
    [f,'room',0],[s,'dead',true],[s,'travel',1]]) {
    const original=target[key];
    target[key]=value;
    assert.equal(fieldCoach(s),null,key);
    target[key]=original;
  }
  assert.equal(fieldCoach(s).id,'sample');
  s.hero.y=BASE-10;
  assert.equal(fieldCoach(s).control,null);
  s.hero.y=BASE;s.hero.carry={type:0};
  assert.equal(fieldCoach(s).control,'moveItem');
});

test('舊檔由既有收穫、家園與偵測器接續，單看提示不補寫角色',()=>{
  let s=fieldTrial('flood');
  s.hero.x=open(s);
  frame(s,{door:true});
  delete s.hero.fieldTraining;
  s=reload(s);
  assert.equal(fieldCoach(s).id,'bank');
  s.hero.x=140;frame(s);
  delete s.hero.fieldTraining;
  assert.equal(fieldCoach(reload(s)).id,'research');
  assert.ok(menuCommand(s,'research'));
  delete s.hero.fieldTraining;
  const before=structuredClone(s);
  assert.equal(fieldCoach(s),null);
  fieldGuidePage(s);
  assert.deepEqual(s,before);
});

test('拒絕未知或重複的實地進度與錯誤的略過欄位，保留合法原檔',()=>{
  for(const bad of [null,{done:['scan','scan'],muted:false},{done:['fake'],muted:false},{done:[],muted:1}]) {
    const store=trialStore(),db=storage(()=>store,()=>{}),s=fieldTrial('dunes');
    assert.ok(db.write(s));
    s.hero.fieldTraining=bad;
    assert.equal(db.write(s),false);
    delete s.hero.fieldTraining;
    assert.deepEqual(storage(()=>store,assert.fail).read(),s);
  }
});
