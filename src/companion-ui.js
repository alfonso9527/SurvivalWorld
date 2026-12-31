import { paintCompanion } from '../assets/companion-icons.js';
const companionTitles={body:'角色裝備',pet:'寵物',mount:'坐騎'};
export function equipmentSections(current) {
  return '<nav class="gearSections" aria-label="裝備欄">'+Object.entries(companionTitles).map(([id,name])=>
    '<button data-act="gear-preview-'+id+'" aria-pressed="'+(id===current)+'">'+
    (id==='body'?'':'<canvas width="16" height="16" aria-hidden="true" data-badge="'+id+'"></canvas>')+
    name+'</button>').join('')+'</nav>';
}
export function paintSections(content) {
  for(const canvas of content.querySelectorAll('[data-badge]'))paintCompanion(canvas,canvas.dataset.badge);
}
