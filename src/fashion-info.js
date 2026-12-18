import { outfits, fashionParts, setParts } from './fashion.js';
import { fashionStats, pieceStats, suitPowers, suitArts, suitPower, lookStat } from './fashion-power.js';

export function partText(id,part) {
  const [stat,value]=pieceStats[id][part];
  return fashionStats[stat]+' +'+value;
}
export function styleSummary(look) {
  return Object.keys(fashionStats).map(k=>{
    const n=lookStat(look,k);
    return n?fashionStats[k]+' +'+n:'';
  }).filter(Boolean).join('　') || '無時裝加成';
}
export function styleDetails(look,wearing) {
  const power=suitPower(look);
  const progress=outfits.filter(o=>suitPowers[o.id]).map(o=>{
    const count=setParts.filter(k=>look[k]===o.id).length;
    return count?o.name+' '+count+'/3':'';
  }).filter(Boolean);
  const title=wearing?'目前生效':'試穿預覽';
  const gear=Object.entries(fashionParts).map(([k,label])=>{
    const o=outfits.find(item=>item.id===look[k]);
    return '<div><b style="color:'+(o?.accent||'#9aafc0')+'">'+(o?o.pieces[k]:label+' · 原裝')+
      '</b><span>'+(o?partText(o.id,k):'無加成')+'</span></div>';
  }).join('');
  let info=progress.length?progress.join('　')+' · 同套頭飾、服裝、背飾解鎖被動與技能':'這組搭配只有單件屬性';
  if(power) {
    const art=suitArts[power.skill];
    info='<b>'+progress[0]+'</b>　被動「'+power.name+'」'+power.desc+
      '<br><b>主動「'+art.name+'」</b>'+art.desc+
      (wearing?'　<button data-act="tab-arts">配置技能 →</button>':'');
  }
  return '<div class="styleEffects"><div><b>'+title+'</b>　'+styleSummary(look)+'</div><div>'+info+'</div>'+
    '<details><summary>各部位屬性</summary><div class="stylePieces">'+gear+'</div></details></div>';
}
