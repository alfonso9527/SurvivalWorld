import { nextFloorNumber, availableStops } from './floor-log.js';
import { atHaven } from './haven-data.js';
import { inCabin } from './survival.js';
import { departureReason } from './elevator.js';
import { collapseRemaining, collapsing } from './world.js';
import { worldName, regionName } from './destinations.js';

export function stopList(s,{entry,action,intro,sectionTitle}) {
  const stops=availableStops(s),next=nextFloorNumber(s),reason=departureReason(s,inCabin(s));
  const render=f=>{
    const title=f.n+'F　'+(atHaven(f)?'星燈商街':worldName(f.world));
    const left=Math.ceil(collapseRemaining(f));
    const status=f.legacy?'舊進度 · 可使用商店與公會，無登記獎勵':
      atHaven(f)?'交易市場 · 電梯公會':!Number.isFinite(left)?'永不崩塌':
      (collapsing(f)?'崩塌中 · ':'')+'剩 '+Math.floor(left/60)+' 分 '+left%60+' 秒';
    const detail=atHaven(f)?status:regionName(f.world)+' · '+status;
    return entry(title,detail,action('revisit-'+f.n,'回訪 '+f.n+'F',!!reason));
  };
  const safe=stops.filter(atHaven),worlds=stops.filter(f=>!atHaven(f));
  return '<div class="stopTip"><b>所在 '+s.floor.n+'F　·　最高 '+(next-1)+'F</b>'+
    intro('回訪消耗 1 點驅動電力。按 R 或「換樓」會繼續前往 '+next+'F。')+
    (reason?'<strong>'+reason+'</strong>':'')+'</div>'+
    (safe.length?sectionTitle('安全層')+safe.map(render).join(''):'')+
    (worlds.length?sectionTitle('探索過的世界')+worlds.map(render).join(''):'')+
    (!stops.length?intro('暫無可回訪的樓層。離開後，尚未崩塌的場景會出現在這裡。'):'')+
    intro('保留原場景和搜刮進度。離開後限時世界仍會倒數，完全崩塌就從清單移除。舊存檔未記錄的一般世界無法還原。');
}
