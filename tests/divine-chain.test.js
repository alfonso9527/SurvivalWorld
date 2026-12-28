import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP } from '../src/data.js';
import { step } from '../src/game.js';
import { metroTrial } from '../src/metro-trial.js';
import { masks, godById } from '../src/divine-data.js';
import { godTraits, traitBook } from '../src/divine-traits.js';
import { traitCount, warTempo } from '../src/divine-chain.js';
import { godContext, godUpdate, godScene } from '../src/divine-combat.js';
import { maskCommand, labMask } from '../src/divine-ui.js';
import { raidHit } from '../src/raid.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { errandStories } from '../src/errand-data.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';

const quiet=()=>{},fixed=()=>.99;
function trial(god,form=3) {
  const s=metroTrial(new URLSearchParams({job:'medium',mode:'boss',god,form}));
  const p=s.hero,z=s.floor.rooms[0],o=z.enemies[0],a=p.divine;
  z.active=true;
  return {s,p,z,o,a};
}
// 假人保留亞當的生命上限供保底使用，另提高可扣血量以量測每一段未截斷傷害。
function dummy(id,form=3) {
  const t=trial(id,form),events=[];
  t.o.hp=1e14;
  const tick=(key=null,attack=false)=>{
    const c=godContext(t.s,STEP,quiet,fixed,(o,n,cue,source,critical,auth,min)=>{
      events.push({o,n,source,min,auth});o.hp-=Math.max(n,min);
    });
    if(key) c.castDivine(key);
    godUpdate(c,attack);
    return c;
  };
  const wait=n=>{for(let i=0;i<n;i++) tick();};
  return {...t,tick,wait,events};
}
test('五神滿血討伐支援凡人與三境，試演不扣時且技能、冷卻與存檔相容',()=>{
  for(const g of masks) for(const form of [0,1,2,3]) {
    const {s,a,p}=trial(g.id,form);
    assert.equal(a.god,g.id);assert.equal(a.form,form);assert.equal(a.weapon,g.id);
    assert.deepEqual(p.career.slots.slice(0,4),g.arts.slice(0,4));
    if(form) assert.equal(godScene(p).t,0);
    p.career.timers[g.arts[0]]=1.25;
    const mem=trialStore(),db=storage(()=>mem,assert.fail);
    assert.ok(db.write(s));assert.deepEqual(db.read(),s);
  }
  for(const [id,f] of [['fake',1],['yang',4],['xing',-1],['guan',1.2]]) assert.equal(trial(id,f).a.form,0);
});
test('四位神明各有五個被動，萬神錄及第二層任務、筆記、回顧一致',()=>{
  const text=floorCourses.find(c=>c.n===2).steps.map(t=>t.text).join('');
  for(const id of Object.keys(godTraits)) {
    const t=godTraits[id],s=trial(id).s;
    for(let f=1;f<=3;f++) {
      const list=t.info(t.ranks[f-1]);assert.equal(new Set(list.map(([name])=>name)).size,5);
      for(const [name] of list) assert.ok(traitBook(id,f).includes(name));
    }
    for(const line of [errandStories[2].ask,text,noteAction(s,{id:'keys'}).line]) assert.ok(line.includes(t.name));
  }
});
test('凡人借招、空揮、免傷與重複命中屍體都不觸發新被動',()=>{
  for(const id of Object.keys(godTraits)) {
    const {p,s,o,a}=trial(id,0);
    o.x=p.x+50;
    const c=godContext(s,STEP,quiet,fixed,(m,n)=>{m.hp-=n;});
    c.connect('J',o,1,'hero',false,{charge:1});
    assert.equal(traitCount(a,c.m),0);
    labMask(p,id,2);
    const d=godContext(s,STEP,quiet,fixed,quiet);
    d.connect('J',o,1,'hero',false,{charge:1});
    o.hp=0;d.connect('J',o,1,'hero',false,{charge:1});
    assert.equal(traitCount(a,d.m),0);
    assert.equal(d.m.fx.length,0);
  }
});
test('楊戩天印分敵人累積，三尖與八九分形追擊不再生印，天罰逐一結算',()=>{
  const {tick,z,o,events,wait}=dummy('yang');
  const other={...o,x:o.x+160};z.enemies.push(other);
  const c=tick('gdEye');
  assert.equal(c.mark(o).stacks,15);assert.equal(c.mark(other).stacks,10);
  tick('gdBody');tick('gdFlash');wait(13);
  assert.equal(c.mark(o).stacks,23);
  assert.ok(c.m.fx.some(v=>v.key==='spear'));assert.ok(c.m.fx.some(v=>v.key==='twinSpear'));
  tick('gdHound');assert.equal(c.mark(o).stacks,24);
  // 隔離本次結算，避免末段之後的新一輪神犬追咬重新留印。
  c.m.spirit=c.m.t+2;tick('gdRay');wait(41);
  const ends=events.filter(e=>e.source==='finish');
  assert.equal(ends.length,2);
  assert.ok(ends[0].n>ends[1].n);
  assert.equal(c.mark(o).stacks,0);assert.equal(c.mark(other).stacks,0);
  assert.ok(ends.every(e=>e.min===600000 && e.auth==='pierce'));
});
test('哪吒滿九瓣穿雲不消耗，混天綾強化火蓮，六次命中只觸發一次迴擊',()=>{
  const {tick,o,p,events,wait}=dummy('nezha');
  o.x=p.x+100;
  const c=tick('gdSilk');
  assert.equal(c.mark(o).stacks,7);
  assert.equal(c.m.fx.filter(e=>e.key==='ringEcho').length,1);
  tick('gdRing');wait(6);tick('gdWheel');wait(18);
  assert.ok(c.m.fx.some(e=>e.key==='twinWheel'));assert.equal(c.mark(o).stacks,9);
  tick('gdLotus');wait(50);
  const ends=events.filter(e=>e.source==='finish');
  assert.equal(ends.length,1);
  assert.equal(Math.round(ends[0].n),36192*570*9*1.5);
  assert.equal(ends[0].min,600000);assert.equal(c.mark(o).stacks,0);
});
test('關羽衝過多名敵人只得一魂，拖刀回斬湊滿三魂，威壓和附刃各自生效',()=>{
  const {tick,z,o,p,events,wait}=dummy('guan');
  o.x=p.x+120;z.enemies.push({...o,x:o.x+18});
  const c=tick('gdHorse');assert.equal(c.m.souls,1);
  tick('gdReturn');tick('gdFear');tick('gdDragon');wait(25);
  assert.equal(c.m.souls,3);
  assert.ok(c.m.fx.some(e=>e.key==='dragonFang'));
  tick('gdDuel');wait(38);
  assert.equal(c.m.souls,0);
  const ends=events.filter(e=>e.source==='finish');
  assert.equal(ends.length,1);
  assert.equal(Math.round(ends[0].n),Math.round(36192*2.2*1.4*1.25*940*3));
});
test('關羽蓄勢門檻隨境界改變，鬆手出刀後才集魂',()=>{
  for(const form of [1,2,3]) {
    const {tick,o,p}=dummy('guan',form);o.x=p.x+70;
    for(let n=0;n<24;n++) tick(null,true);
    assert.ok(!godScene(p).souls);
    const c=tick();assert.equal(c.m.souls||0,form===3?1:0);
  }
});
test('關羽新追擊仍走原有 20% 斬殺線，斬殺不疊加保底',()=>{
  const {tick,o,p,events}=dummy('guan');o.hp=o.max*.2+1;
  tick('gdHorse');assert.ok(o.hp<=0);
  const end=events.filter(v=>v.auth==='execute');
  assert.equal(end.length,1);assert.equal(end[0].min,0);assert.equal(p.divine.force,100);
});
test('刑天迎擊限頻且不扣血，戰意提升攻速有限，戰吼與戰鼓疊加後落斧保留戰意',()=>{
  const {tick,a,o,p,wait,events}=dummy('xing'),hp=p.hp;
  const c=tick();const start=a.will;
  for(let i=0;i<4;i++) raidHit(p,o,50,false,quiet);
  assert.equal(p.hp,hp);assert.equal(a.will,start+20);
  wait(28);raidHit(p,o,50,false,quiet);assert.ok(a.will>=40);
  tick('gdCry');const before=a.will;
  tick('gdRam');assert.ok(a.will>=before+4);
  tick('gdSpin');wait(26);assert.ok(c.m.fx.some(v=>v.key==='warDrum'));
  assert.ok(warTempo(a)>1);
  tick('gdEnd');const held=a.will;wait(32);
  assert.ok(a.will>held);assert.equal(events.filter(e=>e.source==='finish').length,1);
  a.will=999;assert.equal(warTempo(a),2);
});
test('同一神明切換境界保留印記，暫停時換神再切回也不能帶回舊追擊',()=>{
  const {tick,a,p,s,o,wait}=dummy('yang'),c=tick('gdEye');
  tick('gdRay');assert.ok(c.m.waves.length);
  assert.equal(maskCommand(s,'form-2',true,quiet),'');
  assert.ok(traitCount(a,godScene(p))>0);
  assert.ok(labMask(p,'guan',2));assert.ok(labMask(p,'yang',2));
  assert.notEqual(godScene(p),c.m);
  assert.equal(traitCount(a,godScene(p)),0);
  const hp=o.hp;wait(17);
  assert.ok(o.hp<hp);
  assert.ok(!godScene(p).waves.length);
  assert.ok(!godScene(p).fx.some(e=>e.key==='verdict'));
});
test('四神成神連招走正式按鍵和亞當討伐結算，貢獻不超過實扣',()=>{
  for(const [id,keys] of Object.entries({yang:'KILUO',nezha:'LKIUO',guan:'KLUIO',xing:'ULIKO'})) {
    const {s,p}=trial(id),b=s.elevator.metropolis;
    for(let i=0;i<210 && b.hp;i++) {
      const k=keys[i/27],input=k?{[['skill','second','third','fourth','fifth']['KLUIO'.indexOf(k)]]:true}:{};
      step(s,input,STEP,quiet,fixed);
    }
    assert.equal(b.hp,0,godById[id].name);
    assert.ok(b.score['p'+p.id]>0);
    assert.ok(Object.values(b.score).reduce((sum,n)=>sum+n,0)<=3e8+.001);
    assert.equal(p.divine.incense,3000);
  }
});
