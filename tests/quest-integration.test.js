import test from 'node:test';
import assert from 'node:assert/strict';
import { courseTrial } from '../src/course-trial.js';
import { courseFor, validCourse } from '../src/course-progress.js';
import { errandStories } from '../src/errand-data.js';
import { fieldErrand, commitErrand, restoreErrand, workTarget } from '../src/errand.js';
import { advanceWalk, beginWalk, travelButton, travelAtDoor, questInteraction, placeHint, pathWall } from '../src/quest-route.js';
import { contactFor, chooseLetter, questReply } from '../src/quest-contact.js';
import { questPanel, questTip } from '../src/quest-ui.js';
import { witnessLine } from '../src/quest-lines.js';
import { specimenPair, signalMap, relayX, inspectFusion } from '../src/quest-puzzles.js';
import { noteAction, noteAnswer } from '../src/quest-notes.js';
import { questHas, commissionPack } from '../src/quest-record.js';
import { materialGuide, materialHelp } from '../src/material-guide.js';
import { firstAid, aidOptions } from '../src/first-aid.js';
import { provisionAction, provisionReason } from '../src/kitchen.js';
import { storeIngredient } from '../src/pantry.js';
import { farmCommand } from '../src/farm.js';
import { craft, quote, saveGear } from '../src/workshop.js';
import { fieldCommand } from '../src/disaster.js';
import { BASE, GATE, STEP, monster } from '../src/data.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { step } from '../src/game.js';
import { titles } from '../src/menus.js';
import { bagPanel } from '../src/inventory-ui.js';
import { floorCourses } from '../src/course-data.js';

