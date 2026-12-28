import test from 'node:test';
import assert from 'node:assert/strict';
import { adjustAttributes, commitAttributes, pointsLeft, validAttributes } from '../src/attributes.js';
import { attributeEditor } from '../src/attribute-ui.js';
import { martialHealth, martialTempo, martialMana, martialRegen } from '../src/combat-attributes.js';
import { heroAttackPower } from '../src/attack-power.js';
import { chanceText } from '../src/luck.js';
import { newArrival } from '../src/routes.js';
import { bowTrial } from '../src/bow-trial.js';
import { bowScene, earnArrows, bowUpkeep } from '../src/bow-state.js';
import { arrowScale, twelveInheritance, validBow } from '../src/bow-data.js';
import { markSuns } from '../src/bow-sun.js';
import { swordTrial } from '../src/sword-trial.js';
import { prepareSword, validSword, tickSword } from '../src/sword.js';
import { raidTrial, promotionTrial } from '../src/promotion-trial.js';
import { beginPromotion } from '../src/promotion.js';
import { beginRaid } from '../src/raid.js';
import { trialStore, contractTrial } from '../src/contract-trial.js';
import { rankLife, sacrificeCost } from '../src/talents.js';
import { storage } from '../src/save.js';
import { STEP } from '../src/data.js';
import { step } from '../src/game.js';
import { updateVitals } from '../src/vitals.js';
import { errandStories } from '../src/errand-data.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';
import { lessonFor } from '../src/field-guide.js';

