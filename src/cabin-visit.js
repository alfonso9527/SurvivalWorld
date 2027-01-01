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
  const visit={room,id,key:r.key,x:hatchX(bay),y:BASE-DECK*deck,progress:0,entered:false};
  return {visit,message:frontierPerson(s.home,id).name+'「請進！」'};
}
export const visitHint=(p,v)=>v.entered?'交談':'進門中';
export function stepCabinVisit(s,v,dt=0){
  if(!v)return null;
  const r=s.home.lodging?.rooms[v.room],p=s.hero;
  if(r?.key!==v.key || r.ids[0]!==v.id || visitRefusal(s,v.room) || s.home.lodging.uprising)return null;
  if(v.entered)return Math.abs(p.x-v.x)<BAY/2 && v.y-p.y>=-1 && v.y-p.y<DECK?v:null;
  if(dt<=0)return v;
  // 從門口往內走，座標直接對齊目標門，演出不模擬左右鍵或穿越其他艙。
  Object.assign(p,{x:v.x,y:v.y,vx:0,vy:0,grounded:true,jumpBuffer:0});
  const progress=Math.min(1,v.progress+dt/.56);
  return {...v,progress,entered:progress>=1};
}
