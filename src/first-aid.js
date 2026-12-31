import { antidotePrice } from './shop-data.js';
import { fitsStock } from './warehouse.js';
import { commissionPack, questMark } from './quest-record.js';
import { afflict, immobile, groundedByIllness, lethalCondition } from './health.js';
import { inCabin } from './survival.js';
import { atHaven } from './haven-data.js';
import { maxLife, deviceLife, deviceGrades, gridPower } from './grid.js';
import { homeDevices } from './domestic-data.js';
import { GOODS, BASE } from './data.js';
import { collapsing } from './world.js';
import { purchaseQuote } from './coins.js';
import { campOptions } from './life-events.js';
import { regroupPack } from './contract.js';

export const antidoteQuote=(s,quantity=1)=>purchaseQuote(s.home,s.hero.health.antidotes,antidotePrice,quantity);

// 急救不依賴已安置的設備。每次執行都重查期限、位置與庫存。
export function aidOptions(s,now=Date.now(),quantity=1) {
  const {hero:p,floor:f,elevator:c,home:h}=s,a=p.health,g=c.grid;
  const ops=[],home=inCabin(s),safe=atHaven(f);
  const add=(id,label,reason,run)=>ops.push({id,label,reason,run});
  if(s.dead || s.travel || s.duel || lethalCondition(p,now)) return ops;
  if(home && !gridPower(c)) add('crank','手搖復電 · 驅動 +1','',()=>{g.reserve++;});
  if(p.career.stage!=='play') return ops;
  if(!home && (immobile(p,now) || groundedByIllness(p))) {
    add('rescue','呼叫擔架返艙',collapsing(f)?'崩塌中無法派遣':f.recalled && !immobile(p,now)?'本層已救援':'',()=>{
      delete p.guild;f.recalled=true;f.room=-1;
      Object.assign(p,{x:140,y:BASE,vx:0,vy:0,swing:0,jumpBuffer:0,grounded:true});
      regroupPack(p);
    });
  }
  for(const key of ['infection','poison']) if(a[key]!==null)
    add(key,'使用解毒劑 · '+(key==='infection'?'解除感染':'解除中毒'),!a.antidotes?'缺解毒劑':'',()=>{
      a.antidotes--;a[key]=null;
    });
  if(p.condition.ill && p.kits) add('kit','使用隨身藥包治感冒','',()=>{p.kits--;p.condition.ill=false;});
  if(safe && (a.fracture!==null || p.condition.ill))
    add('clinic','呼叫安全層醫師 · 治療骨折及感冒','',()=>{a.fracture=null;p.condition.ill=false;});
  if(!home) return ops;
  if(p.condition.ill) add('cold','簡易照護感冒 · 藥草 1',!h.herb?'缺藥草':'',()=>{h.herb--;p.condition.ill=false;});
  if(p.condition.ill && !h.herb && !p.kits)
    add('recover','關門靜養 · 緩解感冒',f.open || f.aperture || !c.door?'請先關門':'',()=>{p.condition.ill=false;});
  const packageReady=commissionPack(s,'mix');
  if(packageReady) add('mix','調製解毒劑 · 任務供料，封裝給白露','',()=>questMark(p,'mix'));
  add(packageReady?'mix-self':'mix',(packageReady?'自用 · ':'')+'調製解毒劑 · 藥草 2 ＋ 水 1',h.herb<2 || !h.water?'材料不足':a.antidotes>=Number.MAX_SAFE_INTEGER?'已滿':'',()=>{
    h.herb-=2;h.water--;a.antidotes++;
  });
  if(safe) {
    const q=antidoteQuote(s,quantity);
    add('buy','購買解毒劑 × '+quantity+' · '+q.price+' 電梯幣',q.reason,()=>{
      h.elevatorCoins-=q.price;a.antidotes+=quantity;
    });
  }
  add('auto',(g.auto?'停用':'啟用')+'抵達時自動發電、儲電與補水','',()=>{g.auto=!g.auto;});
  if((f.disaster || f.world.id==='twilight' && !f.exploration?.step) && !f.protectedTrip) {
    const kit={twilight:'頭燈',outbreak:'防疫面罩',fallout:'防護服',frost:'保暖包',dunes:'降溫水袋',flood:'浮力背心'}[f.world.id];
    add('protect','本層'+kit+' · 零件 1 ＋ 水 1',!h.gear || !h.water?'材料不足':'',()=>{
      h.gear--;h.water--;f.protectedTrip=true;
    });
  }
  if(g.dirtyWater) {
    add('boil','煮沸污染水 1 · 木材 1',!h.wood?'缺木材':!fitsStock(h,{wood:-1,water:1})?'倉庫格已滿':'',()=>{
      h.wood--;g.dirtyWater--;h.water++;
    });
    add('risk','冒險喝污染水 · 必定中毒，1 小時後死亡',a.poison!==null?'已中毒':p.needs.drink>=100?'水分已滿':'',()=>{
      g.dirtyWater--;p.needs.drink=Math.min(100,p.needs.drink+45);afflict(p,'poison',()=>{},now);
    });
  }
  campOptions(s,add);
  c.items.forEach((o,i)=>{
    if(!Object.hasOwn(homeDevices,o.type) || deviceLife(o)===maxLife(o)) return;
    add('fix-'+i,'修理'+deviceGrades[o.grade??1]+GOODS[o.type].name+' '+deviceLife(o)+'/'+maxLife(o)+' · 零件 1',
      !h.gear?'缺零件':'',()=>{h.gear--;o.life=maxLife(o);});
  });
  return ops;
}
export function firstAid(s,id,write,now=Date.now(),quantity=1) {
  if(id!=='buy' && quantity!==1)return '';
  const next=structuredClone(s),op=aidOptions(next,now,quantity).find(item=>item.id===id);
  if(!op || op.reason) return '';
  op.run();
  if(!write(next)) return '';
  Object.assign(s.hero,next.hero);Object.assign(s.elevator,next.elevator);
  Object.assign(s.floor,next.floor);s.home=next.home;
  return id==='risk'?'已中毒！立即使用解毒劑':op.label+' · 完成';
}
