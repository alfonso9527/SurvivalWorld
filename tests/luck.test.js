import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step, successor } from '../src/game.js';
import { STEP, monster, floorState } from '../src/data.js';
import { storage } from '../src/save.js';
import { newArrival, prepareRecreation, routeAction } from '../src/routes.js';
import { rollAttributes, pointsLeft, luckOf, validAttributes, adjustAttributes, commitAttributes } from '../src/attributes.js';
import { attributeEditor } from '../src/attribute-ui.js';
import { promptFor } from '../src/hud.js';
import { effectiveChance, chanceFromLuck, luckyRoll } from '../src/luck.js';
import { drawGrade, spendDraw } from '../src/talents.js';
import { ROLLS } from '../src/talent-data.js';
import { interact, expeditionTick } from '../src/expedition.js';
import { award, attackPower } from '../src/workshop.js';
import { employed } from './role-fixture.js';

const zero=()=>0,high=()=>.99999,noop=()=>{};
const key='survivalworld:prototype:v1';
function records(raw) {
  const files=new Map(),errors=[];
  if(raw) files.set(key,raw);
  const open=()=>storage(()=>({getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)}),m=>errors.push(m));
  return {files,errors,open};
}
function reload(s) {
  const {open}=records();
  assert.ok(open().write(s));
  const loaded=open().read();
  assert.deepEqual(loaded,s);
  return loaded;
}
test('六項基礎屬性與額外點數各抽一次，配點前後都能保存及重讀',()=>{
  const r=[0,.1,.2,.3,.4,.5,.9999];
  const a=rollAttributes(()=>r.shift());
  assert.deepEqual(Object.values(a.base),[1,4,7,10,13,16]);
  assert.equal(a.free,30);
  const s=start(zero,true),p=s.hero;
  assert.equal(p.attributes.free,1);
  p.attributes=a;
  p.attributes=adjustAttributes(p,a,'vit','more');
  assert.equal(pointsLeft(p),29);
  assert.equal(adjustAttributes(p,p.attributes,'luk','less'),null);
  assert.equal(adjustAttributes(p,p.attributes,'bogus','max'),null);
  const q=reload(s).hero;
  assert.equal(pointsLeft(q),29);
  q.attributes=adjustAttributes(q,q.attributes,'luk','max');
  assert.equal(pointsLeft(q),0);
  assert.equal(luckOf(q),45);
  assert.equal(adjustAttributes(q,q.attributes,'vit','more'),null);
  assert.deepEqual(adjustAttributes(q,q.attributes,null,'reset'),a);
});
test('出生稀有度只套用於首項，連鎖、追加抽取及重新讀取均保留原流程',()=>{
  for(const op of ['more','max']) {
    const s=start(()=>.4,true),p=s.hero;
    p.attributes=adjustAttributes(p,p.attributes,'luk',op);
    assert.doesNotMatch(attributeEditor(p),/必得|保底|必定/);
    assert.ok(newArrival(s,'birth',zero));
    assert.deepEqual(p.traits,[0]);
    assert.equal(p.talent.grades[0],op==='more'?0:6);
    const q=reload(s).hero;
    assert.equal(newArrival({hero:q},'birth',zero),false);
    assert.doesNotMatch(q.talent.log.join(''),/保底|必定|配點|幸運/);
    q.talent.crystals=1;
    assert.ok(spendDraw(q,'crystal',zero));
    assert.equal(q.talent.grades[1],1);
  }
  const s=start(zero,true),p=s.hero;
  p.attributes=adjustAttributes(p,p.attributes,'luk','max');
  const draws=[.48,0,0,0,0,0];
  newArrival(s,'birth',()=>draws.shift());
  assert.deepEqual(p.traits,[6,0,1]);
  assert.deepEqual(p.traits.map(i=>p.talent.grades[i]),[6,0,1]);
  assert.equal(draws.length,0);
  reload(s);
});
test('出生後只提交本次配點，寫入失敗、重複確認與舊草稿不扣點',()=>{
  const s=start(()=>.3),p=s.hero;
  const left=pointsLeft(p),draft=adjustAttributes(p,p.attributes,'luk','more');
  assert.equal(commitAttributes(s,draft,()=>false),false);
  assert.equal(pointsLeft(p),left);
  assert.ok(commitAttributes(s,draft,records().open().write));
  assert.equal(pointsLeft(p),left-1);
  assert.equal(commitAttributes(s,draft,assert.fail),false);
  assert.equal(adjustAttributes(p,draft,'luk','less'),null);
  assert.deepEqual(adjustAttributes(p,draft,null,'reset'),draft);
  const upgrade=adjustAttributes(p,draft,'vit','more');
  assert.ok(commitAttributes(s,upgrade,()=>true));
  assert.equal(commitAttributes(s,adjustAttributes(p,upgrade,'luk','max'),()=>false),false);
  assert.equal(commitAttributes(s,{...upgrade,spent:{...upgrade.spent,vit:0,luk:4}},assert.fail),false);
  assert.ok(award(p,9));assert.equal(p.rank,3);
  assert.equal(pointsLeft(reload(s).hero),left-2+10);
});
test('重新創角及永久死亡產生獨立配點，家園與當層的探索紀錄按原規則保留',()=>{
  const s=start(()=>.3);
  s.home.gem=2;
  s.hero.rank=4;
  step(s,{door:true},STEP,noop,zero);
  const next=prepareRecreation(s,zero);
  assert.equal(pointsLeft(next.hero),1);assert.equal(luckOf(next.hero),1);
  assert.equal(next.floor.rich,true);
  assert.equal(next.home.gem,2);
  s.dead='陣亡';
  successor(s,high,true);
  assert.equal(s.home.gem,2);assert.equal(pointsLeft(s.hero),30);
  assert.equal(luckOf(s.hero),30);assert.equal(s.floor.rich,null);
  reload(s);
});
test('七種最低階沿用原始權重，幸運增加時各次抽取不降階，高幸運可達最高階',()=>{
  ROLLS.forEach((row,min)=>{
    let cumulative=0;
    row.forEach((weight,i)=>{
      assert.equal(drawGrade(min,()=>(cumulative+weight/2)/100),min+i);
      cumulative+=weight;
    });
    for(let i=0;i<=1000;i++){
      const rand=()=>i/1001;
      let last=min;
      for(const luck of [0,1,10,30,60,500,1000,1650,2000]) {
        const n=drawGrade(min,rand,luck);
        assert.ok(n>=last && n<=6);
        last=n;
      }
      assert.equal(last,6);
    }
  });
  assert.equal(drawGrade(0,()=>.98,1),5);
  assert.equal(drawGrade(0,()=>.98,30),6);
});
test('結晶、每日、獻祭及分支首獎共用幸運，種類、代價與抽數仍照原規則',()=>{
  for(const source of ['crystal','daily','blood','branch']) {
    for(const luck of [1,30]) {
      const s=employed(start(()=>.3)),p=s.hero;
      p.attributes.base.luk=luck;
      for(const i of [14,15]) {p.traits.push(i);p.talent.grades[i]=6;}
      p.talent.crystals=1;
      const before=p.traits.length,life=p.max;
      const seq=[0,.98,0,.98],random=()=>seq.shift();
      if(source==='branch') {
        s.floor.mission.counts[p.career.branch]=99;
        assert.ok(routeAction(s,'reward',random));
        assert.equal(routeAction(s,'reward',assert.fail),'');
      } else assert.ok(spendDraw(p,source,random,7));
      assert.equal(p.traits.length-before,source==='blood'?2:1);
      assert.equal(p.traits[before],0);
      assert.equal(p.talent.grades[0],luck===1?5:6);
      if(source==='daily') assert.equal(spendDraw(p,'daily',assert.fail,7),'');
      if(source==='blood') assert.equal(p.talent.debt,Math.ceil(life/4));
      assert.equal(p.talent.crystals,source==='crystal'?0:1);
    }
  }
});
test('各機率逐點增加，僅在達到百分之百時停止增加',()=>{
  const p=start(zero).hero;
  p.needs.mood=0;
  for(const kind of ['critical','drop','chest','event','floor']) {
    p.rank=1;p.attributes.spent.luk=0;
    const rate=chanceFromLuck(p,kind);
    assert.ok(rate>0 && rate<10000);
    assert.equal(luckyRoll(p,kind,()=>rate/10000),false);
    p.attributes.spent.luk=1;
    assert.equal(chanceFromLuck(p,kind),2*rate);
    assert.ok(luckyRoll(p,kind,()=>rate/10000));
    p.rank=400;p.attributes.spent.luk=1900;
    assert.equal(chanceFromLuck(p,kind),10000);
    assert.ok(luckyRoll(p,kind,high));
  }
});
test('普攻與職業攻擊逐隻判定暴擊，牆後不判定，擊倒追加晶石保留普通掉落',()=>{
  for(const input of [{attack:true},{second:true}]) {
    const s=employed(start(zero)),p=s.hero,f=s.floor;
    p.x=400;
    const first=monster(435,true),second=monster(440,true),behind=monster(460);
    f.blocks=[{x:450,w:8,h:120,hp:4,max:4}];
    f.enemies=[first,second,behind];
    f.loot=[];
    const kinds=[],seq=[0,.9];
    step(s,input,STEP,k=>kinds.push(k),()=>seq.shift()??assert.fail('多餘判定'));
    const damage=attackPower(p)*(input.attack?1:3);
    assert.equal(first.hp,8-2*damage);
    assert.equal(second.hp,8-damage);
    assert.equal(behind.hp,3);
    assert.equal(kinds.filter(k=>k==='critical').length,1);
  }
  for(const roll of [zero,high]){
    const s=start(zero);
    s.hero.x=400;
    s.floor.loot=[];
    s.floor.enemies=[{...monster(440),hp:1}];
    step(s,{attack:true},STEP,noop,roll);
    assert.deepEqual(s.floor.loot.map(x=>x.type).sort(),roll===zero?['gear','gem']:['gear']);
  }
});
test('箱子與寶庫只各結算一次，守衛未擊倒不得提前判定',()=>{
  for(const vault of [true,false]) for(const rand of [zero,high]) {
    const s=start(zero),p=s.hero,f=floorState(1,zero);
    s.floor=f;
    const site=vault?f.sites.at(-1):f.rooms[0].sites[1];
    p.x=site.x;
    if(vault) {
      interact(s,site,noop,assert.fail);
      assert.equal(p.gem,0);
      f.enemies=f.enemies.filter(m=>m.kind!=='king');
    } else f.room=0;
    const notes=[];
    interact(s,site,(_,msg)=>notes.push(msg),rand);
    interact(s,site,noop,assert.fail);
    assert.equal(p.gem,(vault?4:1)+(rand===zero?2:0));
    assert.equal(p.gear,vault?6:2);
    assert.equal(p.talent[vault?'cards':'crystals'],1);
    assert.equal(notes.at(-1).includes('珍稀'),rand===zero);
    reload(s);
  }
});
test('首次成功開門才判定特殊樓層，重開門、重讀與換樓不重發',()=>{
  for(const rand of [zero,high]) {
    let s=start(zero);
    const count=s.floor.loot.length;
    s.elevator.door=0;s.floor.repair=2;
    step(s,{door:true},STEP,noop,assert.fail);
    assert.equal(s.floor.rich,null);
    s.floor.repair=0;
    step(s,{door:true},STEP,noop,rand);
    assert.equal(s.floor.rich,rand===zero);
    const after=s.floor.loot.length;
    assert.equal(after,count+(rand===zero?11:0));
    s=reload(s);
    for(let i=0;i<2;i++) step(s,{door:true},STEP,noop,assert.fail);
    assert.equal(s.floor.loot.length,after);
    s.floor=floorState(2,zero);
    assert.equal(s.floor.rich,null);
  }
});
test('星雨只在原本的定時事件結算一次，掉落留在當前支線',()=>{
  let s=start(zero);
  const f=s.floor;
  f.started=true;f.room=1;f.events=[2];f.elapsed=44;
  s.hero.x=f.rooms[1].center;
  const count=f.rooms[1].loot.length,street=f.loot.length;
  expeditionTick(s,STEP,noop,assert.fail);
  f.elapsed=45;
  expeditionTick(s,STEP,noop,zero);
  assert.equal(f.ev,1);assert.equal(f.float,22);
  s=reload(s);
  expeditionTick(s,STEP,noop,assert.fail);
  assert.equal(s.floor.loot.length,street);
  assert.equal(s.floor.rooms[1].loot.length,count+3);
});
test('第九版舊檔固定補值、按等級補點、保留原檔與天賦，已開門不重判',()=>{
  const s=start(()=>.3);
  s.hero.rank=8;s.floor.started=true;
  delete s.hero.attributes;delete s.floor.rich;
  const raw=JSON.stringify({version:9,state:s}),{files,open}=records(raw);
  const file=open(),next=file.read();
  assert.deepEqual(next,open().read());
  assert.equal(pointsLeft(next.hero),next.hero.attributes.free+35);
  assert.deepEqual(next.hero.talent,s.hero.talent);
  assert.equal(next.floor.rich,false);
  assert.ok(file.write(next));assert.equal(files.get(key+':backup-v9'),raw);
  assert.deepEqual(open().read(),next);
});
test('第十版拒絕缺欄、越界或超支的配點，禁止覆蓋原檔',()=>{
  for(const mutate of [a=>delete a.base.luk,a=>a.spent.luk=-1,a=>a.spent.vit=.1,
    a=>a.spent.str=2,a=>a.base.agi=31,a=>a.free=0,a=>a.spent.extra=2]) {
    const s=start(zero);
    mutate(s.hero.attributes);
    assert.equal(validAttributes(s.hero),false);
    const raw=JSON.stringify({version:10,state:s}),{files,open,errors}=records(raw);
    const file=open();assert.equal(file.read(),null);
    assert.equal(file.write(start(zero)),false);
    assert.equal(files.get(key),raw);assert.equal(errors.length,1);
  }
});