const ok=()=>true;
function scene(n,marks=[],x=140) {
  const s=courseTrial(n);
  Object.assign(s.floor,{started:true,open:true,aperture:1});
  Object.assign(s.hero,{x,commission:n,quests:{[n]:{done:false,marks}}});
  return s;
}
function roundTrip(s) {
  const db=trialStore();
  assert.ok(storage(()=>db,assert.fail).write(s));
  const next=storage(()=>db,assert.fail).read();
  assert.ok(next);restoreErrand(next);
  return next;
}
function tip(s,page) {
  const el={dataset:{}};
  questTip(el,fieldErrand(s),page,s);
  return el.innerHTML;
}
test('白露的普通急救配方可零庫存交件，寫入失敗不吞任務包，讀檔不重發',()=>{
  let s=scene(5,['herbs']);
  s.home.water=s.home.herb=0;
  assert.match(bagPanel(s,()=>''),/藥草 × 2/);
  assert.match(aidOptions(s).find(o=>o.id==='mix').label,/供料/);
  const before=structuredClone(s);
  assert.equal(firstAid(s,'mix',()=>false),'');
  assert.deepEqual(s,before);
  assert.match(firstAid(s,'mix',ok),/白露/);
  assert.equal(s.hero.health.antidotes,before.hero.health.antidotes);
  s=roundTrip(s);
  assert.equal(fieldErrand(s).phase,'finish');
  assert.match(bagPanel(s,()=>''),/白露的解毒劑/);
  assert.equal(firstAid(s,'mix',assert.fail),'');
  assert.ok(!commitErrand(s,5,'work',assert.fail,'mix','aid'));
});
test('未採集、外出、自救均不可誤用委託藥草',()=>{
  const s=scene(5);
  Object.assign(s.home,{water:2,herb:4});
  assert.ok(firstAid(s,'mix',ok));
  assert.ok(!questHas(s.hero,'mix'));
  s.hero.quests[5].marks.push('herbs');
  s.hero.x=500;
  assert.ok(!firstAid(s,'mix',assert.fail));
  s.hero.x=140;s.hero.health.poison=Date.now()+3600000;
  assert.ok(firstAid(s,'mix-self',ok));
  assert.ok(firstAid(s,'poison',ok));
  assert.ok(!questHas(s.hero,'mix'));
  assert.ok(firstAid(s,'mix',ok));
  assert.ok(questHas(s.hero,'mix'));
});
test('阿穗的普通配方先播種再生火，任務湯只扣一次火力，保留食材批次和餐點',()=>{
  let s=scene(6,['crop']);
  s.elevator.tier=1;
  assert.ok(farmCommand(s,'farm-build-plot-0:1'));
  assert.ok(farmCommand(s,'farm-start-carrot-all'));
  assert.ok(questHas(s.hero,'plant'));
  s.home.gear=s.home.wood=s.home.water=0;
  assert.ok(provisionAction(s,'unlock',ok));
  assert.equal(provisionReason(s,'cook-soup'),'先添柴');
  assert.ok(provisionAction(s,'light',ok));
  storeIngredient(s.home,'carrot',2);
  const before=structuredClone(s);
  assert.match(provisionAction(s,'cook-soup',()=>false),/失敗/);
  assert.deepEqual(s,before);
  assert.match(provisionAction(s,'cook-soup',ok),/阿穗/);
  assert.equal(s.home.hearth,before.home.hearth-1);
  assert.deepEqual(s.home.pantry,before.home.pantry);
  assert.equal(s.home.soup,before.home.soup);
  s=roundTrip(s);
  assert.equal(fieldErrand(s).phase,'finish');
  assert.ok(provisionReason(s,'cook-soup'));
  assert.ok(!commissionPack(s,'soup'));
  assert.match(bagPanel(s,()=>''),/阿穗的胡蘿蔔湯/);
});
test('先煮湯也須完成農事，既有設備與滿田可沿用，不重送木柴',()=>{
  const s=scene(6,['crop']);
  s.home.hearth=1;s.home.wood=0;s.elevator.tier=1;
  assert.ok(provisionAction(s,'cook-soup',ok));
  assert.ok(!commissionPack(s,'fire'));
  assert.equal(fieldErrand(s).id,'plot');
  assert.ok(farmCommand(s,'farm-build-plot-0:1'));
  assert.equal(fieldErrand(s).id,'plant');
  assert.ok(farmCommand(s,'farm-start-carrot'));
  assert.equal(fieldErrand(s).phase,'finish');
  const spent=scene(6,['crop','plant','fire']);
  spent.home.hearth=spent.home.wood=0;
  assert.match(provisionReason(spent,'light'),/缺木材/);
});
test('工坊委託配方直接使用維修箱，未安置時指出空位，普通擴建只免首次費用',()=>{
  const s=scene(4,['parts']);
  s.home.gear=s.home.wood=0;
  assert.ok(!quote(s,'bench').reason && craft(s,'bench'));
  assert.match(placeHint(s),/按 F/);
  step(s,{moveItem:true},STEP);
  assert.ok(craft(s,'tier'));
  assert.equal(fieldErrand(s).phase,'finish');
  assert.ok(!commissionPack(s,'expand'));
  assert.ok(!craft(s,'tier'));
  assert.deepEqual([s.home.gear,s.home.wood],[0,0]);
});
test('重新製作不重送已使用的工作台材料，收納的工作台可重排',()=>{
  const s=scene(4,['parts','bench']);
  s.home.wood=s.home.gear=0;
  s.home.packed.push({type:'bench',id:'工坊-1',x:110});
  assert.match(fieldErrand(s).label,/按 N/);
  assert.ok(!commissionPack(s,'bench'));
  s.home.packed=[];
  assert.match(quote(s,'bench').reason,/缺/);
  assert.ok(!craft(s,'bench'));
});
test('雁博士要求兩種不同實物，預覽後不花個人資源，途中存讀可反向配對',()=>{
  for(const first of ['amber','violet']) {
    let s=scene(7,['violet','amber']);
    const original=structuredClone(s.hero.talent);
    assert.match(tip(s,'fusion'),/紫色.*琥珀/);
    assert.ok(!commitErrand(s,7,'work',assert.fail,'read','fusion'));
    assert.ok(!commitErrand(s,7,'work',assert.fail,'pair','fusion','green'));
    assert.ok(commitErrand(s,7,'work',ok,'pair','fusion',first));
    s=roundTrip(s);
    assert.equal(specimenPair(s.hero).first.key,first);
    assert.ok(!commitErrand(s,7,'work',assert.fail,'read','fusion',first));
    assert.ok(!commitErrand(s,7,'work',assert.fail,'read','fusion'));
    assert.ok(commitErrand(s,7,'work',ok,'read','fusion',first==='amber'?'violet':'amber'));
    assert.match(tip(s,'fusion'),/比對成功.*→/);
    assert.deepEqual(s.hero.talent,original);
    assert.equal(fieldErrand(s).phase,'finish');
  }
});
test('合法個人融合預覽也能完成比對，空預覽及錯誤配方不計',()=>{
  const p=scene(7,['violet','amber']).hero;
  p.traits=[0,1];p.talent.grades={0:0,1:1};
  assert.ok(!inspectFusion(p,'fuse-1-1-16'));
  assert.ok(!inspectFusion(p,'fuse-0-1-17'));
  assert.ok(inspectFusion(p,'fuse-0-1-16'));
  assert.ok(!inspectFusion(p,'fuse-0-1-16'));
  assert.deepEqual(p.traits,[0,1]);
});
test('遠舟使用普通研發，按里程定位後還需到主街校準，不能隔空或在診所觸發',()=>{
  let s=scene(8,['signal']);
  s.home.research=0;
  assert.ok(fieldCommand(s,'research'));
  assert.equal(s.home.research,0);
  assert.ok(!fieldCommand(s,'research'));
  const {spots}=signalMap(s.floor);
  assert.equal(spots.length,3);
  assert.match(tip(s,'map'),/電梯門.*街角天線.*診所入口/);
  assert.ok(!commitErrand(s,8,'work',assert.fail,'map','map'));
  assert.ok(!commitErrand(s,8,'work',assert.fail,'pin','map',String(GATE)));
  assert.ok(commitErrand(s,8,'work',ok,'pin','map',String(relayX(s.floor))));
  s=roundTrip(s);
  assert.equal(fieldErrand(s).id,'map');
  assert.ok(!commitErrand(s,8,'take',assert.fail,'map'));
  s.hero.x=relayX(s.floor);s.floor.room=0;
  assert.ok(!commitErrand(s,8,'take',assert.fail,'map'));
  s.floor.room=-1;
  assert.ok(commitErrand(s,8,'take',ok,'map'));
  assert.equal(fieldErrand(s).phase,'finish');
});
test('舊版融合與地圖紀錄可交件，新欄位不可偽造衝突樣本或跳過收訊',()=>{
  for(const s of [scene(7,['violet','amber','read']),scene(8,['signal','map'])]) {
    assert.equal(fieldErrand(roundTrip(s)).phase,'finish');
  }
  assert.ok(!validCourse(scene(7,['violetFirst']).hero));
  assert.ok(!validCourse(scene(7,['violet','amber','amberFirst','violetFirst']).hero));
  assert.ok(!validCourse(scene(8,['pin']).hero));
});
test('鋼鋒短劍一般穿戴、原已裝備及失敗回復',()=>{
  const s=scene(9,['kill']);
  s.hero.owned.blade=true;
  assert.ok(!saveGear(s,'blade',false,()=>false));
  assert.ok(!questHas(s.hero,'wear'));
  assert.ok(saveGear(s,'blade',false,ok));
  assert.equal(fieldErrand(s).phase,'finish');
  s.hero.quests[9].marks=['kill'];
  assert.equal(fieldErrand(s).id,'wear');
  assert.ok(commitErrand(s,9,'work',ok,'wear','gear'));
});
test('十位委託人都有途中、問路和交件後的不同回應，交談不改變委託或獎勵',()=>{
  const s=scene(3,['food'],284);
  for(let n=1;n<=10;n++) {
    const lines=['chat','clue','after'].map(phase=>witnessLine(s,n,phase));
    assert.equal(new Set(lines).size,3);
    assert.ok(lines.every(line=>line && !/undefined/.test(line)));
  }
  const before=structuredClone(s);
  const q=fieldErrand(s),npc=contactFor(s,q);
  assert.ok(npc.close && npc.phase==='chat');
  assert.match(questPanel(s,npc),/水箱.*再給我一點線索/);
  assert.match(questPanel(s,{...npc,phase:'clue'}),/舊信箱/);
  assert.deepEqual(s,before);
  assert.equal(questInteraction(s,q,npc),npc);
  s.hero.x=410;
  assert.ok(!contactFor(s,fieldErrand(s)).close);
  s.floor.room=0;
  assert.equal(contactFor(s,null),null);
});
test('回訪可接與取消家書，打包和家書可交換順序，領獎後再談不會重領',()=>{
  let s=scene(3,['food','water'],284);
  assert.ok(!chooseLetter(s,true,()=>false));
  assert.ok(chooseLetter(s,true,ok));
  assert.ok(!chooseLetter(s,true,assert.fail));
  assert.ok(chooseLetter(s,false,ok));
  assert.ok(chooseLetter(s,true,ok));
  s.hero.x=552;
  assert.ok(!chooseLetter(s,false,assert.fail));
  assert.equal(fieldErrand(s).id,'note');
  assert.equal(workTarget(fieldErrand(s)).id,'parcel');
  assert.ok(commitErrand(s,3,'work',ok,'parcel','inventory'));
  s.hero.x=645;
  assert.ok(commitErrand(s,3,'take',ok,'note'));
  s.hero.x=284;
  assert.ok(!chooseLetter(s,false,assert.fail));
  assert.ok(commitErrand(s,3,'finish',ok));
  s=roundTrip(s);
  const before=structuredClone(s),npc=contactFor(s,fieldErrand(s));
  assert.equal(npc.phase,'after');
  assert.match(questPanel(s,npc),/小船/);
  assert.doesNotMatch(questPanel(s,npc),/quest-finish/);
  assert.ok(!commitErrand(s,3,'finish',assert.fail));
  assert.deepEqual(s,before);
});
test('跨層補交可在當層留步交談，下次換樓不跟隨',()=>{
  const s=scene(3,['food','water','parcel'],284);
  s.floor.n=5;
  assert.ok(commitErrand(s,3,'finish',ok));
  assert.equal(contactFor(s,fieldErrand(s))?.n,3);
  s.floor.n=6;
  assert.equal(contactFor(s,fieldErrand(s)),null);
});
test('帶路只使用正式移動，會從平台下來，手動方向和攻擊立即接管',()=>{
  const s=scene(3);
  s.floor.enemies=[];
  const route=beginWalk(s,fieldErrand(s)),start=s.hero.x;
  let near=false;
  for(let i=0;i<150;i++) {
    const raw={axis:0},x=s.hero.x;
    const result=advanceWalk(s,route,fieldErrand(s),raw,STEP);
    assert.equal(s.hero.x,x);
    if(result.stop) {near=result.meet;break;}
    step(s,raw,STEP);
  }
  assert.ok(near && s.hero.x>start && !questHas(s.hero,'food'));
  for(const raw of [{axis:-1},{jump:true},{attack:true},{skill:true},{next:true},{door:true}]) {
    const before={...raw};
    assert.ok(advanceWalk(s,route,fieldErrand(s),raw,STEP).stop);
    assert.deepEqual(raw,before);
  }
  s.hero.x=145;s.hero.y=BASE-60;
  const raw={};
  advanceWalk(s,route,fieldErrand(s),raw,STEP);
  assert.ok(raw.down);
});
test('帶路遇敵、受傷、卡住、跨房間或改變目標時停步，崩塌期間不搶輸入',()=>{
  const s=scene(5,[],330),q=fieldErrand(s),route=beginWalk(s,q);
  s.floor.enemies=[monster(380)];
  assert.match(advanceWalk(s,route,q,{},STEP).note,/怪物/);
  s.floor.enemies=[];
  s.hero.hp--;
  assert.match(advanceWalk(s,route,q,{},STEP).note,/攻擊/);
  s.hero.hp++;
  assert.ok(advanceWalk(s,route,{...q,id:'water'},{},STEP).stop);
  s.floor.room=0;
  assert.ok(advanceWalk(s,route,q,{},STEP).stop);
  s.floor.room=-1;
  assert.match(advanceWalk(s,route,q,{},1).note,/受阻/);
  s.floor.elapsed=s.floor.limit-STEP;
  assert.equal(contactFor(s,q),null);
  assert.ok(advanceWalk(s,route,q,{},STEP).stop);
});
test('靠近出入口由 E 處理，重疊站點不會擋住可獨立點擊的委託物',()=>{
  const s=scene(8,[],450);
  assert.equal(fieldErrand(s).phase,'wall');
  assert.match(travelButton(s,fieldErrand(s)),/走向/);
  assert.equal(pathWall(s,900).x,s.floor.blocks[0].x);
  s.floor.blocks[0].hp=0;s.hero.x=s.floor.rooms[0].center;
  assert.equal(fieldErrand(s).phase,'enter');
  assert.ok(travelAtDoor(s,fieldErrand(s)));
  assert.match(travelButton(s,fieldErrand(s)),/進入/);
  s.floor.room=0;s.hero.quests[8].marks=['signal'];
  assert.equal(travelButton(s,fieldErrand(s)),'回主街');
  const t=scene(3,[],413),q=fieldErrand(t);
  assert.ok(q.close);
  assert.equal(questInteraction(t,q,null,{type:'cache'}),null);
  assert.equal(questInteraction(t,q,null,null),q);
  assert.ok(commitErrand(t,3,'take',ok,'food'));
});
test('缺料優先提示隨身庫存、容量與附近來源，背包足夠時不建議重買',()=>{
  const s=scene(4);
  s.home.wood=0;s.hero.wood=2;
  const cost={wood:2};
  assert.deepEqual(materialGuide(s,cost)[0].links,['inventory']);
  s.home.gem=99*12;
  assert.match(materialHelp(s,cost,()=>''),/倉庫空間不足/);
  s.home.gem=0;s.hero.wood=0;
  const [wood]=materialGuide(s,cost);
  assert.equal(wood.lack,2);
  assert.ok(wood.links.includes('materials'));
  assert.match(wood.hints.join(''),/木箱|補給箱|拾取/);
  assert.match(materialGuide(s,{carrot:1})[0].hints.join(''),/鮮收/);
  storeIngredient(s.home,'carrot',1);
  assert.deepEqual(materialGuide(s,{carrot:1}),[]);
});
test('所有生存筆記都有正式功能入口或可回答的情境，翻閱、問答不會交件或扣款',()=>{
  const s=scene(6);
  const before=structuredClone(s);
  let actions=0,choices=0;
  for(const unit of floorCourses) {
    const html=questPanel(s,{phase:'log',unit:courseFor(unit.n)});
    assert.doesNotMatch(html,/undefined|操作台/);
    assert.ok(html.includes(errandStories[unit.n].title) || html.includes(errandStories[unit.n].name));
    for(const t of unit.steps) {
      const dest=noteAction(s,t);
      if(dest) {
        assert.ok(titles[dest.page] && dest.line,t.id);
        assert.ok(html.includes('quest-try-'+unit.n+'-'+t.id));
        actions++;
      } else {
        assert.ok(html.includes('quest-reply-'+unit.n+'-'+t.id));
        assert.equal(noteAnswer(t,t.answer),t.why);
        assert.match(noteAnswer(t,1-t.answer),/再想想/);
        assert.equal(noteAnswer(t,-1),'');
        choices++;
      }
    }
  }
  assert.deepEqual([actions,choices],[30,11]);
  assert.deepEqual(s,before);
});
function clickDialogue(s,plan,op,write=ok) {
  const html=questPanel(s,plan);
  const cmd=html.match(new RegExp('data-act="(quest-'+op+'-[0-9]+)"'))?.[1];
  assert.ok(cmd,op);
  return questReply(s,plan,cmd,write);
}
test('實際對話按鈕從接單到交件，藍色交談圖示消失也能完成，寫入失敗可重試',()=>{
  const s=courseTrial(5);
  Object.assign(s.floor,{open:true,started:true,aperture:1});
  s.hero.x=errandStories[5].x;
  assert.ok(clickDialogue(s,fieldErrand(s),'offer').bank);
  const host=contactFor(s,fieldErrand(s));
  assert.ok(clickDialogue(s,host,'clue',assert.fail).clue);
  assert.equal(clickDialogue(s,{...host,phase:'clue'},'book',assert.fail).book,5);
  s.hero.x=fieldErrand(s).x;
  assert.ok(commitErrand(s,5,'take',ok,'herbs'));
  s.hero.x=140;
  assert.ok(firstAid(s,'mix',ok));
  s.hero.x=errandStories[5].x;
  const plan=fieldErrand(s);
  assert.equal(contactFor(s,plan),null);
  assert.ok(clickDialogue(s,plan,'finish',()=>false).error);
  const before=s.home.elevatorCoins??0;
  assert.match(clickDialogue(s,plan,'finish').note,/電梯幣 \+3/);
  assert.equal(s.home.elevatorCoins,before+3);
  assert.ok(questReply(s,plan,'quest-finish-5',assert.fail).error);
  const after=contactFor(s,fieldErrand(s));
  assert.equal(after.phase,'after');
  assert.equal(clickDialogue(s,after,'book',assert.fail).book,5);
  assert.equal(questReply(s,after,'quest-finish-5',assert.fail),null);
});
test('小禾的交件對話可改接家書或直接領獎，不與問路互斥',()=>{
  const s=scene(3,['food','water','parcel'],284);
  assert.match(clickDialogue(s,fieldErrand(s),'join').note,/家書/);
  assert.match(clickDialogue(s,fieldErrand(s),'leave').note,/主線進度保留/);
  assert.ok(clickDialogue(s,fieldErrand(s),'finish').bank);
  assert.ok(s.hero.quests[3].done);
});
