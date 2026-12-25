import { currentStory, turnStory } from '../src/story.js';
import { storyScenes } from '../src/story-data.js';
import { errandStories } from '../src/errand-data.js';
import { floorCourses } from '../src/course-data.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { bowTrial } from '../src/bow-trial.js';
import { ARCHER, bowTier, bowSP, bowCapacity, bowTree, bowArts, learnBow, validBow } from '../src/bow-data.js';
import { bowDefense, readBow } from '../src/bow-state.js';
import { bowTreePage } from '../src/bow-ui.js';
import { equippedArt, equipArt, recharge, advanceArts } from '../src/careers.js';
import { step } from '../src/game.js';
import { BASE, STEP } from '../src/data.js';
import { heroAttackPower } from '../src/attack-power.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { promotionTrial, raidTrial } from '../src/promotion-trial.js';
import { beginPromotion, advancePromotion, settlePromotion } from '../src/promotion.js';
import { beginRaid, advanceRaid } from '../src/raid.js';

const rng=()=>.73;
function run(s,i={},frames=1) {
  for(let n=0;n<frames;n++) step(s,i,STEP,()=>{},rng);
}
const store=()=>{const db=trialStore();return storage(()=>db,assert.fail);};
test('射場十階皆走正式選職、技能樹及讀寫，不保存場內引用',()=>{
  for(let tier=0;tier<=9;tier++) {
    const s=bowTrial(tier),p=s.hero,db=store();
    assert.equal(p.career.job,ARCHER);
    assert.equal(bowTier(p),tier);assert.equal(p.bow.intent,0);
    assert.equal(bowCapacity(p),tier===9?10000:tier>=6?200:100);
    assert.ok(bowSP(p)>=0);
    for(const d of Object.values(bowTree)) assert.equal(!!p.bow.sp[d.key],d.tier<=tier,d.key);
    assert.ok(bowTreePage(p,tier).includes(tier?'已學習':'追風連射'));
    run(s,{attack:true});
    assert.ok(db.write(s));
    const restored=db.read().hero;
    assert.deepEqual(restored.bow,p.bow);assert.equal(readBow(restored.bow),undefined);
  }
});
test('配點須達階級、滿足前置，不能重複花費或夾帶未開放技能',()=>{
  const p=bowTrial(5,false).hero;
  assert.match(learnBow(p,'mirrorSwap'),/先學/);
  assert.match(learnBow(p,'bowClones'),/已學習/);
  assert.match(learnBow(p,'mirrorSwap'),/已學習/);
  const before=bowSP(p);
  assert.match(learnBow(p,'mirrorSwap'),/已滿級/);assert.equal(before,bowSP(p));
  assert.equal(equipArt(p,0,'sunShot'),false);
  assert.ok(validBow(p));
  for(const extra of [{intent:101},{intent:-1},{intent:.5},{mp:Infinity},{sp:{sunShot:1}},{sp:{mirrorSwap:1}},{sp:{fake:1}}])
    assert.equal(validBow({...p,bow:{...p.bow,...extra}}),false);
});
test('十二道幻影空射也按箭支累積，單箭貫穿與召回不重算',()=>{
  const s=bowTrial(9),p=s.hero;
  s.floor.enemies=[];p.bow.sp={twelveBows:1,godMirrors:1};
  run(s,{third:true});run(s,{attack:true});
  assert.equal(readBow(p.bow).clones,12);
  assert.equal(p.bow.intent,13);
  const t=bowTrial(0);
  run(t,{second:true});
  assert.equal(t.hero.bow.intent,1);
  for(const o of t.floor.enemies.slice(0,2)) assert.equal(readBow(t.hero.bow).targets.get(o).stuck,1);
  run(t,{fifth:true});
  assert.equal(t.hero.bow.intent,1);
  assert.equal(readBow(t.hero.bow).targets.get(t.floor.enemies[0]).stuck,0);
});
test('鎖定跟隨指定目標，目標死亡後重新選敵，按住蓄力在放開時結算',()=>{
  const s=bowTrial(0),p=s.hero,[a,b]=s.floor.enemies;
  run(s);const m=readBow(p.bow);
  m.pinned=b;run(s,{attack:true});assert.equal(m.lock,b);assert.equal(a.hp,a.max);
  b.hp=0;run(s,{attack:true},20);assert.equal(m.lock,a);
  const old=p.bow.intent;
  run(s,{second:true,heldArts:2});run(s,{heldArts:2},35);
  assert.equal(p.bow.intent,old);assert.ok(m.hold);
  run(s);assert.equal(p.bow.intent,old+1);assert.ok(!m.hold);
});
test('九階全套能由零蓄滿一萬，滿值不溢出，幻影能擋一次致命傷',()=>{
  const s=bowTrial(9),p=s.hero;
  assert.deepEqual(p.career.slots,['allArrows','starPierce','twelveBows','skyDomain','sunShot']);
  run(s,{third:true});run(s,{attack:true},600);
  assert.equal(p.bow.intent,10000);
  const m=readBow(p.bow);
  assert.ok(m.shield>0);assert.ok(m.arrows.length<=80);
  assert.equal(bowDefense(p,1e6,()=>{}),p.hp-1);
  assert.equal(m.clones,11);assert.equal(bowDefense(p,1e6,()=>{}),1e6);
});
test('射日按施放前攻擊力與箭意計算，九輪全額重疊，燃燒另計，後續金箭蓄下一輪',()=>{
  const s=bowTrial(9),p=s.hero,targets=s.floor.enemies;
  targets.forEach((o,j)=>o.x=[500,550,940][j]);
  p.bow.intent=10000;
  const unit=heroAttackPower(p)*10000;
  run(s,{fifth:true});
  const m=readBow(p.bow);
  assert.equal(p.bow.intent,0);assert.equal(m.sun.power,unit);assert.equal(m.sun.points.length,3);
  assert.equal(p.career.timers.sunShot,30);
  run(s,{},126);
  assert.equal(m.sun.impact,9);assert.equal(m.sun.fired,9);
  assert.equal(p.bow.intent,27);
  assert.deepEqual(targets.map(o=>o.max-o.hp),[18*unit,18*unit,9*unit]);
  run(s,{fifth:true});assert.equal(p.bow.intent,27);
  run(s,{},320);
  assert.equal(m.burns.length,0);
  assert.deepEqual(targets.map(o=>o.max-o.hp),[18*unit*1.25,18*unit*1.25,9*unit*1.25]);
});
test('射日無箭意或無敵人不扣費、不開冷卻，可破壞障礙物且不傷家具',()=>{
  const s=bowTrial(9),p=s.hero;
  run(s,{fifth:true});assert.ok(!p.career.timers.sunShot);
  p.bow.intent=30;s.floor.enemies=[];
  const furniture={x:500,hp:2};s.floor.objects.push(furniture);
  run(s,{fifth:true});assert.equal(p.bow.intent,30);assert.ok(!p.career.timers.sunShot);
  const w={x:500,w:28,h:34,hp:3,max:3};s.floor.blocks.push(w);
  run(s,{fifth:true});assert.equal(p.bow.intent,0);
  run(s,{},75);assert.ok(w.hp<=0);assert.equal(furniture.hp,2);
});
test('每種主動弓術均可配置、施放與進入冷卻',()=>{
  for(const k of Object.keys(bowArts)) {
    const s=bowTrial(9),p=s.hero;
    equipArt(p,0,k);assert.equal(equippedArt(p,0),k);
    run(s,{attack:true});run(s,{third:true});
    p.bow.intent=1000;p.bow.mp=100;
    if(k==='skyStep') Object.assign(p,{grounded:false,y:BASE-50});
    run(s,{skill:true});
    assert.ok(p.career.timers[k]>0,k);
    run(s,{},35);assert.ok(Number.isFinite(p.bow.mp) && validBow(p),k);
  }
});
test('同職轉階逐階生效，儲存失敗與重複結算不改原角色',()=>{
  for(let t=0;t<9;t++) {
    const s=promotionTrial(t,'archer',true),match=beginPromotion(s),origin=s.hero;
    assert.equal(bowTier(match.opponent.hero),t+1);
    for(let n=0;n<180;n++) advancePromotion(match,{},()=>{},rng);
    // 由滿血實戰，持續普攻、定時按 K，平射落下前跳躍。
    const {hero,duel}=match.battle;
    for(let n=0;n<300/STEP && !duel.result;n++) {
      const jump=!!duel.mark && !duel.mark.rain && duel.decision<.28 && hero.grounded;
      advancePromotion(match,{attack:true,skill:n%210===0,jump},()=>{},rng);
    }
    assert.equal(duel.result,'won',t+' 階試弓');
    assert.equal(settlePromotion(s,match,()=>false),false);assert.equal(s.hero,origin);
    assert.ok(settlePromotion(s,match,store().write));assert.equal(bowTier(s.hero),t+1);
    assert.equal(settlePromotion(s,match,()=>true),false);
  }
});
test('副本入場箭意歸零，冷卻套不縮短射日，原檔獨立',()=>{
  const s=raidTrial(9,'clock','archer',true);
  s.hero.bow.intent=876;
  const match=beginRaid(s),p=match.battle.hero;
  assert.equal(p.bow.intent,0);assert.equal(recharge(p,'sunShot'),30);
  advanceRaid(match,{attack:true},()=>{},rng);assert.ok(p.bow.intent>0);
  advanceRaid(match,{fifth:true},()=>{},rng);
  assert.equal(p.career.timers.sunShot,30);
  for(let n=0;n<1800;n++) advanceArts(p,STEP);
  assert.equal(p.career.timers.sunShot,0);
  assert.equal(s.hero.bow.intent,876);
});

