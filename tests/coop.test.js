import test from 'node:test';
import assert from 'node:assert/strict';
import { coopWorld, coopUse } from '../src/coop-world.js';
import { coopPicture, coopEncoder, coopDecode } from '../src/coop-net.js';
import { receiveCoop } from '../src/coop-credit.js';
import { validMailSave } from '../src/save.js';
import { horizonTrial } from '../src/horizon-trial.js';
import { fieldTrial } from '../src/disaster-trial.js';
import { drop, BASE, STEP, monster } from '../src/data.js';
import { raidLife } from '../src/raid-data.js';
import { guildDesk } from '../src/guild-data.js';
import { changePartner } from '../src/partners.js';
import { newLodging } from '../src/resident-care.js';

import { coopEdits, applyCoopEdit, coopLocation, saveCoopLocation, refreshCoopHero } from '../src/coop-profile.js';
import { havenAction } from '../src/haven.js';
import { provisionAction } from '../src/kitchen.js';

const idle=()=>({}),noop=()=>{},ok=()=>true;
function begin(haven=false){
  const s=haven?horizonTrial():fieldTrial('market',17,0);
  Object.assign(s.hero,{x:140,y:BASE,grounded:true,vx:0,vy:0});
  Object.assign(s.floor,{started:true,open:true,aperture:1,room:-1,loot:[],enemies:[],objects:[],blocks:[]});
  const w=coopWorld(s,{me:1,name:'主人'},noop),local=horizonTrial();
  const friend=w.add({id:2,name:'訪客',ticket:'two',init:{hero:structuredClone(local.hero)}},noop);
  friend.ready=true;
  return {s,w,local,friend,host:w.team[0]};
}
test('共闖訪客移動使用同一張樓層，時鐘只前進一次，全員回艙才准換樓',()=>{
  const {w,s,friend}=begin();
  const before=s.floor.elapsed;
  for(let i=0;i<55;i++)w.run(a=>a.guest?{axis:1}:{});
  assert.ok(friend.s.hero.x>211);assert.equal(friend.s.floor,s.floor);
  assert.ok(Math.abs(s.floor.elapsed-before-55*STEP)<.001);
  s.floor.open=false;w.run(a=>({next:!a.guest}));assert.equal(s.travel,0);
  friend.s.hero.x=78;s.floor.stay.elapsed=s.floor.stay.required;s.floor.aperture=0;
  w.run(a=>({next:!a.guest}));assert.ok(s.travel>0);
  for(let i=0;i<80;i++)w.run(idle);
  assert.equal(friend.s.floor,s.floor);assert.equal(s.floor.n,3);
});
test('訪客搬回家具、撿材料皆完整分送，舊收據、重送和寫入失敗不重複發放',()=>{
  const {w,s,local,friend}=begin(),p=friend.s.hero;
  p.x=345;s.floor.objects.push({type:'fridge',id:'test-box',x:345});s.floor.loot.push(drop(345,BASE,'wood'));
  const n=s.hero.wood,before=local.hero.wood;
  w.run(a=>({moveItem:a.guest}));assert.ok(p.carry);assert.equal(s.hero.wood,n+1);
  p.x=76;w.run(idle);assert.equal(p.carry,null);
  assert.equal(s.home.packed.at(-1).type,'fridge');
  const r=w.report(friend);
  assert.equal(receiveCoop(local,'two',r,()=>false),false);assert.equal(local.hero.wood,before);
  assert.ok(receiveCoop(local,'two',r,ok));assert.ok(receiveCoop(local,'two',r,assert.fail));
  assert.equal(local.hero.wood,before+1);assert.equal(local.home.packed.at(-1).type,'fridge');
  assert.equal(local.floor.n,21);assert.equal(receiveCoop(local,'other',r,assert.fail),false);
  assert.ok(validMailSave({version:25,state:local}));
});
test('兩隻全圖寵物不會重複收取同一份掉落',()=>{
  const {w,s,friend}=begin();
  for(const a of w.team){
    a.s.home.elevatorCoins=30000;
    assert.ok(changePartner(a.s,'buy','p05',ok));assert.ok(changePartner(a.s,'equip','p05',ok));
    a.s.hero.partners.off.push('search','open','break');
  }
  s.home.manualStorage=true;s.floor.rooms=[];s.floor.sites=[];s.floor.zones=[];const n=s.hero.wood;s.floor.loot.push(drop(777,BASE,'wood'));
  for(let i=0;i<15;i++)w.run(idle);
  assert.equal(s.hero.wood,n+1);assert.equal(friend.goods.wood,1);
});
test('倒地三十秒，近身救援、團滅、死亡收據與復活卡',()=>{
  const {w,host,friend,local}=begin();
  const now=Date.now();friend.down=now+30000;friend.s.hero.hp=1;
  w.run(a=>({door:a===host}),now);
  assert.equal(friend.down,0);assert.ok(friend.s.hero.hp>1);
  friend.down=now+30000;w.run(idle,now+29990);assert.equal(friend.end,false);
  w.run(idle,now+30001);assert.equal(friend.end,true);
  local.hero.reviveCards=1;
  assert.ok(receiveCoop(local,'two',w.report(friend),ok));assert.ok(local.reviveAt);
  host.down=now+30000;w.run(idle,now);assert.ok(w.done);assert.ok(host.s.dead);
});
test('訪客在外遇世界崩塌，電梯內主人存活並換樓',()=>{
  const {w,s,friend}=begin();friend.s.hero.x=458;s.floor.elapsed=s.floor.limit-.001;
  w.run(idle);assert.equal(friend.death,'collapse');assert.equal(s.dead,false);assert.equal(s.floor.n,3);
});
test('預設不能改主人庫存；撤銷權限後立即拒絕；畫面不包含私人艙或倉庫',()=>{
  const {w,s,friend}=begin(true);
  s.home.wood=11;assert.equal(coopUse(w,friend,'stock:wood'),'');
  friend.rights.stock=true;assert.ok(coopUse(w,friend,'stock:wood'));assert.equal(s.home.wood,10);
  friend.rights.stock=false;assert.equal(coopUse(w,friend,'stock:wood'),'');
  s.home.lodging={...newLodging(),rooms:[{key:'0:1',ids:[2]}]};
  s.elevator.items.push({id:'private',x:-80,rise:0,type:'bed'});
  const picture=coopPicture(w,friend);
  assert.ok(!JSON.stringify(picture).includes('private'));
  assert.equal(picture.scene.home.packed,undefined);
  const encode=coopEncoder(),first=encode(picture),obj=coopDecode(null,first,0);
  friend.s.hero.x+=14;const next=encode(coopPicture(w,friend));
  assert.equal(coopDecode(obj,next,6),null);assert.equal(coopDecode(obj,next,1).scene.hero.x,friend.s.hero.x);
  assert.equal(coopDecode({}, {seq:1,edits:[[['__proto__','bad'],1]]},0),null);
});
test('副本共用一條血，0 到 9 階皆可選，四人上限、同裝同數值且只結算一次',()=>{
  for(let tier=0;tier<=9;tier++){
    const {w,s,host,friend,local}=begin(true);
    for(let id=3;id<=4;id++)w.add({id,ticket:'g'+id,init:{hero:horizonTrial().hero}},noop).ready=true;
    assert.equal(w.add({id:5},noop),undefined);
    for(const a of w.team)Object.assign(a.s.hero,{x:guildDesk,grounded:true,guild:{level:3}});
    w.call(host,'raid:'+tier);assert.ok(w.vote);
    for(const a of w.team.slice(1))w.call(a,'join');
    assert.equal(w.raid.boss.max,Math.round(raidLife(tier)*3.2));
    for(let i=0;i<12;i++)w.run(idle);
    w.raid.boss.hp=0;w.run(idle);assert.equal(w.raid,null);
    const item=s.hero.raidGear.owned.at(-1);
    assert.ok(item.startsWith('r'+tier));assert.equal(friend.goods['gear:'+item],1);
    assert.ok(receiveCoop(local,'two',w.report(friend),ok));
    assert.ok(local.hero.raidGear.owned.includes(item));assert.ok(validMailSave({version:25,state:s}));
  }
});
test('隊友滿血也能放回春救人，同房主動護盾共享，換房不共享',()=>{
  const {w,s,friend}=begin(),p=friend.s.hero,q=s.hero;
  p.career.job=1;delete p.swordplay;p.career.slots=['heal','ward',null,null,null];p.career.learned.push('heal','ward');
  p.hp=p.max;q.hp=q.max-45;
  w.run(a=>({skill:a.guest}));assert.equal(q.hp,q.max-15);
  w.run(a=>({second:a.guest}));assert.ok(q.career.ward>3);
  q.career.ward=0;p.career.timers.ward=0;
  p.guild={level:1};
  w.run(a=>({second:a.guest}));assert.equal(q.career.ward,0);
});
test('訪客在野外擊殺一隻怪物，主人與訪客都只獲得一次擊殺與經驗',()=>{
  const {w,s,friend}=begin(),p=friend.s.hero;
  p.x=380;p.dir=1;
  s.floor.enemies.push({...monster(398),hp:1});
  const kills=s.hero.kills;
  for(let i=0;i<120 && !friend.goods.kills;i++)w.run(a=>a.guest?{attack:true,attackStart:true,heldArts:32}:{});
  assert.equal(friend.goods.kills,1);assert.equal(s.hero.kills,kills+1);
  assert.ok(friend.goods.xp>0);
});
test('全圖運輸寵物搬回一台冰箱，兩邊各入庫一次，離開後仍能存讀',()=>{
  const {s,w,friend,local}=begin();
  s.floor.rooms=[];s.floor.objects=[{id:'fridge-coop',type:'fridge',x:510}];
  for(const a of w.team){
    a.s.home.elevatorCoins=200000;
    assert.ok(changePartner(a.s,'buy','p25',ok));assert.ok(changePartner(a.s,'equip','p25',ok));
    assert.ok(changePartner(a.s,'manual',0,ok));
  }
  const n=s.home.packed.length,other=local.home.packed.length;
  for(let i=0;i<60;i++)w.run(idle);
  assert.equal(s.floor.objects.length,0);assert.equal(s.home.packed.length,n+1);
  assert.equal(friend.goods['prop:fridge'],1);
  assert.ok(receiveCoop(local,'two',w.report(friend),ok));
  assert.equal(local.home.packed.length,other+1);
  assert.ok(validMailSave({version:25,state:local}));
});
test('怪物在主人步進時打倒訪客，先進救援倒數，主人能走近救起',()=>{
  const {s,w,friend,host}=begin(),p=friend.s.hero;
  p.hp=1;p.x=431;p.hurt=0;
  s.floor.enemies.push({...monster(438),alert:true,wind:.001,target:'hero'});
  w.run(idle);
  assert.ok(friend.down>Date.now());assert.equal(friend.end,false);assert.equal(friend.s.dead,false);
  s.hero.x=406;w.run(a=>({door:a===host}));
  assert.equal(friend.down,0);assert.ok(p.hp>1);
});

