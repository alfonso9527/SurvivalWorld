import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, STEP } from '../src/data.js';
import { havenTrial } from '../src/haven-trial.js';
import { promotionTrial, raidTrial } from '../src/promotion-trial.js';
import { beginRaid, advanceRaid, recordRaidVictory, settleRaid, raidTier, raidXP, raidContact, raidTarget, raidHit } from '../src/raid.js';
import { raidRooms } from '../src/raid-rooms.js';
import { raidLife, clockCenter } from '../src/raid-data.js';
import { raidPools, raidItems, raidStats, raidSets, rollRaidItem } from '../src/raid-gear.js';
import { receiveRaidItem, gearItems, validGear, toggleGear, equippedItem } from '../src/equipment.js';
import { receiveGear } from '../src/gear-loot.js';
import { raidPanel } from '../src/raid-ui.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { monsterGuard, step, successor } from '../src/game.js';
import { ordinaryBossXP, xpGain, saveGear } from '../src/workshop.js';
import { guildDesk } from '../src/guild-data.js';
import { legacyTrial } from './role-fixture.js';
import { recharge } from '../src/careers.js';
import { summonTierEnd } from '../src/summon-data.js';
import { spiritStats } from '../src/contract.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';

function normalRaid(job=0,tier=0) {
  const s=legacyTrial(havenTrial(true),job),p=s.hero;
  Object.assign(p,{guild:{level:3},x:guildDesk,rank:summonTierEnd(tier-1)+1});
  return s;
}
function deliverLastHit(s) {
  const match=beginRaid(s),{floor,hero}=match.battle;
  floor.enemies[0].hp=.01;hero.x=clockCenter-24;
  assert.equal(advanceRaid(match,{attack:true},()=>{},()=>.5),'won');
  return match;
}
test('三樓星門接受四職及舊職業，場上只有終鐘守衛，沒有搬運物、商街對象或換樓',()=>{
  assert.equal(beginRaid(promotionTrial(0)),null);
  assert.equal(beginRaid(havenTrial(true)),null);
  for(let i=0;i<9;i++) {
    const s=i<5?normalRaid(i):raidTrial(0,'',[false,true,'archer','assassin'][i-5]);
    assert.equal(s.hero.career.job,i);
    let call=false;
    step(s,{door:true},STEP,kind=>{if(kind==='raid') call=true;});
    assert.ok(call);
    const orig=structuredClone(s),match=beginRaid(s),{floor,hero}=match.battle;
    assert.equal(floor.enemies.length,1);
    assert.deepEqual([floor.sites,floor.loot,floor.blocks],[[],[],[]]);
    assert.equal(hero.hp,hero.max);
    hero.x=clockCenter-24;
    advanceRaid(match,{skill:!hero.assassin,next:true,door:true,attack:true},()=>{},()=>.2);
    assert.ok(floor.enemies[0].hp<raidLife(0));
    assert.deepEqual(s,orig);
    assert.equal(storage(()=>trialStore(),()=>{}).write(match.battle),false);
  }
});
test('十階各 1 級未穿裝備，即使每下都是最強招也能正面承受十次，沒有靠無敵幀',()=>{
  for(let tier=0;tier<10;tier++) {
    const s=normalRaid(0,tier);
    assert.equal(raidTier(s.hero),tier);
    const {hero:p,floor}=beginRaid(s).battle;
    assert.equal(monsterGuard(p),0);
    const strongest=Math.max(...Object.values(raidRooms[tier].moves).map(move=>move.hit));
    for(let i=0;i<10;i++) {
      const before=p.hp;
      p.hurt=0;
      raidHit(p,floor.enemies[0],strongest,false,()=>{});
      assert.ok(p.hp>0 && p.hp<before);
    }
  }
});
test('震鐘要跳、墜錘和回音各自定位、擺刃換邊、十二點只留光柱安全',()=>{
  const p={x:600,y:BASE};
  const hits=(key,x,y=BASE)=>raidContact({x,y},raidTarget(key,p.x));
  assert.ok(hits('wave',810));assert.ok(!hits('wave',600,BASE-45));
  for(const key of ['hammer','echo','sweep']) {
    assert.ok(hits(key,600));assert.ok(!hits(key,775));
  }
  const green=raidTarget('refuge',600);
  assert.ok(hits('refuge',600));assert.ok(!hits('refuge',green.right));
  assert.ok(hits('refuge',green.right+1));
  assert.notDeepEqual(raidTarget('echo',550),raidTarget('echo',820));
});
test('落招前不切換紅框，低血第三階段會回音，閃過三招有破甲時間',()=>{
  const match=beginRaid(normalRaid()),{duel:d,floor,hero}=match.battle;
  const run=()=>advanceRaid(match,{});
  while(!d.wind) run();
  const old=d.mark;
  floor.enemies[0].hp*=.32;
  run();assert.equal(d.mark,old);
  for(const key of ['wave','hammer','echo']) {
    while(!d.wind) run();
    assert.equal(d.mark.key,key);
    if(key==='wave') {
      while(d.wind>.25) run();
      advanceRaid(match,{jump:true});
    } else hero.x=d.mark.left<clockCenter?858:560;
    while(d.wind) run();
  }
  assert.equal(d.phase,3);assert.equal(d.dodges,3);assert.ok(d.open>6);
  assert.equal(d.hits,0);
});
test('擺刃命中把站樁角色推離攻擊範圍，回到中央可再次命中，防護期間擋下擊退',()=>{
  for(const ward of [0,6]) {
    const a=beginRaid(normalRaid()),{duel:d,hero:p,floor}=a.battle;
    p.career.ward=ward;
    d.pattern=3;d.rest=0;
    for(let n=0;n<210;n++) advanceRaid(a,{});
    assert.equal(d.hits,1);
    if(ward) assert.equal(p.x,clockCenter-105);
    else {
      assert.ok(clockCenter-p.x>240 && p.x>=d.bounds[0]+22);
      const previous=floor.enemies[0].hp;
      for(let n=0;n<80;n++) advanceRaid(a,{axis:1});
      advanceRaid(a,{attack:true});
      assert.ok(floor.enemies[0].hp<previous);
    }
  }
});
test('落敗、放棄及讀取保留公會原檔，不會把試煉傷勢與消耗帶出來',()=>{
  const s=normalRaid(),before=structuredClone(s),match=beginRaid(s);
  const store=trialStore(),db=storage(()=>store,assert.fail);
  assert.ok(db.write(s));
  assert.equal(settleRaid(s,match,assert.fail),null);
  for(let n=0;n<60*200 && !match.battle.duel.result;n++) advanceRaid(match,{});
  assert.equal(match.battle.duel.result,'lost');
  assert.equal(settleRaid(s,match,assert.fail),null);
  assert.deepEqual(s,before);
  assert.deepEqual(storage(()=>store,assert.fail).read(),before);
});
test('勝利至少普通首領十倍經驗，滿級召喚師不跳階。寫入失敗不發裝，重試不重抽，重複結算拒絕',()=>{
  const s=raidTrial(2),match=deliverLastHit(s),before=structuredClone(s);
  assert.equal(settleRaid(s,match,assert.fail),null);
  assert.equal(recordRaidVictory(s,match,()=>false,()=>.55),false);
  assert.deepEqual(s,before);
  const store=trialStore(),db=storage(()=>store,assert.fail);
  assert.ok(recordRaidVictory(s,match,db.write,assert.fail));
  assert.equal(recordRaidVictory(s,match,assert.fail),false);
  assert.equal(s.hero.raidGear,undefined);
  assert.equal(s.hero.raidDrop.id,match.item.id);
  assert.equal(settleRaid(s,match,assert.fail),null);
  const {floor,hero,duel}=match.battle;
  hero.x=floor.loot[0].x;
  assert.equal(advanceRaid(match,{pickup:true}), '');
  for(let i=0;i<40;i++) advanceRaid(match,{attack:true});
  assert.equal(duel.ticks,1);
  assert.equal(floor.loot.length,1);
  assert.equal(advanceRaid(match,{pickup:true}),'picked');
  const pending=structuredClone(s);
  assert.equal(settleRaid(s,match,()=>false),null);
  assert.deepEqual(s,pending);
  assert.equal(floor.loot.length,1);
  const loot=settleRaid(s,match,db.write);
  assert.equal(s.hero.raidDrop,undefined);
  assert.equal(floor.loot.length,0);
  assert.equal(loot.item.tier,2);assert.equal(loot.item,match.item);
  assert.equal(s.hero.rank,before.hero.rank);
  assert.equal(s.hero.xp-before.hero.xp,loot.xp);
  assert.equal(s.hero.kills,before.hero.kills+1);
  assert.equal(settleRaid(s,match,assert.fail),null);
  assert.deepEqual(storage(()=>store,assert.fail).read(),s);
  for(let n=0;n<10;n++) {
    const p=raidTrial(n).hero;
    assert.ok(raidXP(p,n)>=10*xpGain(p,ordinaryBossXP));
    assert.equal(raidXP(p,n),raidXP(p,0)*(n+1)**2);
  }
  const other=normalRaid();
  const win=deliverLastHit(other);
  other.hero=structuredClone(other.hero);
  assert.equal(recordRaidVictory(other,win,assert.fail),false);
  assert.equal(settleRaid(other,win,assert.fail),null);
});
test('舊裝備保留 0 階，四套每階六欄，優先補缺，重複才回收一次',()=>{
  assert.ok(Object.values(gearItems).every(g=>g.tier===0));
  assert.equal(Object.keys(raidItems).length,240);
  for(let tier=0;tier<10;tier++) {
    const p=normalRaid(1,tier).hero;
    for(let i=0;i<24;i++) {
      const item=rollRaidItem(p,tier,()=>.5);
      assert.equal(item.tier,tier);
      receiveRaidItem(p,item);
      assert.equal(p.raidGear.owned.length,i+1);
    }
    assert.ok(validGear(p));
    const before=p.gear;
    receiveRaidItem(p,rollRaidItem(p,tier,()=>.3));
    assert.equal(p.gear,before+1);
  }
});
test('冷卻、攻擊、攻速及血牛套實際改變人物與召喚輸出，卸裝不會回復傷勢',()=>{
  const old=raidTrial(3).hero;
  const example=set=>raidTrial(3,set).hero;
  const speed=example('gale'),cool=example('clock'),heart=example('heart'),fang=example('fang');
  assert.ok(heart.max>fang.max && fang.max>old.max);
  assert.ok(recharge(cool,'focusPack')<recharge(old,'focusPack'));
  const stats=p=>spiritStats(p,p.pack.units[0]);
  assert.ok(stats(cool).recovery>stats(old).recovery && stats(speed).rate>stats(old).rate);
  const data=set=>{
    const a=beginRaid(raidTrial(3,set)),p=a.battle.hero,d=a.battle.duel;
    advanceRaid(a,{attack:true},()=>{},()=>.4);
    return [p.swing,d.sources.hero+d.sources.spirit];
  };
  assert.ok(data('gale')[0]<data('fang')[0]);
  assert.ok(data('fang')[1]>data('heart')[1]);
  const body=heart.raidGear.wear.body;
  heart.hp=11;toggleGear(heart,body);toggleGear(heart,body);
  assert.equal(heart.hp,11);
});
test('跨階混搭按 2、4、6 件取最高檔，舊裝與新套裝同欄互斥，禁止未取得的穿戴或製作',()=>{
  const s=normalRaid(2,9),p=s.hero;
  for(let n=0;n<6;n++) {
    receiveRaidItem(p,raidPools[n][n]);
    assert.equal(raidStats(p).cool,raidSets.clock.steps[Math.floor((n+1)/2)-1]||0);
  }
  const first=equippedItem(p,'weapon');
  receiveGear(p,'blade');assert.equal(equippedItem(p,'weapon'),first);
  assert.equal(saveGear(s,first,true,assert.fail),false);
  assert.equal(saveGear(s,'r9fangweapon',false,assert.fail),false);
  assert.equal(saveGear(s,'blade',false,()=>false),false);
  assert.equal(equippedItem(p,'weapon'),first);
  const db=trialStore();
  assert.ok(saveGear(s,'blade',false,storage(()=>db,assert.fail).write));
  assert.equal(equippedItem(s.hero,'weapon'),'blade');
  assert.equal(raidStats(s.hero).cool,17);
  assert.deepEqual(storage(()=>db,assert.fail).read(),s);
  assert.ok(toggleGear(s.hero,first));assert.equal(s.hero.wear.blade,false);
  assert.equal(raidStats(s.hero).cool,28);
  for(const edit of [g=>g.owned.push('r10clockbody'),g=>g.owned.push(first),g=>g.wear.body=first]) {
    const bad=structuredClone(s.hero);
    edit(bad.raidGear);
    assert.equal(validGear(bad),false);
  }
  s.dead='測試繼承';successor(s,()=>.5);
  assert.equal(s.hero.raidGear,undefined);
});
test('第九層裝備筆記與第十層公會指引預告正式星門，試演可選十階及四套',()=>{
  const s=raidTrial(9,'clock');
  const gear=floorCourses[8].steps.find(v=>v.id==='gear'),guild=floorCourses[9].steps.find(v=>v.id==='guild');
  assert.equal(noteAction(s,gear).page,'gear');
  for(const step of [gear,guild]) assert.match(step.text,/Z.*撿取/);
  assert.match(gear.demo[0],/raid/);assert.match(guild.text,/終鐘守衛/);
  const panel=raidPanel(s,'raid',null,true,'clock')[1];
  assert.match(panel,/9 階/);
  assert.match(panel,/獨立試演/);
  for(const text of [guild.text,panel]) assert.match(text,/連擊不衰減/);
  for(const set of Object.values(raidSets)) assert.ok(gear.text.includes(set.name) && panel.includes(set.name));
  assert.ok(!raidPanel(s,'raid',null,false)[1].includes('raidTier'));
});