const close=(n,x)=>assert.ok(Math.abs(n-x)<1e-7,n+' ≠ '+x);
const frame=(s,i={})=>step(s,i,STEP,()=>{},()=>.73);
function store() {
  const file=trialStore();
  return storage(()=>file,assert.fail);
}
function displayed(p) {
  const text={},nodes={};
  updateVitals(p,k=>nodes[k]??={style:{}},(k,v)=>text[k]=v);
  return {...text,width:nodes.manaFill.style.width};
}
for(const bow of [false,true]) {
  const job=bow?'弓箭手':'刀客',key=bow?'agi':'str';
  const trial=(tier=9)=>bow?bowTrial(tier):swordTrial(tier,false,true,true);
  test(job+'出生配點就職生效，不回填未分配點數',()=>{
    const s=bow?bowTrial(0,false,true):swordTrial(0,true),p=s.hero;
    Object.assign(p.attributes.spent,{vit:2,int:3,[key]:4});
    const left=pointsLeft(p),max=p.max,atk=heroAttackPower(p);
    for(const cmd of [bow?'job-7':'job-6','route-0','start']) assert.ok(newArrival(s,cmd,()=>.31));
    assert.equal(p.max,max+2);assert.equal(p.hp,p.max);assert.equal((p.bow||p.swordplay).mp,101);
    assert.ok(heroAttackPower(p)>atk);assert.equal(pointsLeft(p),left);
  });
  test(job+'零階普攻依實際配點增傷、加速，保留空白配置',()=>{
    function hit(stat) {
      const s=trial(0),p=s.hero,e=s.floor.enemies[0];
      if(stat) p.attributes.spent[stat]=500;
      assert.ok(validAttributes(p));
      frame(s,{attack:true});
      const first=e.max-e.hp,swing=p.swing;
      for(let i=1;i<120;i++) frame(s,{attack:true});
      return {first,swing,count:p.bow?.intent};
    }
    const base=hit(),power=hit('str'),speed=hit('agi');
    close(base.first,bow?.25:1+98/5500);close(power.first,base.first*(bow?1.05:1.15));
    close(speed.first,base.first*(bow?1.1:1));
    if(bow) assert.ok(speed.count>base.count);
    else close(speed.swing,base.swing/1.075);
  });
  test(job+'配點即時預覽，不改原值，儲存失敗不加血，重複確認無效',()=>{
    const s=trial(),p=s.hero,db=store(),old=p.attributes,a=p.bow||p.swordplay;
    p.hp-=20;a.mp=37;
    const max=p.max,draft={...old,spent:{str:500,agi:500,vit:500,int:500,spr:500,luk:5}};
    const one=adjustAttributes(p,old,'spr','more');
    assert.match(attributeEditor(p,one),/自然回魔 <b>[^<]+→/);
    const saved={...p,attributes:one},rate=bow?'5.005':'7.007';
    assert.ok(attributeEditor(saved).includes(rate+'/秒'));
    assert.equal(displayed(saved).manaRate,'+'+rate+'/秒');
    const html=attributeEditor(p,draft);
    assert.match(html,/普攻速度加成.*7\.5/);assert.match(html,/魔力上限.*150/);
    assert.match(html,/試玩值/);assert.match(html,/自然回魔/);
    assert.equal(adjustAttributes(p,draft,null,'reset').spent.vit,0);
    assert.equal(commitAttributes(s,draft,()=>false),false);
    assert.equal(p.max,max);assert.equal(p.hp,max-20);assert.equal(p.attributes,old);
    const before=chanceText(p,'critical'),power=heroAttackPower(p);
    assert.ok(commitAttributes(s,draft,db.write));
    assert.equal(commitAttributes(s,draft,assert.fail),false);
    assert.equal(p.max,max+200);assert.equal(p.hp,p.max-20);
    close(heroAttackPower(p),power*1.15);assert.notEqual(chanceText(p,'critical'),before);
    assert.equal(p.bow||p.swordplay,a);assert.equal(a.mp,37);assert.equal(martialMana(p),150);
    assert.equal(martialRegen(p),bow?6.25:8.75);
    a.mp=120;
    if(bow) bowUpkeep(p,1,[]);else tickSword(p,1);
    close(a.mp,120+martialRegen(p));
    assert.ok(db.write(s));assert.deepEqual(db.read().hero,p);
    a.mp=151;assert.equal(bow?validBow(p):validSword(p),false);
  });
  test(job+'舊檔已有體質只校正上限，重讀不補血，獻祭仍可扣到最低生命',()=>{
    const s=trial(),p=s.hero,db=store(),max=p.max;
    p.attributes.spent.vit=500;p.hp=21;
    assert.ok(db.write(s));const loaded=db.read();
    assert.equal(loaded.hero.hp,21);assert.equal(loaded.hero.max,max+200);
    assert.ok(db.write(loaded));assert.deepEqual(db.read(),loaded);
    const q=loaded.hero;
    while(q.max>1) {
      const cost=sacrificeCost(q),was=q.max;
      q.talent.debt+=cost;rankLife(q);
      assert.equal(q.max,was-cost);
    }
  });
  test(job+'轉階和副本依本人的配點補滿 MP，不改本人狀態',()=>{
    const role=bow?'archer':true;
    for(const [s,begin] of [[promotionTrial(4,role,true),beginPromotion],[raidTrial(9,'fang',role,true),beginRaid]]) {
      const p=s.hero,a=p.bow||p.swordplay;
      assert.equal(a.mp,martialMana(p));assert.ok(a.mp>100 && a.mp<=200);
      a.mp=13;
      const q=begin(s).battle.hero;
      assert.equal((q.bow||q.swordplay).mp,martialMana(p));assert.equal(a.mp,13);
      close(heroAttackPower(q),heroAttackPower(p));
    }
  });
  test(job+'二樓教學與配點回顧提示職業主屬性',()=>{
    const s=trial(),role=floorCourses.find(c=>c.n===2).steps.find(t=>t.id==='role');
    const main=bow?'敏捷':'力量';
    for(const line of [role.text,noteAction(s,role).line,errandStories[2].ask,lessonFor('attributes').hint])
      assert.ok(line.includes(main));
  });
}
test('刀客普攻、極意命中與蓄勢能回到新上限',()=>{
  const s=swordTrial(0,false,false,true),p=s.hero,a=p.swordplay;
  p.attributes.spent.int=500;a.focus=100;a.mp=110;
  frame(s,{attack:true});close(a.mp,115+STEP*7);
  a.mp=125;assert.ok(prepareSword(p,'storedEdge',()=>{}));assert.equal(a.mp,150);
  assert.equal(prepareSword(p,'storedEdge',()=>{}),false);
  assert.equal(displayed(p).manaValue,'150 / 150');assert.equal(displayed(p).width,'100%');
});
test('弓箭手箭意溢出、持續耗魔與射日採用配點後能力，不重複套用',()=>{
  const s=bowTrial(9),p=s.hero,b=p.bow,m=bowScene(p,s.floor);
  Object.assign(p.attributes.spent,{int:500,agi:500,spr:500});
  b.intent=10000;b.mp=147;earnArrows(p,m,10);assert.equal(b.mp,150);
  b.mp=120;m.rush=true;bowUpkeep(p,1,['bowRush']);close(b.mp,123.25);
  assert.equal(displayed(p).manaRate,'+3.25/秒');assert.equal(displayed(p).manaValue,'123 / 150');
  assert.equal(arrowScale,.25);assert.equal(twelveInheritance,.5);
  markSuns(p,m,s.floor.enemies);close(m.sun.power,11000);assert.equal(b.intent,0);
});
test('召喚師原有加成不重複計入刀弓配點',()=>{
  const p=contractTrial(9).hero,power=heroAttackPower(p);
  Object.assign(p.attributes.spent,{str:500,agi:500,vit:500});
  assert.equal(martialTempo(p),1);assert.equal(martialHealth(p),0);
  assert.equal(heroAttackPower(p),power);assert.doesNotMatch(attributeEditor(p),/martialPreview/);
});
