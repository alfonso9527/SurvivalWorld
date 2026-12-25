import test from 'node:test';
import assert from 'node:assert/strict';
import { bazaarTrial } from '../src/haven-trial.js';
import { havenQuote, havenAction } from '../src/haven.js';
import { guildDesk } from '../src/guild-data.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { raidTrial } from '../src/promotion-trial.js';
import { beginRaid, advanceRaid, recordRaidVictory, settleRaid, raidXP } from '../src/raid.js';
import { raidLife, clockCenter } from '../src/raid-data.js';
import { raidRooms } from '../src/raid-rooms.js';
import { raidItems } from '../src/raid-gear.js';
import { raidPanel } from '../src/raid-ui.js';
import { raidCardKit, changeRaidKey } from '../src/raid-card.js';
import { intentLimit } from '../src/assassin-data.js';
import { bowCapacity } from '../src/bow-data.js';
import { martialMana } from '../src/combat-attributes.js';
import { maxMana, activeUnits } from '../src/contract.js';
import { known } from '../src/careers.js';
import { heroAttackPower } from '../src/attack-power.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';

const jobs=['summoner','blade','archer','assassin'];
const atGate=s=>Object.assign(s.hero,{guild:{level:3},x:guildDesk});
const saveTo=store=>storage(()=>store,assert.fail);
function win(m) {
  m.battle.floor.enemies[0].hp=.001;
  m.battle.hero.x=clockCenter-24;
  for(let i=0;i<100 && !m.battle.duel.result;i++) advanceRaid(m,{attack:true,attackStart:!i},()=>{},()=>.5);
  assert.equal(m.battle.duel.result,'won');
}