test('就職引導和第二層任務教學使用本職預設，進階只預告不發放',()=>{
  const s=bowTrial(0),p=s.hero;
  p.story={route:storyScenes.route.lines.length};
  const intro=currentStory(s);
  assert.match(intro.lines.join(''),/長按 J.*箭意.*三連矢.*後躍/);
  for(const line of intro.lines) {
    const scene=currentStory(s);
    assert.equal(scene.lines[scene.index],line);assert.ok(turnStory(p,scene,1));
  }
  assert.equal(currentStory(s),null);
  assert.match(errandStories[2].ask,/弓箭手.*三連矢.*留矢/);
  const note=floorCourses.find(ch=>ch?.n===2).steps.find(d=>d.id==='keys');
  assert.match(note.text,/空射和幻影.*每箭基礎倍率 0\.25.*50%.*一萬.*射日.*30 秒/);
  assert.match(errandStories[2].ask,/每箭基礎倍率是 0\.25/);
  assert.equal(equippedArt(p,4),'recallArrows');
  assert.equal(equipArt(p,4,'sunShot'),false);
});
test('射日中途存檔保留扣費與冷卻，重讀不能重播金箭或重複傷害',()=>{
  const s=bowTrial(9),db=store();
  s.hero.bow.intent=150;run(s,{fifth:true});run(s,{},55);
  assert.ok(db.write(s));const reload=db.read();
  const intent=reload.hero.bow.intent,hp=reload.floor.enemies.map(o=>o.hp);
  assert.ok(intent>0 && intent<27);
  run(reload,{fifth:true});run(reload,{},120);
  assert.equal(reload.hero.bow.intent,intent);
  assert.ok(reload.hero.career.timers.sunShot>26);
  assert.deepEqual(reload.floor.enemies.map(o=>o.hp),hp);
});

