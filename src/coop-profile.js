import { start } from './game.js';
import { validMailSave } from './save.js';
import { RESOURCES } from './workshop.js';

// 訪客的選單用自己的正式存檔。僅送出變更的欄位，不傳電梯、歷史、好友或郵件。
const profileKeys=['rank','xp','wear','owned','raidGear','sigils','color','look','traits','talent','attributes','max',
  'career','pack','legion','blood','bow','swordplay','assassin','divine','partners','health','condition','needs','keep','kits',...RESOURCES];
const runtimeKeys=['pack','legion','blood','bow','swordplay','assassin','divine','partners'];
const profileSnapshot=p=>Object.fromEntries(profileKeys.map(k=>[k,JSON.stringify(p[k])]));
export function coopEdits(p){
  let before=profileSnapshot(p),life=p.hp,seq=0;
  const pending=[];
  function reset(p){before=profileSnapshot(p);life=p.hp;}
  function changed(p){
    const after=profileSnapshot(p),fields={};
    for(const key of profileKeys)if(before[key]!==after[key])fields[key]=after[key]===undefined?null:JSON.parse(after[key]);
    const heal=p.hp-life;
    if(heal || Object.keys(fields).length)pending.push({seq:++seq,fields,heal});
    before=after;life=p.hp;
  }
  function accept(ack){
    while(pending.length && pending[0].seq<=ack)pending.shift();
  }
  return {changed,reset,accept,get next(){return pending[0];},get seq(){return seq;}};
}

// 變更只作用於送出者的分身。驗證裝備、技能、搭配與存檔格式，保留戰場位置、傷害與計時。
export function applyCoopEdit(a,edit){
  if(!a.guest || a.end || a.down || a.battle || !edit || !Number.isSafeInteger(edit.seq) ||
    edit.seq<=(a.editSeq??0) || !Number.isFinite(edit.heal) || !edit.fields || typeof edit.fields!=='object')return false;
  const p=a.s.hero,next={...p};
  try{
    for(const [key,value] of Object.entries(edit.fields)){
      if(!profileKeys.includes(key))return false;
      if(value===null)delete next[key];
      else next[key]=structuredClone(value);
    }
    if(next.career?.stage!=='play' || next.career.job!==p.career.job || next.career.branch!==p.career.branch)return false;
    if(next.rank>999 || next.rank<p.rank || next.max<=0 || !Number.isFinite(next.max))return false;
    if(next.career!==p.career)for(const k of ['timers','ward','sprint','fx','flash'])next.career[k]=p.career[k];
    if(next.partners && next.partners!==p.partners){
      next.partners.freight=p.partners?.freight??[];next.partners.delivery=p.partners?.delivery??0;
    }
    next.hp=Math.max(1,Math.min(next.max,p.hp+edit.heal));
    const check=start(()=>.5);
    check.hero={...next,guild:undefined,carry:null,salvage:undefined};
    check.home.wardrobe.owned=Object.values(next.look).filter(Boolean);
    if(!validMailSave({version:25,state:check}))return false;
    for(const key of Object.keys(edit.fields)){
      if(next[key]===undefined)delete p[key];else p[key]=next[key];
    }
    p.hp=next.hp;a.editSeq=edit.seq;
    return true;
  }catch{return false;}
}

// 讓職業面板跟得上場上的消耗、召喚和騎乘。角色的背包和獎勵仍只由個人交易或累計收據寫入。
export function refreshCoopHero(s,view){
  if(!view || view.id!==s.hero.id || view.career?.job!==s.hero.career.job || s.dead)return;
  const p=s.hero,next={...p};
  try{
    for(const k of runtimeKeys)if(p[k] && view[k]){
      next[k]=structuredClone(view[k]);
      if(k==='partners')Object.assign(next[k],{freight:p[k].freight,delivery:p[k].delivery});
    }
    next.career={...p.career,timers:{...view.career.timers}};
    if(validMailSave({version:25,state:{...s,hero:next}}))Object.assign(p,next);
  }catch{}
}

// 在好友樓層交易時借用現場位置、商店與市場限額。存檔保留自己原本的位置與地圖。
const poseKeys=['x','y','vx','vy','dir','grounded','guild','carry'];
export function coopLocation(s,scene){
  if(!scene || scene===s)return s;
  const hero={...s.hero};
  for(const k of poseKeys)hero[k]=scene.hero[k];
  const floor={...scene.floor},stamp=s.coopMarkets?.[scene.host+'-'+floor.n];
  if(stamp){
    floor.market=stamp.market;floor.registered=stamp.registered;
  }else{delete floor.market;delete floor.registered;}
  return {...s,hero,floor,travel:scene.travel};
}
export function saveCoopLocation(s,scene,next,write){
  if(!scene || scene===s)return write(next);
  const hero={...next.hero};
  for(const k of poseKeys)hero[k]=s.hero[k];
  const update={...s,hero,home:next.home,elevator:next.elevator};
  if(next.floor.market || next.floor.registered){
    const key=scene.host+'-'+scene.floor.n;
    update.coopMarkets={...s.coopMarkets,[key]:{market:next.floor.market,registered:next.floor.registered}};
  }
  if(!write(update))return false;
  Object.assign(s,update);
  return true;
}
