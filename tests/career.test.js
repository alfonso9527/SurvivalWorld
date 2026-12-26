import { jobCombat } from '../src/job-combat.js';
import test from 'node:test';
import { missionGuide } from '../src/mission-guide.js';
import { arrivalPage, routesPage } from '../src/role-ui.js';
import { fixtureJob, jobScreen } from './role-fixture.js';
import assert from 'node:assert/strict';
import { start, step, successor } from '../src/game.js';
import { STEP, BASE, GATE, monster, drop } from '../src/data.js';
import { JOBS, selectableJobs, chooseJob, ART, equipArt, known, missionReady, remaining } from '../src/careers.js';
import { newArrival, routeAction, prepareRecreation } from '../src/routes.js';
import { arrange, putAway, widths, reshape, DECK, layouts } from '../src/building.js';
import { storage } from '../src/save.js';
import { craft } from '../src/workshop.js';
import { menuCommand, panel } from '../src/menus.js';

const rng=()=>.31;
function run(s,i={},n=1) {
  for(let j=0;j<n;j++) step(s,i,STEP,()=>{},rng);
}
function create(job=0,branch=0,birth=rng) {
  const s=start(rng,true);
  assert.ok(newArrival(s,'birth',birth));jobScreen(s);assert.ok(fixtureJob(s,job));
  assert.ok(newArrival(s,'route-'+branch));assert.ok(newArrival(s,'start'));
  return s;
}
function record(s) {
  const m=new Map(),errors=[];
  const open=()=>storage(()=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}),v=>errors.push(v));
  open().write(s);const restored=open().read();
  assert.deepEqual(errors,[]);assert.deepEqual(restored,s);
  return restored;
}
test('新存檔先抽出生天賦再自選職業，重載、連點不能改選，也不能略過職業或路線',()=>{
  let s=record(start(rng,true));
  assert.deepEqual(s.hero.traits,[]);assert.ok(!newArrival(s,'job-6'));
  run(s,{door:true});assert.ok(!s.floor.started);
  const rolls=[.48,0,0,0,0,0];
  assert.ok(newArrival(s,'birth',()=>rolls.shift()??0));assert.equal(s.hero.traits.length,3);
  s=record(s);assert.ok(!newArrival(s,'birth'));
  assert.ok(!newArrival(s,'job-6'));
  jobScreen(s);s=record(s);
  assert.ok(newArrival(s,'job-8'));assert.equal(s.hero.career.job,8);
  s=record(s);assert.ok(!newArrival(s,'job-6'));assert.ok(!newArrival(s,'start'));
  assert.ok(newArrival(s,'route-1'));assert.ok(newArrival(s,'start'));
  s=record(s);assert.ok(!newArrival(s,'birth'));assert.ok(!newArrival(s,'job-6'));
  assert.equal(s.hero.career.branch,1);
});
test('第 2 版存檔自選職業，保留原始天賦、技能冷卻、倉庫、家具與角色進度',()=>{
  const s=start(rng);s.hero.skill=3.25;s.hero.paths=[0,0,0,2,0];s.hero.points=1;s.hero.max+=20;s.elevator.tier=2;
  s.elevator.items=[{type:'bench',x:-230,id:'桌'}];s.home.gear=33;s.hero.hp=43;
  delete s.elevator.decks;delete s.hero.career;delete s.floor.mission;
  const raw=JSON.stringify({version:2,state:s}),key='survivalworld:prototype:v1';
  const m=new Map([[key,raw]]);
  const db=storage(()=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}),assert.fail);
  const data=db.read();assert.equal(data.hero.career.stage,'job');assert.ok(!newArrival(data,'birth'));
  assert.ok(newArrival(data,'job-6'));db.write(data);
  assert.equal(m.get(key+':backup-v2'),raw);assert.equal(JSON.parse(m.get(key)).version,25);
  const after=db.read();assert.deepEqual(after.hero.traits,s.hero.traits);
  assert.equal(after.hero.hp,43);assert.equal(after.hero.skill,3.25);assert.equal(after.home.gear,33);
  assert.deepEqual(after.elevator.items,s.elevator.items);assert.deepEqual(widths(after.elevator),[3]);
});
test('四職及舊職業只能替換天賦及已學會的技能，換欄保留各自冷卻',()=>{
  for(let i=0;i<JOBS.length;i++) {
    const s=create(i,0,()=>.89),p=s.hero,key=JOBS[i].skill;
    assert.deepEqual(p.career.slots,jobCombat[i].arts);const source=jobCombat[i].arts.indexOf(key),dest=source===0?1:0;
    assert.ok(equipArt(p,dest,'echo'));assert.ok(known(p,key));
    const other=(i+1)%5,k=JOBS[other].skill;
    assert.ok(!equipArt(p,0,k));assert.ok(!known(p,k));assert.equal(menuCommand(s,'path-'+other),'');
    if(p.swordplay) p.swordplay.focus=10;
    p.hp=20;run(s,{[source?'second':'skill']:true});assert.equal(remaining(p,key),ART[key].seconds);
    assert.ok(menuCommand(s,'equip-'+dest+'-'+key));assert.deepEqual(p.career.slots,[...(dest?['echo',key]:[key,'echo']),...jobCombat[i].arts.slice(2)]);
    assert.ok(!equipArt(p,0,'sprint'));assert.ok(equipArt(p,dest,'echo'));assert.ok(equipArt(p,dest,key));
    run(s,{[dest?'second':'skill']:true});if(key==='summon') assert.equal(remaining(p,key),0);else assert.ok(remaining(p,key)<ART[key].seconds);record(s);
  }
});
test('破空與霜環受牆壁阻擋，回春、守界、疾行及磁引效果可用',()=>{
  for(const i of [0,2]) {
    const s=create(i);s.hero.x=178;s.floor.enemies=[monster(260)];run(s,{second:true});
    assert.equal(s.floor.enemies[0].hp,3);
    s.hero.x=350;s.hero.career.timers={};s.floor.enemies=[monster(435,true)];
    run(s,{second:true});assert.ok(s.floor.enemies[0].hp<8);
    if(i===2) assert.ok(s.floor.enemies[0].ice>1);
  }
  const s=create(1);s.hero.hp=10;run(s,{second:true});assert.equal(s.hero.hp,40);
  const w=create(3,0,()=>0);w.floor.enemies=[monster(145)];run(w,{second:true});run(w,{},110);assert.equal(w.hero.hp,w.hero.max);
  assert.ok(equipArt(w.hero,0,'sprint'));run(w,{skill:true});assert.ok(w.hero.career.sprint);
  const m=create(4);m.floor.loot=[drop(340,BASE,'gem')];run(m,{second:true});
  assert.equal(m.home.gem,0);m.hero.x=490;m.hero.career.timers={};run(m,{second:true});assert.equal(m.hero.gem,1);
});
test('三條分支各自累計，回到電梯才能切換及領取，首次獎勵不重複',()=>{
  const s=create(0,0,()=>.89);const p=s.hero;assert.ok(equipArt(p,0,'echo'));
  s.floor.enemies=[monster(156),monster(157),monster(158)];run(s,{skill:true});
  assert.ok(missionReady(s));const count=p.traits.length;
  p.x=300;assert.equal(routeAction(s,'reward'),'');assert.equal(routeAction(s,'route-1'),'');
  p.x=120;assert.ok(routeAction(s,'reward',rng));assert.equal(p.traits.length,count+1);
  assert.ok(!routeAction(record(s),'reward'));assert.ok(routeAction(s,'route-1'));
  assert.ok(!routeAction(s,'reward'));
  const q=create(0,1);q.hero.x=900;run(q,{door:true});run(q,{door:true});run(q,{door:true});
  assert.equal(q.floor.mission.counts[1],1);run(q,{door:true});q.hero.x=q.floor.rooms[1].center;
  run(q,{door:true});assert.ok(missionReady(q));
  const b=create(0,2);b.floor.enemies=[];
  for(const o of b.floor.blocks.slice(0,2)) {b.hero.x=o.x-30;run(b,{attack:true},46);}
  assert.ok(missionReady(b));
});
test('死亡後新角色重新抽獎，保留樓層擴建和家園家具',()=>{
  const s=create();s.elevator.tier=1;s.elevator.decks=[1];s.elevator.items=[{type:'box',id:'a',x:80,rise:DECK}];
  s.hero.hp=1;s.floor.enemies=[monster(143)];run(s,{},74);
  assert.ok(s.dead);successor(s,rng,true);assert.deepEqual(s.hero.traits,[]);
  assert.equal(s.hero.career.stage,'talent');assert.equal(s.hero.career.job,null);
  assert.equal(s.elevator.items[0].rise,DECK);assert.deepEqual(widths(s.elevator),[1,1]);record(s);
});
test('相同平面座標能上下堆疊，重疊與越界拒絕，跨層搬放與收納不複製',()=>{
  const s=create();s.home.wood=8;s.home.gear=5;
  assert.ok(craft(s,'box'));assert.ok(arrange(s,'hand',0,100,0));
  assert.ok(routeAction(s,'upper'));assert.deepEqual(widths(s.elevator),[1,1]);
  assert.ok(craft(s,'box'));assert.ok(!arrange(s,'hand',0,100,33));assert.ok(s.hero.carry);
  assert.ok(arrange(s,'hand',0,100,34));assert.ok(!arrange(s,'room',0,GATE,80));
  assert.ok(!arrange(s,'room',0,100,-1));assert.ok(!arrange(s,'room',0,100,DECK+99));
  assert.ok(arrange(s,'room',0,100,DECK+80));assert.ok(!reshape(s,[2]));
  assert.ok(putAway(s,0));assert.ok(reshape(s,[2]));assert.ok(arrange(s,'packed',0,-75,55));
  assert.ok(!arrange(s,'packed',0,-80,0));assert.ok(!reshape(s,[1,1]));
  assert.equal(s.elevator.items.length,2);record(s);
});
test('多層電梯實跳上下樓、落在上層家具、上層不能穿牆，樓板可以穿下',()=>{
  const s=create();s.home.gear=12;s.home.wood=6;
  s.elevator.items=[{type:'box',id:'箱',x:54},{type:'plant',id:'盆栽',x:132}];
  assert.ok(routeAction(s,'upper'));assert.ok(routeAction(s,'upper'));
  assert.ok(putAway(s,1));assert.ok(putAway(s,0));assert.deepEqual(widths(s.elevator),[1,1,1]);
  s.floor.open=true;s.floor.aperture=1;
  run(s,{jump:true});run(s,{},80);assert.equal(s.hero.y,BASE-DECK);
  run(s,{jump:true});run(s,{},80);assert.equal(s.hero.y,BASE-DECK*2);
  run(s,{axis:1},80);assert.ok(s.hero.x<=GATE-12);
  run(s,{down:true},80);assert.equal(s.hero.y,BASE);
  s.hero.x=108;s.elevator.items=[{x:108,rise:DECK+20,id:'a',type:'box'}];
  run(s,{jump:true});run(s,{},80);assert.equal(s.hero.y,BASE-DECK);
  run(s,{jump:true});run(s,{down:true},54);run(s,{},60);
  assert.equal(s.hero.y,BASE-DECK-54);
});
test('所有合法艙房排列都守恆，拒絕憑空增加空間、跨門編輯和錯誤技能存檔',()=>{
  const s=create();s.elevator.tier=5;
  for(const plan of layouts(6)) {assert.ok(reshape(s,plan));assert.deepEqual(widths(s.elevator),plan);}
  assert.ok(!reshape(s,[7]));assert.ok(!reshape(s,[1,5]));s.hero.x=500;assert.ok(!reshape(s,[6]));
  s.hero.career.slots=['echo','echo'];const raw=JSON.stringify({version:5,state:s});
  let writes=0,warnings=0;const db=storage(()=>({getItem:()=>raw,setItem:()=>writes++}),()=>warnings++);
  assert.equal(db.read(),null);db.write(create());assert.equal(writes,0);assert.equal(warnings,1);
});
test('高處跳躍不會穿過沒有加蓋的屋頂或被拉入旁邊的上層',()=>{
  const s=create();
  s.elevator.tier=2;s.elevator.decks=[1];s.floor.float=5;
  s.elevator.items=[{x:-90,rise:92,type:'box',id:'高架'}];
  Object.assign(s.hero,{x:-90,y:BASE-126,grounded:true});
  run(s,{jump:true});
  for(let j=0;j<90;j++) {
    run(s);assert.equal(s.hero.x,-90);assert.ok(s.hero.y>BASE-DECK);
  }
  assert.equal(s.hero.y,BASE-126);
});
test('先前走過的房間可在選擇探勘後重新調查，每間只計一次',()=>{
  const s=create();
  s.hero.x=900;run(s,{door:true});run(s,{door:true});
  assert.equal(s.floor.mission.counts[1],0);s.hero.x=140;
  assert.ok(routeAction(s,'route-1'));s.hero.x=900;
  run(s,{door:true});run(s,{door:true});run(s,{door:true});
  assert.equal(s.floor.mission.counts[1],1);
  record(s);
});

