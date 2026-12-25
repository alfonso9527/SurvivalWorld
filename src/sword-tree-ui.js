import { swordSchools, swordTree, swordSP, swordLearnReason } from './sword-tree.js';
import { swordKit, swordArts } from './sword-data.js';
import { bladeCost, bladeShape, swordLimit } from './sword-combat.js';
import { summonLevel, awaitingTrial } from './summon-data.js';
import { bindingKeys } from './skill-bar.js';
import { equippedArt } from './careers.js';

function swordNode(p,d) {
  const n=p.swordplay.sp?.[d.key]||0,reason=swordLearnReason(p,d.key),active=d.art;
  const prior=d.requires?swordTree[d.requires].name:'';
  const base=d.base==='basic'?swordKit.basic.name:swordArts[d.base]?.name;
  const hotkey=active && bindingKeys.find((_,i)=>equippedArt(p,i)===d.key);
  const tag=hotkey?'　'+hotkey+' 已配置':active && n?'　可配置':'';
  const info=active?'　'+(active.hit?'基礎 ×'+active.scale+' · ':'')+(active.cost?active.cost+' 劍意 · ':'')+Math.max(2,active.seconds-Math.max(0,n-1))+' 秒':'';
  const cost=n===d.max?'已滿級':d.cost+' SP '+(n?'升級':'學習');
  return '<section class="entry"><div><b><small>'+d.kind+'</small> '+d.name+'　'+n+'/'+d.max+tag+'</b>'+
    '<span>'+(base?base+' → '+d.name+'　':'')+d.desc+info+'</span>'+
    (prior?'<em>前置 · '+prior+(p.swordplay.sp?.[d.requires]?' ✓':'')+'</em>':'')+
    (reason==='SP 不足'?'<em>SP 不足</em>':'')+'</div>'+
    '<button class="do" data-act="learn-'+d.key+'" aria-label="'+d.name+' '+cost+'"'+(reason?' disabled':'')+'>'+cost+'</button></section>';
}
export function swordTreePage(p) {
  const {tier,level,max}=summonLevel(p.rank);
  const start='<div class="entry"><div><b>天生 · 劍意</b><span>三連劍、挑月斬或格擋可蓄劍意。上限 '+swordLimit(p.swordplay)+' 點。</span></div></div>'+
    ['basic',...swordKit.arts].map(k=>{
      const d=k==='basic'?swordKit.basic:swordArts[k];
      return '<div class="entry"><div><b>'+d.name+'</b><span>'+d.desc+'</span></div></div>';
    }).join('');
  return '<div class="bladeHeader"><b>劍士　'+tier+' 階 · '+level+' / '+max+' 級</b><strong>'+swordSP(p)+' SP</strong>'+
    '<button class="do" data-act="tab-arts">配置技能</button></div>'+
    (awaitingTrial(p)?'<p>本階滿級，累積 '+p.xp+' 經驗。前往公會二樓挑戰問劍試煉。</p>':'')+
    '<p>升 1 級得 1 SP。每級費用為技能階級 × 5 SP，投入後固定。主動技升級縮短 1 秒冷卻，最低 2 秒。進化保留原按鍵與冷卻。數值暫定。</p>'+
    swordSchools.map((name,t)=>{
      const rows=Object.values(swordTree).filter(d=>d.tier===t);
      const title=t>tier?'通過 '+t+' 階試煉開放':t?rows.filter(d=>p.swordplay.sp?.[d.key]).length+' / '+rows.length+' 已習得':'天生與初始六招';
      return '<details class="pactTree bladeTree" data-tier="'+t+'"'+(tier===t?' open':'')+'><summary>'+t+' 階　'+name+
        '<small>'+title+'</small></summary>'+(t?rows.map(d=>swordNode(p,d)).join(''):start)+'</details>';
    }).join('');
}
export function swordNewSkills(tier) {
  return '<h2>'+swordSchools[tier]+'　·　新開放劍術</h2>'+Object.values(swordTree).filter(d=>d.tier===tier)
    .map(d=>'<div class="entry"><div><b>'+d.name+'　·　'+d.kind+'　'+d.cost+' SP</b><span>'+d.desc+'</span></div></div>').join('');
}
export function bladeDescription(p,key,desc) {
  if(!p.swordplay || !swordArts[key]) return desc;
  const n=p.swordplay.sp?.[key],d=swordTree[key];
  if(d) {
    const shape=bladeShape(p.swordplay,key);
    const hint=shape.hit?(shape.radial?'周圍 ':'前方 ')+shape.range+' · 基礎 ×'+shape.scale+'。':'';
    return 'Lv.'+n+'　'+(d.art.cost?'消耗 '+d.art.cost+' 劍意。':'')+hint+desc;
  }
  if(key==='thousandCuts') return desc.replace('消耗 5','消耗 '+bladeCost(p.swordplay,key));
  return desc;
}
