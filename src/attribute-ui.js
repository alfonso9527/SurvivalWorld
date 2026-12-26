import { reaperGain, reaperMana } from './reaper-data.js';
import { bloodCap } from './blood-data.js';
import { resetPrice, pointSteps, assignedPoints } from './attribute-plan.js';
import { coinBalance } from './coins.js';
import { maxMana, manaGain, manaDrain } from './contract.js';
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
  if(!p.legion && !p.blood && !p.assassin && !p.bow && !p.swordplay && !p.pack) return '';
  const value=(label,calc,unit='',digits=2)=>{
    const from=calc(p),to=calc(preview);
    // 一點精神的增幅可能小於 0.005，只有數值看不出差異時才增加顯示位數。
    while(from!==to && digits<7 && from.toFixed(digits)===to.toFixed(digits)) digits++;
    const before=Number(from.toFixed(digits)),after=Number(to.toFixed(digits));
    return '<span>'+label+' <b>'+before+(after!==before?' → <em>'+after+'</em>':'')+unit+'</b></span>';
  };
  if(p.blood) return '<div class="martialPreview" aria-live="polite">'+
    value('基礎攻擊',q=>heroAttackPower(q)*raidPower(q),'',4)+value('普攻速度加成',q=>(martialTempo(q)-1)*100,'%')+
    value('生命上限',heroLifeLimit)+value('血池容量',q=>bloodCap({...q,max:heroLifeLimit(q)}))+'</div>';
  if(p.pack) return '<div class="contractPreview" aria-live="polite">'+
    value('魔力上限',maxMana)+value('自然回魔',manaGain,'/秒')+value('維持消耗',manaDrain,'/秒')+'</div>';
  return '<div class="martialPreview" aria-live="polite">'+
    value('攻擊力',q=>heroAttackPower(q)*raidPower(q),'',4)+value('普攻速度加成',q=>(martialTempo(q)-1)*100,'%')+
    value('生命上限',heroLifeLimit)+value('魔力上限',p.legion?reaperMana:martialMana)+value('自然回魔',p.legion?reaperGain:martialRegen,'/秒',3)+'</div>';
}
function allocationTip(p) {
  if(p.legion) return '力量、敏捷提高攻擊，敏捷也加快普攻。體質增加 HP，智力擴充 MP，精神加快回魔。幸運提高呼喊成功率。';
  if(p.blood) return '體質提高生命與血池容量。力量加攻擊，敏捷加快普攻。沒有魔力。降低容量會失去超額血液。';
  if(p.assassin || p.bow || p.swordplay) return (p.assassin || p.bow?'敏捷提升攻擊力和普攻速度，力量也加攻擊力。':'力量提升攻擊力，敏捷加快普攻。')+
    '體質增加 HP 上限，智力增加 MP 上限，精神加快回魔。這五項只計投入點數，效果遞減（試玩值）。';
  return '幸運影響通用機率。召喚師的智力增加魔力，精神提升回魔並降低維持消耗，夥伴繼承各項屬性。'+
    (p.career.job===null?'刀客主力量，弓箭手和刺客主敏捷。':'')+'未用點數可留到之後。';
}
function allocationTools(p,home,plan) {
  const {reset,trial,step=1}=plan,spent=assignedPoints(p),coins=coinBalance(home);
  const fee=resetPrice+' 電梯幣';
  const line=reset?'退回 '+spent+' 點 · '+(trial?'僅扣試演幣':'確認才扣款'):
    (trial?'試演餘額 ':'餘額 ')+coins+' 電梯幣'+(!spent?' · 尚未配點':coins<resetPrice?' · 餘額不足':'');
  return '<div class="statWash'+(reset?' pending':'')+'"><span role="status">'+line+'</span>'+
    (reset?'<button type="button" data-act="attr-cancel">取消洗點</button>':
      '<button type="button" data-act="attr-wash"'+(!spent || coins<resetPrice?' disabled':'')+'>全部洗點 · '+fee+'</button>')+'</div>'+
    '<div class="statSteps" role="group" aria-label="每次加減的點數">每次 ±'+pointSteps.map(n=>
      '<button type="button" data-act="attr-step-'+n+'" aria-pressed="'+(step===n)+'">'+n+'</button>').join('')+'</div>';
}
export function attributeEditor(p,draft=p.attributes,home={},plan={}) {
  const birth=p.career.stage==='talent',preview={...p,attributes:draft};
  const left=pointsLeft(preview),total=pointBudget(p),available=birth || plan.reset?total:pointsLeft(p);
  const cards=abilityKeys.map(key=>{
    const [color,path]=statIcons[key],spent=draft.spent[key],min=birth || plan.reset?0:p.attributes.spent[key];
    return '<div class="statTile" style="--tint:'+color+'">'+
      '<div class="statLabel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+
      abilityNames[key]+'<b>'+attributeValue(preview,key)+'</b>'+
      '<span>'+draft.base[key]+' ＋ '+spent+'</span></div><div class="statKeys">'+
      statButton(key,'less','−','減少'+(plan.step||1)+'點',spent<=min)+statButton(key,'more','＋','增加'+(plan.step||1)+'點',!left)+
      statButton(key,'max','全加','剩餘點數全加到',!left)+'</div></div>';
  }).join('');
  return '<div class="statEditor">'+(birth?'<div class="birthTip">先配點或保留點數，再免費抽天賦。抽到立即生效。</div>':allocationTools(p,home,plan))+
    '<div class="statHead"><div>可用點數　<strong aria-live="polite">'+left+'</strong> / '+total+
    '</div><button data-act="attr-reset"'+(left===available?' disabled':'')+'>'+(plan.reset?'清空重配':'重設本次配點')+'</button></div>'+
    '<div class="statGrid">'+cards+'</div>'+martialPreview(p,preview)+
    '<div class="statEffect"><b>幸運 '+luckOf(preview)+' ＋ 心情 '+p.needs.mood+'</b>　珍稀開箱率 '+chanceText(preview,'chest')+'　暴擊率 '+chanceText(preview,'critical')+'　暴擊傷害 ×'+criticalFactor+
    '<div>心情超過起始值時提高角色暴擊率。幸運也會提高高階天賦、稀有掉落、隱藏事件及特殊樓層的機率。</div></div>'+
    '<div class="statTip">'+allocationTip(p)+
    (birth?'就職後可花 '+resetPrice+' 電梯幣全部洗點。天賦為 D ～ SSS，可連鎖追加。':
      '分配剩餘點數免費。洗點退回全部自由點，不改出生值、天賦與技能點。超出新上限的生命與魔力會降低。'+
      (plan.trial?'試演只扣模擬電梯幣。':''))+'</div></div>';
}