test('七職皆可選，只有請神使抽一張面具，讀檔後不能重選',()=>{
  const rngForbidden=()=>assert.fail('就職不應取用亂數');
  for(const index of selectableJobs) {
    const job=JOBS[index];
    const s=jobScreen(start(rng)),before=structuredClone(s);
    const html=arrivalPage(s);
    assert.equal(html.match(/name="job"/g).length,7);
    assert.ok(!html.includes(' checked') && !html.includes('抽取職業'));
    assert.ok(html.includes(job.name) && html.includes(job.passive) && html.includes(job.style));
    if(index===11) assert.match(html,/萬神錄.*隨機取得一張/);
    else assert.ok(html.includes(ART[job.skill].name) && html.includes(ART[job.skill].desc));
    assert.deepEqual(s,before);
    let rolls=0;
    assert.ok(newArrival(s,'job-'+index,index===11?()=>{rolls++;return 0;}:rngForbidden));
    assert.equal(rolls,index===11?1:0);
    assert.equal(s.hero.career.job,index);
    assert.equal(s.hero.career.stage,'route');
    assert.equal(s.hero.career.branch,null);
    assert.equal(s.hero.career.slots[jobCombat[index].arts.indexOf(job.skill)],job.skill);
    assert.deepEqual(s.hero.traits,before.hero.traits);
    const restored=record(s);
    assert.ok(!newArrival(restored,'job-'+(index===11?5:index+1),rngForbidden));
    assert.deepEqual(restored,s);
  }
});
test('選職卡沿用七職原編號，直接指定已下架職業也無法就職',()=>{
  const s=jobScreen(start(rng)),before=structuredClone(s),html=arrivalPage(s);
  assert.deepEqual(selectableJobs,[5,6,7,8,9,10,11]);
  assert.deepEqual(selectableJobs.map(i=>JOBS[i].name),['召喚師','刀客','弓箭手','刺客','噬血者','死靈君王','請神使']);
  assert.deepEqual([...html.matchAll(/name="job" value="(\d+)"/g)].map(x=>Number(x[1])),selectableJobs);
  for(let i=0;i<5;i++) {
    assert.ok(!html.includes(JOBS[i].name));
    assert.equal(chooseJob(s.hero,i),false);
    assert.equal(newArrival(s,'job-'+i),false);
    assert.deepEqual(s,before);
  }
});
test('舊五職保留原技能、分支、生命、物資與冷卻，重建後回到七職選擇',()=>{
  for(let i=0;i<5;i++) {
    const s=create(i,2),a=s.hero.career;
    a.timers[JOBS[i].skill]=2.75;s.hero.hp=21;s.home.gear=51;
    const restored=record(s);
    assert.deepEqual(restored.hero.career,a);
    assert.equal(restored.home.gear,51);
    assert.ok(!newArrival(restored,'job-6'));
    const next=prepareRecreation(restored,rng);
    assert.ok(newArrival(next,'birth',rng));jobScreen(next);
    assert.ok(!newArrival(next,'job-'+i));assert.ok(newArrival(next,'job-7'));
    assert.ok(next.hero.bow);assert.equal(next.home.gear,51);
  }
});
test('未指定、越界、舊抽獎指令與不完整的職業編號均不會就職',()=>{
  const s=jobScreen(start(rng)),before=structuredClone(s);
  for(const cmd of [null,'job','job-','job--1','job-0.5','job-01','job- 1','job-2x','job-'+JOBS.length,'route-0','start']) {
    assert.equal(newArrival(s,cmd),false);
    assert.deepEqual(s,before);
  }
});

