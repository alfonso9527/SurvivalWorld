import { coinBalance } from '../src/coins.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step, successor } from '../src/game.js';
import { BASE, GATE, STEP, monster, floorState } from '../src/data.js';
import { newArrival, prepareRecreation } from '../src/routes.js';
import { fixtureJob, jobScreen } from './role-fixture.js';
import { SUMMONER, summonRoster, summonLevel } from '../src/summon-data.js';
import { shareDamage } from '../src/pack-defense.js';
import { summonAction, maxSpirit, entryCost, spiritStats } from '../src/contract.js';
import { spiritList, spiritAttackHint } from '../src/contract-data.js';
import { spiritTurn } from '../src/spirit-ai.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';
import { award, needed } from '../src/workshop.js';
import { equipArt, known, remaining } from '../src/careers.js';
import { storage } from '../src/save.js';
import { artsPage } from '../src/role-ui.js';
import { demoStats } from '../src/summon-ui.js';
import { currentStory } from '../src/story.js';
import { drawSpirits } from '../assets/spirits.js';

const rng=()=>.31;
function create(rank=1,job=SUMMONER) {
  const s=jobScreen(start(rng));
  s.hero.rank=rank;
  assert.ok(fixtureJob(s,job));
  for(const command of ['route-0','start']) assert.ok(newArrival(s,command));
  s.floor=floorState(1,rng);
  Object.assign(s.floor,{enemies:[],loot:[],ledges:[],objects:[],events:[]});
  return s;
}
function run(s,action={},frames=1) {
  for(let n=0;n<frames;n++) step(s,n?{}:action,STEP,()=>{},rng);
}
function reload(s) {
  let raw=null;
  const db=()=>storage(()=>({getItem:()=>raw,setItem:(_,v)=>raw=v}),assert.fail);
  assert.ok(db().write(s));
  const next=db().read();assert.deepEqual(next,s);return next;
}
test('累積開放歷階召喚，從 0 階雙犬到 9 階應龍，所有等級邊界與召喚成員皆可存讀',()=>{
  const names=['黑白雙犬','鶴','蟒','七彩馬','窮奇','玉兔','夔牛','土螻','鳳凰','應龍'];
  assert.deepEqual(summonRoster.map(g=>g.name),names);
  assert.deepEqual(summonRoster[0].members.map(u=>u.name),['黑犬','白犬']);
  let rank=1;
  for(const [tier,name] of names.entries()) {
    const max=100*tier+99;
    assert.deepEqual(summonLevel(rank),{tier,level:1,max});
    assert.equal(summonLevel(rank+max-1).level,max);
    const s=create(rank);
    const m={...monster(165),hp:200,max:200};s.floor.enemies=[m];
    summonAction(s.hero,'allOn');run(s,{});
    const a=s.hero.pack;
    assert.equal(a.tier,tier);assert.ok(a.active);
    assert.equal(a.units.length,tier+2);
    assert.ok(a.units.every(u=>u.out));
    assert.ok(m.hp<200);assert.ok(artsPage(s.hero).includes(name));
    const labels=[];
    const c=new Proxy({createRadialGradient:()=>({addColorStop(){}}),fillText:(str)=>labels.push(str)},{get:(obj,k)=>obj[k]??(()=>{})});
    drawSpirits(c,s.hero,1);
    assert.ok(labels.length>0);
    reload(s);rank+=max;
  }
  assert.deepEqual(summonLevel(rank+5000),{tier:9,level:999,max:999});
});
test('滿級保留出戰陣容、指令冷卻與累積經驗，未通過公會試煉不自動跨階',()=>{
  const s=create(99),p=s.hero;summonAction(s.hero,'allOn');run(s,{});
  const time=remaining(p,'summon');
  award(p,needed(p));assert.equal(p.rank,99);assert.ok(p.xp>=needed(p));
  assert.ok(p.pack.active);assert.equal(p.pack.units.length,2);assert.equal(p.pack.tier,0);
  assert.equal(remaining(p,'summon'),time);reload(s);
  const next=create(298);award(next.hero,needed(next.hero));
  assert.equal(next.hero.pack.tier,1);assert.ok(!next.hero.pack.active);reload(next);
});
test('雙犬自主攻擊與施法，擊倒同一目標只計一次經驗、掉落與狩獵進度',()=>{
  const s=create(),p=s.hero,m=monster(159);
  s.floor.enemies=[m];summonAction(s.hero,'allOn');run(s,{});
  assert.equal(p.kills,1);assert.equal(s.floor.mission.counts[0],1);
  assert.equal(coinBalance(s.home),1);
  assert.equal(s.floor.enemies.length,0);assert.equal(p.gear+s.home.gear,1);
  assert.ok(p.pack.units.some(u=>u.skill>0));
  const before=p.xp;run(s,{},5);assert.equal(p.xp,before);
  const t=create();t.floor.enemies=[{...monster(172),hp:100,max:100}];
  summonAction(t.hero,'allOn');run(t,{});const hp=t.floor.enemies[0].hp;
  assert.ok(t.floor.enemies[0].ice>0);
  run(t,{},60);assert.ok(t.floor.enemies[0].hp<hp);
});
test('未召喚、滿血療癒及重複召喚無額外消耗；召回、再出戰、換欄保持生命與冷卻',()=>{
  const s=create(),p=s.hero;
  for(const name of ['second','third','fourth','fifth']) run(s,{[name]:true});
  assert.deepEqual(p.career.timers,{});
  summonAction(s.hero,'allOn');run(s,{});run(s,{fourth:true});
  assert.equal(remaining(p,'mendPack'),0);
  run(s,{},185);summonAction(s.hero,'allOn');run(s,{});assert.equal(remaining(p,'summon'),0);
  const u=p.pack.units[0];u.hp=1;u.skill=4;
  run(s,{fourth:true});assert.equal(u.hp,11);
  summonAction(p,'allOff');assert.ok(!p.pack.active);
  assert.ok(equipArt(p,4,'summon'));assert.ok(cues(s,{fifth:true}).some(e=>e.kind==='contract'));summonAction(p,'allOn');
  assert.ok(p.pack.active);assert.equal(u.hp,11);assert.ok(u.skill>3);reload(s);
});
test('集火選擇高生命目標，鼓舞限時增傷，時間及冷卻讀檔接續',()=>{
  const s=create(),p=s.hero;summonAction(s.hero,'allOn');
  const a=monster(146),b={...monster(163),hp:80,max:80};
  s.floor.enemies=[a,b];run(s,{second:true,fifth:true});run(s,{fifth:true});
  assert.equal(a.hp,3);assert.ok(b.hp<80);
  assert.ok(p.pack.rally && p.pack.focus);
  const t=reload(s);t.floor.enemies=[];run(t,{},361);
  assert.equal(t.hero.pack.rally,0);assert.equal(t.hero.pack.focus,0);
});
test('關門、路障及不同區域阻擋召喚物，開門後主動接近目標',()=>{
  const s=create(),p=s.hero;p.x=183;
  const m=monster(282);s.floor.enemies=[m];summonAction(s.hero,'allOn');run(s,{},80);
  assert.equal(m.hp,3);assert.ok(p.pack.units.every(u=>p.x+u.dx<211));
  run(s,{door:true},85);assert.ok(m.hp<=0);
  const t=create(100);t.hero.x=640;t.floor.enemies=[monster(745)];
  summonAction(t.hero,'allOn');run(t,{},25);assert.equal(t.floor.enemies[0].hp,3);
  t.hero.x=900;t.floor.enemies=[monster(926)];run(t,{door:true},20);
  assert.equal(t.floor.room,0);assert.equal(t.floor.enemies[0].hp,3);
});
test('夥伴共同分攤傷害，死亡不自然復甦，全部召喚不自動扣除復甦費用',()=>{
  const s=create(),p=s.hero;summonAction(p,'allOn');
  assert.equal(shareDamage(p,12,()=>{}),8);
  assert.ok(p.pack.units.every(u=>u.hp<maxSpirit(p,u)));
  shareDamage(p,600,()=>{});assert.ok(!p.pack.active);
  const t=reload(s);run(t,{},900);
  const q=t.hero,cost=entryCost(q,q.pack.units[0]);
  assert.equal(cost,25);summonAction(q,'allOn');assert.ok(!q.pack.active);
  q.pack.mp=cost-1;summonAction(q,'revive',0);assert.ok(!q.pack.active);
  q.pack.mp=cost;summonAction(q,'revive',0);assert.equal(q.pack.mp,0);
  assert.equal(q.pack.units[0].hp,maxSpirit(q,q.pack.units[0]));assert.equal(q.pack.units[1].hp,0);
  reload(t);
});
test('正常換樓、自動撤離保留同一組夥伴；崩塌永久死亡及重新創角不繼承',()=>{
  const s=create();summonAction(s.hero,'allOn');run(s,{});run(s,{door:true},1820);run(s,{door:true},25);
  s.hero.pack.units[1].hp=7;run(s,{next:true});assert.ok(s.travel);
  const t=reload(s);run(t,{},90);assert.equal(t.floor.n,2);
  assert.equal(t.hero.pack.units[1].hp,7);assert.ok(t.hero.pack.active);
  assert.equal(prepareRecreation(t,rng).hero.pack,undefined);
  for(const home of [true,false]) {
    const a=create();summonAction(a.hero,'allOn');run(a,{});a.floor.started=true;a.floor.elapsed=a.floor.limit-STEP/2;
    if(!home) a.hero.x=450;
    run(a);assert.equal(a.floor.n,2);assert.equal(a.hero.pack.active,home);
    if(!home) {assert.ok(a.dead);successor(a,rng,true);assert.equal(a.hero.pack,undefined);}
    reload(a);
  }
});
test('拒絕跨職、偽造高階、異常成員或冷卻的快照，原檔不覆寫',()=>{
  const other=create(1,1);
  assert.ok(!known(other.hero,'summon'));assert.ok(!equipArt(other.hero,0,'summon'));
  for(const mutate of [p=>p.pack.tier=9,p=>p.pack.units.pop(),p=>p.pack.units[0].skill=-1,
    p=>p.pack.units[1].hp=999,p=>p.career.learned.push('summon'),p=>delete p.pack]) {
    const s=create();mutate(s.hero);
    const raw=JSON.stringify({version:14,state:s});
    const db=storage(()=>({getItem:()=>raw,setItem:assert.fail}),()=>{});
    assert.equal(db.read(),null);assert.equal(db.write(other),false);
  }
});
test('召喚師專屬對話及按鍵提示跟隨配置，其他職業指引不變',()=>{
  const s=create();s.hero.story={route:1};
  assert.match(currentStory(s).lines[0],/黑白雙犬/);
  assert.ok(equipArt(s.hero,4,'summon'));assert.match(artsPage(s.hero),/按 O 開啟/);
  const t=create(1,0);t.hero.story={route:1};assert.doesNotMatch(currentStory(t).lines[0],/黑白雙犬/);
});
test('舊版待就職角色保留通用技能與冷卻，召喚指引會指向第一個可用空格',()=>{
  const s=jobScreen(start(rng)),p=s.hero;
  Object.assign(p.career,{legacyBasics:true,slots:['echo','sprint',null,null,null],timers:{sprint:2}});
  for(const cmd of ['job-5','route-0','start']) assert.ok(newArrival(s,cmd));
  assert.deepEqual(p.career.slots.slice(0,3),['echo','sprint','summon']);
  assert.match(artsPage(p),/按 U 開啟/);
  assert.equal(remaining(p,'sprint'),2);
  assert.ok(cues(s,{third:true}).some(e=>e.kind==='contract'));summonAction(p,'allOn');assert.ok(p.pack.active);reload(s);
});

