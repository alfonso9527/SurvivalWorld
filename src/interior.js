import { occupiedSlots, rackCapacity } from './warehouse.js';
import { unitInfo } from './grid.js';
import { interiorModes, interiorPrices, interiorThemes, suiteSpec } from './interior-data.js';
import { coinBalance, payCoins, validCoins } from './coins.js';
import { inProfession } from './progression.js';
import { inCabin } from './survival.js';
import { BAY, DECK, baseWidth, fitsCabin } from './building.js';
import { GOODS } from './data.js';

export const bareInterior=()=>({wall:'',left:'',right:'',walls:[],decor:[],plans:[]});
const isTheme=id=>typeof id==='string' && Object.hasOwn(interiorThemes,id);
export function validInterior(d) {
  if(d===undefined) return true;
  const list=(a,fn)=>Array.isArray(a) && new Set(a).size===a.length && a.every(fn);
  if(!d || !list(d.walls,isTheme) || !list(d.decor,isTheme)) return false;
  return (d.wall==='' || d.walls.includes(d.wall)) && [d.left,d.right].every(x=>x==='' || d.decor.includes(x)) &&
    list(d.plans,k=>typeof k==='string' && d.walls.some(id=>(k==='standard-'+id || k==='deluxe-'+id) && d.decor.includes(id)));
}

// 先排主艙，豪華版優先用左側相鄰艙，直向電梯用正上方。家具共用建造碰撞尺寸。
export function suitePositions(types) {
  const gap=5,total=types.reduce((n,k)=>n+GOODS[k].w+gap,-gap);
  let edge=Math.round(105-total/2);
  return types.map(type=>{
    const x=edge+GOODS[type].w/2;
    edge+=GOODS[type].w+gap;
    return {type,x};
  });
}
function arrangeSuite(s,rows,owned) {
  const {home:h,elevator:c}=s;
  const upper=rows.length===2 && baseWidth(c)===1;
  const cells=rows.map((types,i)=>({left:20-(upper?0:i*BAY),rise:upper?i*DECK:0,types}));
  const moving=[],items=[],packed=h.packed.slice();
  for(const o of c.items) {
    const w=GOODS[o.type].w/2,y=o.rise??0;
    const overlaps=cells.some(r=>y>=r.rise && y<r.rise+DECK && o.x+w>r.left && o.x-w<r.left+BAY);
    (overlaps?moving:items).push(o);
  }
  let serial=h.serial;
  const room={...c,items};
  for(const cell of cells) for(const pos of suitePositions(cell.types)) {
    const {type}=pos;
    let src;
    if(owned) {
      const pool=moving.some(o=>o.type===type)?moving:packed;
      const index=pool.findIndex(o=>o.type===type);
      if(index<0) return {reason:'缺少'+GOODS[type].name+'，請先收納同款家具'};
      src=pool.splice(index,1)[0];
    } else {
      if(!Number.isSafeInteger(++serial)) return {reason:'家具編號已滿'};
      src={type,id:'工坊-'+serial};
    }
    const item={type,id:src.id,x:pos.x+cell.left-20,rise:cell.rise,...unitInfo(src)};
    if(!fitsCabin(room,item)) return {reason:'請先移開跨艙家具'};
    items.push(item);
  }
  return {items,packed:packed.concat(moving),serial,stored:moving.length,upper};
}

// 只建立候選資料。首次購買發放實物，重套只重排現有家具，不能重複領取或拆解刷資源。
export function interiorQuote(s,mode,id,side='left') {
  const plan=mode==='standard' || mode==='deluxe',deco=mode==='decor';
  if(!Object.hasOwn(interiorModes,mode) || !(isTheme(id) || !plan && id==='') ||
    !['left','right'].includes(side) || !validInterior(s.elevator.interior)) return null;
  const c=s.elevator,h=s.home,d=structuredClone(c.interior??bareInterior());
  const slot=deco?side:'wall',key=mode+'-'+id;
  const owned=plan?d.plans.includes(key):!id || (deco?d.decor:d.walls).includes(id);
  const current=!plan && d[slot]===id;
  const rows=plan?suiteSpec(id,mode):[];
  let price=plan && !owned?interiorPrices[mode]:0;
  if(!deco && id && !d.walls.includes(id)) {d.walls.push(id);price+=interiorPrices.wall;}
  if((deco || plan) && id && !d.decor.includes(id)) {d.decor.push(id);price+=interiorPrices.decor;}
  d[slot]=id;
  if(plan) {
    d.left=id;d.right=mode==='deluxe'?id:'';
    if(!owned) d.plans.push(key);
  }
  let reason='';
  if(s.dead || s.travel || s.duel || s.hero.guild || !inProfession(s.hero)) reason='暫時無法布置';
  else if(current) reason='使用中';
  else if(plan && !inCabin(s)) reason='請回電梯套用';
  else if(plan && s.hero.carry) reason='請先放下手中物件';
  else if(rows.length===2 && !c.tier) reason='豪華版需要兩間艙房';
  const layout=plan && !reason?arrangeSuite(s,rows,owned):null;
  if(layout?.reason) reason=layout.reason;
  else if(layout && occupiedSlots({...h,packed:layout.packed})>rackCapacity(h)) reason='倉庫空格不足';
  if(!reason && (!validCoins(h) || coinBalance(h)<price)) reason='電梯幣不足';
  return {mode,id,side,price,owned,current,reason,rows,interior:d,layout};
}

export function applyInterior(s,review,write) {
  if(!review) return false;
  const q=interiorQuote(s,review.mode,review.id,review.side);
  if(!q || q.reason || q.price!==review.price || q.owned!==review.owned) return false;
  const home=q.price?payCoins(s.home,q.price):{...s.home};
  if(!home) return false;
  const elevator={...s.elevator,interior:q.interior};
  if(q.layout) {
    const {items,packed,serial}=q.layout;
    elevator.items=items;home.packed=packed;home.serial=serial;
    home.hearth??=0;
  }
  if(!write({...s,home,elevator})) return false;
  s.home=home;s.elevator=elevator;
  return true;
}
