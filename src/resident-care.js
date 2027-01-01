import { gameDayMs } from './calendar.js';

// residents 是最後一位獲救者的編號，不能因為有人死亡而重編航誌或工作名冊。
export const rebelHit=1.6,rebelEnd=2.8,rebelRange=50;
export function rebelX(a){
  const dash=Math.max(0,Math.min(1,(a.at-rebelHit+.22)/.22));
  const run=Math.max(0,(a.at-rebelHit-.4)/(rebelEnd-rebelHit-.4));
  return a.x-a.dir*(68-48*dash)+(214-a.x+20*a.dir)*run;
}
export const berthLimit=1;
export const careDay=gameDayMs/1000;
export const residentRules={initial:50,gain:1,loss:8,rebellion:40,food:4,water:3};
export const newLodging=()=>({rooms:[],people:{},fallen:{},food:0,water:0,clock:0});
export const residentLost=(h,id)=>!!h.lodging?.fallen[id];
export const unfitResident=(h,id)=>residentLost(h,id) || !!h.lodging?.people[id]?.rebel;
export const survivingResidents=h=>(h.residents??0)-Object.keys(h.lodging?.fallen??{}).length;
export const productiveResidents=h=>survivingResidents(h)-Object.values(h.lodging?.people??{}).filter(p=>p.rebel).length;
export const careCount=h=>Object.keys(h.lodging?.people??{}).length;
export const roomOf=(v,id)=>v?.rooms.findIndex(r=>r.ids.includes(id))??-1;
export const registeredResident=(h,id)=>Number.isSafeInteger(id) && id>0 && id<=(h.residents??0);
export const residentNeeds=p=>p.food || p.water;
export function careAlert(h){
  const v=h.lodging;
  if(!v)return '';
  const people=Object.values(v.people),n=people.length;
  if(people.some(p=>p.rebel))return '居民造反';
  if(v.rooms.some(r=>r.ids.some(id=>v.fallen[id])))return '居民死亡';
  const food=people.some(p=>p.food),water=people.some(p=>p.water);
  if(food || water)return food && water?'居民飢渴':food?'居民飢餓':'居民缺水';
  if(n && (v.water<n || v.food<n))return '補給不足';
  return '';
}
function stopResidentWork(h,id) {
  if(h.outpost)h.outpost.crew=h.outpost.crew.filter(r=>r.id!==id);
  if(h.frontier)h.frontier.staff=h.frontier.staff.filter(r=>r.person!==id);
}
function settleResident(h,id){
  const v=h.lodging,p=v.people[id],rules=residentRules;
  const missed=residentNeeds(p);
  for(const k of ['food','water']){
    if(v[k]){v[k]--;p[k]=0;}
    else p[k]++;
  }
  if(residentNeeds(p))p.loyalty=Math.max(0,p.loyalty-rules.loss);
  else if(!missed && !p.rebel)p.loyalty=Math.min(100,p.loyalty+rules.gain);
  p.due+=careDay;
  if(p.water>=rules.water || p.food>=rules.food){
    v.fallen[id]=p.water>=rules.water?'渴死':'餓死';
    if(v.uprising?.id===id)delete v.uprising;
    delete v.people[id];stopResidentWork(h,id);
    return v.fallen[id];
  }
  if(!p.rebel && p.loyalty<rules.rebellion && Math.max(p.food,p.water)>=2){
    p.rebel=true;stopResidentWork(h,id);
    return '造反';
  }
  return residentNeeds(p)?'缺補給':'';
}
// 每人入住滿一天才首次進食，換房不重設。相同時刻輪流領取，兩種物資分別結算。
export function advanceLodging(h,seconds) {
  const v=h.lodging;
  if(!v || !Number.isFinite(seconds) || seconds<=0)return [];
  const events=[],before=Math.floor(v.clock);
  v.clock+=seconds;
  if(Math.floor(v.clock)===before)return events;
  const ids=Object.keys(v.people).map(Number);
  if(!ids.length){v.clock=0;return events;}
  for(;;){
    let due=Infinity;
    for(const id of ids)if(v.people[id])due=Math.min(due,v.people[id].due);
    if(due>v.clock || !Number.isFinite(due))break;
    const batch=ids.filter(id=>v.people[id]?.due===due),turn=Math.floor(due/careDay)-1;
    for(let i=0;i<batch.length;i++){
      const id=batch[(i+turn)%batch.length],result=settleResident(h,id);
      if(result)events.push({id,result});
    }
  }
  return events;
}
// 斷糧後補入的第一份用來解當下的急需，不補發昨天的忠誠度。
export function feedOverdue(v) {
  for(const k of ['food','water']){
    for(const p of Object.values(v.people).filter(p=>p[k]).sort((a,b)=>b[k]-a[k])){
      if(!v[k])break;
      v[k]--;p[k]=0;
    }
  }
}
const lodgingCount=n=>Number.isSafeInteger(n) && n>=0;
const lodgingRecord=o=>o && typeof o==='object' && !Array.isArray(o);
export function validLodging(h,plan){
  const v=h.lodging;
  if(v===undefined)return true;
  if(!lodgingRecord(v) || !Array.isArray(v.rooms) || !lodgingRecord(v.people) || !lodgingRecord(v.fallen) ||
     ![v.food,v.water].every(lodgingCount) || !Number.isFinite(v.clock) || v.clock<0 || v.clock>Number.MAX_SAFE_INTEGER-careDay)return false;
  const rooms=new Set(),used=new Set();
  for(const r of v.rooms){
    if(!r || typeof r.key!=='string' || !/^\d+:\d+$/.test(r.key) || rooms.has(r.key) || r.key==='0:0' ||
       !Array.isArray(r.ids) || r.ids.length>berthLimit)return false;
    const [l,b]=r.key.split(':').map(Number);
    if(r.key!==l+':'+b || !(b<plan[l]))return false;
    rooms.add(r.key);
    for(const id of r.ids){
      if(!registeredResident(h,id) || used.has(id) || !(v.people[id] || v.fallen[id]))return false;
      used.add(id);
    }
  }
  for(const [key,reason] of Object.entries(v.fallen)){
    if(String(Number(key))!==key || !registeredResident(h,Number(key)) || !['渴死','餓死','逃離','戰死'].includes(reason) || reason==='逃離' && used.has(Number(key)))return false;
  }
  for(const [key,p] of Object.entries(v.people)){
    if(!p || String(Number(key))!==key || !used.has(Number(key)) || v.fallen[key] ||
       ![p.loyalty,p.food,p.water,p.due].every(lodgingCount) || p.loyalty>100 ||
       p.food>=residentRules.food || p.water>=residentRules.water || typeof p.rebel!=='boolean' ||
       p.due<=v.clock || p.due>Math.ceil(v.clock)+careDay)return false;
  }
  const a=v.uprising,e=v.lastEscape;
  for(const event of [a,e])if(event && (event.result!==undefined || event.damage!==undefined)){
    if(!['命中','閃避','保留生命','抵擋'].includes(event.result) || !Number.isFinite(event.damage) ||
       event.damage<0 || (event.result==='命中')!==(event.damage>0))return false;
  }
  if(a?.hitAt!==undefined && (!Number.isFinite(a.hitAt) || a.hitAt<0 || a.hitAt>a.at))return false;
  if(a!==undefined && (!a || !registeredResident(h,a.id) || !v.people[a.id]?.rebel ||
      ![a.x,a.y,a.at].every(Number.isFinite) || a.at<0 || a.at>=rebelEnd || ![-1,1].includes(a.dir)))return false;
  if(e!==undefined && (!e || !registeredResident(h,e.id) || v.fallen[e.id]!=='逃離' ||
      ![e.food,e.water,e.gear].every(n=>n===0 || n===1) || e.gear && (e.food || e.water)))return false;
  return (!h.frontier || Array.isArray(h.frontier.staff) && !h.frontier.staff.some(r=>!r || unfitResident(h,r.person))) &&
    (!h.outpost || Array.isArray(h.outpost.crew) && !h.outpost.crew.some(r=>!r || unfitResident(h,r.id)));
}