test('各安全層市場可買，每張 100 電梯幣。缺錢、異地、上限與寫入失敗不動帳',()=>{
  const s=bazaarTrial('blade'),buy=write=>havenAction(s,'raidCard',write);
  assert.equal(havenQuote(s,'raidCard').price,100);
  const before=structuredClone(s);
  assert.equal(buy(()=>false),'');assert.deepEqual(s,before);
  s.floor.n=21;assert.equal(havenQuote(s,'raidCard').price,100);
  s.floor.n=12;assert.equal(buy(assert.fail),'');s.floor.n=11;
  s.hero.x=140;assert.equal(buy(assert.fail),'');s.hero.x=before.hero.x;
  s.hero.raidCards=Number.MAX_SAFE_INTEGER;assert.equal(buy(assert.fail),'');delete s.hero.raidCards;
  s.home.elevatorCoins=99;assert.equal(buy(assert.fail),'');s.home.elevatorCoins=200;
  const store=trialStore(),db=saveTo(store);
  assert.ok(buy(db.write));assert.equal(s.hero.raidCards,1);assert.equal(s.home.elevatorCoins,100);
  assert.ok(buy(db.write));assert.equal(s.hero.raidCards,2);assert.equal(s.home.elevatorCoins,0);
  assert.equal(buy(assert.fail),'');assert.deepEqual(saveTo(store).read(),s);
});
test('舊檔缺卡欄位可原樣讀寫，拒絕負數、小數、無效卡量及體驗分身殘留',()=>{
  const s=raidTrial(0),f=trialStore();
  assert.ok(saveTo(f).write(s));assert.deepEqual(saveTo(f).read(),s);
  for(const n of [-1,.5,NaN,null,'1',2**54]) {
    const bad=structuredClone(s);bad.hero.raidCards=n;
    assert.equal(storage(()=>trialStore(),()=>{}).write(bad),false);
  }
  s.hero.raidForm={life:200,mana:100};
  assert.equal(storage(()=>trialStore(),()=>{}).write(s),false);
});
test('星門驗證卡量、關卡與按鍵，失敗不扣卡，另一分頁不能重花同一張卡',()=>{
  const s=bazaarTrial('assassin'),opts={tier:9,useCard:true};
  s.hero.raidCards=1;
  assert.equal(beginRaid(s,opts,assert.fail),null);
  atGate(s);s.hero.guild.level=2;assert.equal(beginRaid(s,opts,assert.fail),null);
  s.hero.guild.level=3;
  for(const tier of [-1,10,1.1,'0',null,NaN]) assert.equal(beginRaid(s,{...opts,tier},assert.fail),null);
  for(const keys of [[],['sunShot',null,null,null,null,null],Array(6).fill('deathList')])
    assert.equal(beginRaid(s,{...opts,keys},assert.fail),null);
  assert.equal(beginRaid(s,opts,()=>false),null);assert.equal(s.hero.raidCards,1);
  const f=trialStore(),db=saveTo(f);assert.ok(db.write(s));
  const other=storage(()=>f,()=>{}),copy=other.read();
  const m=beginRaid(s,opts,db.write);
  assert.ok(m);assert.equal(s.hero.raidCards,0);
  assert.equal(beginRaid(copy,opts,other.write),null);
  assert.equal(beginRaid(s,opts,assert.fail),null);
  assert.deepEqual(saveTo(f).read(),s);
});
for(const [index,job] of jobs.entries()) test(job+' 用本人等級、屬性和裝備借用九階技能，十關皆給完整經驗，不帶回裝備、擊殺或消耗',()=>{
  const s=raidTrial(0,'fang',[false,true,'archer','assassin'][index],true);
  const store=trialStore(),db=saveTo(store);
  s.hero.raidCards=10;
  const before=structuredClone(s);
  for(let tier=0;tier<=9;tier++) {
    const p=s.hero,xp=raidXP(p,tier);
    const m=beginRaid(s,{tier,useCard:true},db.write),{hero:q,duel:d,floor}=m.battle;
    assert.equal(d.tier,tier);assert.equal(floor.enemies[0].kind,raidRooms[tier].id);
    assert.equal(q.rank,p.rank);assert.equal(q.max,p.max);assert.equal(heroAttackPower(q),heroAttackPower(p));
    for(const k of ['attributes','traits','talent','raidGear','wear']) assert.deepEqual(q[k],p[k]);
    assert.equal((q.assassin||q.bow||q.swordplay||q.pack).mp,p.pack?maxMana(p):martialMana(p));
    for(const k of raidCardKit(p).keys) if(k) assert.ok(known(q,k));
    assert.equal(q.career.slots[4],['possession','bladeEnd','sunShot','deathList'][index]);
    if(p.pack) {assert.equal(activeUnits(q).length,11);assert.equal(maxMana(q),maxMana(p));}
    if(p.assassin) assert.equal(intentLimit(q),10000);
    if(p.bow) assert.equal(bowCapacity(q),10000);
    assert.equal(storage(()=>trialStore(),()=>{}).write(m.battle),false);
    win(m);
    assert.ok(recordRaidVictory(s,m,db.write,assert.fail));
    assert.equal(d.xp,xp);assert.equal(d.result,'settled');
    assert.equal(recordRaidVictory(s,m,assert.fail,assert.fail),false);
    assert.equal(settleRaid(s,m,assert.fail),null);
    assert.deepEqual(floor.loot,[]);
    assert.equal(p.raidCards,9-tier);
    before.hero.raidCards--;before.hero.xp+=xp;
    assert.deepEqual(s,before);assert.deepEqual(saveTo(store).read(),s);
  }
});
test('體驗通關依正式角色升級，超過當階上限保留經驗，讀檔後不可再領',()=>{
  for(const job of jobs) for(const tier of [1,9]) {
    const s=bazaarTrial(job),p=atGate(s),store=trialStore(),db=saveTo(store);
    p.raidCards=1;
    const match=beginRaid(s,{tier,useCard:true},db.write);
    win(match);
    assert.ok(recordRaidVictory(s,match,db.write,assert.fail));
    assert.equal(s.hero.rank,tier===1?28:99);
    assert.equal(s.hero.xp,tier===1?21:12000-98*(4+101)/2);
    assert.equal(s.hero.kills,p.kills);
    assert.equal(s.hero.raidDrop,undefined);assert.equal(s.hero.raidCards,0);
    assert.deepEqual(s.hero.career,p.career);
    const loaded=saveTo(store).read();assert.deepEqual(loaded,s);
    assert.equal(recordRaidVictory(loaded,match,assert.fail),false);
  }
});
test('體驗中途退出、切換模式或寫入失敗不發經驗，成功後不得重複結算',()=>{
  const s=bazaarTrial('blade'),p=atGate(s),store=trialStore(),db=saveTo(store);
  p.raidCards=1;
  const m=beginRaid(s,{tier:1,useCard:true},db.write),before=structuredClone(s);
  assert.equal(recordRaidVictory(s,m,assert.fail),false);
  win(m);
  const d=m.battle.duel;
  d.useCard=false;assert.equal(recordRaidVictory(s,m,assert.fail,assert.fail),false);
  d.useCard=true;d.tier=9;assert.equal(recordRaidVictory(s,m,assert.fail),false);
  d.tier=1;assert.equal(recordRaidVictory(s,m,()=>false),false);
  assert.equal(d.xp,undefined);assert.deepEqual(s,before);assert.deepEqual(saveTo(store).read(),before);
  assert.ok(recordRaidVictory(s,m,db.write,assert.fail));
  assert.equal(recordRaidVictory(s,m,assert.fail),false);
  assert.equal(d.xp,480);assert.equal(s.hero.raidCards,0);
});
test('四職從 0 階 1 級入場可用實際戰鬥輸入施放九階大招，原角色不增加冷卻',()=>{
  for(const job of jobs) {
    const s=bazaarTrial(job),p=atGate(s);p.raidCards=1;
    const match=beginRaid(s,{tier:9,useCard:true},()=>true),q=match.battle.hero;
    const frame=input=>advanceRaid(match,input,()=>{},()=>.5);
    assert.equal(q.rank,1);
    if(!q.pack) {
      for(let i=0;i<55;i++) frame({attack:true,attackStart:i===0});
      frame({});
    }
    frame({fifth:true});
    const key=q.career.slots[4];
    assert.equal(q.career.timers[key],30);
    assert.equal(p.career.timers[key],undefined);
    if(q.pack) assert.equal(q.pack.possession.ids.length,11);
  }
});
test('體驗按鍵可互換與恢復 J 普攻，落敗只消耗入場卡，正式挑戰不套用借來的技能',()=>{
  const s=bazaarTrial('blade'),p=atGate(s),original=structuredClone(p.career);
  p.raidCards=2;
  const keys=changeRaidKey(p,changeRaidKey(p,undefined,0,'bladeEnd'),5,null);
  assert.equal(keys[4],'secondScroll');assert.equal(changeRaidKey(p,keys,4,'deathList'),null);
  const m=beginRaid(s,{tier:6,useCard:true,keys},()=>true);
  assert.equal(m.battle.hero.career.slots[0],'bladeEnd');assert.equal(m.battle.hero.career.primary,undefined);
  m.battle.hero.hp=0;assert.equal(advanceRaid(m,{}),'lost');
  assert.equal(recordRaidVictory(s,m,assert.fail),false);
  assert.equal(p.raidCards,1);assert.deepEqual(p.career,original);
  const normal=beginRaid(s,{tier:6,keys},assert.fail);
  assert.deepEqual(normal.battle.hero.career.slots,p.career.slots);
  assert.equal(normal.battle.hero.raidForm,undefined);assert.equal(p.raidCards,1);
});
test('正式跨階擊倒按所選房間結算，待撿裝備優先，重讀、重進不多發獎勵',()=>{
  for(const [source,tier] of [[0,9],[9,0],[2,4]]) {
    const s=raidTrial(source,'',true),store=trialStore(),db=saveTo(store);
    const p=s.hero,xp=raidXP(p,tier);
    p.raidCards=1;
    const m=beginRaid(s,{tier},assert.fail);
    assert.equal(m.battle.floor.enemies[0].max,raidLife(tier));
    win(m);
    m.battle.duel.tier=(tier+1)%10;assert.equal(recordRaidVictory(s,m,assert.fail),false);
    m.battle.duel.tier=tier;
    assert.ok(recordRaidVictory(s,m,db.write));assert.equal(s.hero.xp,p.xp+xp);
    assert.equal(s.hero.kills,p.kills+1);assert.equal(s.hero.rank,p.rank);
    assert.equal(raidItems[s.hero.raidDrop.id].tier,tier);
    assert.equal(recordRaidVictory(s,m,assert.fail),false);
    const next=saveTo(store),r=next.read();
    assert.equal(beginRaid(r,{tier:source,useCard:true},assert.fail),null);
    const back=beginRaid(r,{tier:source});
    assert.equal(back.battle.duel.tier,tier);
    back.battle.hero.x=r.hero.raidDrop.x;
    assert.equal(advanceRaid(back,{pickup:true}),'picked');
    assert.equal(settleRaid(r,back,next.write).item.tier,tier);
    assert.equal(r.hero.raidCards,1);assert.equal(r.hero.xp,s.hero.xp);
    assert.equal(settleRaid(r,back,assert.fail),null);assert.deepEqual(saveTo(store).read(),r);
  }
});
test('公會預覽、暫停、結算和十樓筆記都標明選關與體驗限制',()=>{
  const s=bazaarTrial('archer');atGate(s);
  const options={tier:9,useCard:true};
  const panel=(page='raid',result='won')=>raidPanel(s,page,{...options,ticks:60,hits:0,dodges:1,result,xp:12000},false,'',options);
  assert.match(panel()[1],/梨安.*100/);assert.doesNotMatch(panel()[1],/data-act="raid-card"/);
  s.hero.raidCards=1;
  const html=panel()[1];
  assert.equal((html.match(/<option value="[0-9]"/g)||[]).length,10);
  assert.match(html,/九階體驗/);assert.match(html,/射日/);assert.match(html,/經驗 \+12000/);
  assert.match(panel('duelPause')[0],/零號司梯者/);
  assert.match(panel('raidResult')[0],/體驗.*成功/);assert.equal(s.hero.raidCards,1);
  assert.match(panel('raidResult')[1],/經驗 \+12000.*不掉裝備/);
  assert.match(panel('raidResult','failed')[0],/未儲存/);
  for(const result of ['lost','failed']) assert.doesNotMatch(panel('raidResult',result)[1],/經驗 \+/);
  const steps=floorCourses[9].steps;
  assert.match(steps.find(v=>v.id==='street').text,/11 層.*九階體驗卡.*100/);
  assert.match(steps.find(v=>v.id==='guild').text,/0～9 階.*正式挑戰.*體驗通關經驗.*相同/);
  assert.match(errandStories[10].end,/九階體驗卡.*經驗/);
  s.floor.n=10;assert.match(noteAction(s,steps[0]).line,/體驗卡.*通關經驗相同/);
});
