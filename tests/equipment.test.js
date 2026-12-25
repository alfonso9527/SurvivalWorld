import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step, successor, healing } from '../src/game.js';
import { monster, STEP, BASE, drop } from '../src/data.js';
import { employed } from './role-fixture.js';
import { prepareRecreation } from '../src/routes.js';
import { gearBonus, gearItems, gearSlots, slotItems, toggleGear, validGear } from '../src/equipment.js';
import { craft, saveGear, attackPower, speedOf, pulsePower } from '../src/workshop.js';
import { outfits, makeLook, changeLook, purchaseFashion, fashionParts, tryPiece } from '../src/fashion.js';
import { pieceStats, fashionStats, lookStat, activeSuit } from '../src/fashion-power.js';
import { styleDetails } from '../src/fashion-info.js';
import { equipArt, equippedArt } from '../src/careers.js';
import { storage } from '../src/save.js';

function prepared() {
  const s=employed(start(()=>.31));
  Object.assign(s.home,{gear:60,wood:12,gem:12,herb:12,store:3});
  s.elevator.items.push({id:'試作',type:'bench',x:52,rise:0});
  return s;
}
function readSnapshot(state,version=11) {
  const key='survivalworld:prototype:v1',raw=JSON.stringify({version,state});
  const files=new Map([[key,raw]]);
  const db=storage(()=>({getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)}),()=>{});
  return {key,raw,db,files};
}
test('六欄各有兩種裝備，製作自動穿戴，替換和卸下不消耗材料',()=>{
  const s=prepared(),p=s.hero;
  assert.equal(Object.keys(gearSlots).length,6);
  for(const slot of Object.keys(gearSlots)) {
    const choices=slotItems(slot);
    assert.equal(choices.length,2);
    for(const id of choices) {
      const n=s.home.gear;
      assert.ok(craft(s,id));assert.equal(s.home.gear,n-(gearItems[id].cost.gear||0));
      assert.ok(!craft(s,id));assert.ok(p.owned[id] && p.wear[id]);
      assert.ok(validGear(p));assert.equal(choices.filter(k=>p.wear[k]).length,1);
    }
    const before=structuredClone(s.home);
    assert.ok(toggleGear(p,choices[0]));assert.ok(!p.wear[choices[1]]);
    assert.ok(toggleGear(p,choices[0]));assert.ok(!p.wear[choices[0]]);
    assert.deepEqual(s.home,before);
  }
  assert.equal(Object.values(p.owned).filter(Boolean).length,12);
});
test('首趟、未安置工作台、材料不足及儲存失敗不扣材料，不得穿戴未製作的裝備',()=>{
  const s=prepared(),first=start();
  assert.ok(!saveGear(first,'blade',true,assert.fail));
  assert.ok(!saveGear(s,'__proto__',true,assert.fail));
  assert.ok(!saveGear(s,'blade',false,assert.fail));
  let before=structuredClone(s);
  assert.ok(!saveGear(s,'blade',true,()=>false));assert.deepEqual(s,before);
  assert.ok(saveGear(s,'blade',true,()=>true));before=structuredClone(s);
  assert.ok(!saveGear(s,'blade',false,()=>false));assert.deepEqual(s,before);
  s.elevator.items=[];assert.ok(!craft(s,'vest'));
  s.elevator.items=before.elevator.items;s.home.herb=0;assert.ok(!craft(s,'vest'));
});
test('裝備能力與原三件數值相容，時裝覆蓋外觀後不影響裝備',()=>{
  let s=prepared();const p=s.hero;
  const power=attackPower(p),speed=speedOf(p),pulse=pulsePower(p),food=healing(s);
  for(const id of ['blade','coat','boots','grip','focus','sunring']) assert.ok(craft(s,id));
  assert.equal(attackPower(p),power+1);assert.equal(gearBonus(p,'guard'),5);
  assert.equal(speedOf(p),speed+32);assert.equal(pulsePower(p),pulse+2);assert.equal(healing(s),food+6);
  p.carry={type:'box',id:'箱',x:322};assert.equal(speedOf(p),speed+44);
  s=changeLook(purchaseFashion(s,'tide'),makeLook('tide'));
  assert.equal(attackPower(s.hero),power+2);assert.ok(s.hero.wear.blade);
  assert.ok(toggleGear(s.hero,'blade'));assert.equal(attackPower(s.hero),power+1);
  assert.equal(s.hero.look.weapon,'tide');
});
test('重錘拆障、遠距拾取、擊倒回血、減傷和搬運速度都有實際效果',()=>{
  const s=prepared(),p=s.hero,base=speedOf(p);
  for(const id of ['hammer','vest','greaves','magnet','lens','ruby']) assert.ok(craft(s,id));
  p.carry={type:'box',x:320};assert.equal(speedOf(p),base+46);p.carry=null;
  p.x=400;p.hp=50;
  const block={x:435,w:22,h:30,hp:6,max:6};
  const foe=monster(423);foe.hp=1;
  Object.assign(s.floor,{blocks:[block],enemies:[foe],loot:[drop(362,BASE,'gem')],objects:[],ledges:[]});
  step(s,{attack:true},STEP,()=>{},()=>.99);
  assert.equal(block.hp,2);assert.ok(p.gem>=1);assert.equal(p.hp,51);
  const enemy=monster(415);Object.assign(enemy,{target:'hero',wind:.001,alert:true});
  s.floor.enemies=[enemy];p.swing=0;step(s,{},STEP);assert.equal(p.hp,40);
});
test('八部位可單獨試穿、卸下與混搭，48 件加成和顯示一致',()=>{
  let s=prepared();
  for(const o of outfits) s=purchaseFashion(s,o.id);
  const keys=Object.keys(fashionParts);
  assert.equal(keys.length,8);
  for(const o of outfits) for(const k of keys) {
    const look=tryPiece(makeLook(),k,o.id);
    const [stat,n]=pieceStats[o.id][k];
    assert.ok(o.pieces[k] && n>0 && fashionStats[stat]);
    assert.equal(lookStat(look,stat),n);
    assert.ok(styleDetails(look,false).includes(o.pieces[k]));
    assert.deepEqual(tryPiece(look,k,''),makeLook());
    assert.ok(changeLook(s,look));assert.deepEqual(s.hero.look,makeLook());
  }
  assert.equal(s.home.wardrobe.tickets,0);
});
test('三件套保留原門檻，換五種配飾不清除套裝技能、配置或冷卻',()=>{
  let s=changeLook(purchaseFashion(purchaseFashion(prepared(),'fox'),'moon'),makeLook('fox'));
  assert.ok(equipArt(s.hero,4,'foxfire'));s.hero.career.timers.foxfire=5;
  for(const k of ['hair','face','gloves','shoes','weapon']) {
    s=changeLook(s,tryPiece(s.hero.look,k,'moon'));
    assert.equal(equippedArt(s.hero,4),'foxfire');assert.equal(s.hero.career.timers.foxfire,5);
    assert.match(styleDetails(s.hero.look,true),/緋狐燈祭 3\/3/);
    assert.ok(!styleDetails(s.hero.look,true).includes('星砂夜語'));
  }
  s=changeLook(s,tryPiece(s.hero.look,'hat','moon'));
  assert.equal(activeSuit(s.hero),null);assert.equal(equippedArt(s.hero,4),'quake');
  assert.equal(s.hero.career.timers.foxfire,5);
});
test('第八版只補空欄，保留套裝技能、裝備、冷卻和餘券，先備份再寫入',()=>{
  const s=changeLook(purchaseFashion(prepared(),'fox'),{hat:'fox',suit:'fox',back:'fox'});
  assert.ok(equipArt(s.hero,2,'foxfire'));s.hero.career.timers.foxfire=4;assert.ok(craft(s,'boots'));
  const old=structuredClone(s);
  for(const field of ['owned','wear']) for(const k of Object.keys(gearItems)) {
    if(!['coat','boots','focus'].includes(k)) delete old.hero[field][k];
  }
  old.hero.look={hat:'fox',suit:'fox',back:'fox'};
  const {key,raw,db,files}=readSnapshot(old,8),next=db.read();
  assert.deepEqual(next,s);assert.equal(equippedArt(next.hero,2),'foxfire');
  assert.ok(db.write(next));assert.equal(files.get(key+':backup-v8'),raw);
  assert.equal(JSON.parse(files.get(key)).version,25);
  assert.deepEqual(db.read(),s);
});
test('重新創角及陣亡清除個人裝備，已入櫃的八部位仍可用',()=>{
  const s=changeLook(purchaseFashion(prepared(),'moon'),makeLook('moon'));
  assert.ok(craft(s,'magnet'));
  const next=prepareRecreation(s);s.dead='測試';successor(s,()=>.31,true);
  for(const state of [next,s]) {
    assert.deepEqual(state.home.wardrobe,{owned:['moon'],tickets:5});
    assert.deepEqual(state.hero.look,makeLook());
    assert.ok(!Object.values(state.hero.owned).some(Boolean));
    assert.ok(!Object.values(state.hero.wear).some(Boolean));
  }
});
test('拒絕裝備重疊、未持有、缺欄及未入櫃的配飾，保護原檔',()=>{
  for(const edit of [
    p=>p.wear.hammer=true,p=>p.wear.fake=true,p=>delete p.owned.lens,
    p=>{p.wear.hammer=p.owned.hammer=true;},p=>p.look.weapon='rabbit',p=>delete p.look.hair,
  ]) {
    const s=prepared();assert.ok(craft(s,'blade'));edit(s.hero);
    const {db,files,key,raw}=readSnapshot(s);
    assert.equal(db.read(),null);assert.equal(db.write(prepared()),false);assert.equal(files.get(key),raw);
  }
});
