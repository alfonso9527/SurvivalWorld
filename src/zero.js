import { deliverStock, occupiedSlots, rackCapacity } from './warehouse.js';
import { zeroCores, zeroJobs, zeroGift, zeroTier, zeroOutcome } from './zero-data.js';
import { GENES } from './talent-data.js';
import { gridPower } from './grid.js';
import { inside } from './physics.js';
import { atHaven } from './haven-data.js';
import { canWeave } from './voyage.js';

// 航線跟電梯繼承。只存已完成的站與待交涉狀態，不存分身、場景或重複的獎勵。
export const zeroTop=s=>s.itinerary?.top??s.floor.n;
export const zeroTrust=z=>z.log.reduce((n,id,i)=>n+zeroJobs[i].choices[id][1],0);
export const zeroEnd=z=>z.log.length!==zeroJobs.length?'':z.log.at(-1)===1?'守燈人的家':zeroTrust(z)>=5?'七號與零號':'孤獨的廣播';
export function validZero(z) {
  if(z===undefined) return true;
  if(!z || typeof z.kind!=='string' || !Object.hasOwn(zeroCores,z.kind) ||
    !Number.isInteger(z.charge) || z.charge<0 || z.charge>2 ||
    !Array.isArray(z.log) || z.log.length>zeroJobs.length ||
    !z.log.every((n,i)=>Number.isInteger(n) && n>=0 && n<zeroJobs[i].choices.length) ||
    typeof z.docked!=='boolean' || typeof z.bent!=='boolean') return false;
  return !(z.docked && z.bent) && (z.log.length<zeroJobs.length || !z.docked && !z.bent);
}
export function zeroBlock(s) {
  if(s.dead || s.duel || s.travel || s.floor.arena || s.floor.tutorial || s.hero.career.stage!=='play') return '先完成選職並回到正常樓層';
  if(zeroTop(s)<11) return '到過 11 樓即可接收訊號';
  if(s.hero.guild || s.floor.room!==-1 || !inside(s.hero) || s.hero.carry) return '請空手回到電梯內';
  if(!gridPower(s.elevator)) return '請先手搖復電';
  return '';
}
export function zeroReady(s) {
  const z=s.elevator.zero;
  return !!z && !z.docked && !zeroBlock(s) && zeroTop(s)>=zeroJobs[z.log.length]?.unlock;
}
export function zeroAffinity(s,world=false) {
  const z=s.elevator.zero;
  if(z?.kind==='eye') return '觀測之眼';
  const id=world?9:zeroJobs[z?.log.length]?.gene;
  return s.hero.traits.includes(id)?GENES[id].name:'';
}
export const zeroFailure='航線儲存失敗，物資與進度維持原狀。';
function zeroCommit(s,next,write,msg) {
  if(!write(next)) return zeroFailure;
  s.elevator=next.elevator;s.home=next.home;
  if(next.floor!==s.floor) s.floor.weave=next.floor.weave;
  return msg;
}
export function zeroAction(s,cmd,write,run=null) {
  if(typeof cmd!=='string') return '';
  const block=zeroBlock(s);
  if(block) return block;
  const top=zeroTop(s),old=s.elevator.zero,h={...s.home};
  const z=old?{...old,log:[...old.log]}:{kind:'',log:[],docked:false,bent:false,charge:0};
  const i=z.log.length,j=zeroJobs[i],next={...s,elevator:{...s.elevator,zero:z},home:h};
  let msg='';
  if(cmd.startsWith('core-')) {
    const k=cmd.slice(5);
    if(!Object.hasOwn(zeroCores,k) || z.kind===k || z.docked) return '';
    if(old) {
      if(!atHaven(s.floor)) return '只能在安全層更換核心';
      if(!(h.research>=2)) return '需要 2 份研究資料';
      h.research-=2;z.charge=0;
    }
    z.kind=k;msg=zeroCores[k][1]+'已啟動。航行紀錄由電梯繼承。';
  } else if(!old) return '';
  else if(cmd.startsWith('world-') || cmd==='bend') {
    const world=cmd!=='bend';
    if(world) {
      const value=cmd.slice(6);
      if(s.floor.weave || !canWeave(s.floor,value)) return '';
      next.floor={...s.floor,weave:value};
    } else {
      if(!zeroReady(s) || z.bent) return '';
      z.bent=true;
    }
    const trait=zeroAffinity(s,world);
    if(!trait) {
      if(!(h.research>=1)) return '需要 1 份研究資料';
      h.research--;
    }
    msg=(trait?trait+' · 免費干涉':'研究資料 −1')+(world?'。本層已改寫。':'。本站禁令已解除，重試仍有效。');
  } else if(cmd==='dock') {
    if(!zeroReady(s) || !run || run.index!==i || run.step!==j.stops.length || run.lost || !run.started ||
      !(run.hearts>0) || (i===5 && run.enemies?.length!==0) ||
      run.kind!==z.kind || run.bent!==z.bent) return '';
    z.docked=true;z.bent=false;
    msg='訊號已接通。交涉進度已儲存。';
  } else if(cmd.startsWith('reply-')) {
    if(!z.docked || !j || top<j.unlock || !/^reply-[0-2]$/.test(cmd)) return '';
    const choice=Number(cmd.slice(-1)),reply=j.choices[choice];
    if(!reply) return '';
    const before=zeroTier(z);
    z.log.push(choice);z.docked=false;
    const loot={...reply[2]};
    if(zeroEnd(z)==='七號與零號') loot.research+=5;
    for(const [key,n] of Object.entries(loot)) {
      const total=(h[key]??0)+n;
      if(!Number.isSafeInteger(total) || total<0) return '請先整理電梯箱';
      h[key]=total;
    }
    if(occupiedSlots(h)>rackCapacity(h))return '請先整理電梯箱';
    msg=zeroOutcome(i,choice,zeroTrust(z))+' '+zeroGift(loot)+(zeroTier(z)>before?' · 核心進化！':'');
  } else return '';
  return zeroCommit(s,next,write,msg);
}
export function zeroBenefit(z) {
  const level=zeroTier(z);
  return {forge:'每站零件 +'+level,leaf:'每站修門 +'+(level*4)+'、藥草 +1',fold:'每站晶石 +'+level,
    rune:'每 '+(4-level)+' 站回充 1 格電力',eye:'每站研究資料 +'+level}[z.kind];
}
// 由主動抵達新樓的既有判定呼叫。回訪和崩塌撤離都不生產。
export function zeroArrival(s,fresh,emit) {
  if(!fresh || s.floor.n<11 || s.hero.career.stage!=='play') return;
  const c=s.elevator,z=c.zero,h=s.home;
  if(z) {
    const level=zeroTier(z);
    const add=(k,v)=>{if(k!=='research')deliverStock(s,k,v);else if(Number.isSafeInteger((h[k]??0)+v)) h[k]=(h[k]??0)+v;};
    if(z.kind==='leaf') {c.door=Math.min(100,c.door+4*level);add('herb',1);}
    else if(z.kind==='rune') {
      if(++z.charge>=4-level) {z.charge=0;c.grid.reserve=Math.min(6,c.grid.reserve+1);}
    } else add({forge:'gear',fold:'gem',eye:'research'}[z.kind],level);
  }
  const j=zeroJobs[z?.log.length??0];
  if(j && s.floor.n===j.unlock) emit('gate','零號航線 · '+j.name+' 已接通，按 T 查看');
}
