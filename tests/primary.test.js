import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP } from '../src/data.js';
import { step, start } from '../src/game.js';
import { storage } from '../src/save.js';
import { readyTrial, replaceTrial, trialStore, trialSkills } from '../src/contract-trial.js';
import { primarySlot, syncTalentArts } from '../src/skill-bar.js';
import { equippedArt, equipArt, removeArt, beginArt, defaultJobArts, remaining } from '../src/careers.js';
import { newArrival, routeAction } from '../src/routes.js';
import { purchaseFashion, changeLook } from '../src/fashion.js';
import { packHint } from '../src/summon-ui.js';
import { fixtureJob, jobScreen, employed } from './role-fixture.js';

const press={attack:true,attackStart:true};
const reload=s=>{
  const store=trialStore(),open=()=>storage(()=>store,assert.fail);
  assert.ok(open().write(s));
  const copy=open().read();
  assert.deepEqual(copy,s);
  return copy;
};

test('首趟不能替換 J，四職及舊職業就職後都可換招、儲存、還原普攻',()=>{
  for(let i=0;i<9;i++) {
    const s=start(()=>.31),p=s.hero;
    assert.equal(equipArt(p,primarySlot,'wave'),false);
    jobScreen(s);
    assert.ok(fixtureJob(s,i));
    for(const cmd of ['route-0','start']) assert.ok(newArrival(s,cmd));
    const base=p.career.slots.slice();
    assert.equal(equippedArt(reload(s).hero,primarySlot),null);
    assert.ok(routeAction(s,'equip-5-'+base[0]));
    const q=reload(s).hero;
    assert.equal(equippedArt(q,primarySlot),base[0]);
    assert.equal(q.career.slots[0],null);
    assert.ok(defaultJobArts(q));
    assert.deepEqual(q.career.slots,base);
    assert.ok(!Object.hasOwn(q.career,'primary'));
    assert.ok(routeAction(s,'clearArt-5'));
    assert.equal(equippedArt(p,primarySlot),null);
    step(s,{attack:true},STEP);
    assert.ok(p.swing>0);
  }
});

test('J 施放一次，長按、冷卻或魔力不足不重複施法也不偷打普攻',()=>{
  const s=readyTrial(4),p=s.hero,events=[];
  const run=i=>step(s,i,STEP,(kind,label)=>events.push([kind,label]));
  assert.ok(equipArt(p,primarySlot,'rage'));
  run(press);
  assert.ok(remaining(p,'rage')>0);
  assert.equal(events.filter(([kind])=>kind==='place').length,1);
  events.length=0;
  for(let i=0;i<40;i++) run({attack:true});
  assert.equal(p.swing,0);
  assert.ok(!events.some(([kind])=>['note','place','swing'].includes(kind)));
  run(press);
  assert.match(events.at(-1)[1],/充能/);
  p.career.timers.rage=0;p.pack.mp=0;
  run(press);
  assert.ok(events.some(([,msg])=>msg==='魔力不足'));
  assert.equal(p.swing,0);
});

test('J 和 U 交換保留冷卻，同階重試保留雙鍵及空位，切轉回預設',()=>{
  const s=readyTrial(4),p=s.hero;
  assert.ok(equipArt(p,primarySlot,'infuse'));
  step(s,press,STEP);
  const cd=remaining(p,'infuse');
  assert.ok(cd && p.pack.infuse);
  assert.ok(equipArt(p,primarySlot,'rage'));
  assert.equal(equippedArt(p,2),'infuse');
  assert.equal(remaining(reload(s).hero,'infuse'),cd);
  assert.ok(p.pack.infuse);
  replaceTrial(s,4);
  assert.equal(equippedArt(s.hero,primarySlot),'rage');
  assert.equal(equippedArt(s.hero,2),'infuse');
  removeArt(s.hero,2);
  replaceTrial(s,4);
  assert.equal(equippedArt(s.hero,2),null);
  assert.equal(equippedArt(s.hero,primarySlot),'rage');
  replaceTrial(s,0);
  assert.deepEqual(s,readyTrial(0));
  assert.ok(trialSkills(s.hero).some(d=>d.key==='rallyPack'));
});

test('J 可開啟萬靈契約或指定覺醒目標，解除配置會停止持續技',()=>{
  const s=readyTrial(9),p=s.hero;
  for(const key of ['summon','awaken']) {
    assert.ok(equipArt(p,primarySlot,key));
    if(key==='summon') assert.match(packHint(p),/按 J/);
    const events=[];
    step(s,press,STEP,(kind,msg)=>events.push([kind,msg]));
    assert.ok(events.some(([kind,msg])=>kind==='contract' && msg===key));
  }
  assert.equal(beginArt(p,primarySlot,()=>{},{id:10}),'awaken');
  assert.ok(p.pack.units[10].awake>0);
  equipArt(p,primarySlot,'infuse');
  step(s,press,STEP);
  assert.ok(p.pack.infuse);
  removeArt(p,primarySlot);
  assert.ok(!p.pack.infuse);
});

test('J 的時裝覆蓋可讀檔和拆套，天賦消失後恢復原普攻',()=>{
  const s=employed(start(()=>.31)),p=s.hero;
  equipArt(p,primarySlot,'wave');
  const suit=changeLook(purchaseFashion(s,'fox'),{hat:'fox',suit:'fox',back:'fox'});
  assert.ok(equipArt(suit.hero,primarySlot,'foxfire'));
  const copy=reload(suit);
  assert.equal(equippedArt(copy.hero,primarySlot),'foxfire');
  assert.equal(equippedArt(changeLook(copy,s.hero.look).hero,primarySlot),'wave');
  p.traits=[0];
  assert.ok(equipArt(p,primarySlot,'sprint'));
  p.traits=[1];syncTalentArts(p);
  assert.equal(equippedArt(p,primarySlot),null);
});

test('拒絕重複、未學、非字串及未就職的 J 資料，不覆寫舊檔',()=>{
  for(const value of ['summon','awaken','unknown',null,['infuse']]) {
    const s=readyTrial(0);
    s.hero.career.primary=value;
    const db=storage(()=>({getItem:()=>JSON.stringify({version:14,state:s}),setItem:assert.fail}),()=>{});
    assert.equal(db.read(),null);
    assert.equal(db.write(readyTrial(0)),false);
  }
  const fresh=start(()=>.31);
  fresh.hero.career.primary='wave';
  assert.equal(storage(()=>trialStore(),()=>{}).write(fresh),false);
});
