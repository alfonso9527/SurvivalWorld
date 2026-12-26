import { travelButton } from '../src/quest-route.js';
import { questReply } from '../src/quest-contact.js';
import { relayX } from '../src/quest-puzzles.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldErrand, commitErrand, restoreErrand } from '../src/errand.js';
import { courseTrial } from '../src/course-trial.js';
import { openingGuide, guidedInput } from '../src/guide.js';
import { step } from '../src/game.js';
import { STEP, floorState } from '../src/data.js';
import { validCourse, courseFor } from '../src/course.js';
import { newArrival } from '../src/routes.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { guidePoint } from '../src/navigation.js';

const rng=()=>.31;
function encounter(n) {
  const s=courseTrial(n);
  if(n===1) for(const cmd of ['birth','start']) assert.ok(newArrival(s,cmd,rng));
  if(n===2) for(const cmd of ['job-8','route-0','start']) assert.ok(newArrival(s,cmd,rng));
  return s;
}
function walk(s,phase) {
  for(let i=0;i<160;i++) {
    const q=fieldErrand(s);
    assert.equal(q?.phase,phase);
    assert.equal(guidePoint(s,q),dronePost);
    if(q.close) {
      assert.equal(q.control,'door');
      return q;
    }
    const input=guidedInput(q,{axis:q.control==='left'?-1:1,next:true,door:true,attack:true,down:true});
    assert.ok(!input.next && !input.door && !input.attack);
    step(s,input,STEP,assert.fail,rng);
  }
  assert.fail('走不到目標');
}
test('首層接任務後實地搬運，清怪關門才可回報，交付後仍須換樓就職',()=>{
  const s=encounter(1),db=trialStore(),save=storage(()=>db,assert.fail);
  const tick=(keys,n=1)=>{
    for(let i=0;i<n;i++) {
      const g=fieldErrand(s)??openingGuide(s);
      step(s,guidedInput(g,keys),STEP,undefined,rng);
    }
  };
  walk(s,'offer');
  assert.ok(questReply(s,fieldErrand(s),'quest-offer-1',save.write).bank);
  assert.ok(!fieldErrand(s));
  assert.ok(!commitErrand(s,1,'finish',assert.fail));
  tick({door:true});tick({axis:1},130);tick({moveItem:true});
  assert.ok(s.hero.carry);
  tick({axis:-1},120);tick({moveItem:true});
  assert.equal(s.hero.career.stage,'loaded');
  assert.ok(!fieldErrand(s));
  tick({attack:true},180);tick({door:true});tick({},25);
  walk(s,'finish');
  assert.ok(questReply(s,fieldErrand(s),'quest-finish-1',save.write).bank);
  assert.equal(openingGuide(s).control,'next');
  assert.equal(s.hero.career.stage,'loaded');
  tick({next:true});tick({},90);
  assert.equal(s.hero.career.stage,'job');
});
import { dronePost, errandPay } from '../src/errand-data.js';
import { questPanel } from '../src/quest-ui.js';
import { questHas } from '../src/quest-record.js';
import { coinBalance } from '../src/coins.js';
import { portal } from '../src/expedition.js';
import { inCabin } from '../src/survival.js';
import { placement } from '../src/game.js';
import { toggleGear } from '../src/equipment.js';
import { farmSpace } from '../src/farm.js';
import { storeIngredient } from '../src/pantry.js';
import { havenAction } from '../src/haven.js';
import { guildDesk } from '../src/guild-data.js';
import { counterPanel } from '../src/haven-ui.js';

