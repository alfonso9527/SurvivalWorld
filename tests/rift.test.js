import test from 'node:test';
import assert from 'node:assert/strict';
import { riftTrial } from '../src/rift-trial.js';
import { riftTarget, validRift, riftTick, riftZones, riftGoal } from '../src/rift.js';
import { fieldTrial } from '../src/disaster-trial.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { STEP, BASE, floorState } from '../src/data.js';
import { step, successor } from '../src/game.js';
import { godSwitch } from '../src/divine-state.js';
import { area } from '../src/regions.js';
import { portal, interact, openFloor } from '../src/expedition.js';
import { exchangeFloor } from '../src/floor-log.js';
import { grantSigil, validSigils, sigilChange, sigilLimit, sigilDiff } from '../src/sigil.js';
import { gearBonus } from '../src/equipment.js';
import { handleKeys, steerHero } from '../src/handling.js';
import { soulBook, soulSpec, validSoulSpec } from '../src/soul-index.js';
import { riftHint } from '../src/outpost-hint.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';
const quiet=()=>{},yes=()=>true;
const demo=(job='blade',zone=0,tier=0)=>riftTrial(new URLSearchParams({job,zone,tier}));
function read(s) {
  const mem=trialStore(),db=storage(()=>mem,assert.fail);
  assert.ok(db.write(s));const t=db.read();assert.deepEqual(t,s);return t;
}

