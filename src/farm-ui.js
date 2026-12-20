import { farmKinds } from './farm-data.js';
import { farmOrder, farmSpace } from './farm.js';
import { MATERIALS, capacity, stored } from './workshop.js';
import { farmIcon } from '../assets/farm.js';

export function farmSummary(h) {
  const ready=Object.values(h.farm??{}).reduce((n,a)=>n+a[0],0);
  return '種植 '+farmSpace(h,'plot')+' 格　養殖 '+farmSpace(h,'pen')+' 格'+(ready?'　可收成 '+ready+' 格':'');
}
export function farmPanel(s,{sectionTitle,action,intro}) {
  const h=s.home,total=s.elevator.tier+1;
  const groupPanel=(group,title)=>sectionTitle(title+'　'+farmSpace(h,group)+' / '+total+' 格')+
    Object.entries(farmKinds).filter(([,spec])=>spec.group===group).map(([id,spec])=>{
      const {locked,amount,free,ready,harvest}=farmOrder(s,id);
      const wait=h.farm?.[id]?.slice(1).map((n,i)=>n?n+' 格再 '+(i+1)+' 趟':'').filter(Boolean).join('、');
      const cost=spec.feed?'罐頭 −'+spec.feed:'免費播種';
      const label=!free?'已滿':!amount?'缺罐頭':spec.feed?'投餵':'播種';
      return '<div class="farmRow">'+farmIcon(id)+'<div class="farmInfo"><b>'+spec.name+'</b><span>'+cost+
        ' · '+spec.trips+' 趟後 '+MATERIALS[spec.item]+' +'+spec.yield+'</span>'+
        (wait?'<span>'+wait+'</span>':'')+(ready?'<em>成熟 '+ready+' 格'+(harvest<ready?' · 倉位不足的留在原處':'')+'</em>':'')+
        '</div><div class="farmTools">'+(ready?action('farm-collect-'+id,harvest?'收成 × '+harvest:'倉庫已滿',locked || !harvest,'ripe'):'')+
        (free || !ready?action('farm-start-'+id,label,locked || !amount):'')+
        (amount>1?action('farm-start-'+id+'-all','全部 × '+amount,locked):'')+'</div></div>';
    }).join('');
  return '<div class="farmStock">倉庫　罐頭 '+h.food+'　藥草 '+h.herb+'　材料 '+stored(h)+' / '+capacity(h)+'</div>'+
    intro('每間艙房各有一格種植和養殖空間。在艙內播種或投餵，主動換樓抵達後成長一次。成熟會保留到收成。')+
    (farmOrder(s,'carrot').locked?intro('就職後回電梯內操作。'):'')+
    groupPanel('plot','種植')+groupPanel('pen','養殖')+
    intro('每次收成後釋出該格。蔬菜、雞蛋和魚加工成罐頭。投餵消耗倉庫罐頭。週期與產量為暫定試玩值。');
}