test('心情與幸運相加計算開箱，暴擊單獨加成，其他幸運機率不變',()=>{
  const p=start(zero).hero;
  p.attributes.base.luk=10;
  assert.equal(effectiveChance(p,'chest'),1500);
  assert.equal(effectiveChance(p,'critical'),120);
  assert.match(attributeEditor(p),/珍稀開箱率 15.00%/);
  const draft=structuredClone(p.attributes);draft.spent.luk++;
  assert.match(attributeEditor(p,draft),/珍稀開箱率 15.25%/);
  p.needs.mood=100;
  assert.equal(effectiveChance(p,'critical'),620);
  assert.equal(effectiveChance(p,'chest'),2750);
  assert.equal(luckOf(p),10);
  for(const k of ['drop','floor','event']) assert.equal(effectiveChance(p,k),chanceFromLuck(p,k));
  p.attributes.spent.luk=380;
  assert.equal(effectiveChance(p,'chest'),10000);
  assert.ok(luckyRoll(p,'chest',high));
  p.attributes.spent.luk=800;
  assert.equal(effectiveChance(p,'critical'),10000);
});

test('相同攻擊與亂數，心情提升使角色暴擊，箱子與寶庫額外發放晶石',()=>{
  for(const mood of [50,51]) {
    const s=employed(start(zero)),p=s.hero;
    p.needs.mood=mood;p.x=400;
    const target=monster(435,true);
    s.floor.enemies=[target];s.floor.blocks=[];
    step(s,{attack:true},STEP,noop,()=>.0012);
    assert.equal(target.hp,8-attackPower(p)*(mood===51?2:1));
    for(const vault of [false,true]) {
      const f=s.floor=floorState(1,zero),site=vault?f.sites.at(-1):f.rooms[0].sites[1];
      if(!vault) f.room=0;
      f.enemies=[];p.x=site.x;
      const before=p.gem;
      assert.ok(promptFor(s,site)[2].includes(mood===51?'13.00%':'12.75%'));
      interact(s,site,noop,()=>.1275);
      interact(s,site,noop,assert.fail);
      assert.equal(p.gem-before,(vault?4:1)+(mood===51?2:0));
    }
  }
});
