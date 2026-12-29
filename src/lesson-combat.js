import { equippedArt, artTitle, JOBS } from './careers.js';
import { bindingKeys, bindingInputs, artInputs } from './skill-bar.js';
import { focusCost } from './sword-focus.js';
import { hiddenAssassin } from './assassin-state.js';
import { activeUnits } from './contract.js';
import { questHas } from './quest-record.js';

// 只讀當下的快捷列與戰鬥狀態，不替玩家換招、出手或登記命中。
export function combatLesson(p,live=false) {
  const used=live && questHas(p,'skill'),kill=live && questHas(p,'kill');
  const job=JOBS[p.career.job]?.name??'戰鬥';
  const teach=(text,focus='attack')=>({text,focus,job});
  const cast=(id,tip)=>{
    const index=bindingKeys.findIndex((_,i)=>equippedArt(p,i)===id);
    if(!id || index<0) return teach('按 V 查看配招，在街上施放任一已配置技能','arts');
    return teach(tip(bindingKeys[index]+' '+artTitle(p,id)),bindingInputs[index]);
  };
  if(live && p.carry) return teach('先放下家具，再空手出招','moveItem');
  if(used) {
    if(p.blood && p.blood.pool) return cast('bnBite',key=>'貼近用 '+key+'，命中吸血');
    if(p.assassin && hiddenAssassin(p)) return cast('ambush',key=>'趁隱匿用 '+key+' 背刺');
    if(p.pack && activeUnits(p).length) return teach('夥伴已出戰，靠近獵物一起攻擊');
    return teach('技能已成功，長按 J 擊倒紅記獵物');
  }
  if(p.pack) {
    if(activeUnits(p).length) return cast('focusPack',key=>'夥伴已出戰，用 '+key+' 指揮');
    return cast('summon',key=>key+' →「全部召喚」，夥伴擊殺也算');
  }
  if(p.swordplay) {
    const need=focusCost('moonCut');
    if(live && p.swordplay.focus<need && bindingKeys.some((_,i)=>equippedArt(p,i)==='moonCut'))
      return teach('長按 J 命中蓄劍心 · '+p.swordplay.focus+' / '+need);
    return cast('moonCut',key=>live?'劍心足夠，按 '+key:'長按 J 命中蓄劍心，再按 '+key);
  }
  if(p.bow) return cast('trio',key=>(kill?'在街上施放 ':'點獵物鎖敵，再按 ')+key+' 累積箭意');
  if(p.assassin) return cast('veil',key=>'先用 '+key+'，再從背後突襲');
  if(p.blood) return p.blood.pool?cast('bnBite',key=>'靠近用 '+key+'，命中吸血'):
    cast('bnGive',key=>key+' 存入血池，再靠近噬咬吸血');
  if(p.legion) return cast('nrCut',key=>key+(kill?' · 按 1 呼喊殘魂':'，擊殺後按 1 呼喊殘魂'));
  if(p.divine) {
    const id=artInputs.map((_,i)=>equippedArt(p,i)).find(Boolean);
    return cast(id,key=>key+(p.divine.form?' · 按 9 可送神':'，凡人也能借用神技'));
  }
  return teach('在街上使用一次已裝備技能','skill');
}
