import { skillTerms } from './skill-points.js';
// 所有耗魔、冷卻、成長係數與階級門檻均為試玩設定。技能進化保留原欄位及冷卻鍵。
// 暫定試玩倍率。原生攻擊力與靈魂爆發的每魂係數各自獨立。
export const spiritAttackScale=10;
export const spiritBaseAttack=tier=>tier===0?1:2+tier;
export const dragonPercent=2.5;
export const spiritAttackHint='試玩期間，召喚物的物攻與魔攻提高至原本的 '+spiritAttackScale+' 倍，契約面板已計入。鳳凰和應龍的比例扣血不吃倍率。天地裁決每層龍印扣 '+dragonPercent+'%，最多五層。';
export const soulCapacity=100;
export const soulBurstPerSoul=10;
export const soulBurstFormula='出戰召喚物主攻擊力總和 ×（靈魂數量 × '+soulBurstPerSoul+'）';
export const contractTree={};
function branch(tier,rows) {
  for(const [key,name,kind,desc,mp=0,seconds=0,requires='',base=''] of rows) {
    contractTree[key]={tier,key,name,kind,desc,mp,seconds,requires,base,
      ...skillTerms(tier,kind)};
  }
}
branch(0,[
  ['bond','靈魂契約','天生','分攤受到的三分之一怪物傷害，由出戰成員共同承受。無法抵擋崩塌。']
]);
branch(1,[
  ['pullBack','靈魂牽引','主動','召回隊形並給每隻夥伴短暫護盾。',12,8],
  ['infuse','魔力灌注','開關','持續消耗魔力，提高夥伴攻擊力和攻速。',3,2],
  ['master','召喚精通','被動','增加夥伴基礎能力及屬性繼承。'],
  ['spring','魔力源泉','被動','增加魔力上限與自然恢復。'],
  ['chainBolt','連鎖靈彈','進化','普攻彈射，命中回魔。',0,0,'','basic'],
  ['bond1','靈魂契約Ⅰ','強化','提高分攤比例並降低分攤傷害。']
]);
branch(2,[
  ['bind','靈魂束縛','主動','束縛附近敵人。',18,10],
  ['inscribe','靈魂刻印','被動','主人與夥伴命中後疊加靈魂印記。'],
  ['explode','印記引爆','主動','引爆附近所有靈魂印記，依層數造成範圍傷害。',25,6,'inscribe'],
  ['weak','弱點感知','被動','夥伴攻擊異常狀態的敵人時提高暴擊及傷害。'],
  ['saveMP','契約節流','被動','降低召喚與維持魔力。'],
  ['deathMark','死亡標記','進化','獵殺指令降低目標防禦，擊倒後引爆。',0,0,'','focusPack']
]);
branch(3,[
  ['imbue','元素賦予','主動','選擇七元素之一，為軍團攻擊附魔。',30,5],
  ['blink','靈界躍遷','主動','往面向方向瞬移，夥伴隨行。無法穿過門牆。',25,5],
  ['ride','契約騎乘','特殊','切換契約頁指定的出戰夥伴，未指定時騎七彩馬。也可按 5 快速上下騎。',0,2],
  ['affinity','元素親和','被動','強化元素傷害並降低受到的衝擊波傷害。'],
  ['symbiosis','萬靈共生','被動','每隻出戰夥伴給予主人不同的加成。'],
  ['prismBolt','元素靈彈','進化','普攻額外觸發賦予的元素。',0,0,'chainBolt','basic'],
  ['infuse1','魔力灌注Ⅰ','強化','灌注時額外增加夥伴移速與元素傷害。',0,0,'infuse']
]);
branch(4,[
  ['rage','群獸狂暴','主動','提高全體夥伴攻速及暴擊傷害。',48,16],
  ['sacrifice','鮮血獻祭','主動','消耗兩成最大生命回魔並強化夥伴，不會致死。',0,15],
  ['leech','生命掠奪','被動','夥伴命中時吸血並回饋主人。'],
  ['feast','殺戮盛宴','被動','擊殺後暫時疊加軍團攻擊。'],
  ['wild','野性本能','被動','夥伴生命越低，攻擊、攻速越高。'],
  ['pursuit','萬獸追獵','進化','標記目標死亡後自動轉移至下一名敵人。',0,0,'deathMark','focusPack'],
  ['rally1','極限解放Ⅰ','強化','解放期間增加暴擊、暴傷與抗控制能力。']
]);
branch(5,[
  ['revive','靈魂復甦','主動','以折扣魔力依序復甦可負擔的陣亡成員。',0,24],
  ['balance','生命平衡','主動','按生命上限重新分配主人與出戰成員的總生命，獲得護盾。',40,12],
  ['purify','淨化聖域','主動','持續淨化負面狀態並治療主人與夥伴。',50,16],
  ['well','生命之泉','被動','提高主人與召喚物的生命上限及治療量。'],
  ['refuge','靈魂庇護','被動','主人生命低落時自動獲得護盾。'],
  ['renewPack','萬靈回春','進化','生命共鳴額外治療主人並持續恢復。',0,0,'','mendPack'],
  ['bond2','靈魂契約Ⅱ','強化','優先由健康成員分攤，保護瀕死成員。',0,0,'bond1']
]);
branch(6,[
  ['resonate','萬靈共振','主動','以每隻出戰夥伴為中心釋放衝擊波。',60,10],
  ['overload','魔力超載','主動','暫時加速回魔和夥伴技能冷卻。',20,20],
  ['barrier','靈魂結界','開關','持續消耗魔力，降低主人與夥伴受傷程度。',5,2],
  ['loop','契約迴路','被動','夥伴施放主動技時主人回魔。'],
  ['control','戰場支配','被動','延長控制與異常效果，提升抗控制能力。'],
  ['echoBolt','共振靈彈','進化','命中使附近夥伴追加攻擊。',0,0,'prismBolt','basic'],
  ['master2','召喚精通Ⅱ','強化','提高繼承比例，額外繼承幸運作為暴擊加成。',0,0,'master']
]);
branch(7,[
  ['reservoir','靈魂儲存','特殊被動','擊殺收集靈魂，最多儲存 100 點。'],
  ['convert','靈魂轉化','主動','消耗 10 靈魂恢復大量魔力。',0,6,'reservoir'],
  ['nourish','靈魂餌食','主動','消耗 10 靈魂強化指定夥伴。',0,10,'reservoir'],
  ['soulBurst','靈魂爆發','主動','耗盡靈魂，對周圍每個敵人造成「'+soulBurstFormula+'」的基礎傷害。施放後參與者全部陣亡，化身消散。升級縮短冷卻。',0,10,'reservoir'],
  ['harvest','靈魂收割','被動','擊殺取得更多靈魂，精英與首領額外加成。',0,0,'reservoir'],
  ['recycle','萬物轉生','被動','夥伴陣亡時回收部分靈魂。',0,0,'reservoir'],
  ['soulOffer','靈魂獻祭','進化','獻祭先消耗 5 靈魂替代生命。',0,0,'sacrifice','sacrifice']
]);
branch(8,[
  ['awaken','血脈覺醒','主動','使選定夥伴短時間覺醒，強化攻擊、技能及專屬效果。',90,18],
  ['immortal','不滅契約','主動','出戰夥伴受到致命傷害時保留 1 點生命。',120,28],
  ['remake','靈魂重塑','主動','消耗 30 靈魂與魔力，復甦所有陣亡夥伴。',300,40,'reservoir'],
  ['lineage','血脈精通','被動','延長覺醒時間並提高覺醒增幅。'],
  ['rebirth','涅槃之力','被動','復甦後短時間增傷與減傷。'],
  ['awakenAll','萬獸覺醒','進化','極限解放同步覺醒所有出戰夥伴。',0,0,'rally1','rallyPack'],
  ['bond3','靈魂契約Ⅲ','強化','消耗魔力抵消部分分攤傷害。',0,0,'bond2']
]);
branch(9,[
  ['sanctum','萬靈神域','主動','展開軍團領域，提升攻擊並持續回血、回魔。',145,26],
  ['avatar','神獸降臨','主動','召喚指定存活夥伴的限時化身，可與本體同場。',125,20],
  ['unite','萬靈歸一','主動','匯聚出戰成員力量，對大範圍敵人造成傷害。',190,25],
  ['possession','萬靈附生','特殊','疊加出戰夥伴的主攻擊力、目前生命與生命上限。夥伴留場作戰，主攻擊力同步為附生後的召喚師攻擊力。期間免維持費，結束時分攤傷害。持續 30 秒，冷卻固定 30 秒。',0,30],
  ['lord','萬靈之主','被動','每一階已解鎖契約提高主人普攻與夥伴能力。'],
  ['eternal','永恆契約','被動','減少維持與復甦耗魔，提高屬性繼承。'],
  ['divine','神性共鳴','被動','有夥伴覺醒時主人和全軍獲得增幅。'],
  ['thunderBolt','神罰靈彈','進化','多重彈射，引發天罰追擊。',0,0,'echoBolt','basic'],
  ['liberate','萬靈解放','進化','免費召喚存活成員，全軍覺醒、免維持費並加速技能冷卻。',0,0,'awakenAll','rallyPack']
]);
export const isCastable=d=>['主動','開關','特殊'].includes(d?.kind);
export const contractArts=Object.fromEntries(Object.entries(contractTree).filter(([,d])=>isCastable(d))
  .map(([k,d])=>[k,{...d,color:['#82ffda','#91c6ff','#ffca81'][d.tier%3]}]));
