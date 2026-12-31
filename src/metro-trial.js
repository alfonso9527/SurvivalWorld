import { graveField } from './legion-battle.js';
import { legionWing } from './legion-pursuit.js';
import { fullTrialLegion } from './legion-formation.js';
import { raidTrial } from './promotion-trial.js';
import { plazaTrial } from './haven-trial.js';
import { adamHP, adamSpec, practicePact } from './adam-data.js';
import { metroGate, metroRoute, metroAwake, metroZone, metroBoss } from './metro.js';
import { metroFinish } from './metro-combat.js';
import { keepSoul, legionOrder } from './legion.js';
import { reaperMana } from './reaper-data.js';
import { previewGod } from './divine-combat.js';
import { godSwitch, changeWeapon } from './divine-state.js';
import { masks } from './divine-data.js';
import { raidPools } from './raid-gear.js';
import { receiveRaidItem } from './equipment.js';
import { rankLife } from './talents.js';

export const metroJobs={reaper:'死靈君王',blade:'刀客',summoner:'召喚師',blood:'噬血者',archer:'弓箭手',assassin:'刺客',medium:'請神使'};
export const metroDemos={boss:'滿血討伐',last:'尾刀練習',call:'呼喊練習',army:'亡靈試戰',city:'都市探索',gate:'四樓入口'};
export function metroSelection(params) {
  const raw=params.get('mode'),key=params.get('job');
  const mode=Object.hasOwn(metroDemos,raw)?raw:'boss';
  const job=mode==='call' || mode==='army' || !Object.hasOwn(metroJobs,key)?'reaper':key;
  return {job,mode,march:params.get('march')==='small'?'small':'full'};
}
// 開戰前可看見軍團站位，不先推進時間、扣魔或造成傷害。
function showTrialLegion(p,z) {
  const field=graveField(p,z);
  let index=0;
  for(const r of p.legion.rows) {
    if(!r.out) continue;
    const {x,lift}=r.d.grade===3?legionWing(index++,p.x,z.left,z.right):
      {x:p.x-(r.d.grade===5?86:27),lift:0};
    field.units.set(r.id,{x,y:p.y,fromX:x,fromY:p.y,lift,last:0,next:.14,turn:0,dir:p.dir});
  }
}
// 獨立試演才提供座標、裝備、指定進度與必定回應。實際交戰及尾刀走正式流程。
export function metroTrial(params) {
  const {mode,job,march}=metroSelection(params);
  const s=job==='medium'?plazaTrial():raidTrial(9,'fang',job==='blade'?true:job==='summoner'?false:job,true);
  const p=s.hero,c=s.elevator;
  if(p.divine) {
    p.divine.owned=masks.map(o=>o.id);p.divine.incense=3000;
    const god=params.get('god'),form=Number(params.get('form')??3);
    if(mode==='boss' && p.divine.owned.includes(god) && Number.isInteger(form) && form>=0 && form<=3) {
      changeWeapon(p,god,true);
      godSwitch(p,god,form,true);
    }
    p.raidGear={owned:[],wear:{}};
    for(const item of raidPools[9].filter(o=>o.set==='fang')) receiveRaidItem(p,item);
  }
  if(p.legion) {
    p.legion.mp=reaperMana(p);
    if(march==='full') {
      if(!fullTrialLegion(p,mode==='army')) throw Error('九階試玩軍團配置失敗');
    } else {
      legionOrder(p,'back');
      if(mode==='army') {keepSoul(p,adamSpec());legionOrder(p,'send',p.legion.seq);}
    }
    practicePact(c,(mode==='last' || mode==='call') && params.get('chance')!=='normal',march==='full' && mode!=='army');
  }
  rankLife(p);p.hp=p.max;p.guild={level:4};p.x=metroGate;
  c.guildChat=true;c.metropolis=metroAwake();
  if(mode==='gate') return s;
  p.metroChart=mode==='city'?0:10;
  const b=c.metropolis;
  const mark=Number(params.get('phase'));
  const percent=mode==='last'?0:(mode==='boss' || mode==='call') && [79,59,39,19,9].includes(mark)?mark:100;
  b.hp=percent?Math.round(adamHP*percent/100):1;
  if(mode==='call' && percent<100)b.score.b0=adamHP-b.hp;
  b.last=Date.now();
  metroRoute(s,p.metroChart);
  if(mode==='city') return s;
  const z=metroZone(s.floor),m=metroBoss(z);
  p.x=mode==='last'?m.x-60:mode==='call'?m.x-114:785;
  previewGod(p,z);
  if(p.legion && march==='full') showTrialLegion(p,z);
  if(mode==='call') {m.hp=0;metroFinish(s,m,()=>{});}
  if(mode==='army') {
    const ally=p.legion.rows.find(r=>r.d.grade===5);
    ally.hp=Math.ceil(ally.d.max*([79,59,39,19,9].includes(mark)?mark:100)/100);
  }
  return s;
}
