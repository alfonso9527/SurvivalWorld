import { ingredients } from './pantry.js';
import { farmPainter } from '../assets/farm-scene.js';
import { farmKinds, farmSites } from './farm-data.js';
import { farmOrder, farmSpace, farmCapacity, farmLocked } from './farm.js';
import { addedBay } from './farm-bays.js';
import { widths } from './building.js';
import { MATERIALS, capacity, stored } from './workshop.js';
import { farmIcon } from '../assets/farm.js';

export function farmSummary(h,c) {
  const ready=Object.values(h.farm??{}).reduce((n,a)=>n+a[0],0);
  const summary=!c.tier?'先向左或向上擴建電梯':!h.farmSites?'可在擴建艙內建造土地與養殖場':
    '土地 '+farmCapacity(h,'plot')+' 格　養殖場 '+farmCapacity(h,'pen')+' 格';
  return summary+(ready?'　可收成 '+ready+' 格':'');
}
function destinations(s,action,index,from,group) {
  const plan=widths(s.elevator),total=s.elevator.tier;
  const move=(to,side='auto')=>'farm-move-'+group+'-'+from+'-'+to+'-'+side;
  const choices=[];
  const start=Math.max(1,Math.min(index-2,total-5));
  for(let i=start;i<=Math.min(start+5,total);i++){
    const key=addedBay(plan,i),[l,b]=key.split(':').map(Number);
    if(key===from) continue;
    const swap=s.home.farmSites?.[key]?.[group];
    choices.push(action(move(key),'<b>'+(l+1)+'F · 艙 '+(b+1)+'</b><small>'+(swap?'⇄ 交換':'移到這裡')+'</small>',false,swap?'swapBay':''));
  }
  const [floor,bay]=from.split(':').map(Number);
  return '<div class="farmDest" data-from="'+from+'" data-group="'+group+'"><strong>'+(floor+1)+'F · 艙 '+(bay+1)+' '+farmSites[group].name+' · 搬到哪裡？</strong>'+
    action(move(from,'left'),'◀ 靠左')+action(move(from,'right'),'靠右 ▶')+
    choices.join('')+action('farm-cancel','取消')+'</div>';
}
function bayPanel(s,action,index,moving) {
  const total=s.elevator.tier;
  if(!total) return '<div class="farmBay"><b>起始艙無法建造農牧設施</b><span>請先在電梯管理向左或向上擴建一間電梯。</span>'+
    action('tab-home','前往電梯管理')+'</div>';
  const key=addedBay(widths(s.elevator),index),[level,bay]=key.split(':').map(Number);
  const current=s.home.farmSites?.[key];
  const controls=total>1?action('farm-prev','上一間',index===1)+
    '<label>擴建艙 <input type="number" id="farmBay" min="1" max="'+total+'" data-index="'+index+'" value="'+index+'"> / '+total+'</label>'+
    action('farm-go','定位')+action('farm-next','下一間',index===total):'';
  return '<div class="farmBay">'+(controls?'<div class="bayNav">'+controls+'</div>':'')+
    '<b>第 '+(level+1)+' 層 · '+(bay+1)+' 號艙'+(!current?'　尚無農牧設施':'')+'</b>'+
    (moving?destinations(s,action,index,moving.from,moving.group):'')+
    '<div class="bayChoices" data-bay="'+key+'">'+Object.entries(farmSites).map(([group,site])=>{
      const done=current?.[group];
      const content=done?'<canvas width="76" height="56" data-farm-tile="'+group+'" aria-hidden="true"></canvas><span>'+site.name+'已建造</span><b>↔ 移動'+site.name+'</b>':
        farmIcon(group)+'建造'+site.name;
      return action((done?'farm-pick-':'farm-build-')+group+'-'+key,content,!!moving || farmLocked(s),done?'installed':'');
    }).join('')+'</div><span>土地和養殖場各限一格，可單建、兩種都建或留空。暫不另收材料。</span></div>';
}
export function farmPanel(s,{sectionTitle,action,intro},selection) {
  const moving=selection?.from?selection:null,index=moving?moving.index:selection;
  const h=s.home;
  const groupPanel=([group,site])=>{
    const built=farmCapacity(h,group),used=farmSpace(h,group);
    const summary=used>built?'原有 '+used+' 格 · 已建 '+built+' 格':'使用 '+used+' / '+built+' 格';
    return sectionTitle(site.activity+'　'+summary)+
      Object.entries(farmKinds).filter(([,spec])=>spec.group===group).map(([id,spec])=>{
        const {locked,amount,free,ready,harvest,fresh}=farmOrder(s,id);
        const output=spec.fresh?Object.entries(spec.fresh).map(([k,n])=>ingredients[k]+' × '+n).join('、'):MATERIALS[spec.item]+' × '+spec.yield;
        const wait=h.farm?.[id]?.slice(1).map((n,i)=>n?n+' 格再 '+(i+1)+' 趟':'').filter(Boolean).join('、');
        const cost=spec.feed?'罐頭 −'+spec.feed:'免費播種';
        const label=!built?'需建'+site.name:!free?'已滿':!amount?'缺罐頭':spec.feed?'投餵':'播種';
        return '<div class="farmRow">'+farmIcon(id)+'<div class="farmInfo"><b>'+spec.name+'</b><span>'+cost+
          ' · '+spec.trips+' 趟後 '+output+(spec.item && spec.fresh?' 或罐頭 × '+spec.yield:'')+'</span>'+
          (wait?'<span>'+wait+'</span>':'')+(ready?'<em>成熟 '+ready+' 格'+(Math.max(harvest,fresh)<ready?' · 倉位不足的留在原處':'')+'</em>':'')+
          '</div><div class="farmTools">'+(ready && spec.fresh?action('farm-fresh-'+id,'鮮收 × '+fresh,locked || !fresh,'ripe'):'')+
          (ready && spec.item?action('farm-collect-'+id,harvest?(spec.fresh?'製罐':'收成')+' × '+harvest:'電梯箱已滿',locked || !harvest,'ripe'):'')+
          (free || !ready?action('farm-start-'+id,label,locked || !amount):'')+
          (amount>1?action('farm-start-'+id+'-all','全部 × '+amount,locked):'')+'</div></div>';
      }).join('');
  };
  const legacy=Object.keys(farmSites).some(group=>farmSpace(h,group)>farmCapacity(h,group));
  const header=bayPanel(s,action,index??1,moving)+
    (farmLocked(s)?intro('就職後回電梯內操作。'):'')+
    (legacy?intro('原有批次可繼續成長與收成。使用格數低於已建格數後才能開始下一批。'):'');
  if(moving || !s.elevator.tier && !legacy) return header;
  return header+'<div class="farmStock">電梯箱　罐頭 '+h.food+'　藥草 '+h.herb+'　倉庫格 '+stored(h)+' / '+capacity(h)+'</div>'+
    Object.entries(farmSites).map(groupPanel).join('')+
    action('tab-kitchen','查看食材與料理')+
    intro('鮮收與製罐擇一。鮮收送入壁爐食材庫，製罐沿用原產量。主動換樓抵達後成長一次，收成後空出場地。投餵消耗罐頭，週期與產量為暫定試玩值。');
}

// 選單只推進預覽動畫，不改變實際生產進度。
export function setupFarmPreview(root,h,layout) {
  const key=root.querySelector('.bayChoices')?.dataset.bay;
  if(!key) return null;
  const tiles=layout(h)[key];
  const paint=farmPainter();
  const panes=Array.from(root.querySelectorAll('[data-farm-tile]'),canvas=>{
    const group=canvas.dataset.farmTile,tile=tiles[group],kind=farmKinds[tile.id];
    const text=kind?kind.name+' · '+(tile.left?'再 '+tile.left+' 趟':'可收成'):farmSites[group].name+' · 空閒';
    canvas.nextElementSibling.textContent=text;
    return {c:canvas.getContext('2d'),group,tile};
  });
  let last=-Infinity;
  return t=>{
    if(t-last<1/24) return;
    last=t;
    for(const {c,group,tile} of panes) {
      c.clearRect(0,0,76,56);
      paint(c,group,tile,t);
    }
  };
}