function cues(s,input) {
  const events=[];
  step(s,input,STEP,(kind,_,x,y,cue)=>events.push({kind,x,y,cue}),rng);
  return events;
}
test('靈彈在出手當幀命中單體，記錄實際落點與方向，畫面資料不寫入存檔',()=>{
  for(const dir of [-1,1]) {
    const s=create(),p=s.hero;
    p.x=400;
    const near=monster(p.x+dir*80),far=monster(p.x+dir*115);
    near.y-=16;
    const x=near.x,y=near.y,hp=near.hp;
    s.floor.enemies=[far,near];
    const events=cues(s,{attack:true});
    const swings=events.filter(e=>e.kind==='swing');
    assert.deepEqual(swings,[{kind:'swing',x:400,y:BASE,cue:{dir,x,y:y-19,impact:true}}]);
    assert.ok(near.hp<hp);assert.equal(far.hp,far.max);
    assert.ok(!('shot' in p));reload(s);
  }
  const other=cues(create(1,0),{attack:true});
  assert.equal(other.find(e=>e.kind==='swing').cue,undefined);
});
test('靈彈打空停在射程末端，門與路障擋住彈道，牆後目標不受傷',()=>{
  const shoot=s=>cues(s,{attack:true}).find(e=>e.kind==='swing').cue;
  const s=create();
  assert.deepEqual(shoot(s),{x:GATE-3,y:BASE-24,dir:1,impact:false});
  const empty=create();empty.hero.x=400;
  assert.deepEqual(shoot(empty),{x:528,y:BASE-24,dir:1,impact:false});
  const t=create(),m=monster(505);t.hero.x=400;t.floor.enemies=[m];
  t.floor.blocks=[{x:470,w:32,h:150,hp:5,max:5}];
  assert.deepEqual(shoot(t),{x:454,y:BASE-24,dir:1,impact:true});
  assert.equal(m.hp,m.max);
});
test('雙犬同時命中各自送出特效，普攻不誤播技能，連續繪製與讀檔不重算傷害',()=>{
  const s=create(),p=s.hero,m={...monster(165),hp:200,max:200};
  s.floor.enemies=[m];
  for(const special of [true,false]) {
    const hp=m.hp;
    if(special) summonAction(p,'allOn');
    const hits=cues(s,{}).filter(e=>e.cue?.unit);
    assert.equal(hits.length,2);
    assert.ok(hp>m.hp);
    const strikes=new WeakMap();
    for(const [i,{x,y,cue}] of hits.entries()) {
      assert.equal(cue.unit,p.pack.units[i]);
      assert.equal(cue.special,special);assert.equal(cue.dir,1);
      strikes.set(cue.unit,{x,y,dir:cue.dir,special});
    }
    const copy=reload(s),labels=[];
    const c=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop(){}}),fillText:str=>labels.push(str)},
      {get:(obj,key)=>obj[key]??((...args)=>assert.ok(args.every(Number.isFinite)))});
    drawSpirits(c,p,1,strikes);
    drawSpirits(c,copy.hero,2);
    assert.deepEqual(s,copy);
    assert.deepEqual(labels,special?['夜襲','霜牙','夜襲','霜牙']:[]);
    for(const u of p.pack.units) {u.attack=0;u.skill=4.1;}
  }
});