test('未撿就離場或重讀，星門可回到同一件裝備。走近再撿，不重生、不重抽、不重發經驗',()=>{
  const store=trialStore(),db=storage(()=>store,assert.fail);
  const s=normalRaid(0),m=deliverLastHit(s);
  assert.ok(recordRaidVictory(s,m,db.write,()=>.45));
  const {xp,kills,rank,raidDrop}=s.hero;
  const reloaded=storage(()=>store,assert.fail),next=reloaded.read();
  assert.equal(next.hero.raidGear,undefined);
  const panel=raidPanel(next,'raid',null,false)[1];
  assert.ok(panel.includes(raidItems[raidDrop.id].name));
  assert.match(panel,/回鐘塔撿取/);
  const a=beginRaid(next),{floor,hero,duel}=a.battle;
  assert.equal(duel.result,'loot');
  assert.equal(floor.enemies[0].hp,0);
  assert.equal(floor.loot.length,1);
  assert.equal(floor.loot[0].type,raidDrop.id);
  assert.equal(recordRaidVictory(next,a,assert.fail),false);
  for(let i=0;i<180;i++) assert.equal(advanceRaid(a,{pickup:true,attack:true,skill:true}),'');
  assert.equal(duel.ticks,raidDrop.ticks);
  assert.equal(hero.hp,hero.max);
  assert.equal(settleRaid(next,a,assert.fail),null);
  for(let i=0;i<100 && Math.abs(hero.x-raidDrop.x)>8;i++) advanceRaid(a,{axis:Math.sign(raidDrop.x-hero.x)});
  assert.equal(duel.result,'loot');
  assert.equal(advanceRaid(a,{pickup:true}),'picked');
  assert.equal(settleRaid(next,a,reloaded.write).item.id,raidDrop.id);
  assert.equal(settleRaid(next,a,assert.fail),null);
  assert.deepEqual([next.hero.xp,next.hero.kills,next.hero.rank],[xp,kills,rank]);
  assert.deepEqual(next.hero.raidGear.owned,[raidDrop.id]);
  assert.deepEqual(storage(()=>store,assert.fail).read(),next);
  assert.equal(beginRaid(next).battle.duel.result,'');
});

