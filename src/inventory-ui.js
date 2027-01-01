import { activeQuest } from './quest-record.js';
import { drawWarehouseItem } from '../assets/warehouse-icons.js';
import { RESOURCES, capacity, stored, quote } from './workshop.js';
import { canOpenChest, chestSpace } from './inventory.js';
import { carriedCounts, lockerItem, receiveLimit } from './locker.js';
import { stackLimit, stackCount, rackSize, warehouseCounts } from './warehouse.js';
import { itemDetails, expiryTip } from './item-tip.js';
import { provisions } from './provision-data.js';
import { provisionReason } from './kitchen.js';
import { inProfession } from './progression.js';

import { gearItems, gearContrast } from './equipment.js';
import { raidItems } from './raid-gear.js';
import { ingredients } from './pantry.js';
import { brokerSite } from './recycling.js';
import { lockedItem } from './partner-data.js';
export const stockTypes=['全部','食藥','裝備','材料','家具','其他'];
export function stockKind(id){
  if(gearItems[id] || raidItems[id] || id.startsWith('seal'))return 2;
  if(provisions[id] || ['kits','antidotes'].includes(id))return 1;
  if(id.startsWith('prop'))return 4;
  if(RESOURCES.includes(id) || Object.hasOwn(ingredients,id))return 3;
  return 5;
}
export function visibleStock(all,view){
  const q=view?.query?.trim(),group=view?.category;
  const rows=[...all].filter(([k])=>(!group||stockKind(k)===group) && (!q||lockerItem(k)[0].includes(q)));
  // 只整理顯示順序，同物品仍按原本批次、保鮮度和堆疊上限扣帳。
  if(view?.sorted)rows.sort(([a,x],[b,y])=>stockKind(a)-stockKind(b)||y-x||a.localeCompare(b));
  return new Map(rows);
}
const bagSymbols={
  pack:'M6 9V7a6 6 0 0 1 12 0v2M5 7h14l2 4v10H3V11zM7 21v-7h10v7M10 10h4',
  chest:'M2 10V6l3-2h14l3 2v15H2V10h20M10 10v4h4v-4M6 4v6m12-6v6',
  craft:'M2 7l5-5 10 10-5 5zM6 11 2 15l-1 5 5-1 4-4M14 5l5-2 2 2-2 5-2 1M14 16l5 5 2-2-5-5',
  provisions:'M2 12h20q-1 8-10 8T2 12M8 21h8M8 9q-3-3 0-6m5 6q-3-3 0-6m5 6q-3-3 0-6',
  aid:'M3 6h18v15H3zM8 6V3h8v3M9 13h6m-3-3v6',
  gear:'M3 6l5-3 4 4 4-4 5 3-1 6-3-1v10H7V11l-3 1z',
  store:'M3 13v8h18v-8M12 2v13m-5-5 5 5 5-5',
  auto:'M3 10a9 9 0 0 1 16-4l2 3M21 4v5h-5M21 14a9 9 0 0 1-16 4l-2-3M3 20v-5h5'
};
const bagIcon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+bagSymbols[k]+'"/></svg>';

