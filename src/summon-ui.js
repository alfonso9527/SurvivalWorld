import { spiritList } from './contract-data.js';
import { packSummary } from './contract-ui.js';
import { spLeft } from './contract.js';
import { summonRoster, summonLevel } from './summon-data.js';
import { spiritDamage, spiritTiming } from './summons.js';

import { bindingKeys } from './skill-bar.js';
import { equippedArt } from './careers.js';

export function packHint(p) {
  const slot=bindingKeys.find((_,i)=>equippedArt(p,i)==='summon');
  return slot?'按 '+slot+' 開啟萬靈契約，選擇召喚或收回。':'按 V 配置萬靈契約。';
}
export function packPanel(p) {
  if(!p.pack) return '';
  const tier=p.pack.tier;
  return packSummary(p)+'<div class="pactOptions"><button class="do" data-act="tab-tree">轉職技能樹 · '+spLeft(p)+' SP</button>'+
    '<button class="do" data-act="tab-contract">萬靈契約</button><a class="do" href=\'?training=summoner\' target="_blank" rel="noopener">0～9 轉實戰試演（不存檔）</a></div><p>'+packHint(p)+'　每轉保留之前所有夥伴。</p>'+
    '<details class="summonGuide"><summary>各階召喚物 · 技能試演</summary>'+
    '<div class="demoPick"><button type="button" aria-label="上一階">◀</button><select aria-label="選擇試演階級">'+
    summonRoster.map((r,i)=>'<option value="'+i+'"'+(i===tier?' selected':'')+'>'+i+' 階　'+r.name+(i===tier?'（當階）':'')+'</option>').join('')+
    '</select><button type="button" aria-label="下一階">▶</button></div>'+
    '<div class="demoStage"><canvas width="840" height="402" aria-label="召喚物普攻與自動技慢速試演"></canvas>'+
    '<div aria-live="polite"></div></div><small>僅供試演，顯示基礎招式示意，實戰依屬性及技能變化。試玩數值暫定。滿級請至電梯公會二樓轉階。</small></details>';
}

export function demoStats(tier) {
  const group=summonRoster[tier];
  const skills=group.members.map(s=>'<b>'+s.name+' · '+s.skill+'</b>'+(s.freeze?'　凍結 '+s.freeze+' 秒':'')).join('<br>');
  const extra=tier?'<br>其他自動技　'+spiritList[tier+1].skills.slice(1).join('、'):'';
  return skills+extra+'<br>未計屬性與專屬效果　每隻普攻 '+spiritDamage(tier,false)+'　自動技 '+spiritDamage(tier,true)+
    '<br>射程 '+group.members[0].reach+'　技能冷卻 '+spiritTiming.cooldown+' 秒';
}
export function setupSpiritDemo(root,drawSpiritDemo) {
  const box=root.querySelector('.summonGuide');
  if(!box) return null;
  const select=box.querySelector('select'),info=box.querySelector('[aria-live]');
  const c=box.querySelector('canvas').getContext('2d');
  let start=null;
  function reset() {
    start=null;
    info.innerHTML=demoStats(Number(select.value));
  }
  box.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
    select.selectedIndex=(select.selectedIndex+(i?1:-1)+select.length)%select.length;
    reset();
  });
  select.onchange=reset;box.ontoggle=reset;
  reset();
  return now=>{
    if(!box.open) return;
    start??=now;
    drawSpiritDemo(c,Number(select.value),(now-start)/1000);
  };
}