test('訪客調整配鍵、造型和補血只更動本人，保留移動、受傷與技能冷卻，重送不重複加血',()=>{
  const {s,local,friend,host}=begin(true),p=local.hero,remote=friend.s.hero;
  const before=structuredClone(s.hero);
  p.hp-=25;remote.hp-=33;
  const edits=coopEdits(p);
  const [k,l]=p.career.slots;
  remote.career.timers[k]=3;
  [p.career.slots[0],p.career.slots[1]]=[l,k];
  p.color=p.color?0:1;p.hp+=10;
  edits.changed(p);
  p.color=2;edits.changed(p);
  const first=edits.next,x=remote.x;
  assert.ok(!applyCoopEdit(host,first));
  assert.ok(applyCoopEdit(friend,first));
  assert.equal(remote.hp,remote.max-23);
  assert.equal(remote.career.slots[0],l);
  assert.equal(remote.career.timers[k],3);
  assert.equal(remote.x,x);
  assert.ok(!applyCoopEdit(friend,first));
  edits.accept(first.seq);
  assert.ok(applyCoopEdit(friend,edits.next));
  assert.equal(remote.color,2);
  assert.equal(remote.hp,remote.max-23);
  assert.deepEqual(s.hero,before);
  assert.ok(!applyCoopEdit(friend,{seq:3,fields:{x:777},heal:0}));
  assert.ok(!applyCoopEdit(friend,{seq:4,fields:{career:{...p.career,job:999}},heal:0}));
  assert.equal(remote.x,x);
  friend.battle={};
  assert.ok(!applyCoopEdit(friend,{seq:5,fields:{color:0},heal:0}));
  refreshCoopHero(local,remote);
  assert.equal(local.hero.career.timers[k],3);
});