test('任務指引跟著選定分支和存檔更新，首趟、選職業、運行及死亡時不顯示',()=>{
  const s=start(rng);
  assert.equal(missionGuide(s),null);
  jobScreen(s);assert.equal(missionGuide(s),null);
  assert.ok(newArrival(s,'job-6'));
  assert.ok(newArrival(s,'route-1'));
  assert.match(arrivalPage(s),/本層任務 · 進入 2 個不同的室內區域/);
  assert.equal(missionGuide(s),null);
  assert.ok(newArrival(s,'start'));
  assert.match(missionGuide(s).hint,/開啟電梯門/);
  s.floor.mission.counts[1]=1;
  assert.equal(missionGuide(record(s)).label,'探勘任務 1/2');
  assert.ok(routeAction(s,'route-0'));assert.equal(missionGuide(s).label,'狩獵任務 0/3');
  assert.ok(routeAction(s,'route-2'));assert.equal(missionGuide(s).label,'營造任務 0/2');
  assert.ok(routeAction(s,'route-1'));assert.equal(missionGuide(s).label,'探勘任務 1/2');
  assert.equal(missionGuide({...s,travel:1}),null);
  assert.equal(missionGuide({...s,dead:'陣亡'}),null);
});

test('任務達標先離開支線再回電梯，查看不會自動領獎，領取後同層不再顯示',()=>{
  const s=create(0,1);
  s.floor.room=0;s.hero.x=s.floor.rooms[0].center;s.floor.mission.counts[1]=2;
  assert.equal(missionGuide(s).label,'返回主街');
  s.floor.room=-1;s.hero.x=360;
  assert.equal(missionGuide(s).label,'回電梯領獎');
  assert.match(routesPage(s),/data-act="reward" disabled/);
  assert.equal(routeAction(s,'reward',rng),'');
  s.hero.x=140;
  const before=structuredClone(s);
  assert.equal(missionGuide(s).phase,'claim');
  assert.match(routesPage(s),/data-act="reward">抽取成長天賦/);
  assert.deepEqual(s,before);
  assert.ok(routeAction(s,'reward',rng));
  assert.equal(missionGuide(record(s)),null);
  assert.ok(routeAction(s,'route-0'));assert.equal(missionGuide(s),null);
  assert.equal(routeAction(s,'reward',rng),'');
});

