import { frontierAction, frontierPerson, frontierUnlocked } from './horizon.js';
import { frontierRealms } from './horizon-data.js';
import { campAction, campDuties, canVisitPost } from './outpost.js';
import { uiGlyph } from '../assets/interface-icons.js';

// 房號依接回次序固定。值班只會暫時離開住處，床位不會占用家園的工作名額。
export const cabinsPerPage=3;
export const lastQuarters=h=>Math.max(0,Math.ceil((h.residents??0)/cabinsPerPage)-1);
export function quartersRoster(h,room) {
  if(!Number.isSafeInteger(room) || room<0 || room>lastQuarters(h)) return [];
  const start=room*cabinsPerPage;
  return Array.from({length:Math.min(cabinsPerPage,(h.residents??0)-start)},(_,i)=>{
    const id=start+i+1,p=frontierPerson(h,id);
    const station=h.frontier?.staff.find(r=>r.person===id),post=h.outpost?.crew.find(r=>r.id===id);
    const duty=station?(station.deck+1)+'F · '+frontierRealms[station.kind].room:post?'星燈 · '+campDuties[post.job][0]:'';
    return {...p,id,duty,deck:station?.deck};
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
export function quartersPanel(s,room,action) {
  const list=quartersRoster(s.home,room),end=lastQuarters(s.home),station=frontierUnlocked(s);
  const cards=list.map(p=>'<article><b>'+p.name+'</b><small>'+p.job+'</small>'+
    (p.duty?'<span>'+p.duty+' 值班</span>'+(p.deck===undefined || station?
      '<details><summary>安排下班</summary>'+action('berth-rest-'+p.id,'停止值班並回艙')+'</details>':''):
      '<span class="atBerth">● 在家</span>'+action('berth-talk-'+p.id,uiGlyph('heart')+' 聊聊'))+'</article>').join('');
  return '<section id="quarters" data-room="'+room+'"><div class="berthTitle"><b>'+uiGlyph('door')+' 生活艙 '+(room+1)+' / '+(end+1)+'</b><span>居民 '+(s.home.residents??0)+' 人</span></div>'+
    '<canvas id="berthScene" width="600" height="194" aria-label="居民生活區，有床鋪、窗戶和休息空間"></canvas>'+
    (list.length?'<div class="berthCards">'+cards+'</div><p id="berthChat" role="status">值班時會保留床位</p>':'<p>還沒有人入住。救回居民後，他們會自己搬進來。</p>')+
    '<div class="quick">'+(end?action('berth-prev','‹ 上一間',room===0)+action('berth-next','下一間 ›',room===end):'')+
    action('tab-outpost',uiGlyph('outpost')+' 星燈家園')+(station?action('tab-horizon',uiGlyph('horizon')+' 航站'):'')+'</div></section>';
}
export function greetResident(person) {
  return person && !person.duty?person.name+'　「'+homeChats[person.index]+'」':'';
}
