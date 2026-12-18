import { inProfession } from './progression.js';

// 試玩用券獨立於物資。衣櫃存固定代號，清單順序不影響既有收藏。
export const outfits=[
  {id:'fox',name:'緋狐燈祭',pieces:{hat:'花簪狐耳',suit:'祭典短袍',back:'雙狐尾'},accent:'#ff9884'},
  {id:'moon',name:'星砂夜語',pieces:{hat:'星芒尖帽',suit:'占星袍',back:'星砂斗篷'},accent:'#c9a5ff'},
  {id:'pilot',name:'蒸汽飛行',pieces:{hat:'飛行護目鏡',suit:'皮夾克',back:'雙噴射器'},accent:'#ffb975'},
  {id:'sprout',name:'雨林信使',pieces:{hat:'嫩芽花冠',suit:'林地短衫',back:'花草背簍'},accent:'#9fe98a'},
  {id:'rabbit',name:'初雪絨兔',pieces:{hat:'絨兔耳',suit:'雪粉冬衣',back:'蝴蝶結小包'},accent:'#ffbddd'},
  {id:'tide',name:'潮汐船長',pieces:{hat:'金錨軍帽',suit:'深海制服',back:'金邊披風'},accent:'#79deff'},
];
export const fashionParts={hat:'頭飾',suit:'服裝',back:'背飾'};
export const fashionPrice=1;
export const makeLook=(id='')=>({hat:id,suit:id,back:id});
export const newWardrobe=()=>({owned:[],tickets:6});
const parts=Object.keys(fashionParts);
const listed=id=>outfits.some(item=>item.id===id);
export const sameLook=(a,b)=>parts.every(k=>a[k]===b[k]);
export function lookName(look) {
  if(sameLook(look,makeLook())) return '原始造型';
  return outfits.find(o=>sameLook(look,makeLook(o.id)))?.name || '自由混搭';
}
export function tryPiece(look,part,id) {
  if(id!=='' && !listed(id)) return null;
  if(part==='all') return makeLook(id);
  return parts.includes(part)?{...look,[part]:id}:null;
}
export function validFashion(p,h) {
  const w=h?.wardrobe,a=p?.look;
  return Number.isSafeInteger(w?.tickets) && w.tickets>=0 && Array.isArray(w.owned)
    && w.owned.every(listed) && new Set(w.owned).size===w.owned.length
    && !!a && Object.keys(a).length===parts.length
    && parts.every(k=>Object.hasOwn(a,k) && (a[k]==='' || w.owned.includes(a[k])));
}
function canDress(s) {
  return !s.dead && !s.travel && inProfession(s.hero) && validFashion(s.hero,s.home);
}
// 預覽只使用獨立的穿搭。交易先建立候選存檔，寫入成功後才更新遊戲。
export function purchaseFashion(s,id) {
  if(!canDress(s) || !listed(id)) return null;
  const {owned,tickets}=s.home.wardrobe;
  if(owned.includes(id) || tickets<fashionPrice) return null;
  const wardrobe={owned:[...owned,id],tickets:tickets-fashionPrice};
  return {...s,home:{...s.home,wardrobe}};
}
export function changeLook(s,look) {
  if(!canDress(s) || !validFashion({look},s.home) || sameLook(look,s.hero.look)) return null;
  // 任一部位改變即拆掉原套裝，保留原本的技能與所有冷卻。
  const career={...s.hero.career};
  delete career.styleSlots;
  return {...s,hero:{...s.hero,look:{...look},career}};
}
export function saveFashion(s,next,write) {
  if(!next || !write(next)) return false;
  Object.assign(s,next);
  return true;
}
