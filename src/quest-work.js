import { hasDevice, craft, quote } from './workshop.js';
import { farmCapacity, farmSpace, farmCommand } from './farm.js';
import { widths } from './building.js';
import { addedBay } from './farm-bays.js';
import { firstAid } from './first-aid.js';
import { provisionAction } from './kitchen.js';
import { storeIngredient } from './pantry.js';
import { hearthCost, provisions } from './provision-data.js';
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
        return work('place',null,p.carry?'移到空位按 F 放下家具':'用 N 安置工作台，或在工坊重新製作');
      return work('bench','craft','用維修材料製作工作台');
    }
    if(!c.tier) return work('expand','home','用維修材料擴建第一間艙房');
  }
  if(n===5 && !questHas(p,'mix')) return work('mix','aid','用藥草和水調製解毒劑交給白露');
  if(n===6 && !questHas(p,'soup')) {
    if(!farmCapacity(h,'plot')) return work('plot','farm','在第一間擴建艙開墾土地');
    if(!questHas(p,'plant') && farmSpace(h,'plot')<farmCapacity(h,'plot')) return work('plant','farm','播種胡蘿蔔');
    if(h.hearth===undefined) return work('stove','kitchen','用阿穗的材料解鎖壁爐');
    if(!h.hearth) return work('fire','kitchen',questHas(p,'fire')?'木材已用完，請自備 1 木材生火':'加入木材生火');
    return work('soup','kitchen','用田邊的胡蘿蔔和水煮湯');
  }
  if(n===7 && !questHas(p,'read')) return work('read','fusion','查看融合限制，記下樣本紋路',false);
  if(n===8 && !questHas(p,'map')) return !c.radar?work('radar','shelter','用接收器的資料研發偵測器'):work('map','map','記下偵測器的訊號',false);
  if(n===9 && !questHas(p,'wear')) return work('wear','gear',p.wear.blade?'核對佩劍上的星紋':'先在本頁裝備鋼鋒短劍',false);
  return null;
}

// 只在玩家確認時拆封任務包，沿用原配方、安置條件、幸福度與產物。
// 委託用品直接封裝交件。原來的背包、食材效期及玩家的解毒劑不抵扣。
export function applyQuestWork(s,id) {
  const p=s.hero,h=s.home;
  const grant=cost=>{
    for(const [k,v] of Object.entries(cost)) h[k]=(h[k]??0)+v;
  };
  const ok=()=>true;
  let done=false;
  if(id==='parcel') done=questHas(p,'food') && questHas(p,'water');
  else if(id==='bench' || id==='expand') {
    const recipe=id==='bench'?'bench':'tier';
    if(!questHas(p,id)) grant(quote(s,recipe).cost);
    done=craft(s,recipe);
  } else if(id==='mix') {
    grant({herb:2,water:1});
    done=firstAid(s,'mix',ok);
    if(done) p.health.antidotes--;
  } else if(id==='plot') done=farmCommand(s,'farm-build-plot-'+addedBay(widths(s.elevator),1));
  else if(id==='plant') done=farmCommand(s,'farm-start-carrot');
  else if(id==='stove' || id==='fire' || id==='soup') {
    if(id==='stove') grant(hearthCost);
    if(id==='fire' && !questHas(p,id)) grant({wood:1});
    if(id==='soup') {
      // 任務胡蘿蔔獨立放置，不讓先進先出的食材庫消耗自有庫存。
      const pantry=h.pantry;
      h.pantry={};
      storeIngredient(h,'carrot',provisions.soup.cost.carrot);
      grant({water:provisions.soup.cost.water});
      done=provisionAction(s,'cook-soup',ok);
      if(done) {
        s.home.soup--;
        if(pantry) s.home.pantry=pantry;
        else delete s.home.pantry;
      }
    } else done=provisionAction(s,id==='fire'?'light':'unlock',ok);
  } else if(id==='radar') {
    grant({research:1});done=fieldCommand(s,'research');
  } else if(id==='wear') done=p.owned.blade && p.wear.blade;
  else if(id==='read' || id==='map') done=true;
  if(!done) return false;
  questMark(p,id);
  return true;
}
