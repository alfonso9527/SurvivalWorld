import { routeKeys, endDamageHint, scarHint } from './blade-routes.js';
import { swordPaths, swordStats, focusManaHint } from './sword-data.js';
import { swordPoints } from './sword.js';
import { swordSP, swordSchools } from './sword-tree.js';
import { swordNewSkills } from './sword-tree-ui.js';
import { summonLevel } from './summon-data.js';

export function swordPanel(p) {
  if(!p.swordplay) return '';
  const points=swordPoints(p),stats=swordStats(p.swordplay.tree,p.swordplay.sp);
  return '<section class="swordPanel"><details class="skillHelp" data-skill-fold="focus"><summary>劍心與連招說明</summary>'+
    '<div class="pactOptions"><a class="do" href="?training=blade&amp;tier=9&amp;build=full&amp;start=dojo" target="_blank" rel="noopener">九階試招 · 不存檔</a></div>'+
    '<p>按「套用連招」會替換指定欄位，已有的同招會交換位置。九階六招占用 J，劍心不足時可長按 J 暫用普攻。</p>'+
    '<p>0～8 階依序命中，1.6 秒內接亮起的招式，完成時回 8 MP、10 劍心。九階五套各按一次即可，終焉須有至少 1 劍心、1 MP，耗盡兩者追擊全圖。'+endDamageHint+scarHint+'</p>'+
    '<p>普攻免費，命中回 4 MP。技能消耗劍心，打空照扣。每段至少打中一敵就回一次劍心，殘影另計。J 換招後若劍心不足，長按 J 可暫用普攻，放開後再按就能施放原招。'+focusManaHint+'拔刀斬出手後，按鍵亮起「追斬」時再按同一鍵。踏風斬起手可閃避，架劍擋下攻擊後趁金光反擊。</p>'+
    '<p>劍心 '+p.swordplay.focus+'%　·　25% 攻速 +15%，50% 新劍技冷卻 −15%，75% 殘影追擊。100% 極意時挑月、拔刀、千鋒與進化招式追加半傷，拔刀多一次追斬。受擊 −'+(p.swordplay.sp?.intentWell?15:25)+'。</p>'+
    '<p>連段 '+stats.window.toFixed(2)+' 秒 · 第三段 ×'+stats.third.toFixed(1)+
    ' · 拔刀射程 '+stats.range+' · 終結 ×'+stats.finish.toFixed(1)+
    ' · 架劍 '+stats.guard.toFixed(2)+' 秒 · 反擊 +'+stats.counter+'%</p>'+
    '</details><details class="skillHelp" data-skill-fold="paths"><summary>刀術修行 · 可用 '+points+' 點</summary>'+
    '<p>當階滿級到安全層公會二樓挑戰。每次轉階得 1 點，每路最多 5 點，投入後固定。以下為每點試玩值。</p>'+
    Object.entries(swordPaths).map(([key,path])=>{
      const n=p.swordplay.tree[key];
      return '<div class="entry"><div><b>'+path.name+'　'+n+' / 5</b><span>'+path.desc+'</span></div>'+
        '<button class="do" data-act="sword-'+key+'"'+(!points || n>=5?' disabled':'')+' aria-label="修習'+path.name+'">＋1</button></div>';
    }).join('')+'</details></section>';
}
export function swordPromotionPanel(p,page,report,demo,why) {
  const {tier,level,max}=summonLevel(p.rank);
  const start='<button class="do" data-act="realm-start">開始挑戰　·　5:00</button>';
  if(page==='duelPause') return ['問刀試煉 · 暫停','<p>跳過紅色刀痕，或在落刀前架劍反擊。按 Q 使用補給。</p>'+
    '<button class="do" data-act="realm-leave">放棄試煉，返回公會</button>','繼續戰鬥'];
  if(page==='verdict') {
    if(report==='settled') return ['轉階成功　·　'+tier+' 階刀客','<h2>獲得 1 點刀術點</h2><p>按 V 開啟轉職技能樹，剩餘 '+swordSP(p)+' SP。原有刀術點可另外投入連鋒、劍氣或心眼。累積經驗已結算，目前 '+tier+' 階 '+level+' 級。</p>'+swordNewSkills(tier),'返回轉階大廳'];
    if(report==='failed') return ['轉階尚未儲存','<p>寫入失敗，保留原角色和物品。請確認儲存空間與其他分頁。</p>','返回大廳'];
    return [report==='timeout'?'時間已到':'挑戰失敗','<p>角色及補給都已復原。試著等紅色刀痕快滿時再架劍。</p>'+start,'返回大廳'];
  }
  const select=demo?'<label>獨立試演 · 不存檔　<select id="realmTier">'+Array.from({length:9},(_,n)=>
    '<option value="'+n+'"'+(n===report?' selected':'')+'>'+n+' 階 → '+(n+1)+' 階</option>').join('')+'</select></label>':'';
  return ['刀客轉階　·　問刀試煉',select+'<h2>'+tier+' 階刀客　'+level+' / '+max+' 級</h2>'+
    '<p>累積經驗 '+p.xp+'　·　剩餘刀術點 '+swordPoints(p)+'</p>'+
    (tier===9?'<p>已達最高階。</p>':'<p>五分鐘內擊敗 '+(tier+1)+' 階試煉刀客，解鎖「'+swordSchools[tier+1]+'」技能樹並取得 1 點刀術點。按 V 分配。入場回滿生命，MP 回滿，冷卻和劍心歸零，戰後歸還補給，失敗可重試。</p>'+
    '<p>先長按 J 普攻蓄劍心。紅色刀痕會鎖定落刀範圍。走開、跳起，或在刀痕快滿時架劍，擋住後接拔刀斬。對手生命與出招節奏為試玩值。</p>'+
    (why?'<b>'+why+'</b>':start)),'返回大廳'];
}
export function setupSwordBar(tier,full=false,dojo=false) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='hunterBar swordBar';
  bar.innerHTML='<strong>刀客<small>不存檔</small></strong><select aria-label="刀客階級">'+
    Array.from({length:10},(_,i)=>'<option value="'+i+'">'+i+' 階</option>').join('')+
    '</select><button data-build>'+(full?'配點':'試招')+'</button><button data-test="promotion">轉階</button><button data-test="raid">副本</button><button data-retry>重試</button><span>不存檔 · '+(full?'已學當階刀術，按 V 換招':'按 V 配點或選試招預習')+'</span>';
  const select=bar.querySelector('select');
  select.value=tier;
  if(dojo || full && tier===9) bar.querySelector('span').textContent=full && tier===9?'刀客 · J/K/L/U/I 五套連招 · O 終焉':
    !tier?'長按 J 蓄心 · K → L → O':full?'刀客 · '+routeKeys(tier)+(tier===6?' · 追斬亮起再按':' · 看提示接招'):'刀客 · 按 V 配點或選試招';
  const mode=dojo?'&start=dojo':'';
  const suffix=full?'&build=full':'';
  select.onchange=()=>location.search='?training=blade&tier='+select.value+suffix+mode;
  bar.querySelector('[data-build]').onclick=()=>location.search='?training=blade&tier='+(tier||1)+(full?'':'&build=full')+mode;
  for(const b of bar.querySelectorAll('[data-test]')) {
    b.disabled=tier===9 && b.dataset.test==='promotion';
    b.onclick=()=>location.search='?training='+b.dataset.test+'&job=blade&tier='+tier+suffix;
  }
  const retry=()=>location.reload();
  bar.querySelector('[data-retry]').onclick=retry;
  document.getElementById('game').before(bar);
  return {retry};
}
