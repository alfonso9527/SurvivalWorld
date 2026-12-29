import test from 'node:test';
import assert from 'node:assert/strict';
import { step, successor } from '../src/game.js';
import { STEP } from '../src/data.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { fitsCabin, putAway, arrange } from '../src/building.js';
import { newArrival } from '../src/routes.js';
import { selectableJobs } from '../src/careers.js';
import { fieldErrand, commitErrand } from '../src/errand.js';
import { courseTrial } from '../src/course-trial.js';
import { courseFor } from '../src/course-progress.js';
import { questPanel } from '../src/quest-ui.js';
import { lessonRoute, lessonThreat, lessonFocus } from '../src/lesson-route.js';
import { combatLesson } from '../src/lesson-combat.js';
import { clinicEligible, validClinicKit } from '../src/clinic-kit.js';
import { claimClinicKit, useDevice } from '../src/domestic.js';
import { domesticPanel } from '../src/domestic-ui.js';
import { guildDesk, guildStairs } from '../src/guild-data.js';
import { useGuild } from '../src/guild.js';
import { havenAction } from '../src/haven.js';
import { nextAction } from '../src/navigation.js';

const ok=()=>true;
function fifth() {
  const s=courseTrial(5);
  Object.assign(s.floor,{started:true,open:true,aperture:1});
  s.hero.x=fieldErrand(s).x;
  return s;
}
function reload(s) {
  const mem=trialStore(),file=storage(()=>mem,assert.fail);
  assert.ok(file.write(s));
  const out=storage(()=>mem,assert.fail).read();
  assert.deepEqual(out,s);
  return out;
}

test('白露只在正式接單成功時送一套，預覽與存檔失敗不改家園，換人不再發',()=>{
  let s=fifth();
  const before=structuredClone(s);
  assert.match(questPanel(s,fieldErrand(s)),/接單即送洗衣機、淋浴間/);
  assert.equal(claimClinicKit(s,assert.fail),'');
  assert.ok(!commitErrand(s,5,'offer',()=>false));
  assert.deepEqual(s,before);
  assert.ok(commitErrand(s,5,'offer',ok));
  const units=s.elevator.items;
  assert.deepEqual(units.map(o=>o.type).sort(),['shower','washer']);
  assert.ok(units.every((o,i)=>o.life===12 && o.grade===1 && o.rise===0 && fitsCabin(s.elevator,o,i)));
  s=reload(s);
  assert.ok(!commitErrand(s,5,'offer',assert.fail));
  s.dead=true;successor(s,()=>.4,true);
  assert.deepEqual(s.elevator.items,units);
  assert.ok(s.home.clinicKit.body && s.home.clinicKit.clothes);
  assert.ok(!clinicEligible(s));
});

test('滿艙時不覆蓋家具，收納後不能直接洗，騰出空間可以安置',()=>{
  let s=fifth();
  const old=[45,95,145].map((x,i)=>({x,type:'rack',id:'舊物-'+i}));
  s.elevator.items=structuredClone(old);
  assert.ok(commitErrand(s,5,'offer',ok));
  assert.deepEqual(s.elevator.items,old);
  assert.equal(s.home.packed.length,2);
  s=reload(s);s.hero.x=140;
  assert.equal(useDevice(s,'body',assert.fail),'');
  assert.ok(putAway(s,0));
  assert.ok(arrange(s,'packed',0,45,0));
  assert.ok(useDevice(s,'body',ok));
  assert.equal(s.hero.condition.body,100);
});

test('任務供水電只用一次，原有清潔度、庫存、失敗與設備耐久照正式操作判定',()=>{
  let s=fifth();
  assert.ok(commitErrand(s,5,'offer',ok));
  assert.equal(useDevice(s,'clothes',assert.fail),'');
  s.hero.x=140;s.home.water=0;s.hero.condition.clothes=100;
  assert.equal(useDevice(s,'clothes',assert.fail),'');
  s.hero.condition.clothes=30;
  const before=structuredClone(s);
  assert.equal(useDevice(s,'clothes',()=>false),'');
  assert.deepEqual(s,before);
  assert.ok(useDevice(s,'clothes',ok,'washer'));
  assert.equal(s.hero.condition.clothes,100);
  assert.equal(s.hero.condition.body,72);
  assert.equal(s.home.water,0);
  assert.equal(s.elevator.items.find(o=>o.type==='washer').life,11);
  s=reload(s);
  assert.deepEqual(s.home.clinicKit,{clothes:false,body:true});
  assert.ok(useDevice(s,'body',ok));
  assert.deepEqual(s.home.clinicKit,{clothes:false,body:false});
  Object.assign(s.hero.condition,{body:74,clothes:74});
  assert.equal(useDevice(s,'body',assert.fail),'');
  s.home.water=1;
  assert.equal(useDevice(s,'clothes',assert.fail),'');
  assert.ok(useDevice(s,'body',ok));
  assert.equal(s.home.water,0);
  assert.equal(claimClinicKit(s,assert.fail),'');
  assert.equal(validClinicKit({clinicKit:{clothes:1,body:true}}),false);
});

