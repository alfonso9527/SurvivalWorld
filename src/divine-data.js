import { chainHint } from './divine-traits.js';
import { sageHint } from './wukong-data.js';
// 神明編號與技能代號寫入存檔。新增面具只追加資料，不用位階調高傷害。
// 招式秒數、倍率、香火成本、試煉條件及境界耗時為暫定試玩值。
export const MEDIUM=11;
export const godForms=['凡人','演神','化神','成神'];
export const godDrain=[0,1,2,6];
export const godPrice=100;
export const godDuration=180;
// 演神即扮演。五位神明共用同一個請神計時器，與個別招式冷卻分開。
export const godRest=[0,30,60,180];
export const incenseRate=10;
export const prayerName='燒香拜佛';
export const prayerHint='凡人按 0「'+prayerName+'」，一次付清剩餘冷卻，香火不足不扣。';
export const restHint='五神共用冷卻，演神（扮演）'+godRest[1]+' 秒、化神 '+godRest[2]+' 秒、成神 '+godRest[3]/60+' 分鐘。從請神開始計時，同一次以用過的最高境界為準。按 V 開萬神錄，每 '+incenseRate+' 香火可抵 1 秒。'+prayerHint;
export const divineArts={};
function godMask(id,name,title,color,weapon,range,basic,blessing,passive,law,forms,moves) {
  const arts=moves.map(([key,label,seconds,desc],slot)=>{
    divineArts[key]={name:label,seconds,desc,slot,god:id,color};
    return key;
  });
  return {id,name,title,color,basic:{name:weapon,desc:basic,range,color},blessing,passive,law,forms,arts};
}
export const masks=[
  godMask('wukong','孫悟空','齊天大聖','#ffcd54','如意金箍棒',126,'橫掃、挑棍、旋擊、撼地，連擊延長棍身。',
    '火眼金睛 · 察看寶物、密道、災害規則及訪客，攻擊蓄勢中的弱點必暴擊。','身外身、三頭六臂、不滅金身、萬棍齊發、鬥戰勝佛。','跳出三界 · 自由飛行，穿透鏡像，不受定身與地形束縛。',
    ['美猴王，第三擊追加一棍','齊天大聖，四臂雙棍','鬥戰勝佛，三頭六臂、七十二分身'],[
    ['gdCloud','筋斗雲',2,'穿過敵群，騰雲途中連擊，可在空中施放。'],
    ['gdArmy','拔毛成兵',6,'演神召三隻、化神召十二隻。滿編改為群猴亂舞。'],
    ['gdStop','定身法',8,'定住敵人三秒，成神可封住亞當、必暴擊，解除時引爆棍印。'],
    ['gdChange','定海一棒',10,'拋棍鎖敵，神針落地後鎮壓破防。成神每隻分身增加一份中心傷害。'],
    ['gdGiant','法天象地・大鬧天宮',12,'群猴合擊、萬棍歸一，最後對全場造成攻擊力 × 100 × 分身數 × 3 的傷害。']]),
  godMask('yang','楊戩','顯聖真君','#7beaff','三尖兩刃刀',118,'三段刺擊，命中逐層破甲。',
    '天眼通 · 顯示世界規則與目標生命。','哮天神犬 · 神犬追擊天眼鎖定的敵人。','勘破萬法 · 穿透護盾、鏡像與減傷。',
    ['天眼破防，神犬隨行','銀甲神將，神犬巨大化','天眼常開，命中必觸發天罰'],[
    ['gdEye','天眼開',5,'標記全場弱點，神犬優先追擊。'],
    ['gdFlash','縱地金光',2,'閃至目標身後，連刺弱點。'],
    ['gdHound','哮天噬魂',6,'神犬撲咬並封鎖敵人招式。'],
    ['gdBody','八九玄功',10,'提高攻速，每擊追加神兵。'],
    ['gdRay','天罰神光',12,'天眼聚光穿透全場，標記的敵人承受額外光束。']]),
  godMask('nezha','哪吒','中壇元帥','#ff7661','火尖槍',112,'連續突刺，命中時提高攻速。',
    '蓮花化身 · 每個新世界可抵擋一次致命傷，無法抵擋崩塌。','風火輪 · 按住跳躍升空，向下降落，留下火焰。','三頭六臂 · 可同時施放多招，互不打斷。',
    ['踏火飛行，並行施法','哪吒虛影，神兵自主出擊','六臂常駐，六件神兵連攻'],[
    ['gdRing','乾坤圈',2,'連續彈射六次，只有一名敵人時來回命中。'],
    ['gdSilk','混天綾',5,'將敵人拉向身前並束縛。'],
    ['gdWheel','風火穿雲',3,'踏輪突進，沿途連環引爆。'],
    ['gdArms','三頭六臂',10,'展開六臂，神兵同時出擊。'],
    ['gdLotus','九天神火',12,'九道龍火環繞敵人，最後引爆火蓮。']]),
  godMask('guan','關羽','關聖帝君','#60efb1','青龍偃月刀',148,'按住蓄力，放開或滿蓄後揮出刀氣。',
    '武聖 · 敵人生命高於自己時，傷害提高。','青龍刀勢 · 移動、命中與蓄力累積刀勢。','一刀定生死 · 滿勢可斬殺剩餘生命 20% 以下的敵人，包含首領。',
    ['赤兔奔襲，蓄勢斬敵','武聖虛影，每刀追加青龍','刀勢常滿，每一刀都可斬殺'],[
    ['gdHorse','赤兔奔雷',3,'騎赤兔衝鋒，迅速累積刀勢。'],
    ['gdReturn','拖刀計',4,'拖刀蓄力後回身重斬。'],
    ['gdFear','武聖威壓',7,'震懾全場，敵人停止行動並降低防禦。'],
    ['gdDragon','青龍附刃',9,'青龍纏刀，攻擊時追加龍擊。'],
    ['gdDuel','單刀赴會',12,'穿越目標，收刀時消耗出手的刀勢結算斬擊。']]),
  godMask('xing','刑天','上古戰神','#ff9450','干戚',109,'斧盾交擊，命中累積戰意。',
    '不屈戰意 · 生命越低，傷害、攻速及吸血越高。','戰意滔天 · 每次命中提升傷害、攻速和範圍。','戰無止境 · 同次請神的戰意不衰減，沒有層數上限。',
    ['干戚交擊，疊加戰意','無首戰神，斧盾一同追擊','每秒自動加戰意，戰意效益翻倍'],[
    ['gdRift','開山裂地',3,'向前劈出裂縫，連環震擊。'],
    ['gdRam','戰神衝撞',3,'持盾衝鋒，破壞路障，將敵人聚到身前。'],
    ['gdCry','不屈戰吼',6,'牽引全場，每個目標都會提供戰意。'],
    ['gdSpin','狂戰八荒',8,'揮舞巨斧，反覆吸附附近敵人。'],
    ['gdEnd','天地俱滅',12,'巨斧從天而降，依戰意擴大範圍及威力，保留全部戰意。']])
];
export const godById=Object.fromEntries(masks.map(g=>[g.id,g]));
export const godOf=p=>godById[p.divine.god];
export const godWeapon=p=>p.divine.form?godOf(p):godById[p.divine.weapon];
export const wearingGod=(p,id)=>!!p.divine?.form && (!id || p.divine.god===id);
export const hasMask=(p,id)=>!!p.divine?.owned.includes(id);
export const mortalKeys=g=>[...g.arts.slice(0,4),null];
export const godKit={basic:masks[0].basic,arts:mortalKeys(masks[0])};
export const godFloorPercent=.2;
export const godHint='請神使固定 0 階 1 級。凡人可借用已收錄的神兵及前四招，請神時換成整套神技。演神、化神、成神每秒消耗 1、2、6 秒，切換不刷新技能。降神後每段命中至少造成場上最高生命上限的 '+godFloorPercent+'% 傷害，保底不吃倍率。'+restHint+'七職試打可自由換神及切換境界。O 為降神大招，直排題字顯示招式名。關羽按住 J 蓄力，放開揮刀。'+sageHint+chainHint;
