import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP } from '../src/data.js';
import { step } from '../src/game.js';
import { metroTrial } from '../src/metro-trial.js';
import { adamCast, adamHP } from '../src/adam-data.js';
import { divineArts } from '../src/divine-data.js';
import { godSwitch, validDivine, divineClock } from '../src/divine-state.js';
import { godScene, godContext, godUpdate, sagePinned, sageCounter } from '../src/divine-combat.js';
import { sageFocus, sageForce, staffPower, finalPower } from '../src/wukong-data.js';
import { raidDamage } from '../src/raid.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { fieldTrial } from '../src/disaster-trial.js';
import { surveyPanel } from '../src/disaster-ui.js';
import { errandStories } from '../src/errand-data.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';

const quiet=()=>{},fixed=()=>.99;
function setup(form=3) {
  const s=metroTrial(new URLSearchParams({job:'medium',mode:'boss',god:'wukong',form}));
  const p=s.hero,z=s.floor.rooms[0],o=z.enemies[0],a=p.divine;
  z.active=true;
  return {s,p,z,o,a,b:s.elevator.metropolis};
}
// 隔離同伴傷害與階段轉換，用高血量目標核對一次揮棍的各段與保底。
function capture(form=3,random=fixed) {
  const t=setup(form),events=[];
  t.o.hp=t.o.max=3e12;
  const frame=(key,attack=false)=>{
    const c=godContext(t.s,STEP,quiet,random,(o,amount,cue,source,crit,auth,low,shred)=>{
      events.push({o,amount,source,crit,auth,low,shred});
      o.hp-=Math.max(amount,low);
    });
    if(key) c.castDivine(key);
    godUpdate(c,attack);
    return c;
  };
  return {...t,frame,events};
}
test('悟空試打預覽滿編，時間與亞當生命不先扣，其他請神使入口仍為凡人',()=>{
  const {p,a,b}=setup();
  assert.equal(godScene(p).t,0);
  assert.equal(a.wu.count,72);assert.equal(a.left,180);assert.equal(b.hp,adamHP);
  const other=metroTrial(new URLSearchParams({job:'medium',mode:'boss'}));
  assert.equal(other.hero.divine.form,0);
  assert.equal(divineArts.gdChange.name,'定海一棒');
  assert.equal(divineArts.gdChange.seconds,10);
  assert.equal(p.career.slots[3],'gdChange');
});
test('成神 I 落地前零傷，中心 73000 倍，擊殺與貢獻只計實扣',()=>{
  const {p,s,b}=setup(),events=[];
  const emit=(kind,line,x,y,color,e)=>{if(e?.amount)events.push(e);};
  assert.deepEqual([1,2,3].map(f=>staffPower(f,72)),[100,500,73000]);
  for(let i=0;i<24;i++) step(s,{fourth:i===0},STEP,emit,fixed);
  assert.equal(b.hp,adamHP);
  step(s,{},STEP,emit,fixed);
  assert.equal(b.hp,0);assert.equal(b.score['p'+p.id],adamHP);
  assert.equal(events.filter(e=>e.source==='hero').length,1);
  assert.equal(Math.round(events.find(e=>e.source==='hero').amount),2642016000);
  assert.ok(p.career.timers.gdChange>9);
});
test('演神 I 鎮壓兩秒確實暫停亞當的讀條，期滿繼續同一招',()=>{
  const {s,p,o,z}=setup(1);
  const tick=keys=>step(s,keys||{},STEP,quiet,fixed);
  tick({fourth:true});
  for(let i=1;i<24;i++) tick();
  const cast=o.cast=adamCast(o.hp,0,o.x,p.x,z.left,z.right);
  tick();assert.ok(sagePinned(p,o));
  const left=cast.left;
  for(let i=0;i<116;i++) tick();
  assert.equal(cast.left,left);
  for(let i=0;i<8;i++) tick();
  assert.ok(!sagePinned(p,o));assert.ok(cast.left<left);
});
test('定海震波按距離和境界命中，破防按比例扣減護盾，百分比傷害不增幅',()=>{
  for(const form of [1,2,3]) {
    const {frame,z,o,events}=capture(form);
    const rival={...o,x:o.x+180},far={...o,x:o.x+510};
    z.enemies.push(rival,far);
    frame('gdChange');
    for(let i=0;i<24;i++) frame();
    assert.equal(events.length,form+1);
    assert.ok(events.every(e=>e.shred===[0,.2,.5,1][form]));
    assert.equal(events.filter(e=>e.o===o).length,2);
  }
  const d={room:{shield:true}},o={hp:200},hit=raidDamage(d,quiet);
  assert.deepEqual([0,.2,.5,1].map(n=>Number(hit.mitigate(o,100,'god',n,true).toFixed(1))),[76,80.8,88,100]);
  assert.equal(hit.mitigate(o,100,'percent',1,true),100);
  d.room.mirrors=1;
  assert.equal(hit.mitigate(o,100,'god'),0);
  assert.equal(hit.mitigate(o,100,'god',0,true),100);
});
test('成神普攻三棍與分身 216 棍批次命中，分身不複製生命保底，棍雨不遞迴',()=>{
  const {frame,a,events}=capture();
  frame(null,true);
  assert.equal(events.length,2);
  assert.equal(events[0].low,3*3e12*.002);
  assert.equal(events[1].low,0);
  assert.ok(Math.abs(events[1].amount/events[0].amount-72*1.015)<1e-6);
  assert.deepEqual(a.wu,{count:72,fight:219,rain:19});
  for(let i=0;i<17;i++) frame();
  assert.equal(events.length,3);
  assert.equal(events[2].low,2*108*3e12*.002);
  assert.deepEqual(a.wu,{count:72,fight:219,rain:19});
});
test('演神及化神命中生出分身，滿編拔毛成兵改四輪群猴亂舞，筋斗雲可穿敵',()=>{
  for(const form of [1,2]) {
    const {p,o,a,frame,events}=capture(form,()=>0);
    o.x=p.x+88;
    frame('gdCloud');assert.ok(p.x>o.x);assert.equal(a.wu.count,1);
    frame('gdArmy');assert.equal(a.wu.count,form===1?5:14);
    for(let i=0;i<form;i++) frame('gdArmy');
    assert.equal(a.wu.count,form===1?8:36);
    const before=events.length;
    frame('gdArmy');
    for(let i=0;i<15;i++) frame();
    assert.equal(events.length-before,4);
  }
});
test('火眼金睛看破蓄力，不滅金身受擊後下一次更新反擊',()=>{
  const {o,p,frame,events}=capture();
  const c=frame();c.strike(o,1);o.wind=1;c.strike(o,1);
  assert.deepEqual(events.map(v=>v.crit),[false,true]);
  sageCounter(p,o);assert.equal(events.length,2);
  frame();assert.equal(events.length,3);assert.equal(events[2].source,'status');
  frame();assert.equal(events.length,3);
});
test('成神定身法封住亞當三秒並結算棍印一次，低境界無法封住亞當',()=>{
  for(const form of [1,2,3]) {
    const {p,o,frame,events}=capture(form);
    o.max=adamHP;
    const c=frame('gdStop',true);assert.equal(sagePinned(p,o),form===3);
    if(form!==3) continue;
    assert.ok(events[0].crit);assert.equal(c.mark(o).marks,219);
    for(let i=0;i<182;i++) frame();
    assert.equal(c.mark(o).marks,0);assert.ok(!sagePinned(p,o));
    assert.equal(events.filter(e=>e.source==='status').length,1);
  }
});
test('大鬧天宮三次群擊後才揮下 21600 倍收尾，合體保留原分身',()=>{
  const {frame,a,events}=capture();
  frame('gdGiant');
  for(let i=0;i<62;i++) frame();
  assert.equal(events.length,6);
  const force=sageForce(a);frame();
  assert.equal(finalPower(72),21600);
  const last=events.filter(e=>e.source==='finish');
  assert.equal(last.length,1);
  assert.equal(Math.round(last[0].amount),Math.round(36192*21600*force));
  assert.equal(a.wu.count,72);
});
test('切境保留鬥戰層數並限制實際加成，送神清空，不影響原配招',()=>{
  const {p,a}=setup();
  a.wu.fight=6000;
  for(const f of [1,2,3]) {
    assert.equal(godSwitch(p,'wukong',f,true),'');
    assert.equal(sageFocus(a),[0,500,3000,6000][f]);
    assert.ok(validDivine(p));
  }
  divineClock(p,30,quiet);assert.equal(a.wu,null);
  assert.equal(p.career.slots[3],'gdChange');
});
test('舊存檔沒有悟空欄位時自動接續，新存檔保存分身和鬥戰，異常值不通過',()=>{
  const {p,a,s}=setup(),mem=trialStore(),db=storage(()=>mem,assert.fail);
  delete a.wu;p.career.timers.gdChange=4;
  assert.ok(db.write(s));
  const next=db.read();
  const c=godContext(next,STEP,quiet,fixed,quiet);
  assert.equal(c.a.wu.count,72);assert.equal(next.hero.career.timers.gdChange,4);
  c.a.wu.fight=124;c.a.wu.rain=24;
  assert.ok(db.write(next));assert.deepEqual(db.read().hero.divine.wu,c.a.wu);
  for(const bad of [{count:73},{rain:100},{fight:-1},{count:1.3}]) {
    a.wu={...c.a.wu,...bad};assert.equal(validDivine(p),false);
  }
});
test('二樓任務、課程與按鍵指引同步教學定海一棒',()=>{
  const text=floorCourses.find(c=>c.n===2).steps.map(t=>t.text).join('');
  for(const line of [errandStories[2].ask,text,noteAction(setup().s,{id:'keys'}).line]) assert.match(line,/定海一棒/);
});
test('持有悟空面具即可提前辨識訪客與規則，不會替玩家完成互動',()=>{
  const s=fieldTrial('outbreak',17,1),d=s.floor.disaster;
  s.elevator.radar=0;d.linked=false;s.floor.elapsed=0;
  const guide=()=>surveyPanel(s,{row:(key,value)=>key+' '+value,intro:t=>t,sectionTitle:t=>t,action:()=>''});
  assert.match(guide(),/身分不明/);
  s.hero.divine=setup(0).a;s.hero.divine.owned=['wukong'];
  assert.doesNotMatch(guide(),/身分不明/);
  assert.match(guide(),/75 秒替換/);
  assert.ok(!d.met && !d.linked);
});
test('定海一棒蓄力時換神，原本鎖定的攻擊不會殘留',()=>{
  const {o,p,frame}=capture();
  frame('gdChange');assert.equal(godSwitch(p,'yang',1,true),'');
  for(let i=0;i<25;i++) frame();
  assert.ok(!sagePinned(p,o));assert.equal(p.divine.wu,null);
  assert.ok(!godScene(p).pillar);
});
