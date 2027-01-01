import { maskCommand } from './divine-ui.js';
import { summonAction } from './contract.js';
import { courtOrder } from './sovereign.js';
import { legionOrder } from './legion.js';
import { changePartner } from './partners.js';
import { STEP, BASE, GOODS } from './data.js';
import { inside } from './physics.js';
import { inCabin, replenish } from './survival.js';
import { warpMount } from './mount-travel.js';
import { shopAtHero } from './haven.js';
import { start, step, coopDeath, nearestItem, revisitFloor } from './game.js';
import { coopActors, coopSupport } from './coop-hooks.js';
import { creditCoop } from './coop-credit.js';
import { enterCoopRaid, playCoopRaid } from './coop-raid.js';
import { fieldCargo, arrange, putAway, footDeck } from './building.js';
import { isSupplyCase } from './supplies.js';
import { pack, salvage, MATERIALS } from './workshop.js';
import { careOptions, useDevice } from './domestic.js';
import { farmCommand } from './farm.js';
import { farmKinds } from './farm-data.js';
import { changeLodging } from './lodging.js';
import { recall, recallReason } from './expedition.js';
import { contextTarget, performContext } from './living.js';
import { guildTarget } from './guild.js';
import { advanceLodging } from './resident-care.js';
import { advanceUprising, counterRebel } from './uprising.js';
import { moveBatch } from './expiry.js';