test('外出短按小跳、長按完整起跳。向下穿台不會吃到離台寬限',()=>{
  function apex(held) {
    const s=demo();let top=BASE;
    for(let t=0;t<60;t++) {
      step(s,{jump:!t,jumpHeld:t<held},STEP);
      top=Math.min(top,s.hero.y);
    }
    return BASE-top;
  }
  assert.ok(apex(1)>18 && apex(1)<45);assert.ok(apex(35)>88);
  const s=demo(),p=s.hero;
  p.x=746;p.y=140;p.grounded=true;
  step(s,{jump:true,down:true},STEP);
  assert.ok(p.y>140 && p.vy>0 && !p.grounded);
});
test('轉身與急停距離、普通 J 短按只補一次，換區與自訂普攻不殘留',()=>{
  const p={vx:179,swing:.091,grounded:true},a={};
  steerHero(p,-180,-1,STEP);assert.ok(p.vx<120);
  for(let n=0;n<3;n++) steerHero(p,0,0,STEP);
  assert.equal(p.vx,0);
  for(const [field,ordinary,fires] of [[a,true,1],[a,false,0],[{},true,0]]) {
    p.swing=.091;
    handleKeys(p,a,{attack:true,attackStart:true},STEP,ordinary,false);
    let count=0;
    for(let n=0;n<11;n++){
      p.swing=Math.max(0,p.swing-STEP);
      if(handleKeys(p,field,{},STEP,true,false).i.attack) count++;
    }
    assert.equal(count,fires);
  }
});
test('正式開門新增裂隙，主線門、寶庫、舊版已開地圖及教學不受影響',()=>{
  for(const id of ['market','warehouse','twilight','fallout','frost','flood','dunes','outbreak']) {
    const s=fieldTrial(id,17,0),f=s.floor;
    f.n=12;const before=structuredClone(f.sites);
    step(s,{door:true},STEP);
    if(id==='outbreak') assert.ok(!f.rift);
    else {
      assert.ok(f.rift);assert.deepEqual(f.sites.slice(1),before);
      s.hero.x=424;assert.equal(portal(s).to,f.rift.room);
      step(s,{door:true},STEP);assert.equal(f.room,f.rift.room);
      assert.match(riftGoal(f,s.hero),/西塔/);
    }
    read(s);
  }
  for(const s of [fieldTrial('market',17,0),fieldTrial('market',17,0,true)]){
    s.floor.open=true;if(s.floor.started) s.floor.n=12;
    openFloor(s,()=>.4);assert.ok(!s.floor.rift);
  }
});
test('七職 0～9 階試演保留職業、獵場階級與隨機狀態',()=>{
  for(const [i,job] of ['summoner','blade','archer','assassin','blood','reaper','medium'].entries()) {
    for(let t=0;t<=9;t++) {
      const s=read(demo(job,t%3,t));
      assert.equal(s.hero.career.job,5+i);assert.equal(s.floor.exploration.tier,t);
      assert.equal(s.floor.rift.family,t%3);
      if(job==='medium') assert.equal(s.hero.rank,1);
    }
  }
});
test('未登塔與未清怪不能開門，不能從地面拿星，封印與首領狀態可驗證',()=>{
  const s=demo(),p=s.hero,f=s.floor,r=f.rift;
  p.x=746;assert.ok(!riftTarget(s));
  p.x=1310;step(s,{door:true},STEP);assert.equal(r.open,false);
  r.mask=3;step(s,{door:true},STEP);assert.equal(r.open,false);
  r.open=true;assert.equal(validRift(f),false);r.open=false;
  r.mask=8;assert.equal(validRift(f),false);
  r.mask=3;r.claimed=true;assert.equal(validRift(f),false);
});
test('三種首領標示和命中範圍共用，地浪能跳過，雙月中央安全',()=>{
  for(let i=0;i<3;i++) {
    const s=demo('blade',i),p=s.hero,f=s.floor,r=f.rift;
    r.mask=3;area(f).enemies=[];p.x=1310;
    step(s,{door:true},STEP);assert.equal(r.beat,i);
    assert.ok(read(s).floor.rift.open);
    let hits=0;
    r.clock=1.01;riftTick(s,.015,()=>hits++,quiet);
    assert.equal(r.aim,p.x);
    if(i===0) p.x+=100;
    if(i===1) p.y=190;
    riftTick(s,1,()=>hits++,quiet);
    assert.equal(hits,0);
    r.beat=i;r.clock=.05;p.y=BASE;p.x=riftZones(r)[0][0];
    riftTick(s,.1,()=>hits++,quiet);
    assert.equal(hits,1);
    const soul=soulSpec(area(f).enemies[0],0);
    assert.ok(validSoulSpec(soul));assert.equal(soul.grade,2);
    assert.ok(soulBook().some(d=>d.name===soul.name && d.id===soul.id));
    assert.ok(soul.moves.length>=5);
  }
});
test('獨立星印可比較、鑑定、強化、替換、分解，寫入失敗不耗材，舊裝備不改',()=>{
  const s=demo(),p=s.hero,wear=structuredClone(p.wear);
  grantSigil(p,0,0,true);
  const first=structuredClone(p.sigils);
  assert.equal(gearBonus(p,'speed'),12);
  assert.match(sigilChange(s,'sigil-raise-1',()=>false),/失敗/);assert.deepEqual(p.sigils,first);
  assert.ok(sigilChange(s,'sigil-raise-1',yes));assert.equal(gearBonus(p,'speed'),16);
  assert.ok(sigilChange(s,'sigil-wake-1',yes));assert.equal(gearBonus(p,'reach'),9);
  assert.equal(sigilChange(s,'sigil-wake-1',yes),'');
  assert.equal(sigilChange(s,'sigil-scrap-1',yes),'');
  assert.match(sigilChange(s,'sigil-raise-1',yes),/不足/);
  grantSigil(p,112,2,false);assert.match(sigilDiff(p.sigils.items[1],p.sigils.items[0]),/移速 -16/);
  assert.ok(sigilChange(s,'sigil-equip-2',yes));assert.equal(gearBonus(p,'speed'),0);
  assert.ok(sigilChange(s,'sigil-scrap-1',yes));assert.equal(sigilChange(s,'sigil-scrap-1',yes),'');
  assert.deepEqual(p.wear,wear);assert.deepEqual(read(s).hero.sigils,p.sigils);
  assert.ok(!validSigils({...p.sigils,on:999}));
  assert.ok(!validSigils({...p.sigils,items:p.sigils.items.concat(p.sigils.items)}));
  s.dead=true;successor(s,()=>.4);assert.ok(!s.hero.sigils);
});
test('星印容量不足會留在寶匣，回訪與重讀不能重領',()=>{
  const s=demo(),p=s.hero,f=s.floor,r=f.rift;
  for(let i=0;i<sigilLimit;i++) grantSigil(p,i,0,false);
  area(f).enemies=[];r.open=r.won=true;r.mask=7;
  p.x=2240;const o=riftTarget(s);
  interact(s,o,quiet);assert.equal(r.claimed,false);
  sigilChange(s,'sigil-scrap-2',yes);interact(s,o,quiet);
  assert.equal(r.claimed,true);
  const before=structuredClone(p.sigils);interact(s,o,quiet);assert.deepEqual(p.sigils,before);
  s.hero.x=140;f.room=-1;s.floor=exchangeFloor(s,floorState(13),[]);
  const t=read(s);t.floor=exchangeFloor(t,null,[],12);t.floor.room=t.floor.rift.room;t.hero.x=2240;
  assert.ok(!riftTarget(t));assert.deepEqual(read(t).hero.sigils,before);
});
test('教學、回顧與第十層交接都含雙塔玩法',()=>{
  const t=floorCourses[7].steps.find(o=>o.id==='navigation');
  for(const line of [t.text,noteAction(fieldTrial('market',17,0),t).line,errandStories[10].end]) assert.ok(line.includes(riftHint));
});