const tick=(s,input={},n=1)=>{
  for(let i=0;i<n;i++) step(s,input,STEP,undefined,rng);
};
function go(s,x,range=12,attack=true) {
  for(let i=0;i<450 && !s.dead;i++) {
    if(Math.abs(s.hero.x-x)<range && s.hero.grounded && s.hero.y===264) return;
    tick(s,{axis:s.hero.x>x?-1:1,down:true,attack});
  }
  assert.fail('走不到 '+x+'，位置 '+s.hero.x+' / '+s.hero.y+'，死亡 '+s.dead);
}
function getQuest(s,write=()=>true,side='') {
  const n=s.floor.n;
  assert.equal(fieldErrand(s).phase,'gate');
  assert.equal(commitErrand(s,n,'offer',assert.fail),false);
  tick(s,{door:true});
  let q=fieldErrand(s);
  assert.equal(q.phase,'offer');
  assert.ok(!q.close);
  assert.equal(q.x,guidePoint(s,q));
  assert.equal(commitErrand(s,n,'offer',assert.fail),false);
  go(s,q.x,23,false);
  q=fieldErrand(s);
  assert.match(questPanel(s,q),/接下任務/);
  assert.equal(commitErrand(s,n,'offer',()=>false),false);
  assert.equal(s.hero.commission,undefined);
  assert.ok(questReply(s,q,'quest-'+(side || 'offer')+'-'+n,write).bank);
  assert.equal(commitErrand(s,n,'finish',assert.fail),false);
}
function eventAt(s,id,write) {
  const q=fieldErrand(s);
  assert.equal(q.id,id);
  if(!q.close) assert.ok(!commitErrand(s,q.n,'take',assert.fail,id));
  go(s,q.x,19);
  assert.ok(!commitErrand(s,q.n,'take',assert.fail,'unknown'));
  assert.ok(commitErrand(s,q.n,'take',write,id),id);
  assert.ok(!commitErrand(s,q.n,'take',assert.fail,id));
}
function realWork(s,id,write,value='') {
  const q=fieldErrand(s);
  assert.equal(q.id,id);
  assert.ok(!commitErrand(s,q.n,'work',assert.fail,id,'course'));
  const before=structuredClone(s);
  assert.ok(!commitErrand(s,q.n,'work',()=>false,id,q.page,value));
  assert.deepEqual(s,before);
  assert.ok(commitErrand(s,q.n,'work',write,id,q.page,value),'正式操作 '+id);
  assert.ok(!commitErrand(s,q.n,'work',assert.fail,id,q.page));
}
for(let n=2;n<=10;n++) test(n+'F 實地接取、達標、讀檔後回訪，無法遠端或重複交付',()=>{
  let s=encounter(n);
  const db=trialStore(),save=storage(()=>db,assert.fail);
  const reload=()=>{
    assert.ok(save.write(s));
    s=storage(()=>db,assert.fail).read();
    assert.ok(s);restoreErrand(s);
  };
  const collect=id=>{eventAt(s,id,save.write);reload();};
  const work=(id,value)=>{realWork(s,id,save.write,value);reload();};
  getQuest(s,save.write,n===3?'letter':'');
  reload();
  if([2,9,10].includes(n)) {
    if(n===2) {
      tick(s,{skill:true});
      assert.ok(questHas(s.hero,'skill'));
    }
    for(let i=0;i<300 && !questHas(s.hero,'kill');i++) {
      const enemy=s.floor.enemies.find(m=>m.trail===n);
      tick(s,{axis:Math.abs(enemy.x-s.hero.x)>44?Math.sign(enemy.x-s.hero.x):0,attack:true});
    }
    assert.ok(questHas(s.hero,'kill'));
    reload();
    if(n===9) {
      if(!s.hero.owned.blade) {
        const goal=fieldErrand(s);
        assert.equal(goal.phase,'loot');
        go(s,goal.x);
        tick(s,{},35);
        assert.equal(s.hero.owned.blade,false);
        go(s,goal.x);
        assert.equal(fieldErrand(s).control,'pickup');
        assert.equal(travelButton(s,fieldErrand(s)),'撿取鋼鋒短劍');
        tick(s,{pickup:true});
      }
      assert.ok(s.hero.owned.blade);
      if(!s.hero.wear.blade) toggleGear(s.hero,'blade');
      assert.ok(questHas(s.hero,'wear'));
      reload();
    }
    if(n===10) {
      collect('found');
      assert.ok(!questHas(s.hero,'safe'));
      go(s,143);
      tick(s,{},130);
      assert.ok(questHas(s.hero,'safe'));
      reload();
    }
  } else if(n===3) {
    collect('food');collect('water');collect('note');work('parcel');
  } else if(n<=6) {
    collect(({4:'parts',5:'herbs',6:'crop'})[n]);
    assert.equal(fieldErrand(s).phase,'back');
    go(s,130);
    tick(s,{},30);
    assert.ok(inCabin(s));
    const stocks=()=>[s.home.gear,s.home.wood,s.home.herb,s.home.water,s.home.soup,s.hero.health.antidotes];
    const original=stocks();
    if(n===4 || n===6) {
      work('bench');
      assert.equal(s.hero.carry.type,'bench');
      assert.ok(placement(s));
      tick(s,{moveItem:true});
      assert.ok(s.elevator.items.some(o=>o.type==='bench'));
      work('expand');
      assert.equal(s.elevator.tier,1);
    }
    if(n===5) work('mix');
    if(n===6) {
      storeIngredient(s.home,'carrot',2);
      const pantry=structuredClone(s.home.pantry);
      for(const id of ['plot','plant','stove','fire','soup']) work(id);
      assert.equal(farmSpace(s.home,'plot'),1);
      assert.ok(s.home.hearth>0);
      assert.deepEqual(s.home.pantry,pantry);
    }
    assert.deepEqual(stocks(),original);
  } else if(n===7) {
    const crystals=s.hero.talent.crystals,genes=structuredClone(s.hero.talent.grades);
    collect('violet');collect('amber');work('pair','amber');work('read','violet');
    assert.equal(s.hero.talent.crystals,crystals+1);
    assert.deepEqual(s.hero.talent.grades,genes);
  } else {
    assert.equal(fieldErrand(s).phase,'wall');
    go(s,900);
    assert.equal(portal(s)?.type,'enter');
    tick(s,{door:true});
    assert.equal(s.floor.room,0);
    go(s,762);collect('photo');collect('signal');
    go(s,900);tick(s,{door:true});
    assert.equal(s.floor.room,-1);
    go(s,136);
    if(!s.elevator.radar) work('radar');
    assert.ok(s.elevator.radar);
    work('pin',String(relayX(s.floor)));collect('map');
  }
  const q=fieldErrand(s);
  assert.equal(q?.phase,'finish');
  assert.match(questPanel(s,q),/交付任務/);
  assert.ok(!commitErrand(s,n,'finish',assert.fail));
  go(s,q.x,21);
  const pay=errandPay(n,s.hero.quests[n]),coins=coinBalance(s.home);
  assert.ok(!commitErrand(s,n,'finish',()=>false));
  assert.equal(coinBalance(s.home),coins);
  assert.ok(questReply(s,fieldErrand(s),'quest-finish-'+n,save.write).bank);
  reload();
  assert.ok(s.hero.quests[n].done);
  assert.equal(coinBalance(s.home),coins+pay);
  assert.ok(!commitErrand(s,n,'finish',assert.fail));
  assert.equal(s.hero.commission,undefined);
  assert.ok(s.floor.started);
});