export const spiritList=[
  ['黑犬','幽冥魔犬','力量','力敏','夜襲','',5,0.5],
  ['白犬','極寒天犬','敏捷','敏力','霜牙','',5,0.5],
  ['鶴','九天劍鶴','魔攻','敏智','飛羽、風捲殘雲、萬羽歸宗','御風、凝羽、劍意',15,2],
  ['蟒','萬毒蛇皇','抗毒','體力','死亡纏繞、萬毒瘴氣、毒血爆裂','蝕骨劇毒、絞殺本能、蛻皮',20,3],
  ['七彩馬','七曜天馬','移速','敏精','虹踏、七彩奔流、天虹降世','七曜輪轉、神駒、虹光庇護',30,5],
  ['窮奇','太古窮奇','吸血','力敏','撕裂、血影追獵、凶獸降臨','嗜血本能、凶性、弱肉強食',50,8],
  ['玉兔','太陰仙兔','回魔回血','精智','月華、玉兔搗藥、太陰月蝕','月相輪轉、長生仙體、以命換命',80,12],
  ['夔牛','雷澤神牛','減傷','體智','雷鳴、震天戰鼓、九霄雷域','雷霆之軀、天雷引、風雨之神',120,18],
  ['土螻','荒古土螻','生命上限','體力','血肉吞噬、萬物歸腹、暴食解放','無底之胃、萬物消化、飢餓本能',180,25],
  ['鳳凰','不滅神凰','技能傷害','智精','焚天火海、百鳥朝鳳、鳳凰滅世','不滅真炎、焚盡萬物、涅槃重生',250,35],
  ['應龍','太初應龍','全能力','全','呼風喚雨、天地法相、天地裁決','龍皇威壓、神龍領域、天命龍印',350,50]
].map(([name,awake,bonus,inherit,skills,passives,mp,drain],id)=>({id,name,awake,bonus,inherit,skills:skills.split('、'),passives,mp,drain,tier:Math.max(0,id-1)}));
export const awakeningEffects=['夜襲追加撕咬','霜牙凍結周圍敵人','普攻凝聚雙倍劍羽','每次攻擊多疊一層毒','每次攻擊附帶下一種元素','額外吸血並治療主人','月華額外治療全體','命中時多疊一層雷印','提高血肉吞噬門檻','真炎加速疊層','命中多疊一層龍印'];
export const elements=['火','土','雷','風','水','暗','光'];
export const phoenixForms=['赤焰','金焰','蒼焰','紫焰','白焰','混沌'];
export const learned=(p,k)=>p.pack?.sp?.[k]||0;
const progressions=new Map();
for(const d of Object.values(contractTree)) if(d.base) {
  if(!progressions.has(d.base)) progressions.set(d.base,[]);
  progressions.get(d.base).push(d);
}
export function evolution(p,base) {
  return progressions.get(base)?.findLast(d=>learned(p,d.key));
}
export function evolved(p,base,fallback) {
  return evolution(p,base)?.name??fallback;
}
export const ridingHint='召喚師從契約卡選已出戰的夥伴騎乘，5 快速上下騎。鳳凰、應龍和浮空御座按住跳躍上升，按下方向鍵下降。死靈君王七階按 H 選御座，九階可融合，5 上下座。上座後君王空手，御座代行普攻與施法，按 4 切換御座武裝。真身破碎會永久失去投入的普通與精英，首領須復活再融合。';
