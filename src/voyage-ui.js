import { publicRules, voyageRules, liveRules, squall } from './voyage.js';
import { worldRooms } from './world-rooms.js';
import { streetMark } from './street-distance.js';

export function voyageReport(s,{sectionTitle,row,intro}) {
  const {floor:f,elevator:c}=s,v=f.exploration;
  if(!v || f.tutorial) return '';
  const room=f.rooms[v.room],w=worldRooms[f.world.id],active=liveRules(f);
  const ruleText=id=>voyageRules[id].join(' · ');
  const revealed=!!c.radar || f.disaster?.linked || c.zero?.kind==='eye' || !!c.zero && s.hero.traits.includes(9);
  const rules=publicRules(f);
  const timed=v.hidden.map((id,i)=>{
    const start=i?75:30;
    const label=(active.includes(id)?'生效中 · ':'')+start+' 秒'+(i?'替換':'新增');
    return row(label,revealed || f.elapsed>=start?ruleText(id):'未解析');
  }).join('');
  const status=squall(f)?f.world.id==='frost'?'暴風雪':'沙塵暴':'';
  return sectionTitle('世界 '+v.tier+' 階 · 出發時角色 '+v.playerTier+' 階')+
    row('街區與建築',v.districts+' 段 · '+f.rooms.length+' 處支線')+
    row('額外物資','每區 +'+v.richness+' 份 · 停留 '+v.stay+' 秒')+
    row(room.name+' · '+streetMark(room.center),v.step===w.actions.length?'已完成':w.actions[v.step])+
    intro('第一道路障前，站在門前按 E 或點提示。'+w.hint+' 從中央出口撤回。')+
    (status?row(status,'戶外危害加快 75%'):'')+
    sectionTitle('穿越規則 · 公開 '+rules.length+' 條'+(f.weave?' · 已干涉':''))+
    rules.map(k=>row(...voyageRules[k])).join('')+timed+
    intro('首次開門後計時，120 秒解除臨時規則。偵測器、補給站、觀測之眼，或裝上核心後的悟性可提前解析。');
}
