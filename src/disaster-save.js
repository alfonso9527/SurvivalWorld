import { disasterOf, signals, encounters } from './disaster-data.js';
import { worldById, knownCourse } from './destinations.js';

// 第 14 版原檔沒有這些欄位。只校驗實際存在的增量資料，不為舊樓層補抽奇遇。
export function validDisaster(s) {
  const {hero:p,floor:f,elevator:c,home:h}=s,d=f.disaster,b=p.salvage;
  const whole=n=>Number.isSafeInteger(n) && n>=0;
  const flag=n=>typeof n==='boolean';
  const unique=(a,resolve)=>Array.isArray(a) && new Set(a).size===a.length && a.every(id=>!!resolve(id));
  if(!c) return false;
  if(c.logbook!==undefined && !unique(c.logbook,worldById)) return false;
  if(c.radar!==undefined && ![1,2].includes(c.radar)) return false;
  if(c.radar===2?(!whole(c.power) || c.power>3):c.power!==undefined) return false;
  if(c.target!==undefined && (c.radar!==2 || !c.power || !knownCourse(c,c.target,h))) return false;
  if([h.residents,h.research].some(n=>n!==undefined && !whole(n))) return false;
  if(h.projects!==undefined && !unique(h.projects,disasterOf)) return false;
  if(h.samples!==undefined && (!h.samples || typeof h.samples!=='object' || Array.isArray(h.samples) ||
      !Object.entries(h.samples).every(([id,n])=>disasterOf(id) && whole(n)))) return false;
  if(p.survivalArt!==undefined && !flag(p.survivalArt)) return false;
  if(d===undefined) return b===undefined && (!disasterOf(f.world.id) || !!f.tutorial);
  if(!d || !disasterOf(f.world.id) || !whole(d.signal) || !signals[d.signal] ||
      !whole(d.visitor) || !encounters[d.visitor] || ![d.linked,d.met,d.used].every(flag) ||
      !Number.isFinite(d.dose) || d.dose<0 || d.dose>=100 || !Number.isFinite(d.shield) || d.shield<0 || d.shield>45 ||
      !['sealed','awake','won'].includes(d.boss) || (d.met && !d.linked) || (d.linked && !f.started) || (d.boss!=='sealed' && !d.met)) return false;
  return b===undefined || !!b && !s.dead && b.id===f.world.id && d.linked && whole(b.samples) && b.samples<=5 &&
    whole(b.research) && b.research<=6 && flag(b.resident) && (!b.resident || d.met && d.visitor===0);
}
