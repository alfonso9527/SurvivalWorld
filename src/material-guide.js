import { roomFor, batchSize } from './warehouse.js';
import { BASE, GOODS } from './data.js';
import { area } from './regions.js';
import { MATERIALS } from './workshop.js';
import { inCabin } from './survival.js';
import { ingredients, stockOf } from './pantry.js';
import { bearing } from './street-distance.js';
import { marketCatalog, shopGroups } from './catalog.js';
import { farmKinds } from './farm-data.js';
import { coinBalance } from './coins.js';

const materialSources={
  gear:'開補給箱，或在背包拆解金屬家具',wood:'搬起木箱，在背包拆解',gem:'搜尋補給箱',
  herb:'在農牧場種薄荷，成熟後收成',food:'拾取罐頭或收成作物',water:'從集雨桶取生水，再用壁爐煮沸',raw:'安置集雨桶，靠近按 X 取生水'
};
function findMaterial(s,id) {
  const here=area(s.floor),p=s.hero;
  const options=here.loot.filter(o=>o.type===id).map(o=>({x:o.x,name:o.y<BASE?'跳上平台拾取':'靠近拾取'}));
  if(id==='gear' || id==='wood' || id==='gem') {
    for(const o of here.sites) if(!o.done && o.type==='cache') options.push({x:o.x,name:'按 E 搜尋補給箱'});
  }
  if(id==='wood') for(const o of here.objects)
    if(o.type==='box' || o.type==='shelf' || GOODS[o.type]?.wood)
      options.push({x:o.x,name:'按 F 搬起'+GOODS[o.type].name+'，在背包拆解'});
  return options.sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
}
// 材料只讀實際批次和本區現存物件。任務包由呼叫端排除，避免引導玩家多買一次。
export function materialGuide(s,cost) {
  const {hero:p,home:h}=s,rows=[];
  for(const [id,need] of Object.entries(cost)) {
    const owned=stockOf(h,id)??0,lack=need-owned;
    if(lack<=0) continue;
    const name=ingredients[id]??MATERIALS[id],carry=p[id]??((p.finds?.[id]??0)+batchSize(p.cargo?.[id]));
    const full=roomFor(h,id)<lack;
    const hints=[],links=new Set();
    if(carry) {
      hints.push('隨身有 '+carry+'，'+(Object.hasOwn(ingredients,id) && !batchSize(p.cargo?.[id])?'回艙自動入庫':(inCabin(s)?'':'回艙後')+'按 B 存入電梯箱'));
      links.add('inventory');
    }
    if(full) {hints.push('倉庫空間不足，可先取出物品或擴倉');links.add('inventory');}
    if(carry<lack) {
      const near=findMaterial(s,id);
      if(near) {
        const wall=area(s.floor).blocks.some(b=>b.hp>0 && (p.x-b.x)*(near.x-b.x)<0);
        hints.push((inCabin(s) && !s.floor.open?'開門後':'')+bearing(p.x,near.x)+'，'+(wall?'先按 J 清障，再':'')+near.name);
        links.add('map');
      } else {
        const farm=Object.values(farmKinds).find(o=>o.fresh?.[id]);
        hints.push(farm?'農牧場培育'+farm.name+'，成熟後選鮮收':materialSources[id]??'探索其他樓層');
        if(farm || id==='herb') links.add('farm');
        if(id==='raw') links.add('craft');
      }
      const shop=marketCatalog[id];
      if(shop) {
        const price=shop.price*(lack-carry);
        hints.push((shop.page==='shop'?'道具 → '+shopGroups[shop.group]+'，':'')+'補齊需 '+price+' 電梯幣'+(price>coinBalance(h)?'，可擊倒怪物賺取':'')+'。買入後回艙按 B 存入倉庫');
        links.add(shop.page);
      }
    }
    rows.push({name,owned,lack,hints,links:[...links]});
  }
  return rows;
}
export function materialHelp(s,cost,action,open=false) {
  const rows=materialGuide(s,cost);
  if(!rows.length) return '';
  const names={inventory:'打開背包',map:'看地圖',materials:'素材商店',shop:'補給商店',craft:'前往工坊',farm:'農牧場'};
  const links=[...new Set(rows.flatMap(o=>o.links))];
  return '<details class="materialHelp"'+(open?' open':'')+'><summary>缺料怎麼找 · '+rows.map(o=>o.name+' × '+o.lack).join('、')+
    '</summary>'+rows.map(o=>'<p><b>'+o.name+' · 箱內 '+o.owned+'</b>　'+o.hints.join('。')+'。</p>').join('')+
    '<div class="quick">'+links.map(k=>action('tab-'+k,names[k])).join('')+'</div></details>';
}
