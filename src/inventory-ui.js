import { drawBagItem } from '../assets/bag-items.js';
import { MATERIALS, RESOURCES, capacity, stored } from './workshop.js';
import { canOpenChest, chestSpace } from './inventory.js';
import { provisions } from './provision-data.js';
import { provisionReason } from './kitchen.js';
import { inProfession } from './progression.js';

function slotGrid(s,out,aboard) {
  const bag=out?s.home:s.hero;
  const items=RESOURCES.filter(k=>bag[k]>0);
  const cells=items.map(k=>{
    const n=bag[k],name=MATERIALS[k],dish=provisions[k];
    const reason=aboard?(out?s.hero[k]>=Number.MAX_SAFE_INTEGER?'背包已滿':'':!chestSpace(s,k)?'箱內已滿':''):
      dish?provisionReason(s,'use-'+k):'回艙存放';
    const verb=reason || (aboard?out?'取出':'存入':dish.beverage || k==='water'?'飲用':'食用');
    const cmd=aboard?(out?'out-':'in-')+k:'meal-use-'+k;
    const label=verb+' '+name+'，現有 '+n;
    return '<button type="button" class="bagSlot" data-item="'+k+'" title="'+label+'" aria-label="'+label+'" '+
      (reason?'disabled':'data-act="'+cmd+'"'+(aboard?' draggable="true"':''))+'>'+
      '<canvas width="32" height="32" aria-hidden="true"></canvas><b>'+name+'</b><span>×'+n+'</span></button>';
  });
  const empty='<i aria-hidden="true"></i>'.repeat(Math.max(0,8-cells.length));
  const title=out?'電梯箱':'隨身物資';
  return '<section class="bagSide" data-side="'+(out?'chest':'pack')+'" aria-label="'+title+'">'+
    '<div class="bagHeading"><strong>'+title+'</strong><span>'+(out?'材料 '+stored(bag)+' / '+capacity(bag):items.length+' 種')+'</span></div>'+
    '<div class="bagGrid">'+cells.join('')+empty+'</div><div class="bagNote">'+
    (out?stored(bag)>=capacity(bag)?'材料格已滿，仍可放飲食和零件':'永久保留 · 只有木材、藥草、晶石占材料格':
      items.length?'陣亡會失去隨身物資':'背包是空的，拾取物資後會放在這裡')+'</div></section>';
}

export function bagPanel(s,action) {
  const aboard=canOpenChest(s),n=s.hero.needs;
  const canStore=RESOURCES.some(k=>s.hero[k] && chestSpace(s,k)>0);
  const options=aboard?'<div class="bagTools"><div class="bagSizes" role="group" aria-label="每次移動數量">'+
    [['one','單件'],['half','半組'],['all','整組']].map(([id,name])=>'<button type="button" data-size="'+id+'" aria-pressed="'+(id==='one')+'">'+name+'</button>').join('')+
    '</div>'+action('bag-store','全部存入',!canStore)+action('bag-auto','回艙自動存入 '+(s.home.manualStorage?'關':'開'),false,s.home.manualStorage?'':'autoOn')+'</div>':'';
  return options+'<div class="bagHint">'+(aboard?'點背包存入，點電梯箱取出。<span>拖到另一側或按住 Shift 點擊可移動整組。</span>':
    (inProfession(s.hero)?'點餐飲直接吃喝。':'')+'回到電梯按 B 即可存取物資。')+'</div>'+
    '<div class="bagPair">'+slotGrid(s,false,aboard)+(aboard?slotGrid(s,true,true):'')+'</div>'+
    (inProfession(s.hero)?'<div class="bagLinks"><span>飽足 '+n.full+'　水分 '+n.drink+'　心情 '+n.mood+'</span>'+
      action('tab-provisions','吃喝與備糧')+action('tab-aid','生存急救')+'</div>':'');
}

export function paintBag(root,size) {
  for(const slot of root.querySelectorAll('.bagSlot')) drawBagItem(slot.querySelector('canvas'),slot.dataset.item);
  for(const b of root.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed',String(b.dataset.size===size));
}

// 只接受本頁物品格發起的跨區拖曳，不讀取外部拖入的資料。
export function setupBag(root,move) {
  let source=null;
  const reset=()=>{
    root.querySelector('.bagDrop')?.classList.remove('bagDrop');
    source=null;
  };
  root.addEventListener('dragstart',e=>{
    source=e.target.closest('.bagSlot[draggable=true]');
    if(!source) return;
    e.dataTransfer.effectAllowed='move';
    e.dataTransfer.setData('text/plain',source.dataset.item);
  });
  const target=e=>source && root.contains(source) && e.target.closest('[data-side]')!==source.closest('[data-side]') && e.target.closest('[data-side]');
  root.addEventListener('dragover',e=>{
    const side=target(e);
    if(side) {e.preventDefault();side.classList.add('bagDrop');}
    else root.querySelector('.bagDrop')?.classList.remove('bagDrop');
  });
  root.addEventListener('dragend',reset);
  root.addEventListener('drop',e=>{
    if(!source) return;
    e.preventDefault();
    const cmd=target(e) && source.dataset.act;
    reset();
    if(cmd) move(cmd,'all');
  });
}