// 從出口開始使用遊戲輸入跑圖，全程不搬移角色、不直接扣血、不跳過封印。
for(const job of ['blade','archer','summoner','assassin','reaper','medium','blood']) {
  test('三座 0 階裂隙可從進場一路通關並帶星印回原街 · '+job,()=>{
    for(const zone of [0,1,2]) {
      const s=demo(job,zone),p=s.hero,f=s.floor,r=f.rift,a=area(f);
      if(p.divine) assert.equal(godSwitch(p,p.divine.god,1),'');
      const tick=i=>{
        step(s,i,STEP,quiet,()=>.4);
        assert.ok(!s.dead);
      };
      function move(x,jump=false,attack=false) {
        for(let i=0;i<275;i++) {
          const dx=x-p.x;
          if(i>3 && Math.abs(dx)<12 && p.grounded && Math.abs(p.vx)<1) break;
          tick({axis:Math.abs(dx)>8?Math.sign(dx):0,jump:!i && jump,jumpHeld:jump,attack});
        }
      }
      function use(k) {
        assert.equal(portal(s)?.key,k);
        tick({door:true});read(s);
      }
      function fight() {
        for(let i=0;i<1300;i++) {
          const m=a.enemies.find(o=>o.elite && Math.abs(o.x-p.x)<408);
          if(!m) break;
          const dx=m.x-p.x;
          tick({axis:Math.abs(dx)>(p.bow?205:39)?Math.sign(dx):0,attack:true,attackStart:!i,
            skill:!!p.bow && i%35===0,fourth:!!p.bow && i%100===0,jump:!!p.bow && m.wind>0 && m.wind<.35});
        }
      }
      move(525);move(619,true);move(745,true);use(1);tick({down:true});move(790,false,true);fight();
      move(895);move(986,true);move(1118,true);use(2);tick({down:true});move(1220,false,true);fight();
      move(1360);move(1465,true);move(1590,true);use(4);tick({down:true});move(1310);use(8);
      fight();assert.ok(r.won);
      if(p.legion) assert.ok(p.legion.souls.some(o=>o.d.id==='rift'+zone+'-king'));
      move(2240);use(32);move(2400);use(64);tick({door:true});read(s);
      assert.equal(f.room,-1);assert.equal(p.sigils.items.length,1);assert.equal(p.sigils.items[0].grade,2);
    }
  });
}
