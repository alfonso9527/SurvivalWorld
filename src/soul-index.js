import { adamId, adamFee, adamSpec, validAdamSpec } from './adam-data.js';
import { riftThemes } from './rift.js';
import { bestiary } from './enemy-types.js';
import { infectedLooks } from './disaster-data.js';
import { crownMoves } from './crown.js';
import { raidRooms } from './raid-rooms.js';
import { raidLife } from './raid-data.js';

// 怪物資料與副本房間是唯一來源。新物種加入圖鑑後即可收服，未列名的場景個體也能建立快照。
const soulGrades=['普通','精英','世界首領','副本首領','活動首領','世界級 BOSS'];
export const soulGrade=d=>soulGrades[d.grade];
export const soulCostMP=(p,d,revive=false)=>soulWeight(d)*(revive?3:1)*(p.legion.sp.nrPact?.8:1);
export const soulWeight=d=>d.id===adamId?adamFee:d.grade<2?d.grade+1:10*(d.grade-1+d.tier);
const soulInfected=['普通感染者','暴走感染者','肥胖感染者','感染警衛'];
const soulTricks={boar:'衝鋒',toad:'墜擊',bat:'俯衝',mole:'鑽地',mantis:'突斬',king:'震波',ape:'破門重擊',lynx:'撕咬',runner:'猛撲',cub:'撕咬'};
const soulId=k=>typeof k==='string' && /^[a-zA-Z][\w-]{0,63}$/.test(k);
const plainSoulText=v=>typeof v==='string' && v.length>0 && v.length<=80 && !/[<>&"']/.test(v);
function soulMoves(raw,atk) {
  return Object.entries(raw).map(([key,v])=>({
    name:v.name,hit:v.hit??v.damage??atk,wind:v.wind??.6,shape:v.shape??(soulId(key)?key:'hit')
  }));
}
export function soulSpec(o,tier,raid=false) {
  if(o.adam && !raid) return adamSpec();
  const room=raid?raidRooms[tier]:null;
  const look=o.infectedLook||'ordinary';
  const id=room?.id || (o.undead?'infected-'+look:o.kind|| (o.big?'ape':'lynx'));
  const type=Object.hasOwn(bestiary,id)?bestiary[id]:null;
  const grade=room?3:o.eventBoss?4:o.boss || id==='king'?2:o.elite || o.big?1:0;
  const name=room?.name || (o.undead && soulInfected[infectedLooks.indexOf(look)]) ||
    o.name || type?.name || ({runner:'暴走獸',cub:'幼獸'})[id] || id;
  const max=room?raidLife(tier):o.max||type?.hp||(o.big?8:3);
  const atk=o.attack??o.damage??type?.damage??(room?Math.max(...Object.values(room.moves).map(v=>v.hit)):id==='king'?36:o.big?25:14);
  const actions=room?.moves || o.moves || type?.moves || (o.duel && id==='king'?crownMoves:null);
  const moves=actions?soulMoves(actions,atk):[{name:soulTricks[id]||'突擊',hit:atk,wind:type?.wind||.55,shape:id}];
  if(!actions && id==='king') {
    moves[0].name='重擊';
    moves.push({name:'震波',hit:30,wind:1,shape:'wave'});
  }
  const rift=Number.isInteger(o.riftFamily) && riftThemes[o.riftFamily];
  if(rift && !room) {
    if(id==='king') for(const name of ['荊棘追蹤','熔鐵地浪','雙月夾擊']) moves.push({name,hit:13,wind:1,shape:'wave'});
    return {id:'rift'+o.riftFamily+'-'+id,name:id==='king'?rift.king:'精英·'+name,grade,tier,max,atk,guard:0,speed:type?.speed??80,moves};
  }
  const speed=o.speed??type?.speed??(id==='runner'||id==='lynx'?131:id==='king'?80:o.big?58:86);
  return {id:o.duel && id==='king'?'crownKing':id,name:!o.duel && id==='king'?'晶冠守衛':name,grade,tier,max,atk,guard:o.defense??0,speed,moves};
}
export function soulBook() {
  const mobs=Object.keys(bestiary).concat(['cub','runner']).map(kind=>soulSpec({kind,big:kind==='king'||kind==='ape'},0));
  const extra=riftThemes.flatMap((t,i)=>[...t.mobs,'king'].map(kind=>soulSpec({kind,riftFamily:i,elite:1,big:kind==='king'},0)));
  return [...mobs,...extra,soulSpec({kind:'king',big:true,duel:true},0),...infectedLooks.map(infectedLook=>soulSpec({undead:true,infectedLook},0)),
    ...raidRooms.map((_,t)=>soulSpec({},t,true)),adamSpec()];
}
export const soulSignature=d=>d.grade===3?'raid-'+d.id:d.id;
export function validSoulSpec(d) {
  if(d?.id===adamId || d?.grade===5) return validAdamSpec(d);
  const range=(n,max)=>Number.isFinite(n) && n>=0 && n<=max;
  if(!d || !soulId(d.id) || !plainSoulText(d.name) || !Number.isInteger(d.grade) || !range(d.grade,4) ||
    !Number.isInteger(d.tier) || !range(d.tier,9) || !range(d.max,1e10) || !d.max || !range(d.atk,1e7) ||
    !range(d.guard,1e7) || !range(d.speed,1e5) || !Array.isArray(d.moves) || !d.moves.length ||
    !d.moves.every(v=>v && plainSoulText(v.name) && range(v.hit,1e8) && range(v.wind,60) && soulId(v.shape))) return false;
  if(d.grade===3) {
    const base=soulSpec({},d.tier,true);
    // v0.72.0 以前的契約和待呼喚靈魂保留生前血量，只接受該階確切的歷史值。
    const legacyLife=21600*(d.tier+1)**2;
    if(d.id!==base.id || (d.max!==base.max && d.max!==legacyLife) || d.atk!==base.atk || d.name!==base.name ||
      d.moves.length!==base.moves.length || d.moves.some((v,i)=>['name','hit','shape','wind'].some(k=>v[k]!==base.moves[i][k]))) return false;
  }
  return true;
}
