import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step, healing } from '../src/game.js';
import { STEP, BASE, monster, drop } from '../src/data.js';
import { known, equipArt, removeArt, equippedArt, recharge, remaining } from '../src/careers.js';
import { artInputs, artKeys, initialArts } from '../src/skill-bar.js';
import { makeLook, purchaseFashion, changeLook, outfits } from '../src/fashion.js';
import { fashionStat, lookStat, pieceStats, fashionStats, activeSuit, suitArts, suitPower } from '../src/fashion-power.js';
import { styleDetails } from '../src/fashion-info.js';
import { speedOf, attackPower } from '../src/workshop.js';
import { changeGene, fuseGenes } from '../src/talents.js';
import { storage } from '../src/save.js';
import { employed } from './role-fixture.js';

const play=(roll=.31)=>employed(start(()=>roll));
function wear(id,roll) {
  // 保留原三件套的回歸基準，其他五件另外驗證。
  const s=changeLook(purchaseFashion(play(roll),id),{hat:id,suit:id,back:id});
  s.hero.x=400;
  Object.assign(s.floor,{blocks:[],enemies:[],loot:[],ledges:[],objects:[]});
  return s;
}
function saveTest(s) {
  let raw=null;
  const open=()=>storage(()=>({getItem:()=>raw,setItem:(k,v)=>raw=v}),assert.fail);
  assert.ok(open().write(s));
  const restored=open().read();
  assert.deepEqual(restored,s);
  return restored;
}
const keys=p=>artKeys.map((_,i)=>equippedArt(p,i));

