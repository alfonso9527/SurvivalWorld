import { paintCompanion } from '../assets/companion-icons.js';
import { drawWarehouseItem } from '../assets/warehouse-icons.js';

export const companionSlots={
  pet:[['撿取物品類','撿取掉落的物資','gem'],['撿取裝備類','撿取掉落的裝備','blade'],['運送家具類','協助搬運家具','propsofa']],
  mount:[['助戰坐騎','協助作戰','hammer'],['騎行坐騎','搭乘坐騎移動','boots'],['傳送坐騎','協助傳送','propbeacon']]
};
const companionTitles={body:'角色裝備',pet:'寵物',mount:'坐騎'};
export function equipmentSections(current) {
  return '<nav class="gearSections" aria-label="裝備欄">'+Object.entries(companionTitles).map(([id,name])=>
    '<button data-act="gear-preview-'+id+'" aria-pressed="'+(id===current)+'">'+
    (id==='body'?'':'<canvas width="16" height="16" aria-hidden="true" data-badge="'+id+'"></canvas>')+
    name+(id==='body'?'':'<small>預覽</small>')+'</button>').join('')+'</nav>';
}
export function companionPreview(kind) {
  return '<section class="companionPanel"><div class="companionSlot"><canvas width="16" height="16" data-badge="'+kind+'" aria-hidden="true"></canvas>'+
    '<div><b>'+companionTitles[kind]+'欄 · 空欄</b><span>類別預覽，尚未開放購買與使用</span></div></div>'+
    '<div class="companionTypes">'+companionSlots[kind].map(([title,detail,icon])=>
      '<article><canvas data-type-icon="'+icon+'" width="32" height="32" aria-hidden="true"></canvas>'+
      '<div><b>'+title+'</b><span>'+detail+'</span></div></article>').join('')+'</div></section>';
}
export function paintSections(content) {
  for(const canvas of content.querySelectorAll('[data-badge]'))paintCompanion(canvas,canvas.dataset.badge);
  for(const canvas of content.querySelectorAll('[data-type-icon]'))drawWarehouseItem(canvas,canvas.dataset.typeIcon);
}
