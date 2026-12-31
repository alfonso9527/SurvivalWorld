import { summonLevel } from './summon-data.js';
import { availableSP, skillRequirement } from './skill-points.js';

// 零階容量、魔力成長、費用、倍率與冷卻均為暫定試玩值。
export const REAPER=10;
export const reaperSchools=['喚靈者','亡靈使者','死亡騎士','冥界戰將','暗影領主','亡靈統帥','冥界大公','死靈君王','死亡主宰','永恆死靈君王'];
export const reaperTransferHint='已選其他職業的角色，累計擊敗 3 名首領或從精英、首領取得冥王信物後，可按 V 在「冥界的低語」轉為死靈君王。正式副本計入，體驗卡與試打不計。';
export const reaperPathHint='首趟交貨換樓後，召喚師、刀客、弓箭手、刺客、噬血者、死靈君王和請神使都能直接選。'+reaperTransferHint;
export const reaperHint='死靈君王用 H 開啟亡靈殿堂。自己或軍團擊殺後，按 1 呼喊「臣服吧，亡靈」，每個殘魂限三次。按 2 出征，亡靈會自行追擊、施放生前招式，沒有敵人就拆附近的路障。3 撤回、4 換武器。召喚、維持與復活消耗 MP。亡靈不成長，解約後永久離開。本人升到九階後，君王虛影、冥火與足下法陣自動顯現。';
export const reaperTier=p=>summonLevel(p.rank).tier;
export const royalHeart=p=>!!p.legion && reaperTier(p)>=7;
export const soulCapacityAt=t=>t?100*t+10000*Math.max(0,t-6):50;
export const legionLimit=p=>soulCapacityAt(reaperTier(p));
function soulInvestment(p,k) {
  const n=p.attributes?.spent?.[k]||0;
  return n/(500+n);
}
export const reaperMana=p=>p.raidForm?.mana??Math.floor((100+(p.rank-1)*10+1000*reaperTier(p)+5*legionLimit(p))*
  (p.legion.sp.nrMana?1.1:1)*(1+.2*soulInvestment(p,'int')));