test('十一隻夥伴物攻與魔攻的成長、配點和餵食合計後放大十倍，讀檔不重複套用',()=>{
  const s=create(4900),p=s.hero;
  Object.assign(p.attributes.base,{str:25,int:16});
  Object.assign(p.pack.food,{power:3,magic:2});
  const copy=reload(s);
  for(const {id,tier,inherit} of spiritList) {
    const stat=spiritStats(p,p.pack.units[id]);
    const weight=k=>inherit==='全'||inherit[0]===k?1:inherit[1]===k?.75:.4;
    const base=(tier?2+tier:1)+69*.13+(id===8?.9:0);
    assert.ok(Math.abs(stat.physical-(base+.8*weight('力'))*10)<1e-8);
    assert.ok(Math.abs(stat.magic-(base+.64*weight('智')+(id===8?.8:0))*10)<1e-8);
    assert.deepEqual(spiritStats(copy.hero,copy.hero.pack.units[id]),stat);
  }
});
test('黑犬普攻及自動技實際命中使用新攻擊力，傷害不再多乘十倍',()=>{
  const p=create().hero,u=p.pack.units[0],hits=[];
  p.attributes.base.str=25;
  summonAction(p,'on',0);
  const ctx={p,foes:[monster(p.x+20)],left:-100,right:100,random:()=>.99,dt:STEP,emit:()=>{},hit:(_,n)=>hits.push(n)};
  spiritTurn(ctx,u);u.attack=0;spiritTurn(ctx,u);
  assert.deepEqual(hits,[36,18]);
});
test('第二層委託、契約筆記與召喚師回顧共用十倍試玩說明',()=>{
  const s=create(),steps=floorCourses.find(c=>c.n===2).steps;
  assert.match(spiritAttackHint,/物攻與魔攻.*10 倍/);
  for(const line of [errandStories[2].ask,steps.find(t=>t.id==='pact').text,noteAction(s,{id:'keys'}).line])
    assert.ok(line.includes(spiritAttackHint));
});
test('各階試演顯示十倍召喚物攻擊力，僅召喚師可在技能頁查看',()=>{
  assert.doesNotMatch(artsPage(create(1,0).hero),/summonGuide/);
  for(let tier=0;tier<10;tier++) {
    const s=create(1+99*tier+50*tier*(tier-1));
    const page=artsPage(s.hero),stats=demoStats(tier);
    assert.equal(page.match(/<option value=/g).length,10);
    assert.ok(page.includes('value="'+tier+'" selected'));
    const damage=(tier?tier+2:1)*10;
    assert.ok(stats.includes('每隻普攻 '+damage+'　自動技 '+damage*2+'<'));
    for(const spec of summonRoster[tier].members) {
      assert.ok(stats.includes(spec.name+' · '+spec.skill));
      assert.ok(stats.includes('射程 '+spec.reach));
      if(spec.freeze) assert.ok(stats.includes('凍結 '+spec.freeze+' 秒'));
    }
  }
});

