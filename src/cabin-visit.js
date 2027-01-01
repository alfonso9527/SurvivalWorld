import { canVisitPost } from './outpost.js';
import { BAY, DECK } from './building.js';
import { BASE } from './data.js';
import { frontierPerson } from './horizon.js';

// 訪客許可只留在當次遊玩畫面，與居民、艙號綁定，不寫入存檔。
export const hatchX=bay=>98-bay*BAY;
function visitRefusal(s,room){
  if(!canVisitPost(s))return '空手回電梯才能敲門';
  const h=s.home,r=h.lodging?.rooms[room],id=r?.ids[0],care=h.lodging?.people[id];
  if(!care)return '沒有人應門';
  if(care.rebel)return '門內傳來砸門聲！';
  if(h.frontier?.staff.some(a=>a.person===id) || h.outpost?.crew.some(a=>a.id===id))return '正在值班，請先安排下班';
  if(care.food || care.water)return '「能先幫我補點'+(care.water?'水':'食物')+'嗎？」';
  return '';
}
export function knockCabin(s,room){
  const refused=visitRefusal(s,room);
  if(refused)return {message:refused};
  const r=s.home.lodging.rooms[room],id=r.ids[0],[deck,bay]=r.key.split(':').map(Number);
  const visit={room,id,key:r.key,x:hatchX(bay),y:BASE-DECK*deck,from:s.hero.x,startY:s.hero.y,entered:false};
  return {visit,message:frontierPerson(s.home,id).name+'「請進！」 '+visitHint(s.hero,visit)};
}
export function visitHint(p,v){
  if(v.entered)return '交談';
  if(p.y>v.y+5)return '↑ 上樓進門';
  if(p.y<=v.y-DECK)return '↓ 下樓進門';
  return Math.abs(p.x-v.x)<12?'走一步進門':p.x<v.x?'向右進門 →':'← 向左進門';
}
export function stepCabinVisit(s,v){
  if(!v)return null;
  const r=s.home.lodging?.rooms[v.room],p=s.hero;
  if(r?.key!==v.key || r.ids[0]!==v.id || visitRefusal(s,v.room) || s.home.lodging.uprising)return null;
  const dx=Math.abs(p.x-v.x),dy=v.y-p.y;
  if(v.entered)return dx<BAY/2 && dy>=-1 && dy<DECK?v:null;
  // 站在門口時獲准仍須移動，走過其他樓層或跳過艙門不會揭開房間。
  if(p.grounded && dy>=-1 && dy<DECK && dx<54 &&
     (Math.abs(p.x-v.from)>=4 || Math.abs(p.y-v.startY)>=DECK/2))return {...v,entered:true};
  return v;
}
