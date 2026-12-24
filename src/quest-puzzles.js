import { GENES, geneLabel, effectText } from './talent-data.js';
import { fusionOptions } from './talents.js';
import { questHas, questMark } from './quest-record.js';
import { GATE } from './data.js';
import { streetMark } from './street-distance.js';

// 研究員採回的兩份標本使用正式天賦及起始等級。只讀取合成結果，不改寫角色天賦。
const specimenIds={violet:0,amber:1};
export function specimenPair(p) {
  const samples=Object.entries(specimenIds).filter(([key])=>questHas(p,key))
    .map(([key,id])=>({key,id,grade:GENES[id].min,label:(key==='violet'?'紫色':'琥珀')+' · '+geneLabel(id,GENES[id].min)}));
  const first=samples.find(o=>questHas(p,o.key+'First'));
  const result=fusionOptions({traits:samples.map(o=>o.id),talent:{grades:Object.fromEntries(samples.map(o=>[o.id,o.grade]))}})[0];
  return {samples,first,result:result?geneLabel(result.out,result.grade)+' · '+effectText(result.out,result.grade):''};
}
export function matchSpecimens(p,id,key) {
  if(p.commission!==7 || questHas(p,'read')) return false;
  const {samples,first,result}=specimenPair(p);
  if(!result || !samples.some(o=>o.key===key)) return false;
  if(id==='pair' && !first) return questMark(p,key+'First');
  return id==='read' && !!first && key!==first.key && questMark(p,'read');
}
// 持有可融合的個人天賦時，正式的配方預覽也能交件。無須確認永久融合。
export function inspectFusion(p,key) {
  if(p.commission!==7 || !questHas(p,'violet') || !questHas(p,'amber') ||
     !fusionOptions(p).some(o=>'fuse-'+o.a+'-'+o.b+'-'+o.out===key)) return false;
  return questMark(p,'read');
}

// 街角天線位於第一道路障前。以電梯門為零點，定位和現場互動共用同一個座標。
export const relayX=f=>GATE+310+((f.n+(f.world.region??1))%4)*30;
export function signalMap(f) {
  const x=relayX(f);
  const spots=[['電梯門',GATE],['街角天線',x],['診所入口',f.rooms[0].center]];
  return {distance:streetMark(x),spots:spots.map(([name,at])=>({name,x:at,distance:streetMark(at)}))};
}