test('純被動開局不發天賦技能，就職配置五招，可手動卸下',()=>{
  const s=play(),p=s.hero;
  assert.deepEqual(initialArts(p,{name:'無主動技能的測試職業'}),Array(5).fill(null));
  assert.deepEqual(keys(p),['cleave','wave','whirl','rushCut','quake']);
  assert.ok(!known(p,'echo') && !known(p,'sprint'));
  assert.ok(!equipArt(p,0,'sprint') && !equipArt(p,1,'echo'));
  step(s,{skill:true},STEP);
  assert.equal(p.skill,0);
  assert.ok(removeArt(p,1));
  assert.deepEqual(keys(saveTest(s).hero),['cleave',null,'whirl','rushCut','quake']);
});
test('天賦主動技能首趟就可用，職業未解鎖時不能偷用其他招式',()=>{
  for(const [roll,skill] of [[0,'sprint'],[.89,'echo']]) {
    const s=start(()=>roll),p=s.hero;
    assert.deepEqual(keys(p),[skill,null,null,null,null]);
    step(s,{second:true,third:true,fourth:true,fifth:true},STEP);
    assert.equal(p.career.fx,'');
    step(s,{skill:true},STEP);
    const cd=remaining(p,skill);
    assert.ok(cd>0);
    const q=employed(saveTest(s)).hero;
    assert.equal(remaining(q,skill),cd);
    assert.deepEqual(keys(q),['cleave','wave','whirl','rushCut','quake']);
  }
});
test('變異失去來源時清除技能，融合保留相同來源的技能，不刷新冷卻',()=>{
  const s=play(0),p=s.hero;assert.ok(equipArt(p,0,'sprint'));
  step(s,{skill:true},STEP);
  assert.ok(changeGene(p,0,true));
  assert.ok(!known(p,'sprint'));assert.equal(p.career.slots[0],null);
  assert.ok(remaining(p,'sprint')>0);saveTest(s);
  const q=play(0);assert.ok(equipArt(q.hero,0,'sprint'));
  q.hero.traits.push(1);q.hero.talent.grades[1]=1;
  assert.ok(fuseGenes(q.hero,0,1,16));
  assert.equal(q.hero.career.slots[0],'sprint');saveTest(q);
});
test('已習得技能可以填滿五格並逐格施放，移動與卸下不清除冷卻',()=>{
  const s=play(.89),p=s.hero;
  p.career.learned=['frost','ward','pull'];assert.ok(equipArt(p,0,'echo'));
  const expected=['echo','wave','frost','ward','pull'];
  for(let n=2;n<5;n++) assert.ok(equipArt(p,n,expected[n]));
  assert.deepEqual(keys(p),expected);
  artInputs.forEach((key,i)=>{
    step(s,{[key]:true},STEP);
    assert.equal(remaining(p,expected[i]),recharge(p,expected[i]));
  });
  assert.ok(equipArt(p,4,'echo'));assert.equal(equippedArt(p,0),'pull');
  assert.ok(removeArt(p,4));assert.ok(equipArt(p,3,'echo'));
  assert.ok(Math.abs(remaining(p,'echo')-(recharge(p,'echo')-4*STEP))<1e-8);
  assert.ok(!equipArt(p,6,'echo') && !equipArt(p,-1,'echo'));saveTest(s);
});
test('原有 18 件時裝均有屬性，343 種搭配只累加已穿的單件，僅三套有額外技能',()=>{
  const ids=['',...outfits.map(o=>o.id)];
  let full=0;
  for(const hat of ids) for(const suit of ids) for(const back of ids) {
    const look={hat,suit,back},expected={};
    for(const [part,id] of Object.entries(look)) if(id) {
      const [stat,n]=pieceStats[id][part];
      assert.ok(n>0 && fashionStats[stat]);
      expected[stat]=(expected[stat]||0)+n;
    }
    for(const stat of Object.keys(fashionStats)) assert.equal(lookStat(look,stat),expected[stat]||0);
    if(suitPower(look)) {assert.ok(hat===suit && suit===back);full++;}
  }
  assert.equal(full,3);
});
test('預覽、收藏沒有加成，混搭同一屬性可疊加，原裝完整還原',()=>{
  const before=play(),base=attackPower(before.hero);
  const s=purchaseFashion(purchaseFashion(before,'fox'),'tide');
  const look={hat:'fox',suit:'tide',back:'tide'};
  assert.match(styleDetails(look,false),/普攻 \+2/);
  assert.equal(attackPower(s.hero),base);
  const mix=changeLook(s,look);
  assert.equal(attackPower(mix.hero),base+2);assert.equal(activeSuit(mix.hero),null);
  assert.deepEqual(changeLook(mix,makeLook()),s);
});
test('時裝實際影響搬運移速、拆障、罐頭、拾取、擊倒回復與怪物傷害',()=>{
  const s=wear('sprout'),p=s.hero;
  assert.equal(healing(s)-healing(play()),8);
  s.floor.loot=[drop(431,BASE,'gem')];p.hp=50;
  const mob=monster(425);mob.hp=1;s.floor.enemies=[mob];
  step(s,{attack:true},STEP,()=>{},()=>.99);assert.equal(p.gem,1);assert.equal(p.hp,52);
  const r=wear('rabbit');r.hero.carry={x:310,type:'box',id:2};
  assert.equal(speedOf(r.hero)-speedOf(play().hero),36);
  const foe=monster(415);Object.assign(foe,{target:'hero',wind:.001,alert:true});
  r.floor.enemies=[foe];step(r,{},STEP);assert.equal(r.hero.hp,r.hero.max-12);
  const t=wear('tide');t.hero.career.branch=1;
  const block={x:435,w:22,h:30,hp:4,max:4};t.floor.blocks=[block];
  step(t,{attack:true},STEP);assert.equal(block.hp,2);
});
test('緋狐套裝的獵焰與狐火限定前方，受阻隔且回復有上限',()=>{
  const s=wear('fox'),p=s.hero;p.hp=20;
  const target=monster(440,true),behind=monster(375),far=monster(550);
  s.floor.blocks=[{x:525,w:12,h:50,hp:3,max:3}];
  s.floor.enemies=[target,behind,far,...[460,480,500].map(x=>monster(x))];
  assert.ok(equipArt(p,2,'foxfire'));step(s,{third:true},STEP,()=>{},()=>.99);
  assert.equal(target.hp,8-2*attackPower(p)-1);
  assert.equal(far.hp,3);assert.equal(behind.hp,3);assert.equal(p.hp,29);
  assert.equal(p.kills,3);assert.equal(remaining(p,'foxfire'),9);
});
test('星幕能治療並凍結牆前目標，星律縮短主動技能冷卻',()=>{
  const s=wear('moon'),p=s.hero;p.hp=38;
  s.floor.blocks=[{x:480,w:20,h:45,hp:3,max:3}];
  const targets=s.floor.enemies=[monster(375),monster(510)];
  assert.ok(equipArt(p,3,'stasis'));
  assert.equal(recharge(p,'wave'),4);
  step(s,{fourth:true},STEP);
  assert.equal(p.hp,50);assert.ok(targets[0].ice>2.9);assert.ok(!targets[1].ice);
  assert.equal(remaining(p,'stasis'),15);
});
test('蒸汽套裝搬運時跳躍、擊退與吸取物資，關門後不穿門',()=>{
  const s=wear('pilot'),p=s.hero;p.x=180;p.carry={type:'box',id:1,x:350};
  s.floor.enemies=[monster(140),monster(250)];s.floor.loot=[drop(40,BASE,'food'),drop(250,BASE,'food')];
  assert.ok(equipArt(p,4,'cyclone'));
  step(s,{fifth:true,jump:true},STEP);
  assert.ok(p.vy < -400);assert.ok(s.floor.enemies[0].knock<0);assert.equal(s.floor.enemies[1].knock,0);
  assert.equal(s.home.food,1);assert.equal(s.floor.loot[0].x,250);
});
test('旋風只吸取已落地的裝備，隔著關閉的電梯門也撿不到',()=>{
  const s=wear('pilot'),p=s.hero;
  p.x=180;
  s.floor.enemies=[];
  s.floor.loot=[drop(50,BASE,'blade'),{...drop(80,BASE,'boots'),toss:{left:.4,from:100}},drop(245,BASE,'coat')];
  assert.ok(equipArt(p,4,'cyclone'));
  step(s,{fifth:true},STEP);
  assert.ok(p.owned.blade);
  assert.ok(!p.owned.boots && !p.owned.coat);
  assert.deepEqual(s.floor.loot.map(o=>o.type),['boots','coat']);
});
test('套裝主動技可換到任意一格，失去任一部位恢復原配置，重穿仍在冷卻',()=>{
  for(const id of ['fox','moon','pilot']) {
    const s=wear(id),p=s.hero,skill=activeSuit(p).skill,base=keys(p);
    assert.ok(suitArts[skill]);
    for(const i of [2,3,4,0,1]) {
      assert.ok(equipArt(p,i,skill));
      assert.equal(keys(p).filter(k=>k===skill).length,1);
      assert.equal(equippedArt(p,i),skill);
    }
    step(s,{second:true},STEP);
    const cd=remaining(p,skill);assert.ok(cd>0);
    const saved=saveTest(s);
    const next=changeLook(saved,{...p.look,hat:''});
    assert.deepEqual(keys(next.hero),base);assert.equal(equippedArt(saved.hero,1),skill);
    assert.ok(!known(next.hero,skill));assert.equal(activeSuit(next.hero),null);
    assert.equal(fashionStat(next.hero,pieceStats[id].hat[0]),0);
    const again=changeLook(saveTest(next),p.look);
    assert.ok(equipArt(again.hero,4,skill));
    step(again,{fifth:true},STEP);
    assert.ok(remaining(again.hero,skill)<cd);saveTest(again);
  }
});
test('第七版原有雙欄及共通技能可保留，拒絕越權、重複和錯位配置',()=>{
  const s=play(),p=s.hero;
  p.career.slots=['sprint','wave'];p.career.timers.sprint=3.8;
  const key='survivalworld:prototype:v1',raw=JSON.stringify({version:7,state:s});
  const files=new Map([[key,raw]]);
  const db=storage(()=>({getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)}),assert.fail);
  const next=db.read();
  assert.deepEqual(keys(next.hero),['sprint','wave','whirl','rushCut','quake']);
  assert.ok(known(next.hero,'echo'));assert.equal(next.hero.career.timers.sprint,3.8);
  assert.ok(db.write(next));assert.equal(files.get(key+':backup-v7'),raw);
  for(const edit of [a=>a.slots[1]='echo',a=>a.slots[1]='foxfire',a=>a.slots[4]='wave',a=>a.slots.pop(),
    a=>a.styleSlots={3:'stasis'},a=>a.styleSlots={5:'foxfire'},a=>a.styleSlots={0:'foxfire',2:'foxfire'}]) {
    const invalid=wear('fox');edit(invalid.hero.career);
    const data=JSON.stringify({version:8,state:invalid});
    const bad=storage(()=>({getItem:()=>data,setItem:assert.fail}),()=>{});
    assert.equal(bad.read(),null);assert.equal(bad.write(next),false);
  }
});
