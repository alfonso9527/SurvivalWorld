import { summonRoster, summonLevel } from './summon-data.js';
import { spiritDamage, spiritTiming, spiritHealth } from './summons.js';

import { artKeys } from './skill-bar.js';
import { equippedArt } from './careers.js';

export function packHint(p) {
  const key=p.pack.active?'recallPack':'summon';
  const slot=artKeys.find((_,i)=>equippedArt(p,i)===key);
  const action=p.pack.active?'收回':'召喚';
  if(!slot) return '到技能頁配置「'+action+'」或套用本職五招。';
  if(!p.pack.units.some(u=>u.hp)) return '休養結束後按 '+slot+' 重新召喚。';
  return '按 '+slot+' '+action+summonRoster[p.pack.tier].name+'。';
}
export function packPanel(p) {
  const pack=p.pack;
  if(!pack) return '';
  const {tier,level,max}=summonLevel(p.rank),group=summonRoster[tier];
  const status=group.members.map((m,i)=>{
    const u=pack.units[i];
    const state=u.rest?'休養 '+Math.ceil(u.rest)+' 秒':(pack.active?'出戰':'待命')+' · '+u.hp+'/'+spiritHealth(tier);
    return '<span>'+m.name+'　'+state+'　自動技「'+m.skill+'」'+(u.skill?' · '+Math.ceil(u.skill)+' 秒':'')+'</span>';
  }).join('');
  const effects=[['集火',pack.focus],['鼓舞',pack.rally]].filter(([,n])=>n>0)
    .map(([name,n])=>name+' '+Math.ceil(n)+' 秒').join('　');
  return '<div class="vocation" style="--glint:#82ffda"><i>契</i><div><strong>'+tier+' 階 '+level+' / '+max+' 級 · '+group.name+
    '</strong>'+status+'<span>'+packHint(p)+effects+
    '</span></div></div><details class="summonGuide"><summary>各階召喚物 · 技能試演</summary>'+
    '<div class="demoPick"><button type="button" aria-label="上一階">◀</button><select aria-label="選擇試演階級">'+
    summonRoster.map((r,i)=>'<option value="'+i+'"'+(i===tier?' selected':'')+'>'+i+' 階　'+r.name+(i===tier?'（當階）':'')+'</option>').join('')+
    '</select><button type="button" aria-label="下一階">▶</button></div>'+
    '<div class="demoStage"><canvas width="840" height="402" aria-label="召喚物普攻與自動技慢速試演"></canvas>'+
    '<div aria-live="polite"></div></div><small>僅供試演，實戰只能召喚當階夥伴。數值與升階條件暫定。</small></details>';
}

export function demoStats(tier) {
  const group=summonRoster[tier];
  const skills=group.members.map(s=>'<b>'+s.name+' · '+s.skill+'</b>'+(s.freeze?'　凍結 '+s.freeze+' 秒':'')).join('<br>');
  return skills+'<br>每隻普攻 '+spiritDamage(tier,false)+'　自動技 '+spiritDamage(tier,true)+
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
