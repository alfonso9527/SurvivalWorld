import { artGlyph } from '../assets/interface-icons.js';
import { huntHint } from './bow-resonance.js';
import { bowArts, bowSchools, bowTree, bowReason, bowCapacity, bowSP, bowKit } from './bow-data.js';
import { summonLevel } from './summon-data.js';
import { skillTier, tierFrame } from './skill-tiers.js';

export function bowSummary(p) {
  return '<div class="bladeRoutes"><div><b>每射一箭 +1　·　箭意 '+p.bow.intent+' / '+bowCapacity(p)+'</b>'+
    '<span>長按 J 自動鎖敵，點敵人指定。幻影與空射都算。九階試招按 K 補滿箭意、全場掛滿留矢，再按 O 射日。</span></div>'+
    '<a class="do" target="_blank" rel="noopener" href="?training=archer&amp;tier=9">九階試招</a></div>';
}
export function bowTreePage(p,selected) {
  const t=skillTier(p,selected);
  const rows=t?Object.values(bowTree).filter(d=>d.tier===t):[
    {name:'心眼 · 箭意 · 留矢',kind:'天生',desc:'走射、跳射維持鎖定，滿箭意回魔。留矢按命中保存在敵人身上，回天箭拔出後沿途貫穿。'},
    {...bowKit.basic,kind:'普攻'},...bowKit.arts.map(k=>bowArts[k])];
  return tierFrame(p,t,bowSummary(p)+(t===9?'<p class="bladeRoute">'+huntHint+'</p>':'')+'<div class="pactTree bladeTree">'+rows.map(d=>{
    const spec=bowArts[d.key],why=t?bowReason(p,d.key):'';
    const innate=d.key==='godMirrors';
    const action=innate?'<small>'+(p.bow.sp.twelveBows?'已生效':'隨十二神影解鎖')+'</small>':t?'<button class="do" data-act="learn-'+d.key+'"'+(why?' disabled':'')+'>'+(p.bow.sp[d.key]?'已學習':d.cost+' SP 學習')+'</button>':'';
    const price=spec?' · '+spec.seconds+' 秒'+(spec.mp?' · '+spec.mp+' MP':''):'';
    return '<section class="entry"><div><b>'+artGlyph(d.key??'basic',d.name,d.color??'#86dfd9')+'<small>'+d.kind+'</small> '+d.name+price+'</b><span>'+d.desc+'</span>'+
      (why && !innate && !p.bow.sp[d.key]?'<em>'+why+'</em>':'')+'</div>'+action+'</section>';
  }).join('')+'</div>',true);
}
export function bowPromotionPanel(p,page,report,demo,why) {
  const {tier,level,max}=summonLevel(p.rank);
  if(page==='duelPause') return ['試弓 · 暫停','<p>離開紅色區域，平射也可跳過。</p><button class="do" data-act="realm-leave">返回公會</button>','繼續戰鬥'];
  if(page==='verdict' && report==='settled') return ['轉階成功　·　'+bowSchools[tier],'<p>已解鎖 '+tier+' 階，按 V 進入技能樹。剩餘 '+bowSP(p)+' SP。</p>','返回轉階大廳'];
  const select=demo?'<select id="realmTier" aria-label="試煉階級">'+Array.from({length:9},(_,n)=>'<option value="'+n+'"'+(tier===n?' selected':'')+'>'+n+' 階 → '+(n+1)+' 階</option>').join('')+'</select>':'';
  const failed=page==='verdict'?(report==='failed'?'儲存失敗，原進度保留。':'試煉未通過，補給已復原。'):'';
  return ['弓箭手轉階 · 試弓',select+'<h2>'+tier+' 階 '+bowSchools[tier]+'　'+level+' / '+max+' 級</h2><p>'+failed+
    '長按 J 走射，跳過平射、走出箭雨。倒數五分鐘內擊敗同職對手即可轉階，入場箭意歸零。</p>'+
    (why?'<b>'+why+'</b>':'<button class="do" data-act="realm-start">開始挑戰</button>'),'返回大廳'];
}
