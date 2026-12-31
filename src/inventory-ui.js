import { activeQuest } from './quest-record.js';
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
      (reason?'disabled':'data-act="'+cmd+'"'+(aboard?' data-movable':''))+'>'+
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
  const marks=activeQuest(s.hero)?.marks??[];
  const supplies=marks.includes('parcel')?['小禾的補給袋']:['food','water'].filter(k=>marks.includes(k)).map(k=>k==='food'?'任務罐頭':'任務飲用水');
  if(marks.includes('note')) supplies.push('家書');
  if(marks.includes('parts') && !marks.includes('expand')) supplies.push('維修箱');
  if(marks.includes('herbs')) supplies.push(marks.includes('mix')?'白露的解毒劑':'藥草 × 2、水 × 1');
  if(marks.includes('crop')) supplies.push(marks.includes('soup')?'阿穗的胡蘿蔔湯':'種苗籃、胡蘿蔔 × 1、水 × 1');
  for(const [id,label] of Object.entries({violet:'紫色樣本',amber:'琥珀樣本',signal:'接收器',photo:'合照'}))
    if(marks.includes(id)) supplies.push(label);
  const ready=marks.includes('food') && marks.includes('water') && !marks.includes('parcel');
  const satchel=supplies.length?'<div class="bagHint">委託物品　'+supplies.join('、')+'（限委託使用）'+(ready?action('quest-work-3-parcel','打包給小禾'):'')+'</div>':'';
  const links=inProfession(s.hero)?'<div class="bagQuick">'+action('tab-craft','製作工坊')+action('tab-provisions','吃喝與備糧')+action('tab-aid','生存急救')+'</div>':'';
  return links+satchel+options+'<div class="bagHint">'+(aboard?'點背包存入，點電梯箱取出。<span>拖到另一側或按住 Shift 點擊可移動整組。</span>':
    (inProfession(s.hero)?'點餐飲直接吃喝。':'')+'回到電梯按 B 即可存取物資。')+'</div>'+
    '<div class="bagPair">'+slotGrid(s,false,aboard)+(aboard?slotGrid(s,true,true):'')+'</div>'+
    (inProfession(s.hero)?'<div class="bagLinks"><span>飽足 '+n.full+'　水分 '+n.drink+'　心情 '+n.mood+'</span>'+
      '</div>':'');
}

export function paintBag(root,size) {
  for(const slot of root.querySelectorAll('.bagSlot')) drawBagItem(slot.querySelector('canvas'),slot.dataset.item);
  for(const b of root.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed',String(b.dataset.size===size));
}

// 觸控保留滑動和點選。滑鼠與筆跨過拖曳門檻後才接管點擊。
export function setupBag(root,move) {
  let drag=null,suppress=null;
  function clear() {
    if(!drag) return;
    drag.side?.classList.remove('bagDrop');
    drag.label?.remove();
    drag=null;
  }
  root.addEventListener('pointerdown',e=>{
    if(e.button!==0 || !e.isPrimary) return;
    clear();
    suppress=null;
    const slot=e.target.closest('.bagSlot[data-movable]');
    if(!slot || e.pointerType==='touch') return;
    drag={slot,id:e.pointerId,x:e.clientX,y:e.clientY};
    slot.setPointerCapture(e.pointerId);
  });
  function locate(e) {
    const d=drag;
    if(!d || d.id!==e.pointerId) return;
    if(!root.contains(d.slot)) return clear();
    if(!d.label) {
      if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<6) return;
      suppress=d.slot;
      d.label=root.ownerDocument.createElement('div');
      d.label.className='bagGhost';
      d.label.textContent=d.slot.textContent;
      root.append(d.label);
    }
    d.label.style.left=e.clientX+'px';
    d.label.style.top=e.clientY+'px';
    const side=root.ownerDocument.elementFromPoint(e.clientX,e.clientY)?.closest('.bagSide');
    d.side?.classList.remove('bagDrop');
    d.side=side && root.contains(side) && !side.contains(d.slot)?side:null;
    d.side?.classList.add('bagDrop');
  }
  root.addEventListener('pointermove',locate);
  root.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId) return;
    locate(e);
    const cmd=drag?.side && drag.slot.dataset.act;
    clear();
    if(cmd) move(cmd,'all');
  });
  for(const name of ['pointercancel','lostpointercapture']) root.addEventListener(name,e=>{
    if(drag?.id===e.pointerId) clear();
  });
  root.addEventListener('click',e=>{
    if(e.detail && suppress?.contains(e.target)) {
      e.preventDefault();e.stopPropagation();
    }
    suppress=null;
  },true);
}
