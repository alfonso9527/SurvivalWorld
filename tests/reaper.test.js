import test from 'node:test';
import assert from 'node:assert/strict';
import { monster, STEP } from '../src/data.js';
import { start, step, fighterStep, monsterGuard } from '../src/game.js';
import { jobScreen } from './role-fixture.js';
import { currentStory, turnStory } from '../src/story.js';
import { newArrival } from '../src/routes.js';
import { selectableJobs, chooseJob, known, equipArt, remaining } from '../src/careers.js';
import { REAPER, reaperKit, royalHeart, reaperMana, reaperGain, reaperTier, reaperSP, reaperTree, reaperArts,
  soulCapacityAt, legionLimit, learnReaper } from '../src/reaper-data.js';
import { soulSpec, soulWeight, soulBook, validSoulSpec } from '../src/soul-index.js';
import { becomeReaper, graveEligible, graveVictory, keepSoul, leaveSoul, localSouls, commandSouls,
  soulLoad, soulCount, legionOrder, callChance, validLegion, legionTick } from '../src/legion.js';
import { readReaper, legionDefense } from '../src/legion-battle.js';
import { reaperTrial } from '../src/reaper-trial.js';
import { reaperTreePage, graveHall } from '../src/reaper-ui.js';
import { artsPage } from '../src/role-ui.js';
import { raidTrial, promotionTrial } from '../src/promotion-trial.js';
import { beginRaid, recordRaidVictory, advanceRaid } from '../src/raid.js';
import { beginPromotion, advancePromotion, settlePromotion } from '../src/promotion.js';
import { raidRooms } from '../src/raid-rooms.js';
import { raidLife } from '../src/raid-data.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { martialAttack } from '../src/combat-attributes.js';
import { heroLifeLimit } from '../src/hero-life.js';
import { reaperContext } from '../src/reaper-combat.js';
import { combatLab, selectLabBuild } from '../src/combat-lab.js';
import { summonTierEnd } from '../src/summon-data.js';

