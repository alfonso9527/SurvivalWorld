import { heroAttackPower } from './attack-power.js';
import { heroLifeLimit } from './hero-life.js';
import { raidPower } from './raid-gear.js';
import { martialTempo, martialMana, martialRegen } from './combat-attributes.js';
import { statIcons } from '../assets/stat-icons.js';
import { abilityKeys, abilityNames, attributeValue, luckOf, pointsLeft, pointBudget } from './attributes.js';
import { chanceText, criticalFactor } from './luck.js';

function statButton(key,op,label,verb,off) {
  return '<button type="button" data-act="attr-'+op+'-'+key+'" aria-label="'+verb+abilityNames[key]+'"'+(off?' disabled':'')+'>'+label+'</button>';
}
function martialPreview(p,preview) {
  if(!p.bow && !p.swordplay) return '';
  const value=(label,calc,unit='',digits=2)=>{
    const from=calc(p),to=calc(preview);
    // 一點精神的增幅可能小於 0.005，只有數值看不出差異時才增加顯示位數。
    while(from!==to && digits<7 && from.toFixed(digits)===to.toFixed(digits)) digits++;
    const before=Number(from.toFixed(digits)),after=Number(to.toFixed(digits));
    return '<span>'+label+' <b>'+before+(after!==before?' → <em>'+after+'</em>':'')+unit+'</b></span>';
  };
  return '<div class="martialPreview" aria-live="polite">'+
    value('攻擊力',q=>heroAttackPower(q)*raidPower(q),'',4)+value('普攻速度加成',q=>(martialTempo(q)-1)*100,'%')+
    value('生命上限',heroLifeLimit)+value('魔力上限',martialMana)+value('自然回魔',martialRegen,'/秒',3)+'</div>';
}
function allocationTip(p) {
  if(p.bow || p.swordplay) return (p.bow?'敏捷提升攻擊力和普攻速度，力量也加攻擊力。':'力量提升攻擊力，敏捷加快普攻。')+
    '體質增加 HP 上限，智力增加 MP 上限，精神加快回魔。這五項只計投入點數，效果遞減（試玩值）。';
  return '幸運影響通用機率。召喚師的智力增加魔力，精神提升回魔並降低維持消耗，夥伴繼承各項屬性。'+
    (p.career.job===null?'刀客主力量，弓箭手主敏捷。':'')+'未用點數可留到之後。';
}
export function attributeEditor(p,draft=p.attributes) {
  const birth=p.career.stage==='talent',preview={...p,attributes:draft};
  const left=pointsLeft(preview),total=pointBudget(p),available=birth?total:pointsLeft(p);
  const cards=abilityKeys.map(key=>{
    const [color,path]=statIcons[key],spent=draft.spent[key],min=birth?0:p.attributes.spent[key];
    return '<div class="statTile" style="--tint:'+color+'">'+
      '<div class="statLabel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+
      abilityNames[key]+'<b>'+attributeValue(preview,key)+'</b>'+
      '<span>'+draft.base[key]+' ＋ '+spent+'</span></div><div class="statKeys">'+
      statButton(key,'less','−','減少一點',spent<=min)+statButton(key,'more','＋','增加一點',!left)+
      statButton(key,'max','全加','剩餘點數全加到',!left)+'</div></div>';
  }).join('');
  return '<div class="statEditor">'+(birth?'<div class="birthTip">先配點或保留點數，再免費抽天賦。抽到立即生效。</div>':'')+
    '<div class="statHead"><div>可用點數　<strong aria-live="polite">'+left+'</strong> / '+total+
    '</div><button data-act="attr-reset"'+(left===available?' disabled':'')+'>重設本次配點</button></div>'+
    '<div class="statGrid">'+cards+'</div>'+martialPreview(p,preview)+
    '<div class="statEffect"><b>幸運 '+luckOf(preview)+' ＋ 心情 '+p.needs.mood+'</b>　珍稀開箱率 '+chanceText(preview,'chest')+'　暴擊率 '+chanceText(preview,'critical')+'　暴擊傷害 ×'+criticalFactor+
    '<div>心情超過起始值時提高角色暴擊率。幸運也會提高高階天賦、稀有掉落、隱藏事件及特殊樓層的機率。</div></div>'+
    '<div class="statTip">'+allocationTip(p)+
    (birth?'抽取後鎖定已分配的點數。天賦為 D ～ SSS，可連鎖追加。':'確認後無法收回已分配的點數。')+'</div></div>';
}