import { trackChapter } from '../src/errand.js';
import { JOBS, selectableJobs } from '../src/careers.js';
import { summonAction } from '../src/contract.js';
import { questContract } from '../src/quest-field.js';
import { guildEntrance } from '../src/guild-data.js';
import { disasterProfiles } from '../src/disaster-data.js';
import { successor } from '../src/game.js';
import { bagPanel } from '../src/inventory-ui.js';
import { readFileSync } from 'node:fs';

test('正式入口沒有操作台、模擬課程或重播流程，手冊可查十章',()=>{
  const entry=readFileSync('src/main.js','utf8');
  assert.doesNotMatch(entry,/showPractice|resumeDrill|performTask|studyVisit/);
  const s=encounter(4);
  const preview=questPanel(s,{unit:courseFor(9),phase:'log'});
  assert.equal(preview.match(/quest-log-/g).length,10);
  assert.match(preview,/尚未抵達/);
  assert.doesNotMatch(preview,/quest-track-|quest-offer-|操作台|undefined/);
  assert.equal(s.hero.quests,undefined);
});
test('七職在街上施放技能，召喚選單只計成功出戰，夥伴可以擊倒標記目標',()=>{
  for(const j of selectableJobs) {
    const s=courseTrial(2);
    for(const cmd of ['job-'+j,'route-0','start']) assert.ok(newArrival(s,cmd,rng));
    getQuest(s);
    assert.ok(!questHas(s.hero,'skill'));
    if(s.hero.swordplay) {
      tick(s,{skill:true});assert.ok(!questHas(s.hero,'skill'));
      const target=s.floor.enemies.find(m=>m.trail===2);
      for(let i=0;i<150 && !s.hero.swordplay.focus;i++)
        tick(s,{attack:true,axis:Math.sign(target.x-s.hero.x)});
      assert.ok(s.hero.swordplay.focus>=5);
      assert.ok(!questHas(s.hero,'skill'));
    }
    tick(s,{skill:true});
    if(s.hero.pack) {
      assert.ok(!questHas(s.hero,'skill'));
      const p=structuredClone(s.hero);
      questContract(s,p,false);
      assert.ok(!questHas(p,'skill'));
      summonAction(p,'allOn');
      questContract(s,p,false);
      s.hero=p;
      tick(s,{},450);
      assert.ok(questHas(p,'kill'));
    }
    assert.ok(questHas(s.hero,'skill'),JOBS[j].name);
  }
});
test('未接任務先清場會補目標，重讀不重生，持有短劍不另發任務劍',()=>{
  const s=encounter(9);
  s.floor.enemies=[];
  s.hero.owned.blade=true;
  getQuest(s);
  restoreErrand(s);restoreErrand(s);
  assert.equal(s.floor.enemies.filter(m=>m.trail===9).length,1);
  const target=s.floor.enemies[0];
  s.hero.x=target.x-30;
  tick(s,{attack:true},160);
  assert.ok(questHas(s.hero,'kill'));
  restoreErrand(s);
  assert.ok(!s.floor.enemies.some(m=>m.trail===9));
  assert.ok(!s.floor.loot.some(o=>o.type==='blade'));
  assert.equal(commitErrand(s,9,'work',assert.fail,'wear','gear'),false);
  assert.ok(toggleGear(s.hero,'blade'));
  assert.ok(questHas(s.hero,'wear'));
  assert.equal(fieldErrand(s).phase,'finish');
});
test('沒有接家書支線也可交件，背包補給不抵扣，換樓前後可追蹤錯過的章節',()=>{
  const s=encounter(3);
  getQuest(s);
  eventAt(s,'food',()=>true);eventAt(s,'water',()=>true);
  assert.match(bagPanel(s,()=>''),/任務罐頭、任務飲用水/);
  const stock=[s.hero.food,s.hero.water];
  assert.ok(!trackChapter(s,2,assert.fail));
  realWork(s,'parcel',()=>true);
  assert.match(bagPanel(s,()=>''),/小禾的補給袋/);
  go(s,284);
  assert.ok(commitErrand(s,3,'finish',()=>true));
  assert.deepEqual([s.hero.food,s.hero.water],stock);
  assert.ok(!s.hero.quests[3].marks.includes('note'));
  assert.ok(!trackChapter(s,4,assert.fail));
  assert.ok(!trackChapter(s,2,()=>false));
  assert.ok(trackChapter(s,2,()=>true));
  assert.equal(fieldErrand(s).n,2);
  assert.ok(!s.hero.commission);
  assert.ok(commitErrand(s,2,'offer',()=>true));
  assert.equal(s.hero.seekChapter,undefined);
});
test('崩塌與真實期限優先，艙內自動撤離保留採集，艙外永久死亡不向新角色轉移委託',()=>{
  const s=encounter(3);
  getQuest(s);eventAt(s,'food',()=>true);
  s.hero.health.poison=Date.now()-1000;
  assert.equal(fieldErrand(s),null);
  s.hero.health.poison=null;
  const outside=structuredClone(s);
  go(s,120);
  for(const state of [s,outside]) {
    state.floor.elapsed=state.floor.limit-STEP/2;
    assert.equal(fieldErrand(state),null);
    tick(state);
    assert.equal(state.floor.n,4);
  }
  assert.ok(!s.dead && questHas(s.hero,'food'));
  tick(s,{door:true});
  assert.equal(fieldErrand(s).id,'water');
  assert.ok(outside.dead);
  successor(outside,rng,true);
  assert.ok(!outside.hero.quests && !outside.hero.commission);
});
test('達到最低停留可以帶委託主動換樓，關門及讀檔不會提前結算',()=>{
  const s=encounter(3),db=trialStore(),save=storage(()=>db,assert.fail);
  getQuest(s);eventAt(s,'food',save.write);
  go(s,130);
  tick(s,{door:true});tick(s,{},28);
  assert.ok(!s.floor.open);
  assert.ok(save.write(s));
  const copy=storage(()=>db,assert.fail).read();
  restoreErrand(copy);
  assert.equal(copy.floor.stay.elapsed,s.floor.stay.elapsed);
  tick(copy,{next:true});
  assert.equal(copy.travel,0);
  copy.floor.stay.elapsed=copy.floor.stay.required;
  tick(copy,{next:true});
  assert.ok(copy.travel>0);
  tick(copy,{},90);
  assert.equal(copy.floor.n,4);
  assert.equal(copy.hero.commission,3);
  assert.ok(questHas(copy.hero,'food'));
});
test('舊檔保留部分進度，已做完整章者只須回訪，異常章節與重複物件拒收',()=>{
  const old=encounter(3);
  Object.assign(old.hero,{course:['pack'],drillSteps:{rations:1},commission:3});
  const db=trialStore();
  assert.ok(storage(()=>db,assert.fail).write(old));
  const s=storage(()=>db,assert.fail).read();
  restoreErrand(s);
  assert.deepEqual(s.hero.course,['pack']);
  assert.equal(s.hero.drillSteps.rations,1);
  tick(s,{door:true});
  assert.equal(fieldErrand(s).id,'food');
  old.hero.course=courseFor(3).steps.map(t=>t.id);
  delete old.hero.drillSteps;
  restoreErrand(old);
  tick(old,{door:true});
  assert.equal(fieldErrand(old).phase,'finish');
  go(old,284);
  assert.ok(commitErrand(old,3,'finish',()=>true));
  assert.ok(!commitErrand(old,3,'finish',assert.fail));
  for(const commission of [0,11,'3',null,{},1.5]) assert.ok(!validCourse({commission}));
  for(const marks of [['note'],['food','food'],['photo'],['bad'],null]) {
    assert.ok(!validCourse({commission:3,quests:{3:{marks,done:false}}}));
  }
  assert.ok(!validCourse({commission:3,quests:{}}));
});
test('各災變世界仍有診所入口，暗格不能在同座標的主街隔空採集',()=>{
  for(const world of disasterProfiles) {
    const s=encounter(8);
    s.floor=floorState(8,rng,{destination:{id:world.id,visit:2,region:1}});
    getQuest(s);
    const center=s.floor.rooms[0].center;
    const door=s.floor.sites.find(t=>t.type==='enter' && t.to===0);
    assert.equal(center,door.x);
    s.hero.x=center+147;
    assert.ok(!commitErrand(s,8,'take',assert.fail,'signal'));
    s.hero.x=center;
    assert.equal(portal(s).to,0);
    tick(s,{door:true});
    assert.equal(s.floor.room,0);
    assert.equal(fieldErrand(s).id,'signal');
  }
});
test('公會一樓的星野回應家書和合照，登記失敗不消耗介紹信',()=>{
  const s=encounter(10);
  s.floor=floorState(11,rng);
  Object.assign(s.floor,{started:true,open:true,aperture:1});
  s.hero.quests={3:{done:true,marks:['letter','note','food','water','parcel']},8:{done:true,marks:['photo','signal','map']},10:{done:true,marks:['kill','found','safe']}};
  assert.equal(fieldErrand(s).phase,'letter');
  s.hero.x=guildEntrance.x;
  tick(s,{door:true});s.hero.x=guildDesk;
  assert.equal(s.hero.guild.level,1);
  const empty=()=>'';
  const html=counterPanel(s,guildEntrance,{entry:empty,sectionTitle:empty,action:empty,intro:empty});
  assert.match(html,/介紹信.*小禾.*合照/);
  assert.ok(!havenAction(s,'register',()=>false));
  assert.ok(!s.hero.quests[10].marks.includes('registered'));
  assert.ok(havenAction(s,'register',storage(()=>trialStore(),assert.fail).write));
  assert.ok(s.hero.quests[10].marks.includes('registered'));
  assert.ok(!havenAction(s,'register',assert.fail));
  assert.equal(fieldErrand(s),null);
});