test('每箭基礎 0.25 倍，技能、貫穿與回收保留原招倍率，箭意按支數累計',()=>{
  const s=bowTrial(0),p=s.hero,o=s.floor.enemies[0],attack=heroAttackPower(p);
  s.floor.enemies=[o];
  run(s,{attack:true});
  assert.equal(o.max-o.hp,attack*.25);
  assert.equal(p.bow.intent,1);
  run(s,{skill:true});
  assert.equal(o.max-o.hp,attack*.25*(1+3*1.25));
  assert.equal(p.bow.intent,4);
  run(s,{second:true});
  assert.equal(o.max-o.hp,attack*.25*(1+3*1.25+3));
  const hp=o.hp;
  run(s,{fifth:true});
  assert.equal(hp-o.hp,attack*.25*5);assert.equal(p.bow.intent,5);
});
test('十二神影與追加星光箭每支繼承一半，本體與幻影都按實射支數回箭意',()=>{
  for(const sp of [{twelveBows:1},{twelveBows:1,godMirrors:1},{twelveBows:1,godMirrors:1,mirrorPower:1,starClones:1}]) {
    const s=bowTrial(9),p=s.hero,o=s.floor.enemies[0];
    p.bow.sp=sp;s.floor.enemies=[o];
    run(s,{third:true});run(s,{attack:true});
    const shadows=sp.starClones?24:12;
    assert.equal(o.max-o.hp,heroAttackPower(p)*(.25+shadows*.125));
    assert.equal(p.bow.intent,1+shadows);
    assert.equal(readBow(p.bow).targets.get(o).stuck,1+shadows);
  }
});
test('神弓共鳴隨十二神影生效，舊配點仍合法且重讀不會重複增加 SP',()=>{
  const s=bowTrial(9,false),p=s.hero,db=store(),free=bowSP(p);
  assert.match(learnBow(p,'twelveBows'),/已學習/);
  assert.equal(bowSP(p),free-45);
  assert.match(learnBow(p,'godMirrors'),/已隨十二神影生效/);
  assert.match(bowTreePage(p,9),/50% 攻擊力/);
  assert.doesNotMatch(bowTreePage(p,9),/learn-godMirrors/);
  assert.ok(db.write(s));const next=db.read();
  assert.equal(bowSP(next.hero),free-45);
  assert.ok(db.write(next));assert.equal(bowSP(db.read().hero),free-45);
  delete p.bow.sp.godMirrors;
  assert.ok(validBow(p));assert.match(bowTreePage(p,9),/已生效/);
  assert.equal(bowSP(p),free-45);
});
