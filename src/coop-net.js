import { coopDoors, coopOptions, coopHome } from './coop-world.js';
import { guildTarget } from './guild.js';
import { starName } from './starport-actors.js';
import { artInputs } from './skill-bar.js';

const coopButtons=['attack','attackStart','pickup','jump','jumpHeld','down','moveItem','door','next','eat','giveBlood','takeBlood',...artInputs];
export function coopKeys(i){
  const keys={axis:i?.axis===-1?-1:i?.axis===1?1:0,heldArts:(i?.heldArts|0)&63};
  for(const k of coopButtons)if(i?.[k]===true)keys[k]=true;
  return keys;
}
export const heldCoop=i=>({axis:i.axis,attack:i.attack,down:i.down,jumpHeld:i.jumpHeld,pickup:i.pickup,heldArts:i.heldArts,giveBlood:i.giveBlood,takeBlood:i.takeBlood});
const coopPose=p=>{
  const q={};
  for(const k of ['id','x','y','dir','vx','vy','hp','max','grounded','swing','combo','hurt','rank','career','wear','look','color','pulse','carry','pack','partners','assassin','bow','swordplay','divine','blood','guild','legion'])if(p[k]!=null)q[k]=p[k];
  if(q.legion)q.legion={...q.legion,rows:q.legion.rows.filter(o=>o.out).slice(0,32)};
  if(q.partners)q.partners={...q.partners,freight:[],filters:[[],[],[]],locks:[]};
  if(p.raidGear)q.raidGear={wear:p.raidGear.wear};
  return q;
};
export function coopRoster(w){
  return w.team.filter(b=>!b.end).map(b=>{
    const p=(b.battle??b.s).hero;
    return {id:b.id,label:starName(b.id,b.name),hp:Math.ceil(p.hp),max:p.max,down:b.down,
      where:!b.ready?'連線中':b.battle?'副本':p.guild?p.guild.level+'F 公會':coopHome(b)?'已返回':b.room<0?'探索中':'室內'};
  });
}
export function coopPicture(w,a,options=false){
  const t=a.battle??a.s,f=t.floor,h=w.state.home,deck=t.elevator,closed=coopDoors(w.state);
  const cabin={tier:deck.tier,decks:deck.decks,grid:deck.grid,door:deck.door,armor:deck.armor,utilities:deck.utilities,
    items:deck.items.filter(o=>!closed.includes(Math.floor((o.rise??0)/170)+':'+Math.max(0,Math.floor((183-o.x)/170))))};
  const room=a.battle?-1:a.room;
  const allies=w.team.filter(b=>b!==a && !b.end && b.ready && !!b.battle===!!a.battle && b.room===a.room && b.s.hero.guild?.level===a.s.hero.guild?.level)
    .map(b=>({p:coopPose((b.battle??b.s).hero),name:b.name,down:b.down}));
  const meta={allies,roster:coopRoster(w),vote:w.vote,options:options?coopOptions(w,a):[],raid:!!guildTarget(a.s)?.raid,
    floor:f.n,down:a.down,drive:!a.guest || !!a.rights.drive};
  if(!a.guest)return meta;
  // 不傳航誌、家園倉庫、私人艙、好友與聊天資料。畫面只包含這一層。
  const hero={...t.hero};
  if(hero.legion)hero.legion={...hero.legion,rows:hero.legion.rows.filter(o=>o.out).slice(0,96)};
  const floor={...f,room};
  if(f.rooms.length)floor.rooms=f.rooms.map((r,i)=>i===room?r:{name:r.name,stair:r.stair,kind:r.kind,left:r.left,right:r.right,sites:r.sites});
  const lodging={rooms:closed.map((key,i)=>({key,ids:[i+1]})),people:Object.fromEntries(closed.map((_,i)=>[i+1,{}]))};
  return {...meta,scene:{hero,floor,elevator:cabin,dead:false,travel:w.state.travel,duel:t.duel,
    home:{farmSites:h.farmSites,farmPins:h.farmPins,farmAlign:h.farmAlign,farm:h.farm,lodging}}};
}
// 差量只包含相對於上一幀的變更，缺幀或換樓時索取完整場景。
const coopSafe=k=>!['__proto__','prototype','constructor'].includes(k);
function coopDiff(old,next,path,out){
  if(old===next)return;
  if(!old || !next || typeof old!=='object' || typeof next!=='object' || Array.isArray(old)!==Array.isArray(next) ||
      (Array.isArray(old) && old.length!==next.length)){
    out.push([path,next]);return;
  }
  for(const k of Object.keys(old))if(!Object.hasOwn(next,k))out.push([[...path,k]]);
  for(const k of Object.keys(next))if(old[k]!==next[k])coopDiff(old[k],next[k],[...path,k],out);
}
export function coopEncoder(){
  let prev,seq=0;
  return (picture,full=false)=>{
    const obj=JSON.parse(JSON.stringify(picture,(k,v)=>typeof v==='number' && !Number.isInteger(v)?Math.round(v*1000)/1000:v));
    const edits=[];
    if(!prev || full || obj.floor!==prev.floor || obj.scene.floor.room!==prev.scene.floor.room || !!obj.scene.duel!==!!prev.scene.duel)edits.push([[],obj]);
    else coopDiff(prev,obj,[],edits);
    prev=obj;
    return {seq:++seq,edits};
  };
}
export function coopDecode(obj,packet,seq){
  const {edits}=packet;
  if(!Array.isArray(edits) || !Number.isSafeInteger(packet.seq) || packet.seq!==seq+1 && edits[0]?.[0]?.length!==0)return null;
  for(const row of edits){
    const [path,value]=row;
    if(!Array.isArray(path) || !path.every(k=>typeof k==='string' && coopSafe(k)))return null;
    if(!path.length){obj=value;continue;}
    let node=obj;
    for(const k of path.slice(0,-1)){
      if(!node || !Object.hasOwn(node,k))return null;
      node=node[k];
    }
    const key=path.at(-1);
    if(row.length===1)delete node[key];else node[key]=value;
  }
  return obj;
}