export const coopRights={device:'使用家具',meal:'使用餐水',build:'安置庫存家具',move:'移動家具',remove:'收納家具',farm:'種植與養殖',npc:'補給居民',stock:'提取物資',drive:'換樓'};
export const coopHome=a=>!a.down && !a.end && !a.battle && !a.s.hero.guild && a.room===-1 && inside(a.s.hero);
const coopActor=a=>a.battle?.hero??a.s.hero;
const coopNear=(a,b)=>a.room===b.room && a.s.hero.guild?.level===b.s.hero.guild?.level && Math.abs(coopActor(a).x-coopActor(b).x)<90 && Math.abs(coopActor(a).y-coopActor(b).y)<68;
export function coopDoors(s){
  return s.home.lodging?.rooms.filter(o=>o.ids.length).map(o=>o.key)??[];
}
const coopPrivate=(s,o)=>coopDoors(s).includes(Math.floor((o.rise??0)/170)+':'+Math.max(0,Math.floor((183-o.x)/170)));
export function coopOptions(world,a){
  const s=world.state,p=a.s.hero,b={...s,hero:p},out=[];
  const player=coopActor(a);
  if(player.pack)out.push(['allOn','全體召喚'],['allOff','全體收回'],['saddle','騎乘／下座']);
  if(player.legion)out.push(['send','亡靈出戰'],['back','全軍撤回'],['royal','御座']);
  if(player.divine)out.push(['form-1','扮演'],['form-2','化神'],['form-3','成神'],['form-0','送神']);
  if(!a.battle && player.partners?.active)out.push(['ride','上下坐騎']);
  if(!coopHome(a) || s.travel || p.carry)return out;
  const add=(flag,id,label)=>{if(!a.guest || a.rights[flag])out.push([id,label]);};
  for(const o of careOptions(b))if(!o.reason && !o.cmd.startsWith('heat-') && o.cmd!=='sleep' && !s.elevator.items.some(i=>i.type===o.type && coopPrivate(s,i)))
    add('device','device:'+o.cmd,o.label);
  for(const k of ['food','water'])if(s.home[k])add('meal','meal:'+k,k==='food'?'吃罐頭':'喝水');
  for(const k of Object.keys(MATERIALS))if(s.home[k])add('stock','stock:'+k,'取出 '+MATERIALS[k]+' ×1');
  for(const [id,f] of Object.entries(farmKinds)){
    add('farm','farm-start-'+id,(f.group==='plot'?'種植 ':'養殖 ')+f.name);
    if(s.home.farm?.[id]?.[0])add('farm','farm-collect-'+id,'收成 '+f.name);
  }
  if(s.home.lodging)add('npc','npc','補充居民一日餐水');
  const i=s.elevator.items.indexOf(nearestItem(b));
  if(i>=0 && !coopPrivate(s,s.elevator.items[i])){
    const name=GOODS[s.elevator.items[i].type].name;
    add('remove','remove:'+i,'收納 '+name);
    add('move','left:'+i,'← '+name);add('move','right:'+i,name+' →');
  }
  const known=new Set();
  s.home.packed.forEach((o,i)=>{
    if(!known.has(o.type))add('build','build:'+i,'在腳下安置 '+GOODS[o.type].name);
    known.add(o.type);
  });
  return out;
}
// 訪客只送操作編號，主人以當下權限、人物位置和實際庫存重算。
export function coopUse(world,a,id){
  if(!coopOptions(world,a).some(o=>o[0]===id))return '';
  const s=world.state,p=a.s.hero,b={...s,hero:p},[kind,k]=id.split(':'),h=s.home;
  if(kind==='stock' || kind==='meal'){
    if(!h[k])return '';
    moveBatch(h,p,k,1);h[k]--;p[k]++;
    if(kind==='meal'){moveBatch(p,{},k,1);p[k]--;replenish(p,k);}
    else {p.keep[k]=(p.keep[k]??0)+1;a.record(k,1);}
    return MATERIALS[k]+' ×1';
  }
  if(kind==='device'){
    const msg=useDevice(b,k,()=>true);
    if(msg)s.home=b.home;
    return msg;
  }
  if(kind==='npc'){
    const msg=changeLodging({...b,hero:{...p,food:0,water:0}},'stock-both-1',t=>{s.home=t.home;return true;});
    return msg;
  }
  if(id.startsWith('farm-'))return farmCommand(b,id);
  const i=Number(k),o=s.elevator.items[i];
  if(kind==='remove')return putAway(b,i)?'已收納':'';
  const x=kind==='build'?Math.round(p.x):o.x+(kind==='left'?-12:12),rise=kind==='build'?footDeck(p)*170:o.rise;
  if(coopPrivate(s,{x,rise}))return '';
  return arrange(b,kind==='build'?'packed':'room',i,x,rise)?'已安置':'';
}
export function coopWorld(s,me,emit,write=()=>true){
  const team=[];
  const world={state:s,team,raid:null,vote:null,done:false,add,remove,run,call,report};
  function add(info,send){
    const guest=team.length>0;
    if(team.length>=4 || team.some(a=>a.id===info.id) || world.done)return;
    const r=info.init?.receipt,p=guest?info.init.hero:s.hero;
    if(!p || p.career?.stage!=='play' || guest && (p.guild || p.carry) || p.hp<=0)return;
    const personal=guest?{...start(),hero:p,elevator:s.elevator,floor:s.floor}:s;
    if(guest){
      Object.assign(p,{x:118-24*team.length,y:BASE,grounded:true,vx:0,vy:0});
      personal.home.manualStorage=true;
      if(p.partners){p.partners.freight=[];p.partners.delivery=0;}
    }
    const a={id:info.id,ticket:info.ticket,name:info.name,guest,s:personal,room:guest?-1:s.floor.room,emit:send,keys:{},seq:info.seq??0,
      goods:{...r?.goods},spent:{...r?.spent},down:r?.down??0,end:false,ready:!guest,rights:{device:true,meal:true,...s.coopRights?.[info.id]},
      record(k,n){if(guest)this.goods[k]=(this.goods[k]??0)+n;}};
    team.push(a);return a;
  }
  const host=add({...me,id:me.id??me.me},emit);
  if(!host)throw Error('共闖角色無法載入');
  if(s.coopDown?.id===s.hero.id)host.down=s.coopDown.until;
  function remove(a){
    if(!a || a===host || !team.includes(a))return;
    const p=a.s.hero;
    if(fieldCargo(p.carry) && a.s.floor===s.floor){
      const z=a.room<0?s.floor:s.floor.rooms[a.room];
      if(z)z.objects.push(p.carry);
    }
    p.carry=null;a.end=true;team.splice(team.indexOf(a),1);
    if(world.vote)world.vote=null;
  }
  function report(a){
    return {ticket:a.ticket,avatar:a.s.hero.id,instance:a.instance,edits:a.editSeq,seq:++a.seq,goods:{...a.goods},spent:{...a.spent},hp:a.s.hero.hp,
      needs:{...a.s.hero.needs},down:a.down,death:a.death,end:a.end};
  }
  function gain(from,key,n){
    for(const b of team)if(!b.end && b.ready){
      if(b!==from)creditCoop(b.s,key,n);
      b.record(key,n);
    }
  }
  function fatal(a,why){
    if(a.end)return;
    a.death=why;a.end=true;
    if(!a.guest){
      delete s.coopDown;coopActors.delete(s.hero);
      coopDeath(s,why==='collapse'?'未能在世界崩塌前撤回':'共闖倒地後未獲救援',emit);
      world.done=true;
    }
  }
  function down(a,cause=''){
    if(a.end || a.down)return true;
    if(cause.includes('崩塌') || cause.includes('小時')){fatal(a,cause.includes('崩塌')?'collapse':'dead');return true;}
    a.down=Date.now()+30000;coopActor(a).hp=1;
    if(!a.guest)s.coopDown={id:s.hero.id,until:a.down};
    world.vote=null;
    emit('note',a.name+' 倒地！靠近按 E 救援');
    return true;
  }
  function call(a,id){
    if(!a || a.end || !a.ready || a.down || world.done || s.travel)return;
    if(id==='rescue'){
      const b=team.find(b=>b.down && !b.end && b.down>Date.now() && coopNear(a,b));
      if(!b)return a.emit('note','靠近倒地隊友再救援');
      if(!b.guest)delete s.coopDown;
      const p=coopActor(b);b.down=0;p.hp=Math.ceil(p.max*.3);p.hurt=2;
      return emit('note',b.name+' 已獲救');
    }
    const p=coopActor(a);
    if(id==='quit' && a.guest){a.end=true;return;}
    if(p.pack && ['allOn','allOff','saddle'].includes(id)){
      const target=p.pack.saddle??(p.pack.units[4]?.out?4:p.pack.units.find(u=>u.out)?.id);
      return a.emit('note',summonAction(p,id,target));
    }
    if(p.legion && ['send','back','royal'].includes(id))return a.emit('note',id==='royal'?courtOrder(p,'royal'):legionOrder(p,id));
    if(p.divine && /^form-[0-3]$/.test(id))return a.emit('note',maskCommand(a.s,id,false,()=>true,a.battle));
    if(world.raid)return;
    if(id==='ride' && p.partners?.active)return a.emit('note',changePartner(a.s,'ride',p.partners.active,()=>true));
    if(id==='return' && a===host){for(const b of team)b.emit('note','主人呼叫全員返回電梯');return;}
    if(id==='cancel'){world.vote=null;return;}
    if(/^raid:[0-9]$/.test(id) && a===host){
      if(team.length<2 || team.some(b=>!b.ready || b.down || b.room!==-1 || !guildTarget(b.s)?.raid || b.s.hero.raidDrop))
        return emit('note','全員須到公會三樓星門，先領完待撿裝備');
      world.vote={tier:Number(id.slice(5)),yes:[a.id]};return;
    }
    if(id==='join' && world.vote){
      if(!world.vote.yes.includes(a.id))world.vote.yes.push(a.id);
      if(world.vote.yes.length===team.length){
        world.raid=enterCoopRaid(team,world.vote.tier);world.vote=null;
        if(!world.raid)emit('note','請全員站在三樓中央星門');
      }
      return;
    }
    const visit=/^revisit:([1-9]\d*)$/.exec(id);
    if(id==='next' || visit){
      if(a!==host && !a.rights.drive)return a.emit('note','未獲換樓權限');
      if(team.some(b=>!coopHome(b) || !b.ready || b.s.hero.carry))return a.emit('note','等全員空手返回電梯再換樓');
      if(visit){
        if(!revisitFloor(s,Number(visit[1]),write))a.emit('note','無法回訪，請確認主人電梯的樓層與電力');
        return;
      }
      world.depart=true;return;
    }
    if(/^warp:(point|home):-?\d+$/.test(id)){a.site=id;return;}
    if(id==='salvage' || id==='pack' || id==='recall' || id==='search' || /^site:(break|relax|rest|rain)$/.test(id)){
      a.site=id.replace(/^site:/,'');return;
    }
    a.emit('note',coopUse(world,a,id)||'無法操作，請檢查權限、庫存及位置');
  }
  function run(inputs,now=Date.now()){
    if(world.done)return;
    const active=team.filter(a=>a.ready && !a.end);
    if(!active.length)return;
    if(host.down && team.some(a=>!a.ready && !a.end) && host.down>now)return;
    const wiped=active.every(a=>a.down);
    for(const a of active)if(a.down && (wiped || a.down<=now))fatal(a,'dead');
    if(world.done)return;
    const keys=new Map(active.map(a=>[a,a.down?{}:{...inputs(a)}]));
    for(const [a,i] of keys){
      if(i.rescue || i.door && active.some(b=>b.down && coopNear(a,b))){call(a,'rescue');i.door=false;}
      if(i.next){call(a,'next');i.next=false;}
    }
    const before=active.map(a=>{
      const p=coopActor(a);
      if(!a.end && !a.down)coopSupport.set(p,active.filter(b=>a!==b && !b.down && !b.end &&
        a.room===b.room && p.guild?.level===coopActor(b).guild?.level).map(coopActor));
      return [a,p,p.food,p.kits];
    });
    try{advance(active,keys,before);}
    finally{for(const [,p] of before)coopSupport.delete(p);}
  }
  function advance(active,keys,before){
    if(world.raid){
      if(playCoopRaid(world.raid,a=>keys.get(a)??{},down))world.raid=null;
    }else if(s.travel){
      step(s,{},STEP,emit);
      if(!s.travel)resetFloor();
    }else{
      if(s.home.lodging){
        advanceLodging(s.home,STEP);
        if(!host.down && keys.get(host)?.attack)counterRebel(s,emit);
        if(!host.down){
          coopActors.set(s.hero,{fallen:cause=>down(host,cause)});
          try{advanceUprising(s,STEP,emit);}finally{coopActors.delete(s.hero);}
        }
        if(s.dead){world.done=true;return;}
      }
      const old=s.floor,advanced=new Set(),ownerRoom=()=>host.room;
      const collapse=()=>{for(const b of active)if(b!==host && !coopHome(b))fatal(b,'collapse');};
      // 首位玩家推進怪物時就可能命中還沒輪到移動的隊友。
      try{
        for(const a of active)coopActors.set(a.s.hero,{fallen:reason=>down(a,reason),emit:a.emit});
        for(const a of active){
          if(a.end || a.down)continue;
          const t=a.s,p=t.hero,f=s.floor,i=keys.get(a);
          t.floor=f;t.elevator=s.elevator;f.room=a.room;
          const inLift=inCabin(t);
          if(a.guest && inLift)i.moveItem=false;
          if(a.guest && i.moveItem && !p.carry && !fieldCargo(nearestItem(t)))i.moveItem=false;
          if(i.door && shopAtHero(t)){i.door=false;a.emit('inspect');}
          if(i.door && guildTarget(t)?.raid){i.door=false;if(a.guest)a.emit('note','已抵達星門，等待主人選階');else world.select=true;}
          if(i.door && a.guest && !p.guild && a.room===-1 && p.x<235 && f.open && active.some(b=>b!==a && !coopHome(b))){i.door=false;a.emit('note','先等隊友回到電梯');}
          if(i.door && !a.guest && f.open && !p.guild && a.room===-1 && p.x<235 && active.some(b=>b.guest && !coopHome(b))){
            i.door=false;emit('note','先等隊友回到電梯');
          }
          if(i.next || a===host && world.depart){i.next=true;world.depart=false;}
          const group={emit:a.emit,guest:a.guest && !host.down,gain:(k,n)=>gain(a,k,n),fallen:reason=>down(a,reason),collapse,
            lead:()=>!advanced.has(f.room),
            target:m=>active.filter(b=>!b.end && !b.down && !b.s.hero.guild && b.room===f.room)
              .sort((u,v)=>Math.abs(u.s.hero.x-m.x)-Math.abs(v.s.hero.x-m.x))[0]?.s};
          if(host.down && a.guest)group.guest=advanced.size>0;
          coopActors.set(p,group);
          if(a.site){
            const cmd=a.site;a.site='';
            if(cmd==='salvage' || cmd==='pack'){
              const ok=fieldCargo(p.carry) && (cmd==='pack'?pack(t):salvage(t));
              a.emit('note',ok?(cmd==='pack'?'已收納':'已拆解家具並回收材料'):'請檢查搬運物及位置');
            }else if(cmd.startsWith('warp:')){
              const [,kind,value]=cmd.split(':');
              // 回程傳送會複製地圖，隊伍仍留在同一份世界。
              const actor={...t};
              const ok=warpMount(actor,kind,Number(value),()=>true);
              if(ok){f.room=actor.floor.room;t.home=actor.home;}
              a.emit('note',ok?'傳送完成':'請確認位置、搬運及傳送冷卻');
            }else if(cmd==='recall'){
              a.emit('note',recall(t)?'已返回電梯':recallReason(t));
            }else{
              const o=contextTarget(t);
              const allowed=o && (!o.cabin || !a.guest || a.rights.device && !coopPrivate(s,o.o));
              const msg=allowed && performContext(o.cabin?{...t,home:s.home}:t,cmd,Math.random);
              a.emit(msg?'bank':'note',msg || '請確認位置、使用權限與物資');
            }
          }
          step(t,i,STEP,a.emit);
          if(inCabin(t) && fieldCargo(p.carry) && !isSupplyCase(p.carry))pack(t);
          if(!p.guild)advanced.add(f.room);
          a.room=f.room;f.room=ownerRoom();
          if(s.dead || s.travel || s.floor!==old || world.done)break;
        }
      }finally{
        for(const a of active)coopActors.delete(a.s.hero);
        old.room=host.room;
      }
      if(s.floor!==old)resetFloor();
    }
    for(const [a,p,food,kits] of before){
      if(a.end || a.down)continue;
      if(a.guest && !p.duel){
        if(food>p.food)a.spent.food=(a.spent.food??0)+food-p.food;
        if(kits>p.kits)a.spent.kits=(a.spent.kits??0)+kits-p.kits;
      }
    }
  }
  function resetFloor(){
    world.vote=null;
    for(const a of team){
      a.room=-1;a.s.floor=s.floor;a.s.elevator=s.elevator;
      if(a.guest)Object.assign(a.s.hero,{x:98,y:BASE,grounded:true,vx:0,vy:0});
    }
  }
  return world;
}