test('舊五層委託可在電梯生活補領，未採集、已完成與舊課程均不重置進度',()=>{
  for(const stage of ['active','done','legacy']) {
    let s=fifth();s.hero.x=140;
    if(stage==='legacy') s.hero.course=courseFor(5).steps.map(t=>t.id);
    else {
      const done=stage==='done';
      if(!done) s.hero.commission=5;
      s.hero.quests={5:{done,marks:done?['herbs','mix']:[]}};
    }
    s=reload(s);
    const old=structuredClone(s);
    assert.match(domesticPanel(s,id=>id),/clinic-claim/);
    assert.ok(!claimClinicKit(s,()=>false));
    assert.deepEqual(s,old);
    assert.match(claimClinicKit(s,ok),/已安置/);
    assert.deepEqual(s.hero,old.hero);
    assert.equal(claimClinicKit(reload(s),assert.fail),'');
  }
});

test('七職只顯示自己的起手，換鍵與劍心足夠時同步更新提示',()=>{
  const expected=['萬靈契約','挑月斬','三連矢','隱匿','獻血','暗影連斬','凡人也能'];
  for(const [i,job] of selectableJobs.entries()) {
    const s=courseTrial(2),p=s.hero;
    for(const cmd of ['job-'+job,'route-0','start']) assert.ok(newArrival(s,cmd,()=>.2));
    Object.assign(s.floor,{open:true,started:true,aperture:1});
    p.x=fieldErrand(s).x;
    const html=questPanel(s,fieldErrand(s));
    assert.ok(html.includes(expected[i]),expected[i]);
    assert.doesNotMatch(html,/靈魂爆發|終焉|undefined/);
    assert.ok(commitErrand(s,2,'offer',ok));
    if(!p.swordplay) assert.equal(fieldErrand(s).focus,'skill');
    else {
      assert.equal(combatLesson(p,true).focus,'attack');
      p.swordplay.focus=40;
      const keys=p.career.slots;
      [keys[0],keys[1]]=[keys[1],keys[0]];
      assert.equal(fieldErrand(s).focus,'second');
      assert.match(fieldErrand(s).text,/L 挑月斬/);
    }
  }
});

test('十章清單來自真實操作，附近怪物可觸發反擊提示，略過提示不會停用按鍵',()=>{
  const s=fifth();
  for(let i=1;i<=10;i++) assert.match(lessonRoute(s,i).at(-1).name,/回報/);
  assert.ok(commitErrand(s,5,'offer',ok));
  const q=fieldErrand(s);
  assert.equal(lessonFocus(s,q,null),'right');
  s.floor.enemies[0].x=s.hero.x+15;
  assert.ok(lessonThreat(s,q));
  s.hero.fieldTraining={done:[],muted:true};
  assert.ok(!lessonThreat(s,q));
  assert.equal(lessonFocus(s,q,null),undefined);
  s.hero.x=q.x;
  assert.ok(commitErrand(s,5,'take',ok,'herbs'));
  assert.deepEqual(lessonRoute(reload(s),5).map(v=>v.done),[true,false,false]);
});

test('十一層試演從介紹信開始，星野登記後依樓梯指引到星港，不強制挑戰或聊天',()=>{
  const s=courseTrial(11),p=s.hero;
  assert.equal(fieldErrand(s).phase,'letter');
  assert.ok(useGuild(s,ok));p.x=guildDesk;
  assert.ok(havenAction(s,'register',ok));
  for(const stair of guildStairs) {
    assert.equal(nextAction(s).x,stair.foot);
    p.x=stair.foot;assert.ok(useGuild(s,ok));
    for(let i=0;i<300 && p.guild.to;i++) step(s,{},STEP,ok,()=>.3);
    assert.equal(p.guild.level,stair.lower+1);
  }
  assert.match(nextAction(s).text,/聊天/);
  assert.equal(s.floor.n,11);
});