// 只產生當頁，避免大量存貨或空格拖慢選單。每一格獨立決定整組、半組的份數。
export function stockPage(counts,page=0,capacity=0){
  const used=[...counts.values()].reduce((v,n)=>v+stackCount(n),0);
  const pages=Math.max(1,Math.ceil(Math.max(used,capacity)/rackSize));
  page=Math.min(Math.max(0,Math.trunc(page)||0),pages-1);
  const cells=[];
  let skip=page*rackSize;
  for(const [id,total] of counts){
    const stacks=stackCount(total);
    if(skip>=stacks){skip-=stacks;continue;}
    for(let i=skip;i<stacks && cells.length<rackSize;i++)
      cells.push({id,total,index:i,qty:Math.min(stackLimit,total-i*stackLimit)});
    if(cells.length===rackSize)break;
    skip=0;
  }
  return {cells,used,page,pages};
}
function slotGrid(s,out,aboard,view,stock) {
  const bag=out?s.home:s.hero,side=out?'chest':'pack';
  const all=out?stock:carriedCounts(bag),query=view?.query?.trim();
  const counts=visibleStock(all,view),filtered=query||view?.category;
  const {cells,used,page,pages}=stockPage(counts,view?.[side],out && !filtered?capacity(bag):0);
  if(view)view[side]=page;
  const items=cells.map(({id:k,total,index,qty})=>{
    const [name]=lockerItem(k),dish=provisions[k],limit=receiveLimit(s,k,out,stock);
    const blocked=out?(k.startsWith('prop')?'請先放下手中物品':k.startsWith('seal')?'星印欄已滿':'請先整理同款物品'):'倉庫已滿，請擴倉';
    const reason=aboard?(!limit?blocked:''):dish?provisionReason(s,'use-'+k):'回艙存放';
    const verb=reason || (aboard?out?'取出':'存入':dish.beverage || k==='water'?'飲用':'食用');
    const cmd=aboard?(out?'out-':'in-')+k+(index?':'+index:''):'meal-use-'+k;
    const equip=gearItems[k]??raidItems[k],compare=equip?gearContrast(s.hero,k):'';
    return '<button type="button" class="bagSlot" '+(equip?'data-tier="'+equip.tier+'" data-lock="'+Number(!!lockedItem(s.hero,k))+'" ':'')+'data-item="'+k+'" data-tip="'+name+'" data-info="'+itemDetails(k)+(compare?'　'+compare:'')+
      '" data-expiry="'+expiryTip(bag,k)+'" data-qty="'+qty+'" data-total="'+total+'" data-limit="'+limit+'" data-op="'+verb+
      '" aria-label="'+name+' × '+qty+'，'+verb+'" '+(reason?'aria-disabled="true"':'data-act="'+cmd+'"'+(aboard?' data-movable':''))+'>'+
      '<canvas width="32" height="32" aria-hidden="true"></canvas><span>'+qty+'</span></button>';
  });
  const empty='<i aria-hidden="true"></i>'.repeat(rackSize-cells.length);
  const title=out?'電梯倉庫':'隨身物資';
  const jump=(to,label,sign)=>'<button data-sheet="'+side+'" data-index="'+to+'" aria-label="'+label+'"'+(to<0 || to>=pages?' disabled':'')+'>'+sign+'</button>';
  const counter=pages>5?'<input type="number" min="1" max="'+pages+'" value="'+(page+1)+'" data-jump="'+side+'" aria-label="前往頁數">':page+1;
  const nav=pages>1?'<div class="stockNav">'+jump(page-1,'上一頁','‹')+'<span>'+counter+' / '+pages+'</span>'+jump(page+1,'下一頁','›')+'</div>':'';
  return '<section class="bagSide" data-side="'+side+'" aria-label="'+title+'">'+
    '<div class="bagHeading"><strong>'+bagIcon(side)+title+'</strong><span>'+(filtered?'符合 '+used:used)+(out && !filtered?' / '+capacity(bag):'')+' 格</span></div>'+
    '<div class="bagGrid">'+items.join('')+empty+'</div>'+nav+'</section>';
}
function rackOffer(s){
  const q=quote(s,'store'),h=s.home;
  const full=stored(h)>=capacity(h);
  return '<details class="rackOffer"><summary><span>'+(full?'無空格 · 同類仍可補滿':'每格 99 件')+'</span><b>＋ 擴倉</b></summary>'+
    '<div><span>木材 × '+q.cost.wood+'　零件 × '+q.cost.gear+'</span><button class="do" data-act="bag-expand"'+
    (q.reason?' disabled':'')+'>'+(q.reason || '增加 '+rackSize+' 格')+'</button></div></details>';
}

