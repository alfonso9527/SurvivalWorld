import { widths } from './building.js';
import { addedBay, validFarmBay } from './farm-bays.js';
import { canVisitPost } from './outpost.js';
import { advanceLodging, berthLimit, careCount, careDay, feedOverdue, newLodging, registeredResident, residentLost, unfitResident, residentRules, roomOf, validLodging } from './resident-care.js';

export function provisionAmount(s,k,days){
  const h=s.home,v=h.lodging,n=careCount(h);
  if(!v || !n || !['food','water'].includes(k) || ![1,3].includes(days))return 0;
  const deficit=Object.values(v.people).filter(p=>p[k]).length;
  return Math.max(0,Math.min((h[k]??0)+(s.hero[k]??0),deficit+n*days-v[k]));
}
function lodgingOperation(s,cmd,trial){
  const h=s.home,v=h.lodging??=newLodging(),plan=widths(s.elevator);
  const [op,value,arg]=cmd.split('-'),id=Number(value),room=Number(arg);
  if(op==='open'){
    const key=addedBay(plan,id);
    if(!validFarmBay(plan,key) || v.rooms.some(r=>r.key===key))return '';
    v.rooms.push({key,ids:[]});
    return '已開生活艙門 · 選擇入住居民';
  }
  if(op==='move'){
    const old=roomOf(v,id),dest=v.rooms[room];
    if(!registeredResident(h,id) || unfitResident(h,id) || !dest || old===room || dest.ids.length>=berthLimit)return '';
    if(old>=0)v.rooms[old].ids=v.rooms[old].ids.filter(n=>n!==id);
    dest.ids.push(id);
    v.people[id]??={loyalty:residentRules.initial,food:0,water:0,rebel:false,due:Math.ceil(v.clock)+careDay};
    return old>=0?'已搬家 · 飲食和忠誠度保留':'已入住 · 每天需要 1 罐頭、1 飲用水';
  }
  if(op==='stock'){
    let receipt=[];
    for(const k of ['food','water']){
      if(value!==k && value!=='both')continue;
      const n=provisionAmount(s,k,Number(arg));
      if(!n)continue;
      const stored=Math.min(n,h[k]??0);
      h[k]-=stored;
      if(n>stored){
        s.hero[k]-=n-stored;
        if(s.hero.keep[k])s.hero.keep[k]=Math.min(s.hero.keep[k],s.hero[k]);
      }
      v[k]+=n;
      receipt.push((k==='food'?'罐頭':'飲用水')+' × '+n);
    }
    if(!receipt.length)return '';
    feedOverdue(v);
    return '已送入生活艙 · '+receipt.join('、');
  }
  if(op==='bury'){
    const i=roomOf(v,id);
    if(!residentLost(h,id) || i<0)return '';
    v.rooms[i].ids=v.rooms[i].ids.filter(n=>n!==id);
    return '已安葬 · 床位空出';
  }
  if(op==='day' && trial && careCount(h) && !Object.values(v.people).some(p=>p.rebel)){
    const events=advanceLodging(h,careDay);
    return '試演快轉一天 · '+([...new Set(events.map(e=>e.result))].join('、') || '配餐完成');
  }
  return '';
}
// 所有手動操作先在副本上完成並驗證。儲存若失敗，不扣款、不搬人、不結算。
export function changeLodging(s,cmd,write,trial=false){
  if(!canVisitPost(s) || !/^(open-\d+|move-\d+-\d+|stock-(food|water|both)-[13]|bury-\d+|day)$/.test(cmd))return '';
  const next={...s,home:structuredClone(s.home),hero:{...s.hero,keep:{...s.hero.keep}}};
  const result=lodgingOperation(next,cmd,trial);
  if(!result || !validLodging(next.home,widths(s.elevator)))return '';
  if(!write(next))return '儲存失敗，居民與物資維持原狀。';
  s.home=next.home;
  for(const k of ['food','water'])if(next.hero[k]!==s.hero[k])s.hero[k]=next.hero[k];
  s.hero.keep=next.hero.keep;
  return result;
}
