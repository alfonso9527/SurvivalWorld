import { outfitCoinPrice } from './shop-data.js';
import { payCoins } from './coins.js';
import { inProfession } from './progression.js';

// 試玩用券獨立於物資。衣櫃存固定代號，清單順序不影響既有收藏。
export const outfits=[
  {id:'fox',name:'緋狐燈祭',pieces:{hat:'花簪狐耳',suit:'祭典短袍',back:'雙狐尾',hair:'赤茶側辮',face:'朱砂狐紋',gloves:'祭典手甲',shoes:'紅繩木屐',weapon:'焰尾扇'},accent:'#ff9884'},
  {id:'moon',name:'星砂夜語',pieces:{hat:'星芒尖帽',suit:'占星袍',back:'星砂斗篷',hair:'星紫長髮',face:'星月單鏡',gloves:'夜語袖套',shoes:'星砂長靴',weapon:'弦月杖'},accent:'#c9a5ff'},
  {id:'pilot',name:'蒸汽飛行',pieces:{hat:'飛行護目鏡',suit:'皮夾克',back:'雙噴射器',hair:'焦糖短髮',face:'銅框眼鏡',gloves:'鉚釘手套',shoes:'噴射短靴',weapon:'渦輪錘'},accent:'#ffb975'},
  {id:'sprout',name:'雨林信使',pieces:{hat:'嫩芽花冠',suit:'林地短衫',back:'花草背簍',hair:'薄荷雙辮',face:'小葉髮夾',gloves:'嫩芽手套',shoes:'葉尖便鞋',weapon:'花苞杖'},accent:'#9fe98a'},
  {id:'rabbit',name:'初雪絨兔',pieces:{hat:'絨兔耳',suit:'雪粉冬衣',back:'蝴蝶結小包',hair:'桃粉雙髻',face:'愛心貼紙',gloves:'絨兔手套',shoes:'粉雪棉靴',weapon:'胡蘿蔔棒'},accent:'#ffbddd'},
  {id:'tide',name:'潮汐船長',pieces:{hat:'金錨軍帽',suit:'深海制服',back:'金邊披風',hair:'霧藍馬尾',face:'航海眼罩',gloves:'白浪手套',shoes:'海軍長靴',weapon:'金錨刃'},accent:'#79deff'},
];
export const setParts=['hat','suit','back'];
export const fashionParts={hat:'頭飾',suit:'服裝',back:'背飾',hair:'髮型',face:'臉飾',gloves:'手套',shoes:'鞋子',weapon:'武器'};
export const fashionPrice=1;
export const makeLook=(id='')=>Object.fromEntries(parts.map(k=>[k,id]));
export const newWardrobe=()=>({owned:[],tickets:6});
const parts=Object.keys(fashionParts);
const listed=id=>outfits.some(item=>item.id===id);
export const sameLook=(a,b)=>parts.every(k=>(a[k]??'')===(b[k]??''));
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
export function purchaseFashion(s,id,payment='ticket') {
  if(!canDress(s) || !listed(id)) return null;
  const {owned,tickets}=s.home.wardrobe;
  if(owned.includes(id) || !['coins','ticket'].includes(payment)) return null;
  const useTicket=payment==='ticket';
  if(useTicket && tickets<fashionPrice) return null;
  const home=useTicket?{...s.home}:payCoins(s.home,outfitCoinPrice);
  if(!home) return null;
  home.wardrobe={owned:[...owned,id],tickets:useTicket?tickets-fashionPrice:tickets};
  return {...s,home};
}
export function changeLook(s,look) {
  // 既有三件搭配仍可直接套用，新增欄位預設空白。
  if(look && Object.keys(look).length===setParts.length && setParts.every(k=>Object.hasOwn(look,k))) look={...makeLook(),...look};
  if(!canDress(s) || !validFashion({look},s.home) || sameLook(look,s.hero.look)) return null;
  // 換髮型、臉飾、手套、鞋子與武器造型不拆三件套。
  const career={...s.hero.career};
  if(setParts.some(k=>look[k]!==s.hero.look[k])) delete career.styleSlots;
  return {...s,hero:{...s.hero,look:{...look},career}};
}
export function saveFashion(s,next,write) {
  if(!next || !write(next)) return false;
  Object.assign(s,next);
  return true;
}