export function bagPanel(s,action,view) {
  const aboard=canOpenChest(s),stock=warehouseCounts(s.home);
  const canStore=RESOURCES.some(k=>s.hero[k] && chestSpace(s,k)>0);
  const options=aboard?'<div class="bagTools"><div class="bagSizes" role="group" aria-label="每次移動數量">'+
    [['one','單件'],['half','半組'],['all','整組']].map(([id,name])=>'<button type="button" data-size="'+id+'" aria-pressed="'+(id==='one')+'">'+name+'</button>').join('')+
    '</div><button class="do" data-act="bag-store" data-tip="收好散裝物資" data-info="一次存入背包裡的飲食與材料。"'+(!canStore?' disabled':'')+'>'+bagIcon('store')+'存物資</button>'+
    '<button class="do" data-act="bag-auto" aria-pressed="'+!s.home.manualStorage+'" data-tip="回艙自動存入" data-info="適用散裝物資，保留手動提領的口糧。">'+bagIcon('auto')+'自動'+(s.home.manualStorage?'關':'開')+'</button></div>':'';
  const marks=activeQuest(s.hero)?.marks??[];
  const supplies=marks.includes('parcel')?['小禾的補給袋']:['food','water'].filter(k=>marks.includes(k)).map(k=>k==='food'?'任務罐頭':'任務飲用水');
  if(marks.includes('note')) supplies.push('家書');
  if(marks.includes('parts') && !marks.includes('expand')) supplies.push('維修箱');
  if(marks.includes('herbs')) supplies.push(marks.includes('mix')?'白露的解毒劑':'藥草 × 2、水 × 1');
  if(marks.includes('crop')) supplies.push(marks.includes('soup')?'阿穗的胡蘿蔔湯':'種苗籃、胡蘿蔔 × 1、水 × 1');
  for(const [id,label] of Object.entries({violet:'紫色樣本',amber:'琥珀樣本',signal:'接收器',photo:'合照'}))
    if(marks.includes(id)) supplies.push(label);
  const ready=marks.includes('food') && marks.includes('water') && !marks.includes('parcel');
  const satchel=supplies.length?'<div class="bagHint">任務袋　'+supplies.join('、')+(ready?action('quest-work-3-parcel','打包給小禾'):'')+'</div>':'';
  const links=inProfession(s.hero)?'<div class="bagQuick">'+
    [['craft','製作','製作工坊'],['provisions','飲食','吃喝與備糧'],['aid','急救','生存急救'],['gear','裝備','裝備與星印']].map(([id,name,hint])=>
      '<button class="do" data-act="tab-'+id+'" data-tip="'+hint+'">'+bagIcon(id)+name+'</button>').join('')+'</div>':'';
  const search='<input type="search" id="bagFilter" autocomplete="off" maxlength="32" aria-label="搜尋物品名稱" placeholder="搜尋物品">';
  const filters='<div class="stockFilters" aria-label="物品分類">'+stockTypes.map((label,i)=>'<button type="button" data-stock-kind="'+i+'" aria-pressed="'+((view?.category??0)===i)+'">'+label+'</button>').join('')+
    '<button data-stock-sort aria-pressed="'+!!view?.sorted+'">整理</button></div>';
  const parts=brokerSite(s)==='bench'?'<button class="do" data-act="salvage-parts">拆解裝備</button>':'';
  return '<div class="bagHead">'+links+search+parts+'</div>'+satchel+filters+options+'<div class="bagPair">'+slotGrid(s,false,aboard,view,stock)+(aboard?slotGrid(s,true,true,view,stock):'')+'</div>'+
    (aboard?rackOffer(s):'')+'<div class="bagNote">'+(aboard?'電梯箱內物品可繼承':'回電梯存放')+'</div>';
}

// 只重繪格子，保留搜尋焦點與輸入法組字。
export function filterBag(s,root,view,query,size){
  Object.assign(view,{query,pack:0,chest:0});
  const stock=warehouseCounts(s.home),aboard=canOpenChest(s);
  root.querySelector('.bagPair').innerHTML=slotGrid(s,false,aboard,view,stock)+(aboard?slotGrid(s,true,true,view,stock):'');
  paintBag(root,size);
}
export function paintBag(root,size) {
  for(const slot of root.querySelectorAll('.bagSlot')) drawWarehouseItem(slot.querySelector('canvas'),slot.dataset.item);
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
      d.label.textContent=d.slot.dataset.tip+' × '+d.slot.textContent;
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
