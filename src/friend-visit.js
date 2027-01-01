import { widths, validLayout, BAY, DECK, deckLeft } from './building.js';
import { BASE, GOODS } from './data.js';
import { starDoll, starName, starSample } from './starport-actors.js';
import { canVisitPost } from './outpost.js';

export const canTeleport=s=>canVisitPost(s) && !s.home.lodging?.uprising && !Object.values(s.home.lodging?.people??{}).some(o=>o.rebel);
export function friendRoom(c){
  if(!c || !Number.isSafeInteger(c.tier) || !Array.isArray(c.decks) || !c.decks.every(Number.isSafeInteger) ||
     !validLayout(widths(c),c.tier+1) || !Array.isArray(c.closed) || !Array.isArray(c.items) ||
     !c.closed.every(k=>typeof k==='string' && /^\d+:\d+$/.test(k)) ||
     !c.items.every(o=>o && Object.hasOwn(GOODS,o.type) && Number.isFinite(o.x) && Number.isFinite(o.rise)))throw Error('layout');
  return {cabin:c,deck:0,x:110,y:BASE,dir:-1,grounded:true,vx:0,axis:0,goal:null,tracks:new Map()};
}
export function walkFriendRoom(w,dt,floor=0){
  if(floor){
    w.deck=Math.max(0,Math.min(w.cabin.decks.length,w.deck+floor));
    w.goal=null;w.y=BASE-DECK*w.deck;
  }
  const before=w.x,dx=w.axis*190*dt;
  const move=dx || (w.goal==null?0:Math.min(190*dt,Math.max(-190*dt,w.goal-before)));
  w.x=Math.max(deckLeft(w.cabin,w.deck)+22,Math.min(199,before+move));
  if(dx || w.x===w.goal)w.goal=null;
  w.vx=dt?(w.x-before)/dt:0;
  if(w.vx)w.dir=Math.sign(w.vx);
}
export function friendTracks(old,rows,now){
  const next=new Map();
  for(const [num,name,pose,style] of rows){
    if(!Array.isArray(pose) || !Array.isArray(style))continue;
    const [x,y,dir,grounded,moving]=pose;
    if(!Number.isSafeInteger(x) || !Number.isSafeInteger(y) || x>200 || y>BASE)continue;
    const to={x,y,dir:dir<0?-1:1,grounded:!!grounded,moving:!!moving};
    const previous=old.get(num),sample=previous?starSample(previous,now):to;
    const from=Math.abs(y-sample.y)>100 || Math.abs(x-sample.x)>2*BAY?to:sample;
    next.set(num,{num,label:starName(num,name),role:'好友',doll:starDoll(0,1,style),from,to,start:now,duration:510});
  }
  return next;
}
