import { placeHint } from './quest-route.js';
import { hasDevice, craft } from './workshop.js';
import { farmCapacity, farmSpace, farmCommand } from './farm.js';
import { widths } from './building.js';
import { addedBay } from './farm-bays.js';
import { firstAid } from './first-aid.js';
import { provisionAction } from './kitchen.js';
import { specimenPair, matchSpecimens, relayX, signalMap } from './quest-puzzles.js';
import { fieldCommand } from './disaster.js';
import { questHas, questMark } from './quest-record.js';

// 指向正式功能。已建設的舊艙房與已播種的土地不用拆除重做。
export function questWork(s) {
  const {hero:p,home:h,elevator:c}=s,n=p.commission;
  const work=(id,page,label,cabin=true)=>({id,page,label,cabin});
  if(n===3 && !questHas(p,'parcel')) return work('parcel','inventory','把罐頭和水裝進小禾的補給袋',false);
  if(n===4 || n===6) {
    if((n===4 || !c.tier) && !hasDevice(c,'bench')) {
      if(p.carry || h.packed.some(o=>o.type==='bench') || questHas(p,'bench'))
        return work('place',null,placeHint(s));
      return work('bench','craft','用維修材料製作工作台');
    }
    if(!c.tier) return work('expand','home','用維修材料擴建第一間艙房');
  }
  if(n===5 && !questHas(p,'mix')) return work('mix','aid','用藥草和水調製解毒劑交給白露');
  if(n===6) {
    if(!farmCapacity(h,'plot')) return work('plot','farm','在第一間擴建艙開墾土地');
    if(!questHas(p,'plant') && farmSpace(h,'plot')<farmCapacity(h,'plot')) return work('plant','farm','播種胡蘿蔔');
    if(questHas(p,'soup')) return null;
    if(h.hearth===undefined) return work('stove','kitchen','用阿穗的材料解鎖壁爐');
    if(!h.hearth) return work('fire','kitchen',questHas(p,'fire')?'木材已用完，請自備 1 木材生火':'加入木材生火');
    return work('soup','kitchen','用田邊的胡蘿蔔和水煮湯');
  }
  if(n===7 && !questHas(p,'read')) return specimenPair(p).first?
    work('read','fusion','放入另一種樣本，預覽融合結果',false):work('pair','fusion','為雁博士選擇第一份樣本',false);
  if(n===8 && !questHas(p,'map')) return !c.radar?work('radar','shelter','用接收器的資料研發偵測器'):work('pin','map','在地圖定位距電梯門 '+signalMap(s.floor).distance+' 的訊號',false);
  if(n===9 && !questHas(p,'wear')) return work('wear','gear',p.wear.blade?'核對佩劍上的星紋':'先在本頁裝備鋼鋒短劍',false);
  return null;
}

// 只在玩家確認時拆封任務包，沿用原配方、安置條件、幸福度與產物。
// 委託用品直接封裝交件。原來的背包、食材效期及玩家的解毒劑不抵扣。
export function applyQuestWork(s,id,value='') {
  const p=s.hero,ok=()=>true;
  if(id==='pair' || id==='read') return matchSpecimens(p,id,value);
  if(id==='pin') return !!s.elevator.radar && value===String(relayX(s.floor)) && questMark(p,'pin');
  if(id==='mix') return !!firstAid(s,'mix',ok) && questHas(p,'mix');
  if(id==='stove' || id==='fire' || id==='soup') {
    const cmd={stove:'unlock',fire:'light',soup:'cook-soup'}[id];
    return !!provisionAction(s,cmd,ok) && questHas(p,id);
  }
  if(id==='bench' || id==='expand') return craft(s,id==='bench'?'bench':'tier') && questHas(p,id);
  if(id==='radar') return !!fieldCommand(s,'research') && questHas(p,id);
  let done=false;
  if(id==='parcel') done=questHas(p,'food') && questHas(p,'water');
  else if(id==='plot') return !!farmCommand(s,'farm-build-plot-'+addedBay(widths(s.elevator),1));
  else if(id==='plant') return !!farmCommand(s,'farm-start-carrot');
  else if(id==='wear') done=p.owned.blade && p.wear.blade;
  return !!done && questMark(p,id);
}
