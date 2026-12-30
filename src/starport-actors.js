import { validNickname } from '../supabase/functions/shared/nickname.js';
import { JOBS } from './careers.js';
import { summonLevel } from './summon-data.js';
import { outfits } from './fashion.js';
import { MEDIUM } from './divine-data.js';
import { portGate, portRight } from './plaza-data.js';

// 保留固定編號，讓同名或改名後的玩家仍能被辨認。
export const starName=(id,nickname)=>validNickname(nickname)?nickname+' #'+id:'旅人 '+id;
export function starRole(job,rank){
  const {tier,level}=summonLevel(rank);
  return (JOBS[job]?.name||'倖存者')+' · '+(job===MEDIUM?'0 階 1 級':tier+' 階 '+level+' 級');
}
export const starPose=p=>[Math.round(p.x),Math.round(p.y),p.dir<0?-1:1,p.grounded?1:0,Math.abs(p.vx)>1?1:0];
const starWear=['blade','hammer','coat','vest','boots','greaves','grip','magnet','focus','lens','sunring','ruby'];
const starLooks=['hat','suit','back','hair','face','gloves','shoes','weapon'];
const starJobs={6:'swordplay',7:'bow',8:'assassin',9:'blood',10:'legion',11:'divine'};
// 遠端紙娃娃獨立於遊戲角色，只接受可顯示的外觀欄位。
export function starDoll(job,rank,style){
  const [color,flags,...parts]=style;
  const wear=Object.fromEntries(starWear.map((k,i)=>[k,!!(flags & 1<<i)]));
  const look=Object.fromEntries(starLooks.map((k,i)=>[k,outfits.find(o=>o.id===parts[i])?.id||'']));
  const p={rank,career:{job},wear,look,swing:0,color:[0,1,2,3].includes(color)?color:0};
  if(starJobs[job])p[starJobs[job]]={};
  return p;
}
export function starSample(track,now){
  const {from,to,start,duration}=track,k=Math.min(1,Math.max(0,(now-start)/duration));
  return {x:from.x+(to.x-from.x)*k,y:from.y+(to.y-from.y)*k,
    dir:to.dir,grounded:k===1?to.grounded:from.grounded && to.grounded,
    moving:k<1?Math.abs(from.x-to.x)>1:to.moving && now-start<duration+250};
}
// 只內插相鄰位置。搭星軌直接抵達，離開同場就不保留舊角色。
export function starTracks(old,people,me,now,core=false,names={}){
  const next=new Map();
  for(const [num,job,rank,style,pose,attacking,nickname] of people){
    if(num===me || !Array.isArray(pose) || !Array.isArray(style) || !JOBS[job])continue;
    const [x,y,dir,grounded,moving]=pose;
    if(!Number.isInteger(x)||!Number.isInteger(y)||(core?x<372||x>1510:x<portGate-74||x>portRight)||y<60||y>264)continue;
    const last=old.get(num),to={x,y,dir:dir<0?-1:1,grounded:!!grounded,moving:!!moving};
    const prev=last?starSample(last,now):to,from=Math.abs(prev.x-x)>210?to:prev;
    const duration=last?Math.max(90,Math.min(360,now-last.start)):130;
    const key=JSON.stringify([job,rank,style]);
    const doll=last?.key===key?last.doll:starDoll(job,rank,style);
    if(core) doll.swing=attacking?.14:0;
    const label=core?names[num]:nickname;
    next.set(num,{num,label:validNickname(label)?label:starName(num),doll,key,from,to,start:now,duration,role:starRole(job,rank)});
  }
  return next;
}
