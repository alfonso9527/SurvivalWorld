import { frontierAction, frontierPerson, frontierUnlocked } from './horizon.js';
import { frontierRealms } from './horizon-data.js';
import { campAction, campDuties, canVisitPost } from './outpost.js';
import { uiGlyph } from '../assets/interface-icons.js';

import { rebelReceipt } from './uprising.js';
import { widths } from './building.js';
import { addedBay } from './farm-bays.js';
import { provisionAmount } from './lodging.js';
import { berthLimit, careCount, newLodging, unfitResident, residentNeeds, residentRules, roomOf, survivingResidents } from './resident-care.js';

export const lastQuarters=h=>Math.max(0,(h.lodging?.rooms.length??0)-1);
export function quartersRoster(h,room) {
  const v=h.lodging;
  if(!Number.isSafeInteger(room) || !v?.rooms[room])return [];
  return v.rooms[room].ids.map(id=>{
    const p=frontierPerson(h,id);
    const station=h.frontier?.staff.find(r=>r.person===id),post=h.outpost?.crew.find(r=>r.id===id);
    const duty=station?(station.deck+1)+'F · '+frontierRealms[station.kind].room:post?'星燈 · '+campDuties[post.job][0]:'';
    return {...p,id,duty,deck:station?.deck,care:v.people[id],lost:v.fallen[id]};
  });
}
export function quartersRest(s,room,id,write) {
  if(!canVisitPost(s))return '';
  const p=quartersRoster(s.home,room).find(p=>p.id===id);
  if(!p?.duty)return '';
  const result=p.deck===undefined?campAction(s,'duty-'+id+'-rest',0,write):frontierAction(s,'rest-'+p.deck,write);
  return result?p.name+' 已下班回艙':'';
}
const homeChats=[
  '剛剛那顆種子發芽了，等長大就移到窗邊。','電梯轉彎時那個喀啦聲？我找到鬆掉的螺絲了。','透過這扇舷窗，能看見好多以前沒見過的星星。',
  '今天曬的薄荷很香，要聞聞看嗎？','總算有地方能把這身工作服掛起來了。','下次出發前叫我一聲，我想看看路上的風景。',
  '我把小蘑菇藏到床底下了。它們喜歡暗一點。','床頭燈修好了，晚上再也不用摸黑了。','我把走過的路都畫下來了，以後就不會迷路。',
  '大家湊了幾張椅子，晚點來一起吃飯吧。'
];
function roomLabel(key){
  const [l,b]=key.split(':').map(Number);
  return (l+1)+'F · 艙 '+(b+1);
}
function openDoors(s,v,action) {
  const total=s.elevator.tier;
  if(total===0)return '<div class="quick">先擴建一間電梯 '+action('tab-home','電梯管理 ›')+'</div>';
  if(total===v.rooms.length)return '<div class="quick">擴建艙都已開門 '+action('tab-home','繼續擴建 ›')+'</div>';
  const plan=widths(s.elevator),used=new Set(v.rooms.map(r=>r.key));
  let first=1;
  while(used.has(addedBay(plan,first)))first++;
  const choices=[];
  for(let i=1;i<=Math.min(12,total);i++){
    const key=addedBay(plan,i);
    if(!used.has(key))choices.push(action('berth-open-'+i,uiGlyph('door')+' '+roomLabel(key)));
  }
  return '<details class="berthBuild"'+(!v.rooms.length?' open':'')+'><summary>＋ 新開生活艙門</summary>'+
    '<div class="berthPick">'+choices.join('')+'</div>'+
    (total>12?'<div class="quick"><label>擴建艙 <input id="berthBay" type="number" min="1" max="'+total+'" value="'+first+'"></label>'+action('berth-create','開艙門')+'</div>':'')+
    '<small>每個擴建艙限住 1 人 · 家具和農牧保留原位</small></details>';
}
function residentPicker(s,room,start,action){
  const h=s.home,v=h.lodging,count=h.residents??0,buttons=[];
  for(let id=start+1;id<=Math.min(count,start+9);id++){
    const old=roomOf(v,id);
    if(unfitResident(h,id) || old===room)continue;
    const p=frontierPerson(h,id);
    buttons.push(action('berth-move-'+id+'-'+room,'<b>'+p.name+'</b><small>'+p.job+' · '+(old<0?'入住':'從 '+roomLabel(v.rooms[old].key)+' 搬入')+'</small>'));
  }
  return '<div class="berthTitle"><b>選擇入住居民</b>'+action('berth-close','取消')+'</div>'+
    '<div class="berthPick">'+(buttons.join('') || '<span>這頁沒有可搬入的人</span>')+'</div>'+
    (count>9?'<div class="quick">'+action('berth-pick-'+Math.max(0,start-9),'上一頁',start===0)+
      action('berth-pick-'+(start+9),'下一頁',start+9>=count)+'</div>':'');
}
function residentCard(p,station,action,clock,insideRoom){
  if(p.lost)return '<article class="bereaved"><b>'+p.name+'</b><strong>'+p.lost+'</strong>'+action('berth-bury-'+p.id,'安葬')+'</article>';
  const c=p.care,urgent=c.rebel || residentNeeds(c);
  const minutes=Math.ceil((c.due-clock)/60);
  const meal=c.rebel?'':'<small>下餐約 '+minutes+' 分鐘</small>';
  const status=c.rebel?'造反 · 即將突襲':p.duty?p.duty+' 值班':'● 在家';
  const needs=['food','water'].map(k=>{
    const left=residentRules[k]-c[k],label=k==='food'?'飢餓':'缺水';
    return '<span class="needBar '+k+'" title="'+(c[k]?label+' · 再 '+left+' 天死亡':'已滿足')+'">'+
      uiGlyph(k)+'<meter max="'+residentRules[k]+'" value="'+left+'" aria-label="'+(k==='food'?'飽足':'水分')+'"></meter></span>';
  }).join('');
  const danger=c.water || c.food?'<strong>'+(c.food?'飢餓 ':'')+(c.water?'缺水 ':'')+' · '+Math.min(c.food?residentRules.food-c.food:Infinity,c.water?residentRules.water-c.water:Infinity)+' 天後死亡</strong>':'';
  const controls=c.rebel?'<strong>按住普攻反擊，或跳開紅區</strong>':
    p.duty?(p.deck===undefined || station?'<details><summary>安排下班</summary>'+action('berth-rest-'+p.id,'停止值班並回艙')+'</details>':''):
    insideRoom?action('berth-talk-'+p.id,uiGlyph('heart')+' 聊聊'):'<small>私人艙房</small>';
  return '<article'+(urgent?' class="berthRisk"':'')+'><b>'+p.name+'</b><small>'+p.job+'</small><span class="'+(urgent?'danger':p.duty?'':'atBerth')+'">'+status+'</span>'+
    needs+'<span class="berthTrust">'+uiGlyph('heart')+' 忠誠 '+c.loyalty+'</span>'+danger+meal+controls+'</article>';
}
function residentStores(s,v,n,action,itemStamp){
  if(!n)return '';
  const supplies=['food','water'].map(k=>{
    const amount=provisionAmount(s,k,1);
    return action('berth-stock-'+k+'-1',itemStamp(k)+'<span>'+(k==='food'?'罐頭':'飲水')+' × '+v[k]+
      '<small>'+(amount?'補 '+amount+' 份':v[k]>=n?'已備妥':'庫存不足')+'</small></span>',!amount);
  }).join('');
  const a=provisionAmount(s,'food',3),b=provisionAmount(s,'water',3);
  return '<div class="berthSupply">'+supplies+action('berth-stock-both-3','補至 3 天<small>罐頭 −'+a+'　水 −'+b+'</small>',!a&&!b)+'</div>'+
    '<div class="berthTitle"><span>全艙 '+n+' 人 · 剩 '+Math.floor(Math.min(v.food,v.water)/n)+' 天</span>'+action('tab-shop','買補給 ›')+'</div>';
}
export function quartersPanel(s,selection,action,itemStamp=uiGlyph) {
  const h=s.home,v=h.lodging??newLodging(),end=lastQuarters(h);
  const room=Math.min(end,selection?.room??selection??0),r=v.rooms[room],list=quartersRoster(h,room);
  const n=careCount(h),waiting=survivingResidents(h)-n,station=frontierUnlocked(s);
  const picker=selection?.pick!==undefined;
  const visit=selection?.visit,guest=visit?.room===room && visit.id===list[0]?.id && visit.key===r?.key;
  const insideRoom=guest && visit.entered,closed=list.length && !list[0].lost && !insideRoom;
  const knock=closed && !list[0].care.rebel?action('berth-knock',guest?'自動進門':'敲門'):'';
  const nav=end?'<div class="quick">'+action('berth-prev','‹',!room)+action('berth-next','›',room===end)+'</div>':'';
  return '<section id="quarters" data-room="'+room+'"><div class="berthTitle"><b>'+uiGlyph('door')+(r?' '+roomLabel(r.key):' 選一間擴建艙')+'</b>'+nav+
    '<span>待入住 '+waiting+' 人</span></div>'+
    (!r?openDoors(s,v,action):'')+
    (v.lastEscape?'<small>上次逃離 · '+frontierPerson(h,v.lastEscape.id).name+' · '+rebelReceipt(v.lastEscape)+'</small>':'')+
    (r?'<div class="berthSuite"><div class="berthWindow"><canvas id="berthScene" data-closed="'+(closed?'yes':'no')+'" width="200" height="194" aria-label="'+(closed?'艙門緊閉':'居民生活區')+'"></canvas>'+knock+'</div>':'')+
    (picker?'<div>'+residentPicker(s,room,selection.pick,action)+'</div></div>':
      (r?'<div class="berthCards">'+list.map(p=>residentCard(p,station,action,v.clock,insideRoom)).join('')+
        (list.length<berthLimit?action('berth-pick-0','＋ 搬入<small>'+list.length+' / '+berthLimit+' 床</small>',survivingResidents(h)<=list.filter(p=>!p.lost).length,'berthVacant'):'')+'</div></div>':'')+
      residentStores(s,v,n,action,itemStamp)+(r?openDoors(s,v,action):'')+
      '<p id="berthChat" role="status">'+(n?'每日每人 1 罐頭、1 飲用水 · 先扣電梯箱，再扣背包':'每艙限住一人。選擇搬入後才開始用餐。')+'</p>'+
      '<details class="careRules"><summary>補給與造反規則</summary>實玩 1 小時算一天，離線不扣。補給由全艙共用，先救飢渴，再存入餐櫃。當天吃飽喝足，忠誠 +1。缺一項 −8，連缺 2 天且忠誠低於 40 會造反。按住普攻近距離命中兩次能擊倒造反者。突襲扣 15% 生命上限，可能致死。對方會帶走至多 1 罐頭和 1 水，兩者皆無改搶 1 零件，隨即離開。連續 3 天沒水或 4 天沒食物會永久死亡。</details>'+
      '<div class="quick">'+action('tab-outpost',uiGlyph('outpost')+' 星燈家園')+(station?action('tab-horizon',uiGlyph('horizon')+' 航站'):'')+'</div>')+'</section>';
}
export function greetResident(person) {
  return person && !person.lost && !person.duty && !person.care?.rebel?person.name+'　「'+(person.care?.water?'有水嗎？我渴得快說不出話了。':person.care?.food?'能不能幫忙找點吃的？':homeChats[person.index])+'」':'';
}
