import { swordPaths, swordStats } from './sword-data.js';
import { swordPoints } from './sword.js';
import { swordSP, swordSchools } from './sword-tree.js';
import { swordNewSkills } from './sword-tree-ui.js';
import { bladeCost } from './sword-combat.js';
import { summonLevel } from './summon-data.js';

export function swordPanel(p) {
  if(!p.swordplay) return '';
  const {tier,level,max}=summonLevel(p.rank),points=swordPoints(p),stats=swordStats(p.swordplay.tree,p.swordplay.sp);
  return '<section class="swordPanel"><h2>劍士　'+tier+' 階 '+level+' / '+max+' 級　·　劍術點 '+points+'</h2>'+
    '<div class="pactOptions"><button class="do" data-act="tab-tree">轉職技能樹 · '+swordSP(p)+' SP</button>'+
    '<a class="do" href="?training=swordsman&amp;tier=9&amp;build=full" target="_blank" rel="noopener">九階試招 · 不存檔</a></div>'+
    '<p>挑月斬命中就能接拔刀斬，消耗 2 點劍意。等冷卻時用三連劍蓄力，'+(p.swordplay.sp?.boundless?'無極劍':p.swordplay.sp?.manyCuts?'萬鋒斬':'千鋒斬')+'消耗 '+bladeCost(p.swordplay,'thousandCuts')+' 點。成功格擋後趁金光還在時出劍。</p>'+
    '<p>連段 '+stats.window.toFixed(2)+' 秒 · 第三段 ×'+stats.third.toFixed(1)+
    ' · 拔刀射程 '+stats.range+' · 終結 ×'+stats.finish.toFixed(1)+
    ' · 架劍 '+stats.guard.toFixed(2)+' 秒 · 反擊 +'+stats.counter+'%</p>'+
    '<details'+'><summary>劍術修行　·　每次轉階得 1 點</summary>'+
    '<p>當階滿級到安全層公會二樓挑戰。每路最多 5 點，投入後固定。以下為每點試玩值。</p>'+
    Object.entries(swordPaths).map(([key,path])=>{
      const n=p.swordplay.tree[key];
      return '<div class="entry"><div><b>'+path.name+'　'+n+' / 5</b><span>'+path.desc+'</span></div>'+
        '<button class="do" data-act="sword-'+key+'"'+(!points || n>=5?' disabled':'')+' aria-label="修習'+path.name+'">＋1</button></div>';
    }).join('')+'</details></section>';
}
export function swordPromotionPanel(p,page,report,demo,why) {
  const {tier,level,max}=summonLevel(p.rank);
  const start='<button class="do" data-act="realm-start">開始挑戰　·　5:00</button>';
  if(page==='duelPause') return ['問劍試煉 · 暫停','<p>跳過紅色劍痕，或在落劍前架劍反擊。按 Q 使用補給。</p>'+
    '<button class="do" data-act="realm-leave">放棄試煉，返回公會</button>','繼續戰鬥'];
  if(page==='verdict') {
    if(report==='settled') return ['轉階成功　·　'+tier+' 階劍士','<h2>獲得 1 點劍術點</h2><p>按 V 開啟轉職技能樹，剩餘 '+swordSP(p)+' SP。原有劍術點可另外投入連鋒、劍氣或心眼。累積經驗已結算，目前 '+tier+' 階 '+level+' 級。</p>'+swordNewSkills(tier),'返回轉階大廳'];
    if(report==='failed') return ['轉階尚未儲存','<p>寫入失敗，保留原角色和物品。請確認儲存空間與其他分頁。</p>','返回大廳'];
    return [report==='timeout'?'時間已到':'挑戰失敗','<p>角色及補給都已復原。試著等紅色劍痕快滿時再架劍。</p>'+start,'返回大廳'];
  }
  const select=demo?'<label>獨立試演 · 不存檔　<select id="realmTier">'+Array.from({length:9},(_,n)=>
    '<option value="'+n+'"'+(n===report?' selected':'')+'>'+n+' 階 → '+(n+1)+' 階</option>').join('')+'</select></label>':'';
  return ['劍士轉階　·　問劍試煉',select+'<h2>'+tier+' 階劍士　'+level+' / '+max+' 級</h2>'+
    '<p>累積經驗 '+p.xp+'　·　剩餘劍術點 '+swordPoints(p)+'</p>'+
    (tier===9?'<p>已達最高階。</p>':'<p>五分鐘內擊敗 '+(tier+1)+' 階試煉劍士，解鎖「'+swordSchools[tier+1]+'」技能樹並取得 1 點劍術點。按 V 分配。入場回滿生命，冷卻和劍意歸零，戰後歸還補給，失敗可重試。</p>'+
    '<p>紅色劍痕會鎖定落劍範圍。走開、跳起，或在劍痕快滿時架劍，擋住後接拔刀斬。對手生命與出招節奏為試玩值。</p>'+
    (why?'<b>'+why+'</b>':start)),'返回大廳'];
}
export function setupSwordBar(tier,full=false) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='hunterBar swordBar';
  bar.innerHTML='<strong>劍士<small>不存檔</small></strong><select aria-label="劍士階級">'+
    Array.from({length:10},(_,i)=>'<option value="'+i+'">'+i+' 階</option>').join('')+
    '</select><button data-build>'+(full?'配點':'試招')+'</button><button data-test="promotion">轉階</button><button data-test="raid">副本</button><button data-retry>重試</button><span>不存檔 · '+(full?'已學當階劍術，按 V 換招':'按 V 配點或選試招預習')+'</span>';
  const select=bar.querySelector('select');
  select.value=tier;
  const suffix=full?'&build=full':'';
  select.onchange=()=>location.search='?training=swordsman&tier='+select.value+suffix;
  bar.querySelector('[data-build]').onclick=()=>location.search='?training=swordsman&tier='+(tier||1)+(full?'':'&build=full');
  for(const b of bar.querySelectorAll('[data-test]')) {
    b.disabled=tier===9 && b.dataset.test==='promotion';
    b.onclick=()=>location.search='?training='+b.dataset.test+'&job=swordsman&tier='+tier+suffix;
  }
  const retry=()=>location.reload();
  bar.querySelector('[data-retry]').onclick=retry;
  document.getElementById('game').before(bar);
  return {retry};
}
