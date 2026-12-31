import { roomFor } from './warehouse.js';
import { deliverClinicKit, clinicLocation } from './clinic-kit.js';
import { installedUnit, worn, applianceCost } from './grid.js';
import { lifeRules } from './domestic-data.js';
import { cabinStatus, bedPlan, sleepInBed } from './wellness.js';
import { inCabin, enjoyMeal } from './survival.js';
import { needRules, provisions } from './provision-data.js';
import { eatDish } from './kitchen.js';
import { inProfession } from './progression.js';
import { collapsing } from './world.js';

// 只有實際安置的設備可供應資源。暫時收納只會斷開連接，庫存仍屬電梯。
export function domesticLock(s) {
  if(s.dead || s.travel || !inProfession(s.hero) || s.floor.tutorial || s.floor.arena || s.duel) return '目前無法使用';
  if(!inCabin(s)) return '請先回艙';
  if(collapsing(s.floor)) return '崩塌中，請先撤離';
  if(s.hero.carry) return '先放下家具';
  return '';
}
export function availableDishes(s) {
  return Object.keys(provisions).filter(id=>provisions[id].full && !provisions[id].beverage && (s.hero[id] || s.home[id]));
}

// 產生按鈕時不更動資料，操作時在存檔副本上重新計算所有成本與上限。
export function careOptions(s,status=cabinStatus(s)) {
  const {hero:p,floor:f,home:h}=s,u=s.elevator.utilities,n=p.condition,r=lifeRules;
  const {installed,supply,power,tank,temp}=status,lock=domesticLock(s);
  const list=[];
  function add(type,cmd,label,reason,apply) {
    if(type && !installed.has(type)) return;
    list.push({type,cmd,label,reason:lock || reason || '',apply});
  }
  const cost=type=>applianceCost(s.elevator,type);
  const noPower=type=>power<cost(type)?'需要家電用電':'';
  const noWater=!tank && !h.water?'缺飲用水':'';
  const drawPower=type=>{
    const direct=Math.min(supply,cost(type));
    u.supply-=direct;u.battery-=cost(type)-direct;
  };
  const drawWater=()=>{if(tank) u.tank--;else h.water--;};
  const joy=amount=>Math.min(needRules.max-p.needs.mood,amount);
  const watt=r.buffer-u.supply;
  add('generator','generate','木材 1 → 發電 +'+watt,!watt?'發電機已滿':!h.wood?'缺木材':'',()=>{
    h.wood--;u.supply+=watt;return '發電機已充滿 · 家電用電 +'+watt;
  });
  const amount=Math.min(supply,r.capacity-u.battery);
  add('battery','store','轉存電力 '+amount,!supply?'請先發電':!amount?'蓄電池已滿':'',()=>{
    u.supply-=amount;u.battery+=amount;return '已轉存 '+amount+' 點備用電力';
  });
  const fill=Math.min(h.water,r.tank-u.tank);
  add('cooler','fill','注水 '+fill,u.tank===r.tank?'水箱已滿':!fill?'庫存缺水':'',()=>{
    h.water-=fill;u.tank+=fill;return '已注入 '+fill+' 份飲用水';
  });
  add('cooler','drink','喝水 1 份',!tank?'先注水':p.needs.drink>=needRules.max?'水分已滿':'',()=>{
    const before=p.needs.drink;
    u.tank--;enjoyMeal(p.needs,provisions.water);
    return '喝了飲用水 · 水分 +'+(p.needs.drink-before);
  });
  add('cooler','bottle','取回電梯箱 1 份',!tank?'水箱空了':!roomFor(h,'water')?'電梯箱已滿':'',()=>{
    u.tank--;h.water++;return '已取回 1 份飲用水';
  });
  add('climate','adjust','調至 '+r.climate+'°C · 電 '+cost('climate'),temp===r.climate?'已達設定溫度':noPower('climate'),()=>{
    drawPower('climate');f.ventilated=true;return '本層已調至 '+r.climate+'°C';
  });
  const bed=bedPlan(s);
  add('bed','sleep','睡眠 · 生命 +'+bed.hp+' 疲勞 −'+bed.relief,bed.reason,()=>sleepInBed(s));
  const relax=Math.min(n.stress,r.relief);
  add('sofa','rest','休息 · 壓力 −'+relax,f.couched?'本層已歇息':!relax?'沒有壓力':'',()=>{
    n.stress-=relax;f.couched=true;return '沙發休息 · 壓力 −'+relax;
  });
  const show=joy(r.showMood);
  add('tv','watch','看電影 · 心情 +'+show+' · 電 '+cost('tv'),f.movie?'本層已看過':!show?'心情已滿':noPower('tv'),()=>{
    drawPower('tv');p.needs.mood+=show;f.movie=true;return '電影散場 · 心情 +'+show;
  });
  const dishes=availableDishes(s);
  for(const id of dishes) {
    const item=provisions[id],increase=joy((item.mood??0)+r.heatMood);
    const benefit=increase || p.needs.full<needRules.max || (item.drink && p.needs.drink<needRules.max) || (id==='food' && p.hp<p.max);
    add('microwave','heat-'+id,item.name+' · 心情 +'+increase,!benefit?'已滿':noPower('microwave'),()=>{
      drawPower('microwave');
      const gain=eatDish(s,id),extra=joy(r.heatMood);
      p.needs.mood+=extra;
      return '吃了熱騰騰的'+item.name+' · 心情 +'+(gain+extra)+'（含美味 +'+extra+'）';
    });
  }
  for(const [type,key,label,electric] of [['washer','clothes','洗衣',true],['shower','body','淋浴',false]]) {
    const sponsored=h.clinicKit?.[key];
    const price=sponsored?' · 白露供應'+(electric?'水電':'用水'):' · 水 1'+(electric?' 電 '+cost(type):'');
    add(type,key,label+price,n[key]===100?'已清潔':sponsored?'':noWater || (electric && noPower(type)),()=>{
      if(sponsored) h.clinicKit[key]=false;
      else {drawWater();if(electric) drawPower(type);}
      n[key]=100;
      return label+'完成 · '+(electric?'衣物':'身體')+'清潔度 100';
    });
  }
  const hp=Math.min(r.treatment,p.max-p.hp);
  add('medicine','treat','治療 · 藥草 1',!hp && !n.ill?'健康無傷':!h.herb?'缺藥草':'',()=>{
    const cured=n.ill;
    h.herb--;p.hp+=hp;n.ill=false;
    return '已治療'+(cured?' · 病症解除':'')+' · 生命 +'+hp;
  });
  const bonus=joy(r.comfortMood);
  const problem=f.comfort?'本層已享受舒適':!f.outing?'先完成一輪出艙活動':n.ill || p.health.infection || p.health.poison || p.health.fracture?'需要治療':
    n.fatigue>40?'疲勞偏高':n.stress>40?'壓力偏高':n.body<60?'需要淋浴':n.clothes<60?'需要洗衣':
    temp<20 || temp>28?'艙溫不適':!bonus?'心情已滿':'';
  add(null,'comfort','享受舒適 · 心情 +'+bonus,problem,()=>{
    f.comfort=true;p.needs.mood+=bonus;return '舒適的家 · 心情 +'+bonus;
  });
  return list;
}

// 舊版已接單或交件者，可在艙內補領。同一座電梯不因角色更換重發。
export function claimClinicKit(s,write) {
  if(domesticLock(s)) return '';
  const next=structuredClone(s);
  if(!deliverClinicKit(next) || !write(next)) return '';
  s.home=next.home;s.elevator.items=next.elevator.items;
  return clinicLocation(s);
}

export function useDevice(s,cmd,write,onlyType) {
  if(domesticLock(s)) return '';
  const next=structuredClone(s);
  const op=careOptions(next).find(o=>o.cmd===cmd);
  if(!op || op.reason || (onlyType!==undefined && op.type!==onlyType)) return '';
  const result=op.apply();
  if(result && op.type && op.type!=='bed') worn(installedUnit(next.elevator,op.type));
  if(!result || !write(next)) return '';
  Object.assign(s.hero,next.hero);
  s.elevator.utilities=next.elevator.utilities;
  next.elevator.items.forEach((o,i)=>{if(o.life!==undefined) s.elevator.items[i].life=o.life;});
  s.home=next.home;
  for(const key of ['couched','movie','rested','ventilated','comfort']) {
    if(next.floor[key]) s.floor[key]=true;
  }
  return result;
}
