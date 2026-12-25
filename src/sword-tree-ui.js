import { bladeRoutes, routeKeys, bookFor, finalBlade } from './blade-routes.js';
import { canBindRoute } from './blade-combo.js';
import { swordSchools, swordTree, swordSP, swordLearnReason } from './sword-tree.js';
import { swordKit, swordArts, focusManaHint } from './sword-data.js';
import { bladeShape } from './sword-combat.js';
import { bladeCost, focusCost } from './sword-focus.js';
import { summonLevel, awaitingTrial } from './summon-data.js';
import { bindingKeys } from './skill-bar.js';
import { equippedArt, recharge, artTitle } from './careers.js';

// 短冷卻劍招在最後兩秒顯示十分位。還不能施放時至少顯示 0.1 秒。
export function cooldownLabel(p,key,seconds) {
  if(p.swordplay && Object.hasOwn(swordArts,key) && seconds>0 && seconds<=2)
    return Math.max(1,Math.ceil(seconds*10-1e-8))/10;
  return Math.ceil(seconds);
}
const bladeSeconds=(p,key)=>Number(recharge(p,key).toFixed(2))+' 秒';

function resourceCost(p,key) {
  if(key===finalBlade) return '全部劍心與 MP';
  const mp=bladeCost(p.swordplay,key);
  return focusCost(key)+' 劍心'+(mp?' · '+mp+' MP':'');
}
export function routeText(p,t) {
  if(t===9) return 'J 疾風連牙（0～2） · K 流影裂空（3～5） · L 破曉（6） · U 百影斬（7） · I 終式・寂滅（8） · O 終焉';
  return bladeRoutes[t].map(k=>artTitle(p,k)).join(' → ');
}
export function routesPanel(p) {
  const {tier}=summonLevel(p.rank);
  return '<details class="bladeRoutes"><summary>連招配置　·　0～'+tier+' 階</summary>'+
    '<p>按「套用」會替換指定欄位，已有的同招會交換位置。九階六招占用 J，劍心不足時可長按 J 暫用普攻。</p>'+
    Array.from({length:tier+1},(_,i)=>{
      const n=tier-i,ready=canBindRoute(p,n);
      return '<div class="entry"><div><b>'+n+' 階　'+(n===9?'五套連招與終焉':routeKeys(n))+'</b><span>'+routeText(p,n)+'</span></div>'+
        '<button class="do" data-act="routeBlade-'+n+'" '+(ready?'':'disabled')+'>'+(ready?'套用':'未習得')+'</button></div>';
    }).join('')+'</details>';
}
function swordNode(p,d) {
  const n=p.swordplay.sp?.[d.key]||0,reason=swordLearnReason(p,d.key),active=d.art;
  const prior=d.requires?swordTree[d.requires].name:'';
  const base=d.base==='basic'?swordKit.basic.name:swordArts[d.base]?.name;
  const hotkey=active && bindingKeys.find((_,i)=>equippedArt(p,i)===d.key);
  const tag=hotkey?'　'+hotkey+' 已配置':active && n?'　可配置':'';
  const info=active?'　'+(active.hit?(bookFor(d.key)?'尾刀 ×':'基礎 ×')+active.scale+' · ':'')+resourceCost(p,d.key)+' · '+bladeSeconds(p,d.key):'';
  const cost=n===d.max?'已滿級':d.cost+' SP '+(n?'升級':'學習');
  return '<section class="entry"><div><b><small>'+d.kind+'</small> '+d.name+'　'+n+'/'+d.max+tag+'</b>'+
    '<span>'+(base?base+' → '+d.name+'　':'')+d.desc+info+'</span>'+
    (prior?'<em>前置 · '+prior+(p.swordplay.sp?.[d.requires]?' ✓':'')+'</em>':'')+
    (reason==='SP 不足'?'<em>SP 不足</em>':'')+'</div>'+
    '<button class="do" data-act="learn-'+d.key+'" aria-label="'+d.name+' '+cost+'"'+(reason?' disabled':'')+'>'+cost+'</button></section>';
}
export function swordTreePage(p) {
  const {tier,level,max}=summonLevel(p.rank);
  const start='<div class="entry"><div><b>天生 · 劍心</b><span>普攻免費，施放技能消耗劍心。每段至少打中一敵就回一次劍心，精準閃避和格擋也能蓄心。25% 加攻速，50% 縮冷卻，75% 殘影追擊，100% 進入極意。'+focusManaHint+'殘影也算一段。</span></div></div>'+
    ['basic',...swordKit.arts].map(k=>{
      const d=k==='basic'?swordKit.basic:swordArts[k];
      return '<div class="entry"><div><b>'+d.name+(k==='basic'?'':'　'+bladeSeconds(p,k)+' · '+resourceCost(p,k))+'</b><span>'+d.desc+'</span></div></div>';
    }).join('');
  return '<div class="bladeHeader"><b>刀客　'+tier+' 階 · '+level+' / '+max+' 級</b><strong>'+swordSP(p)+' SP</strong>'+
    '<button class="do" data-act="tab-arts">配置技能</button></div>'+
    (awaitingTrial(p)?'<p>本階滿級，累積 '+p.xp+' 經驗。前往公會二樓挑戰問刀試煉。</p>':'')+
    '<p>升 1 級得 1 SP。每級費用為技能階級 × 5 SP，投入後固定。主動技每升一級冷卻縮短 1 秒，攻擊劍技最低 1 秒，其餘最低 2 秒。終焉固定 30 秒。其餘秒數已計入配裝、劍心與當前增益。進化保留原按鍵與冷卻。數值暫定。</p>'+
    swordSchools.map((name,t)=>{
      const rows=Object.values(swordTree).filter(d=>d.tier===t);
      const title=t>tier?'通過 '+t+' 階試煉開放':t?rows.filter(d=>p.swordplay.sp?.[d.key]).length+' / '+rows.length+' 已習得':'天生與初始六招';
      return '<details class="pactTree bladeTree" data-tier="'+t+'"'+(tier===t?' open':'')+'><summary>'+t+' 階　'+name+
        '<small>'+title+'</small></summary>'+'<p class="bladeRoute">'+(t===9?'六招配置 · ':'推薦 '+routeKeys(t)+'　')+routeText(p,t)+'</p>'+(t?rows.map(d=>swordNode(p,d)).join(''):start)+'</details>';
    }).join('');
}
export function swordNewSkills(tier) {
  return '<h2>'+swordSchools[tier]+'　·　新開放刀術</h2>'+Object.values(swordTree).filter(d=>d.tier===tier)
    .map(d=>'<div class="entry"><div><b>'+d.name+'　·　'+d.kind+'　'+d.cost+' SP</b><span>'+d.desc+'</span></div></div>').join('');
}
export function bladeDescription(p,key,desc) {
  if(!p.swordplay || !key) return desc;
  const n=p.swordplay.sp?.[key],d=swordTree[key];
  const cost=key===finalBlade?'':'消耗 '+resourceCost(p,key)+'。';
  if(d) {
    const shape=bladeShape(p.swordplay,key);
    const hint=shape.hit?(bookFor(key)?'尾刀 ':'')+(shape.radial?'周圍 ':'前方 ')+shape.range+' · 基礎 ×'+shape.scale+'。':'';
    return 'Lv.'+n+'　'+cost+hint+desc;
  }
  return cost+desc;
}