test('拾取核對戰場物件及原角色，重複套裝只在拾取時回收一次，永久死亡不繼承',()=>{
  const s=raidTrial(0);
  for(const item of raidPools[0]) receiveRaidItem(s.hero,item);
  const parts=s.hero.gear,m=deliverLastHit(s);
  assert.ok(recordRaidVictory(s,m,()=>true,()=>.5));
  assert.equal(s.hero.gear,parts);
  const {hero,floor}=m.battle;
  hero.x=floor.loot[0].x;
  for(let i=0;i<40;i++) advanceRaid(m,{});
  assert.equal(advanceRaid(m,{pickup:true}),'picked');
  floor.loot[0].type=raidPools[1][0].id;
  assert.equal(settleRaid(s,m,assert.fail),null);
  floor.loot[0].type=s.hero.raidDrop.id;
  const before=structuredClone(s);
  assert.ok(settleRaid(s,m,()=>true));
  assert.equal(s.hero.gear,parts+1);
  assert.equal(settleRaid(s,m,assert.fail),null);
  for(const edit of [{id:'blade'},{id:'r10clockbody'},{x:9000},{hits:-1},{ticks:null},{xp:0}]) {
    const bad=structuredClone(before);
    Object.assign(bad.hero.raidDrop,edit);
    assert.equal(storage(()=>trialStore(),()=>{}).write(bad),false);
  }
  before.dead='測試繼承';successor(before,()=>.5);
  assert.equal(before.hero.raidDrop,undefined);
});
