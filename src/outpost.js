import { unfitResident } from './resident-care.js';
import { roomFor } from './warehouse.js';
import { inside } from './physics.js';
import { soulSpec, soulSignature, soulBook } from './soul-index.js';

export const campPlans={
  bed:['床鋪',2,0],stove:['爐灶',2,1],bench:['工具台',1,2],beacon:['觀測儀',1,3]
};
export const campDuties={food:['廚師','stove','罐頭'],gear:['技師','bench','零件'],research:['研究員','beacon','研究資料']};
const campNames=['小滿','江澤','夏晴','阿策','若竹','小誠','明珠','以安'];
export const residentName=id=>campNames[id-1];
export function emptyPost() {
  return {lots:Array(8).fill(''),stored:{bed:1,stove:0,bench:0,beacon:0},crew:[],
    stock:{food:0,gear:0,research:0},echoes:[],species:[],stars:[],lives:[]};
}
export function readPost(h) {
  return h.outpost??emptyPost();
}
export function ensurePost(h) {
  return h.outpost??=emptyPost();
}
export function validOutpost(h) {
  const o=h.outpost;
  if(o===undefined) return true;
  const whole=(n,limit=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n) && n>=0 && n<=limit;
  const unique=(a,key=x=>x)=>Array.isArray(a) && new Set(a.map(key)).size===a.length;
  if(!o || Array.isArray(o) || (o.observed!==undefined && typeof o.observed!=='boolean') || !Array.isArray(o.lots) || o.lots.length!==8 ||
    !o.lots.every(x=>x==='' || typeof x==='string' && Object.hasOwn(campPlans,x)) ||
    !Object.keys(campPlans).every(k=>whole(o.stored?.[k],8-o.lots.filter(x=>x===k).length)) ||
    !Object.keys(campDuties).every(k=>whole(o.stock?.[k],60))) return false;
  if(!unique(o.crew,r=>r?.id) || o.crew.length>o.lots.filter(x=>x==='bed').length ||
    !o.crew.every(r=>r && whole(r.id,Math.min(h.residents??0,8)) && r.id>0 &&
    typeof r.job==='string' && Object.hasOwn(campDuties,r.job) && o.lots.includes(campDuties[r.job][1]))) return false;
  return unique(o.echoes,e=>e?.n) && o.echoes.every(e=>e && whole(e.n) && e.n>=12 && whole(e.kind,3) && whole(e.stage,4)) &&
    unique(o.species) && o.species.every(k=>typeof k==='string' && /^[a-zA-Z][\w-]{0,70}$/.test(k)) &&
    unique(o.stars) && o.stars.every(t=>whole(t,9)) &&
    Array.isArray(o.lives) && o.lives.length<=8 && o.lives.every(a=>a && [a.id,a.rank,a.n,a.kills].every(x=>whole(x)));
}
// 暴走獸只保留舊檔與試演相容，正式世界沒有該物種的生成點。
export const atlasSpecies=()=>soulBook().filter(d=>d.id!=='runner');
export function sighting(h,m,tier=0,raid=false) {
  const id=soulSignature(soulSpec(m,tier,raid));
  if(!h.outpost?.species.includes(id) && atlasSpecies().some(d=>soulSignature(d)===id)) ensurePost(h).species.push(id);
}
export function rememberLife(s) {
  const {id,rank,kills}=s.hero;
  const o=ensurePost(s.home);
  o.lives.unshift({id,rank,kills,n:s.floor.n});
  o.lives.length=Math.min(8,o.lives.length);
}
export const canVisitPost=s=>!s.dead && !s.travel && !s.duel && !s.hero.guild && !s.hero.carry &&
  s.floor.room===-1 && inside(s.hero) && s.hero.career.stage==='play';
export function shiftOutpost(h) {
  const o=h.outpost;
  if(o) for(const {job} of o.crew) o.stock[job]=Math.min(60,o.stock[job]+1);
}
// 收回設施保留成品。先解除值班才能搬走最後一台使用中的設備或佔用的床。
function campWork(h,o,cmd,slot) {
  const k=cmd.slice(6);
  if(cmd.startsWith('place-') && Object.hasOwn(campPlans,k) && !o.lots[slot]) {
    const [name,w,g]=campPlans[k];
    if(o.stored[k]) o.stored[k]--;
    else {
      if(h.wood<w || h.gear<g) return '';
      h.wood-=w;h.gear-=g;
    }
    o.lots[slot]=k;
    return '已安放'+name;
  }
  if(cmd==='store' && o.lots[slot]) {
    const item=o.lots[slot];
    o.lots[slot]='';o.stored[item]++;
    return '已收回'+campPlans[item][0];
  }
  if(cmd==='collect') {
    let sum=0;
    for(const key of Object.keys(campDuties)) {
      const n=Math.min(o.stock[key],key==='research'?Number.MAX_SAFE_INTEGER-(h[key]??0):roomFor(h,key));
      if(!n) continue;
      h[key]=(h[key]??0)+n;o.stock[key]-=n;sum+=n;
    }
    return sum?'已入庫 '+sum+' 份物資':'';
  }
  const m=/^duty-([1-8])-(food|gear|research|rest)$/.exec(cmd);
  if(!m) return '';
  const id=Number(m[1]),job=m[2],before=o.crew.find(r=>r.id===id);
  if(unfitResident(h,id) || h.frontier?.staff.some(r=>r.person===id))return '';
  if(job==='rest'?!before:before?.job===job) return '';
  o.crew=o.crew.filter(r=>r.id!==id);
  if(job!=='rest') o.crew.push({id,job});
  return residentName(id)+(job==='rest'?'已休息':'擔任'+campDuties[job][0]);
}
export function campAction(s,cmd,slot,write) {
  if(!canVisitPost(s) || !Number.isInteger(slot) || slot<0 || slot>7) return '';
  const h=structuredClone(s.home),o=ensurePost(h);
  const msg=campWork(h,o,cmd,slot);
  if(!msg || !validOutpost(h) || !write({...s,home:h})) return '';
  s.home=h;
  return msg;
}
export function campHonours(s) {
  const o=readPost(s.home);
  const types=new Set(o.echoes.filter(e=>e.stage>=3).map(e=>e.kind));
  return [['守燈人',types.size,4,'回聲故事'],['繁星之主',o.stars.length,10,'深層星印'],
    ['百獸調查員',o.species.length,atlasSpecies().length,'討伐圖鑑'],['安居之城',o.crew.length,4,'同時值班']];
}