// 初次就職和由其他職業轉入都從空軍團開始，舊版轉職資格不再佔用存檔。
export function initLegion(p) {
  delete p.graveSeal;
  p.legion={mp:0,sp:{},weapon:0,seq:0,rows:[],souls:[],seen:[],resist:0,guard:0};
  p.legion.mp=reaperMana(p);
}
export const reaperGain=p=>(2+reaperTier(p)*12+Math.min(60,(p.rank-1)*.012)+10*(p.legion.sp.nrMana||0))*(royalHeart(p)?2:1)*(1+.5*soulInvestment(p,'spr'));
export const reaperWeapons=[
 ['冥王雙刃',86,1.1,.21,'交錯雙斬'],['死神巨鐮',125,2.8,.41,'環形收割'],
 ['亡靈大劍',110,4.5,.58,'重擊震退'],['冥界長槍',205,3.3,.44,'直線貫穿'],
 ['靈魂鎖鏈',243,2.2,.38,'拘束敵人'],['冥王長弓',520,2.4,.32,'追蹤射擊'],
 ['死亡權杖',365,3.3,.5,'範圍魔力']
];
export function reaperBasic(p) {
  const [name,range,scale,tempo,desc]=reaperWeapons[p?.legion?.weapon||0];
  if(p?.legion?.court?.seat && !p.carry)return {name:'御座'+name.slice(2),range,scale,tempo,desc:'御座代行 · '+desc,color:'#6bd9ff'};
  return {name,range,scale,tempo,desc,color:'#6bd9ff'};
}
export const reaperKit={basic:reaperBasic(),arts:['nrCut','nrBlink','nrMark','nrDrain','nrDive']};
export const reaperKeys=['nrForge','nrWorld','nrEternal','nrJudge','nrEnd'];
export const reaperTree={},reaperArts={};
// 主動依序為消耗、冷卻、武器、攻擊範圍、倍率與段數。獨立的亡靈指令不占技能鍵。
function deathSchool(tier,rows) {
  for(const [id,name,desc,mp,seconds,weapon,range=0,scale=0,hits=1] of rows) {
    const key='nr'+id,active=typeof mp==='number',innate=!tier || id==='Heart';
    const d={key,tier,name,desc,kind:active?'主動':mp||'被動',innate,cost:innate?0:tier*5,max:1};
    reaperTree[key]=d;
    if(active) {
      Object.assign(d,{mp,seconds,weapon,range,scale,hits,color:'#69dfff'});
      reaperArts[key]=d;
    }
  }
}
deathSchool(0,[
 ['Cut','暗影連斬','雙刃交錯連擊四次。',6,2,0,118,1.35,4],
 ['Blink','瞬影','閃至最近敵人身後，短暫避傷。',8,3,0,285,2],
 ['Mark','死亡印記','標記獵物，8 秒內君王和軍團對其增傷 40%。',8,5,0,450,1],
 ['Drain','靈魂汲取','命中汲取魔力。',0,5,0,258,2],
 ['Dive','暗影突襲','潛影接近敵人，從腳下連斬。',15,6,0,375,2.3,3],
 ['Bind','亡者支配','可呼喊自己及亡靈擊殺的殘魂，包含首領。'],
 ['Weapon','亡靈武裝','逐階開放七武器，自由切換，施法後恢復。'],
 ['Hall','死亡掌控','解鎖亡靈殿堂、編隊、復活與解除契約。']
]);
deathSchool(1,[
 ['Harvest','死神收割','巨鐮斬殺，半血以下傷害加倍。',17,4,1,155,6],
 ['Rend','靈魂破碎','引爆獵物靈魂。',21,6,1,240,3.6,3],
 ['Rage','亡者狂熱','12 秒內軍團攻速與行軍速度提高。',35,18,1],
 ['Life','生命掠奪','擊殺回復 3% 生命。'],['Echo','靈魂回響','軍團擊殺回復 2% MP。'],
 ['Hunt','死亡追獵','瞬影擊殺刷新瞬影。','進化']
]);
deathSchool(2,[
 ['Smash','冥王重斬','魔劍劈開地面，擊退敵人。',30,5,2,195,13],
 ['Quake','死亡震盪','震飛普通敵人。',40,7,2,260,9,2],
 ['Guard','亡靈守護','10 秒內軍團代受一半傷害。',65,15,2],
 ['Body','不死之軀','生命上限與防禦提高。'],['Bond','死亡共鳴','出戰軍團提高君王攻擊，至多 50%。'],
 ['Reap','靈魂收割','巨鐮命中時回復 MP。','進化']
]);
deathSchool(3,[
 ['Spear','貫穿冥界','投擲穿透長槍。',50,5,3,580,18],
 ['Forest','死亡槍林','腳下連續刺出血藍槍陣。',80,8,3,405,5,6],
 ['Rush','軍團衝鋒','全軍向前突擊。',90,9,3,455,4],
 ['Lead','戰爭領袖','全軍攻擊增加 30%。'],['Will','亡者意志','降低軍團受控時間。'],
 ['Swap','暗影交換','瞬影超出範圍時可與前鋒換位。','進化']
]);
deathSchool(4,[
 ['Chain','靈魂拘束','禁錮普通敵人並汲血。',70,6,4,350,4,5],
 ['Pull','冥界牽引','鎖鏈拉近周圍普通敵人。',80,8,4,410,21],
 ['Clone','暗影分身','召出三道暗影同步攻擊 12 秒。',160,20,4],
 ['Mist','暗影之軀','受到攻擊時有機率遁入暗影。'],['Curse','死亡詛咒','連續命中逐層破防，最多五層。'],
 ['Chase','無形追殺','暗影突襲增加連擊與範圍。','進化']
]);
deathSchool(5,[
 ['Arrow','靈魂追獵','追蹤最近目標，連射八箭。',110,5,5,630,5,8],
 ['Rain','冥界箭雨','範圍箭雨十二波。',185,9,5,610,5,12],
 ['Focus','全軍殲滅','指定獵物，全軍立即集火。',230,10,5,780,12],
 ['Pact','軍團契約','召喚與復活消耗降低 20%。'],['Feedback','死亡反哺','亡靈陣亡回復君王生命。'],
 ['March','永夜行軍','衝鋒期間短暫免傷並強化衝撞。','進化']
]);
deathSchool(6,[
 ['Domain','死亡領域','12 秒內持續侵蝕敵人，強化軍團。',320,18,6,440,8,12],
 ['Storm','靈魂風暴','喚來十波撕裂靈魂的風暴。',280,8,6,530,8,10],
 ['Revive','萬靈復甦','按亡靈復活費用依序復甦，七階可同時復甦全軍。',0,10,6],
 ['Mana','冥界魔力','每秒額外回魔 10，提升魔力上限。'],['Defy','死亡抗拒','致命時支付 10% 最大 MP 保命，冷卻 60 秒。'],
 ['Link','武裝共鳴','換武器後下一次攻擊技增傷 50%。','進化']
]);
deathSchool(7,[
 ['Kneel','跪下','威壓迫使普通與精英怪跪伏。',380,8,6,650,50],
 ['Rule','王之領域','15 秒內強化軍團並削弱來襲。',650,22,6],
 ['Night','暗影世界','全軍潛影，從目標背後突襲。',500,12,0,Infinity,18,5],
 ['Heart','君王之心','自動覺醒。全軍與君王基本屬性及技能傷害各 ×3，回魔 ×2。全圖呼喊，低階必定臣服。','天生'],
 ['Fear','無上威嚴','低階怪物靠近時有機率陷入恐懼。']
]);
deathSchool(8,[
 ['Doom','死亡宣告','倒數三秒後引爆印記。',720,8,0,700,180],
 ['Gate','冥界之門','開啟冥界大門轟炸全場。',1000,14,6,Infinity,13,16],
 ['Armor','君王親征','披上冥王鎧甲，自身攻擊提高 80%，持續 15 秒。',1150,22,2],
 ['Shift','死亡置換','8 秒內由選定的出戰亡靈代受傷害。',950,22,4],
 ['Master','靈魂支配','君王與軍團對首領增傷 50%。'],['Cycle','死亡循環','敵我死亡均回復魔力。'],
 ['Infinity','無限武裝','七種武器輪流自主施放專屬武技。','進化']
]);
deathSchool(9,[
 ['Forge','萬兵歸宗','七把武器輪攻，最後巨劍斬擊全場。',1200,12,2,Infinity,32,8],
 ['World','亡者國度','召喚冥界，強化出戰軍團並減半維持消耗 18 秒。',1800,26,6],
 ['Eternal','永恆軍團','15 秒內立即支付復活費用讓亡靈重返戰場。',1800,26,6],
 ['Judge','君王審判','拘束全場，捏碎鎖鏈引爆靈魂。',2000,15,4,Infinity,80,4],
 ['Calamity','死亡天災','每一名出戰亡靈使出最強的攻擊技。',2800,20,6],
 ['End','萬界歸墟','耗盡剩餘 MP，出戰軍團分波總攻，最後以總傷害十倍結算。',0,30,0,Infinity,0]
]);
export const reaperSP=p=>availableSP(p.rank,p.legion.sp,reaperTree);
export function reaperReason(p,k) {
  if(reaperTree[k]?.innate) return '天生';
  return skillRequirement(p.rank,reaperTier(p),p.legion.sp,reaperTree,k);
}
export function learnReaper(p,k) {
  if(!p.legion || !Object.hasOwn(reaperTree,k)) return '';
  const reason=reaperReason(p,k);
  if(reason) return reason;
  p.legion.sp[k]=1;
  return '學會'+reaperTree[k].name;
}