test('共闖商店跟隨訪客位置，購物、裝備和補給回存自己，樓層與主人的電梯不變',()=>{
  const {s,w,local,friend}=begin(true),p=friend.s.hero;
  const hostBefore=structuredClone(s),floor=structuredClone(local.floor),x=local.hero.x;
  const edits=coopEdits(local.hero);
  const sync=()=>{
    edits.changed(local.hero);
    assert.ok(applyCoopEdit(friend,edits.next));
    edits.accept(edits.next.seq);
  };
  const buy=(pos,key)=>{
    p.x=pos;
    const scene={...coopPicture(w,friend).scene,host:1};
    const site=coopLocation(local,scene);
    assert.ok(havenAction(site,key,next=>saveCoopLocation(local,scene,next,t=>validMailSave({version:25,state:t}))));
    sync();
  };
  buy(1016,'blade');
  assert.ok(local.hero.wear.blade && p.wear.blade);
  buy(564,'water');
  const water=p.water;
  local.hero.needs.drink=p.needs.drink=32;
  assert.ok(provisionAction(local,'use-water',ok));sync();
  assert.equal(p.water,water-1);
  assert.ok(p.needs.drink>32);
  assert.equal(local.hero.x,x);
  assert.deepEqual(local.floor,floor);
  assert.deepEqual(s,hostBefore);
});

test('共闖副本外 E 可在安全層商店互動，許可和隊友位置仍約束共用電梯回訪',()=>{
  const {s,w,friend}=begin(true),events=[];
  friend.emit=k=>events.push(k);
  friend.s.hero.x=564;
  w.run(a=>a===friend?{door:true}:{});
  assert.ok(events.includes('inspect'));
  w.call(friend,'revisit:11');assert.equal(s.travel,0);
  friend.rights.drive=true;
  w.call(friend,'revisit:11');assert.equal(s.travel,0);
  friend.s.hero.x=120;s.floor.open=false;s.floor.aperture=0;
  friend.rights.drive=false;
  w.call(friend,'revisit:11');assert.equal(s.travel,0);
  friend.rights.drive=true;
  w.call(friend,'revisit:11');assert.equal(s.destination.returnFloor,11);
  for(let n=0;n<90;n++)w.run(idle);
  assert.equal(s.floor.n,11);
  assert.equal(friend.s.floor,s.floor);
});