const ok=()=>true,quiet=()=>{},poor=()=>.999,win=()=>0;
function roundTrip(s) {
  const store=trialStore(),a=storage(()=>store,assert.fail);
  assert.ok(a.write(s));
  assert.deepEqual(a.read(),s);
}
function empty() {
  const s=reaperTrial(0);
  s.hero.legion.souls=[];s.floor.enemies=[];
  return s;
}
test('死靈君王與其他職業一樣在首趟交貨換樓後開放，出生不抽資格，舊覺醒存檔也能直選',()=>{
  for(const legacy of [false,true]) {
    const s=start(poor,true),p=s.hero;
    assert.ok(newArrival(s,'birth',win));
    assert.equal(p.graveSeal,undefined);
    assert.ok(!newArrival(s,'job-'+REAPER));
    if(legacy) p.graveSeal={birth:true,bosses:0};
    jobScreen(s);roundTrip(s);
    assert.ok(!becomeReaper(p));
    assert.ok(newArrival(s,'job-'+REAPER));
    assert.equal(p.career.stage,'route');
    assert.equal(p.graveSeal,undefined);
    assert.equal(p.legion.mp,reaperMana(p));
    assert.equal(p.legion.weapon,0);
    assert.deepEqual(p.legion.rows,[]);
    assert.deepEqual(p.legion.souls,[]);
    assert.deepEqual(p.career.slots,reaperKit.arts);
    assert.ok(!becomeReaper(p));roundTrip(s);
    for(const cmd of ['route-1','start']) assert.ok(newArrival(s,cmd));
    assert.equal(p.career.stage,'play');
    assert.ok(!newArrival(s,'job-5'));roundTrip(s);
  }
});
test('舊版待選職角色沿用技能位置和冷卻，首次出門由小叮教呼喊及派兵',()=>{
  const s=jobScreen(start(poor)),p=s.hero;
  Object.assign(p.career,{legacyBasics:true,slots:['echo','sprint',null,null,null],timers:{sprint:2}});
  for(const cmd of ['job-'+REAPER,'route-0','start']) assert.ok(newArrival(s,cmd));
  assert.deepEqual(p.career.slots.slice(0,3),['echo','sprint','nrCut']);
  assert.equal(remaining(p,'sprint'),2);
  p.story={route:1};
  const story=currentStory(s);
  assert.match(story.lines[0],/岑鋒.*按 1.*臣服吧，亡靈/);
  assert.ok(turnStory(p,story,1));roundTrip(s);
  const next=currentStory(s);
  assert.match(next.lines[next.index],/按 2.*出征.*按 3.*按 H/);
  assert.ok(turnStory(p,next,1));
  assert.equal(currentStory(s),null);roundTrip(s);
});
test('已選其他職業仍可用信物或首領進度轉為死靈君王',()=>{
  for(const id of selectableJobs.filter(id=>id!==REAPER)) {
    const s=jobScreen(start(poor)),p=s.hero;
    assert.ok(chooseJob(p,id));newArrival(s,'route-1');newArrival(s,'start');
    assert.ok(!graveEligible(p));
    graveVictory(p,{big:true},win,quiet);assert.ok(graveEligible(p));
    delete p.graveSeal;
    for(let j=1;j<=3;j++) {
      graveVictory(p,{kind:'king'},poor,quiet);assert.equal(!!graveEligible(p),j===3);
    }
    roundTrip(s);const stats=structuredClone(p.attributes),talent=structuredClone(p.talent);
    assert.ok(becomeReaper(p));assert.equal(p.career.branch,1);
    assert.deepEqual(p.attributes,stats);assert.deepEqual(p.talent,talent);assert.equal(p.legion.rows.length,0);
    roundTrip(s);
  }
});
test('真實擊殺才留魂，同種兩隻各限三次，存讀保留失敗數，未回應個體消散',()=>{
  const s=empty(),p=s.hero,a=p.legion;
  const foe={...monster(440,true),kind:'ape',hp:1};
  for(const m of [foe,{...foe,hp:0,practice:true},{...foe,hp:0,trial:true}]) leaveSoul(p,m,s.floor);
  assert.equal(a.souls.length,0);
  s.floor.enemies=[foe,{...foe,x:456}];
  step(s,{attack:true},STEP,quiet,poor);
  assert.equal(a.souls.length,2);assert.equal(p.kills,2);
  const [one,two]=a.souls;
  commandSouls(s,one.id,false,poor);commandSouls(s,one.id,false,poor);
  assert.equal(one.tries,2);assert.equal(two.tries,0);roundTrip(s);
  assert.match(commandSouls(s,one.id,false,poor),/消散/);
  assert.deepEqual(localSouls(s),[two]);assert.match(commandSouls(s,two.id,false,win),/臣服 1/);
  assert.equal(soulLoad(a),2);roundTrip(s);
});
test('第三次呼喊可加注，滿槽或魔力不足不損失次數。出征、陣亡與復活不改生前數據',()=>{
  const s=empty(),p=s.hero,a=p.legion;
  const d=soulSpec({kind:'lynx'},0);
  leaveSoul(p,{...monster(420,true),kind:'king',hp:0},s.floor);
  const v=a.souls[0],snapshot=structuredClone(v.d);
  v.tries=2;assert.ok(callChance(p,v,true)>callChance(p,v));
  assert.ok(keepSoul(p,d,50));assert.match(commandSouls(s,v.id,true,win),/容量不足/);
  assert.equal(v.tries,2);assert.ok(!keepSoul(p,d));
  legionOrder(p,'free');a.mp=0;commandSouls(s,v.id,true,win);
  assert.equal(v.tries,2);a.mp=80;
  commandSouls(s,v.id,true,win);assert.equal(a.mp,60);legionOrder(p,'send');assert.equal(a.mp,50);
  legionDefense(p,500,quiet,null,false,poor);assert.equal(a.rows[0].hp,0);
  assert.equal(soulCount(a),0);assert.equal(soulLoad(a),10);
  legionOrder(p,'revive');assert.equal(a.mp,20);assert.equal(a.rows[0].hp,v.d.max);
  p.rank=summonTierEnd(1);assert.deepEqual(a.rows[0].d,snapshot);
  assert.equal(keepSoul(p,v.d),false);roundTrip(s);
});
test('軍團擊殺能呼喊，選擇數量分隊、隊伍召回、鎖定及永久解約均保留個體狀態',()=>{
  const s=empty(),p=s.hero,a=p.legion;
  keepSoul(p,soulSpec({kind:'lynx'},0),12);
  legionOrder(p,'team',a.rows[0].id,5,3);legionOrder(p,'send',0,Infinity,3);
  assert.equal(soulCount(a),5);
  s.floor.enemies=[monster(p.x+44)];
  for(let i=0;i<35;i++) step(s,{},STEP,quiet,poor);
  assert.equal(p.kills,1);assert.equal(a.souls.length,1);
  legionOrder(p,'back',0,Infinity,3);assert.equal(soulCount(a),0);
  legionOrder(p,'lock',a.rows[0].id,2);legionOrder(p,'free');
  assert.equal(soulLoad(a),2);assert.ok(a.rows[0].lock);
  legionOrder(p,'lock',a.rows[0].id);legionOrder(p,'free');assert.equal(soulLoad(a),0);assert.equal(a.seen.length,1);
  roundTrip(s);
});
test('圖鑑根據怪物與十間副本資料建立，新增物種沿用快照，可在殿堂解約',()=>{
  assert.ok(soulBook().every(validSoulSpec));
  const s=empty(),p=s.hero;
  const o={kind:'windCat',name:'風貓',max:18,hp:0,x:330,attack:20,speed:128,defense:3,moves:{cut:{name:'疾風斬',hit:32}}};
  leaveSoul(p,o,s.floor);o.moves.cut.hit=999;commandSouls(s,p.legion.souls[0].id,false,win);
  assert.equal(p.legion.rows[0].d.moves[0].hit,32);
  assert.match(graveHall(s,'book'),/風貓/);assert.match(graveHall(s,'army'),/解約/);roundTrip(s);
});
test('亡靈槽與每級 MP 持續成長，七階覺醒，魔力耗盡只撤回足量的普通亡靈',()=>{
  const p=empty().hero,a=p.legion;
  assert.deepEqual(Array.from({length:10},(_,t)=>soulCapacityAt(t)),[50,100,200,300,400,500,600,10700,20800,30900]);
  let cap=0;
  for(let rank=1;rank<=summonTierEnd(9);rank++) {
    p.rank=rank;assert.ok(reaperMana(p)>cap);cap=reaperMana(p);
  }
  p.rank=summonTierEnd(6)+1;assert.ok(royalHeart(p));assert.equal(martialAttack(p),3);
  const hp=heroLifeLimit(p),guard=monsterGuard(p);
  p.rank--;assert.equal(hp,3*heroLifeLimit(p));assert.equal(guard,3*monsterGuard(p));p.rank++;
  keepSoul(p,soulSpec({kind:'king'},0),1,true);keepSoul(p,soulSpec({kind:'ape',big:true},0),5,true);
  keepSoul(p,soulSpec({kind:'lynx'},0),legionLimit(p)-20,true);
  a.mp=0;
  p.rank=summonTierEnd(9);
  keepSoul(p,soulSpec({kind:'lynx'},0),legionLimit(p)-soulLoad(a),true);
  legionTick(p,1,false,quiet);
  assert.equal(soulLoad(a,true),Math.floor(reaperGain(p)*50));
  assert.equal(soulLoad(a),30900);
  assert.ok(a.rows.filter(r=>r.d.grade).every(r=>r.out));
});
test('七階全圖呼喊，低階必定臣服，跨地圖普通殘魂不能遠端締約',()=>{
  const s=reaperTrial(7),p=s.hero,a=p.legion;
  a.souls[0].d.tier=2;a.souls[1].room=20;
  assert.equal(callChance(p,a.souls[0]),1);
  assert.match(commandSouls(s,0,false,poor),/臣服 1/);
  assert.match(commandSouls(s,0,false,win),/臣服 1/);
  assert.equal(a.souls.length,1);assert.equal(localSouls(s).length,0);
});
test('每階配置、技能樹、武器、冷卻與存檔，試演滿編不建立三萬個場景單位',()=>{
  for(let tier=0;tier<=9;tier++) {
    const s=reaperTrial(tier,true,true),p=s.hero;
    assert.equal(reaperTier(p),tier);assert.ok(reaperSP(p)>=0);
    assert.equal(soulLoad(p.legion),legionLimit(p));
    const groups=tier===9?14:4;
    assert.ok(p.legion.rows.length<=groups);
    if(tier===9) assert.equal(p.legion.rows.filter(r=>r.d.grade===3 && r.out).length,10);
    for(const k of Object.keys(reaperArts)) assert.equal(known(p,k),reaperArts[k].tier<=tier,k);
    assert.ok(p.career.slots.every(k=>known(p,k)));
    assert.match(artsPage(p),/亡靈殿堂/);
    assert.match(reaperTreePage(p),new RegExp(Object.values(reaperTree).find(d=>d.tier===tier).name));
    fighterStep(s,{},STEP,quiet,poor);assert.ok(readReaper(p).units.size<=groups);roundTrip(s);
  }
});
test('學習驗證、角色隔離與損壞存檔防護',()=>{
  const s=reaperTrial(1,false),p=s.hero;
  assert.equal(learnReaper(p,'__proto__'),'');
  assert.equal(learnReaper(p,'nrEnd'),'尚未開放');assert.ok(!equipArt(p,0,'nrEnd'));
  assert.match(learnReaper(p,'nrRage'),/學會/);assert.ok(equipArt(p,0,'nrRage'));
  roundTrip(s);
  for(const corrupt of [a=>a.weapon=6,a=>a.mp=Infinity,a=>a.rows[0].n=31000,a=>a.souls[1].tries=3,
    a=>a.sp.nrHeart=1,a=>a.rows[1].d.atk++,a=>a.rows[0].d.name='<img>',a=>a.rows[0].id=a.rows[1].id]) {
    const q=structuredClone(p);corrupt(q.legion);assert.equal(validLegion(q),false);
  }
});
test('九階六招可換鍵，歸墟耗盡魔力，分波攻擊收尾後恢復操作，冷卻 30 秒',()=>{
  const s=reaperTrial(9,true,true),p=s.hero;
  assert.ok(equipArt(p,0,'nrCalamity'));assert.equal(remaining(p,'nrEnd'),0);
  fighterStep(s,{fifth:true},STEP,quiet,poor);
  assert.equal(p.legion.mp,0);assert.equal(remaining(p,'nrEnd'),30);
  const e=readReaper(p).end;
  for(let j=0;j<280;j++) fighterStep(s,{},STEP,quiet,poor);
  assert.equal(e.wave,5);assert.ok(e.done && e.total>0);assert.ok(!readReaper(p).end);
  assert.equal(soulLoad(p.legion,true),18000);
  assert.equal(p.legion.mp,0);legionOrder(p,'back');
  fighterStep(s,{},STEP,quiet,poor);
  assert.ok(p.legion.mp>0);assert.ok(remaining(p,'nrEnd')>25);roundTrip(s);
});
test('所有主動技能可施放，MP 不足不寫冷卻，空軍團不能使用歸墟',()=>{
  for(const k of Object.keys(reaperArts)) {
    const s=reaperTrial(9),p=s.hero;
    if(k==='nrRevive') Object.assign(p.legion.rows[0],{out:false,hp:0});
    assert.ok(equipArt(p,0,k) || p.career.slots[0]===k);
    assert.equal(fighterStep(s,{skill:true},STEP,quiet,poor),k,k);
    assert.ok(remaining(p,k)>0,k);assert.ok(validLegion(p));
  }
  const s=reaperTrial(9),p=s.hero;
  p.legion.mp=0;fighterStep(s,{skill:true},STEP,quiet,poor);assert.equal(remaining(p,'nrForge'),0);
  legionOrder(p,'back');assert.match(reaperContext(s,0,quiet,poor,quiet).castReaper('nrEnd'),/召喚亡靈/);
});
test('同職轉階試煉不帶回戰鬥狀態，儲存失敗保留原階，六轉七時自動覺醒',()=>{
  const s=promotionTrial(6,'reaper',true),m=beginPromotion(s),before=structuredClone(s);
  assert.ok(m.opponent.hero.legion);
  for(let k=0;k<130;k++) advancePromotion(m,{attack:true},quiet,poor);
  assert.deepEqual(s,before);m.opponent.hero.hp=0;advancePromotion(m,{},quiet,poor);
  assert.equal(m.battle.duel.result,'won');assert.ok(!settlePromotion(s,m,()=>false));
  assert.deepEqual(s,before);assert.ok(settlePromotion(s,m,ok));
  assert.ok(royalHeart(s.hero));assert.equal(s.hero.legion.mp,reaperMana(s.hero));roundTrip(s);
});
test('正式副本十位首領可呼喊，保留生前全招與生命，結算失敗不複製殘魂',()=>{
  for(const tier of raidRooms.keys()) {
    const s=raidTrial(9,'fang','reaper',true),a=s.hero.legion;
    a.souls=[];legionOrder(s.hero,'free');
    const m=beginRaid(s,{tier}),boss=m.battle.floor.enemies[0];boss.hp=1;
    advanceRaid(m,{skill:true},quiet,poor);assert.equal(m.battle.duel.result,'won');
    assert.ok(!recordRaidVictory(s,m,()=>false,poor));assert.equal(a.souls.length,0);
    assert.ok(recordRaidVictory(s,m,ok,poor));assert.ok(!recordRaidVictory(s,m,ok,poor));
    const v=s.hero.legion.souls[0];assert.equal(v.d.max,raidLife(tier));assert.ok(soulWeight(v.d)>=10);
    assert.deepEqual(v.d.moves.map(o=>o.name),Object.values(raidRooms[tier].moves).map(o=>o.name));
    commandSouls(s,v.id,false,win);assert.equal(s.hero.legion.rows.length,1);roundTrip(s);
  }
});
test('體驗卡只借九階招式，沒有君王之心數值或首領契約。試打場可切換回原職',()=>{
  const s=raidTrial(0,'','reaper'),p=s.hero;p.raidCards=1;
  const cap=reaperMana(p),m=beginRaid(s,{tier:0,useCard:true},ok),q=m.battle.hero;
  assert.ok(known(q,'nrEnd'));assert.ok(!royalHeart(q));assert.equal(reaperMana(q),cap);
  m.battle.floor.enemies[0].hp=1;advanceRaid(m,{skill:true},quiet,poor);
  assert.ok(recordRaidVictory(s,m,ok,poor));assert.equal(s.hero.legion.souls.length,p.legion.souls.length);
  assert.ok(!known(s.hero,'nrEnd'));assert.equal(s.hero.raidCards,0);roundTrip(s);
  const lab=combatLab();assert.ok(selectLabBuild(lab,'abyss'));assert.ok(lab.state.hero.legion);
  assert.ok(selectLabBuild(lab,'moon'));assert.ok(lab.state.hero.blood);assert.ok(!lab.state.hero.legion);
});

test('三萬零九百隻同種亡靈整隊、部分召回與再出征，仍只保留一隊與同一份生前資料',()=>{
  const s=reaperTrial(9),p=s.hero,a=p.legion;
  legionOrder(p,'free');
  const d=soulSpec({kind:'boar'},0);
  keepSoul(p,d,30900,true);
  for(let i=1;i<=12;i++) {
    legionOrder(p,'back',a.rows[0].id,i);
    assert.equal(soulCount(a),30900-i);
    legionOrder(p,'send');
    fighterStep(s,{},STEP,quiet,poor);
    assert.equal(a.rows.length,1);assert.equal(soulCount(a),30900);
  }
  assert.equal(readReaper(p).units.size,1);roundTrip(s);
});

test('同名副本首領的另一個殘魂保留自己的三次機會，解約後可重新呼喊',()=>{
  const s=empty(),p=s.hero;
  for(let i=0;i<2;i++) leaveSoul(p,{x:450,hp:0},s.floor,0);
  const [v,w]=localSouls(s);
  commandSouls(s,v.id,false,win);
  assert.equal(localSouls(s).length,0);
  legionOrder(p,'free');
  assert.deepEqual(localSouls(s),[w]);assert.equal(w.tries,0);
  roundTrip(s);
});