test('崩塌時優先顯示撤離資訊，已在電梯內仍可領取完成的任務',()=>{
  const s=create(1,0);
  s.floor.started=true;s.floor.elapsed=s.floor.limit-1;
  s.floor.mission.counts[0]=3;
  s.floor.room=0;s.hero.x=s.floor.rooms[0].center;
  assert.equal(missionGuide(s).phase,'evacuate');
  assert.match(missionGuide(s).hint,/出口已崩塌/);
  s.floor.room=-1;s.hero.x=140;
  assert.equal(missionGuide(s).phase,'claim');
});

function menuNodes(t) {
  const nodes={},previous=globalThis.document;
  t.after(()=>{if(previous===undefined) delete globalThis.document;else globalThis.document=previous;});
  globalThis.document={getElementById:id=>nodes[id]??={dataset:{}}};
  return nodes;
}
test('頭像只提供角色操作，技能頁獨立配置六鍵並保留讀檔結果',t=>{
  const s=create(),nodes=menuNodes(t);
  panel(s,'character');
  assert.equal(nodes.heading.textContent,'角色資訊');
  assert.equal(nodes.tabs,undefined);
  assert.match(nodes.content.innerHTML,/data-act="tab-attributes"/);
  assert.match(nodes.content.innerHTML,/data-act="recreate"/);
  assert.doesNotMatch(nodes.content.innerHTML,/data-act="tab-(arts|gear|fashion|talents|routes)"/);
  panel(s,'arts');
  assert.equal(nodes.heading.textContent,'技能配置');
  assert.equal(nodes.tabs,undefined);
  assert.equal(nodes.content.innerHTML.match(/data-act="clearArt-/g).length,5);
  assert.match(nodes.content.innerHTML,/data-act="equip-5-wave"/);
  assert.match(nodes.content.innerHTML,/data-act="equip-2-wave"/);
  assert.ok(menuCommand(s,'equip-2-wave'));
  const restored=record(s);
  assert.equal(restored.hero.career.slots[2],'wave');
  assert.ok(menuCommand(restored,'clearArt-2'));
  assert.equal(record(restored).hero.career.slots[2],null);
});

test('背包同頁存取電梯箱，電梯管理與工坊保留各自內容',t=>{
  const s=create(),nodes=menuNodes(t);
  const show=page=>{
    panel(s,page);
    assert.equal(nodes.tabs,undefined);
    assert.ok(nodes.heading.textContent);
    return nodes.content.innerHTML;
  };
  s.hero.gear=3;s.home.gear=2;
  const inventory=show('inventory');
  assert.match(inventory,/隨身物資/);
  assert.match(inventory,/電梯箱/);
  assert.match(inventory,/data-act="out-gear"/);
  assert.match(inventory,/data-act="in-gear"/);
  assert.match(inventory,/data-act="bag-store"/);
  assert.match(inventory,/回程信標/);
  assert.doesNotMatch(inventory,/tab-warehouse|門板耐久/);
  assert.match(show('home'),/data-act="tab-craft"/);
  assert.match(show('craft'),/data-act="make-bench"/);
  for(const page of ['routes','map','help','gear','fashion','build']) show(page);
  const talents=show('talents');
  for(const page of ['fusion','trials','journal']) {
    assert.match(talents,new RegExp('data-act="tab-'+page+'"'));
    assert.doesNotMatch(show(page),/giftNav|data-act="tab-(fusion|trials|journal)"/);
  }
  s.hero.x=600;
  assert.doesNotMatch(show('inventory'),/data-act="(in|out|bag)-/);
});
