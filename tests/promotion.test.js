import { legacyTrial } from './role-fixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP } from '../src/data.js';
import { step } from '../src/game.js';
import { summonLevel, summonTierEnd, SUMMONER } from '../src/summon-data.js';
import { activeUnits, maxMana, spLeft } from '../src/contract.js';
import { contractTree, spiritList } from '../src/contract-data.js';
import { trialStore } from '../src/contract-trial.js';
import { promotionTrial } from '../src/promotion-trial.js';
import { beginPromotion, advancePromotion, settlePromotion, promotionReason } from '../src/promotion.js';
import { trialClock, promotionPanel } from '../src/promotion-ui.js';
import { havenTrial } from '../src/haven-trial.js';
import { guildDesk } from '../src/guild-data.js';
import { promptFor } from '../src/hud.js';
import { storage } from '../src/save.js';
import { award, needed, xpGain } from '../src/workshop.js';
import { pointsLeft } from '../src/attributes.js';

function reload(s) {
  const file=trialStore(),db=()=>storage(()=>file,assert.fail);
  assert.ok(db().write(s));
  const result=db().read();
  assert.deepEqual(result,s);
  return result;
}
const rng=()=>.65;
function lastHit(match) {
  const r=match.opponent.hero,p=match.battle.hero;
  r.hp=1;r.x=p.x+72;r.pack.buff.rabbit=20;r.pack.buff.refuge=20;
  r.remainder=15;
  assert.equal(advancePromotion(match,{attack:true},()=>{},rng),'won');
}
test('召喚師須在公會二樓滿級才能試煉，舊職業仍可讀公告與升級',()=>{
  const s=promotionTrial(0);
  assert.equal(promptFor(s)[2],'召喚師轉階試煉');
  const events=[];step(s,{door:true},STEP,k=>events.push(k));assert.deepEqual(events,['promotion']);
  for(const edit of [p=>p.rank--,p=>p.x+=100,p=>p.guild.level=1,p=>p.guild.level=3,
    p=>p.guild.to=3,p=>p.carry={},p=>p.grounded=false,p=>delete p.guild]) {
    const other=structuredClone(s);edit(other.hero);
    assert.equal(beginPromotion(other),null);
  }
  const other=legacyTrial(havenTrial(true));other.hero.x=guildDesk;other.hero.guild={level:2};
  assert.match(promptFor(other)[2],/公告/);assert.equal(beginPromotion(other),null);
  other.hero.rank=99;award(other.hero,needed(other.hero));assert.equal(other.hero.rank,100);
});
test('九場皆為高一階 1 級的固定召喚師，無天賦裝備、技能滿級、開場全召喚，逐階解鎖新契約與劇情',()=>{
  for(let tier=0;tier<9;tier++) {
    const s=reload(promotionTrial(tier)),p=s.hero,match=beginPromotion(s),r=match.opponent.hero;
    const before=structuredClone(s),sp=spLeft(p),points=pointsLeft(p);
    assert.equal(r.career.job,SUMMONER);assert.deepEqual(r.traits,[]);
    assert.equal(Object.values(r.wear).some(Boolean),false);
    assert.deepEqual(summonLevel(r.rank),{tier:tier+1,level:1,max:199+tier*100});
    assert.equal(activeUnits(r).length,tier+3);
    assert.equal(r.pack.mp,maxMana(r));
    for(const d of Object.values(contractTree)) if(d.tier)
      assert.equal(r.pack.sp[d.key]??0,d.tier<=tier+1?d.max:0);
    assert.equal(settlePromotion(s,match,()=>true),false);
    lastHit(match);
    assert.equal(settlePromotion(s,match,()=>false),false);
    assert.deepEqual(s,before);
    assert.ok(settlePromotion(s,match,next=>!!reload(next)));
    assert.equal(settlePromotion(s,match,()=>true),false);
    assert.equal(s.hero.rank,summonTierEnd(tier)+1);assert.equal(spLeft(s.hero),sp+1);
    assert.equal(pointsLeft(s.hero),points+5);assert.equal(s.hero.pack.tier,tier+1);
    assert.deepEqual(s.hero.pack.units.slice(0,-1),p.pack.units);
    assert.equal(s.hero.pack.units.at(-1).out,false);assert.deepEqual(s.hero.career,p.career);
    assert.deepEqual(s.home,before.home);assert.deepEqual(s.floor,before.floor);
    const body=promotionPanel(s,'verdict','settled')[1];
    assert.ok(body.includes(spiritList[tier+2].name));
    assert.match(body,/ascend/);
    for(const d of Object.values(contractTree)) if(d.tier===tier+1) assert.ok(body.includes(d.name));
    if(tier===8) assert.match(promotionReason(s),/最高階/);
  }
});
test('滿級前後經驗進入同一存檔，結算時不重複套用天賦、不跳過第二次試煉',()=>{
  const s=promotionTrial(0),p=s.hero;
  p.rank--;p.attributes.spent.str-=5;
  const n=1000000,total=xpGain(p,n)-needed(p);
  assert.ok(award(p,n));assert.equal(p.rank,99);assert.equal(p.xp,total);
  const saved=reload(s),match=beginPromotion(saved);
  lastHit(match);assert.ok(settlePromotion(saved,match,()=>true));
  assert.equal(saved.hero.rank,298);
  let expected=total;
  for(let rank=100;rank<298;rank++) expected-=needed({rank});
  assert.equal(saved.hero.xp,expected);
  const next=reload(saved);
  assert.ok(beginPromotion(next));
  assert.equal(next.hero.pack.tier,1);
});
test('戰鬥分身入場全滿、冷卻歸零，使用罐頭藥包後落敗不永久死亡，能立即重試',()=>{
  const s=promotionTrial(0),p=s.hero;
  p.hp=19;p.pack.mp=3;p.career.timers.rallyPack=6;p.pack.units[0].attack=.25;
  const before=structuredClone(s),m=beginPromotion(s),b=m.battle,d=b.duel;
  assert.equal(b.hero.hp,p.max);assert.equal(b.hero.pack.mp,maxMana(p));
  assert.deepEqual(b.hero.career.timers,{});assert.equal(b.hero.pack.units[0].attack,0);
  assert.deepEqual(b.hero.wear,p.wear);assert.deepEqual(b.hero.traits,p.traits);
  assert.equal(storage(()=>trialStore(),()=>{}).write(b),false);
  b.hero.hp=15;advancePromotion(m,{eat:true});
  assert.equal(b.hero.food,p.food-1);
  b.hero.food=0;advancePromotion(m,{eat:true});assert.equal(b.hero.kits,p.kits-1);
  b.hero.hp=1;b.hero.remainder=10;
  for(let i=0;i<400&&!d.result;i++) advancePromotion(m,{next:true,door:true,moveItem:true},()=>{},rng);
  assert.equal(d.result,'lost');assert.equal(settlePromotion(s,m,()=>true),false);
  assert.deepEqual(s,before);assert.ok(beginPromotion(reload(s)));
});
test('五分鐘最後一幀才超時，超時、放棄、讀檔與重試不更動原角色',()=>{
  const s=promotionTrial(4),m=beginPromotion(s),d=m.battle.duel;
  const before=structuredClone(s);
  assert.equal(trialClock(d),'5:00');
  d.ticks=300/STEP-2;assert.equal(advancePromotion(m,{}),'');
  assert.equal(trialClock(d),'0:01');assert.equal(advancePromotion(m,{}),'timeout');
  assert.equal(trialClock(d),'0:00');assert.equal(advancePromotion(m,{attack:true}),'timeout');
  assert.deepEqual(s,before);assert.ok(beginPromotion(reload(s)));
});
test('真實對戰共用雙方靈魂彈、召喚物與技能，勝利後物資恢復，冷卻、世界與角色紀錄保持原值',()=>{
  const s=promotionTrial(1),p=s.hero;p.hp=10;p.pack.mp=4;p.career.timers.focusPack=4;
  const before=structuredClone(s),m=beginPromotion(s),d=m.battle.duel;
  let used=false;
  for(let i=0;i<1800&&!d.result;i++) {
    const hero=m.battle.hero,r=m.opponent.hero,dx=r.x-hero.x;
    const eat=!used && hero.hp<hero.max;
    if(eat) used=true;
    advancePromotion(m,{attack:true,axis:Math.abs(dx)>121?Math.sign(dx):0,second:i%120===0,fifth:i%101===0,eat},()=>{},rng);
  }
  assert.ok(used);assert.ok(d.cast);assert.equal(d.result,'won');
  assert.deepEqual(s,before);assert.ok(settlePromotion(s,m,()=>true));
  assert.equal(s.hero.hp,10);assert.equal(s.hero.pack.mp,4);assert.equal(s.hero.food,p.food);assert.equal(s.hero.kills,p.kills);
  assert.equal(s.hero.career.timers.focusPack,4);
  assert.deepEqual(s.floor,before.floor);assert.deepEqual(s.home,before.home);
  reload(s);
});