test('一至九階左右施法使用真實落點，普攻不誤播自動技，繪製及讀檔不更動計時或傷害',()=>{
  for(let tier=1;tier<=9;tier++) for(const dir of [-1,1]) {
    const s=create(1+99*tier+50*tier*(tier-1)),p=s.hero;
    p.x=400;
    const spec=summonRoster[tier].members[0],u=p.pack.units[tier+1];
    // 同一個靶要先承受整套自動技，接著再驗證普攻及左右落點。
    const m={...monster(p.x+dir*38),hp:3000,max:3000};
    s.floor.enemies=[m];
    for(const special of [true,false]) {
      const hp=m.hp,x=m.x,y=m.y-19;
      if(special) {summonAction(p,'on',u.id);if(tier===7) p.pack.devour=1;}
      else {u.second=u.third=5;u.stack=0;}
      const hits=cues(s,{}).filter(e=>e.cue?.unit);
      assert.ok(hits.length>=1);
      const hit=hits[0];
      assert.equal(hit.cue.unit,u);assert.equal(hit.cue.special,special,'階級 '+tier);
      assert.deepEqual([hit.cue.dir,hit.x,hit.y],[dir,x,y]);
      assert.ok(m.hp<hp);
      if(tier===2 && special) assert.ok(m.ice>0);
      const copy=reload(s),labels=[];
      let depth=0;
      const c=new Proxy({globalAlpha:1,save:()=>depth++,restore:()=>depth--,
        createRadialGradient:()=>({addColorStop(){}}),fillText:str=>labels.push(str)},
        {get:(obj,k)=>obj[k]??((...args)=>assert.ok(args.every(v=>Number.isFinite(v)||typeof v==='boolean')))});
      const strikes=new WeakMap([[u,{x,y,dir,special}]]);
      drawSpirits(c,p,1,strikes);drawSpirits(c,copy.hero,1);
      assert.equal(depth,0);assert.deepEqual(s,copy);
      const label=spiritList[u.id].skills[u.cast-1];assert.deepEqual(labels,special?[label,label]:[]);
      u.attack=0;u.skill=4.1;m.ice=0;
    }
  }
});

test('鳳凰五次涅槃與讀檔都能繪製光暈，第四次白焰保留半透明白色',()=>{
  const s=create(1+99*8+50*8*7),p=s.hero,u=p.pack.units[9];
  summonAction(p,'on',9);
  const colors=[];
  const brush=new Proxy({
    createRadialGradient:()=>({addColorStop(offset,color) {
      if(offset===0) colors.push(color);
    }})
  },{get:(obj,key)=>obj[key]??(()=>{})});
  for(let n=1;n<=5;n++) {
    u.hp=1;
    shareDamage(p,100,()=>{});
    assert.ok(u.egg>0);
    run(s,{},430);
    assert.equal(u.lives,n);
    assert.ok(u.out && u.hp>0);
    const copy=reload(s);
    for(const hero of [p,copy.hero]) {
      colors.length=0;
      drawSpirits(brush,hero,n);
      assert.match(colors[0],/^#[0-9a-f]{6}80$/i,'第 '+n+' 次涅槃光暈');
      if(n===4) assert.equal(colors[0],'#ffffff80');
    }
    assert.deepEqual(s,copy);
  }
});
