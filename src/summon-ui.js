import { summonRoster, summonLevel } from './summon-data.js';
import { spiritHealth } from './summons.js';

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
    '</span></div></div><details class="summonGuide"><summary>各階召喚物 · 僅能召喚當階（升階條件暫定）</summary><div>'+
    summonRoster.map((r,i)=>'<span'+(i===tier?' aria-current="true"':'')+'>'+i+' 階　'+r.name+'</span>').join('')+
    '</div></details>';
}
