import { martialMana } from './combat-attributes.js';
import { summonLevel, summonTierEnd } from './summon-data.js';
import { availableSP, skillRequirement } from './skill-points.js';

// 追加職業編號，舊職業順序固定。除已指定的殺意、段數、繼承與終結公式，數值暫供試玩。
export const ASSASSIN=8;
export const assassinSchools=['刺客','暗殺者','影刃','夜行者','血影','幽冥刺客','幻影殺手','死神','暗影君王','終極暗殺者'];
export const assassinHint='刺客按 K 隱匿、L 瞬身背刺，長按 J 追擊。擊殺立刻刷新一般攻擊技能，隱身、位移、增益和死亡名單仍要冷卻。靈魂收割與靈魂撕裂的比例扣血不吃倍率。';
export const assassinKit={
  basic:{name:'雙刃連擊',desc:'長按雙匕首連刺，每次兩段，背刺必定暴擊。',range:76,color:'#dfafff',limit:1},
  arts:['veil','ambush','knifeDance','mistStep',null]
};
export const assassinArts={},assassinTree={};
function assassinBranch(tier,rows) {
  for(const [key,name,desc,type,mp=0,requires='',intent=0] of rows) {
    const active=typeof type==='number';
    const kind=active?(key==='deathList'?'特殊':'主動'):type||'被動';
    const d={key,name,desc,tier,kind,mp,requires,intent,cost:tier*5,max:1};
    if(active) {
      const attack=['ambush','knifeDance','throat','lunge','chainKill','pincer','detonate','huntSoul','bloodCut','blinkChain','reap','sixSides','lastBreath','shadowSwarm','calamity'].includes(key);
      assassinArts[key]={...d,attack,seconds:type,color:tier===9?'#ff839f':attack?'#ebafff':'#b4aaff'};
    }
    if(tier) assassinTree[key]=d;
  }
}
assassinBranch(0,[
  ['veil','隱匿','隱身 5 秒、消除仇恨，首次攻擊增傷 100%。',9,5],
  ['ambush','瞬身刺','瞬移到前方或附近敵人背後，刺擊兩次。',3,4],
  ['knifeDance','亂舞','雙刃交錯，對周圍敵人各攻擊 8 段。',5,7],
  ['mistStep','暗影步','向移動方向衝刺，短暫閃避攻擊。',3,4]
]);
assassinBranch(1,[
  ['throat','割喉','近身揮刃，流血 4 秒。',4,5],
  ['lunge','奪命突襲','穿過身前敵人，沿途各斬三刀。',5,7],
  ['chainKill','連環暗殺','依次瞬移追擊附近最多 5 名敵人。',7,10],
  ['weakPoint','致命弱點','每次命中追加 1 層暗影印記，可無限疊加。'],
  ['hush','無聲行走','移動不會在災變街道或極寒獵場發出聲響。'],
  ['ambushPlus','瞬身刺・改','瞬身刺擊殺後立即刷新並返還這招的 MP。','進化']
]);
assassinBranch(2,[
  ['shade','影分身','召出 1 影，持續 20 秒。同步攻擊，每影繼承 30% 攻擊力。',18,8],
  ['switchShade','影交換','與最遠的可達分身交換位置，短暫閃避。',3,4,'shade'],
  ['pincer','雙影絞殺','與分身從兩側夾擊，各斬 6 刀。',5,6,'shade'],
  ['echoMark','暗影共鳴','分身命中也會累積殺意與印記。',null,0,'shade'],
  ['fastKnives','極速雙刃','普攻速度提高 30%。'],
  ['dance16','殘影亂舞','亂舞提升至 16 段。','進化']
]);
assassinBranch(3,[
  ['nightFall','黑夜降臨','黑暗籠罩戰場 10 秒，敵人有 35% 機率失手。',16,12],
  ['detonate','暗影爆破','引爆全場印記，每層造成兩倍攻擊力。',6,8,'weakPoint'],
  ['huntSoul','幽影追殺','追到同一目標身後連斬 12 次。',5,6],
  ['refugeNight','夜幕庇護','隱身時每秒回復 3% HP 與 6 MP。'],
  ['feastKill','殺戮盛宴','擊殺回復 6% 生命。'],
  ['longVeil','永夜隱匿','隱匿可維持三次攻擊，首擊仍只增傷一次。','進化']
]);
assassinBranch(4,[
  ['bloodZone','血色領域','展開 10 秒領域，攻擊吸取實際扣血的 8%。',18,13],
  ['bloodShade','血影分裂','犧牲生命上限的 10%，額外召出 2 影，持續 20 秒。',16,0],
  ['bloodCut','死亡切割','高速切割單一敵人 30 次。',6,8,'',20],
  ['thirst','嗜血','依敵人缺血比例增加最多 50% 傷害。'],
  ['bloodGuard','血之契約','吸血溢出時建立護盾，上限為生命的 50%。',null,0,'bloodZone'],
  ['shade3','三重影身','影分身改為召出 3 影。','進化',0,'shade']
]);
assassinBranch(5,[
  ['sentence','死亡宣告','標記一名敵人，使其受到的刺客傷害提高 40%，持續 12 秒。',15,9],
  ['blinkChain','幽冥穿梭','在附近的敵人之間連續追斬 12 次。',8,10],
  ['reap','靈魂收割','處決周圍生命不超過 25% 的普通敵人。',6,8],
  ['chainReap','死亡連鎖','處決成功時刷新攻擊招式並返還收割的 MP。',null,0,'reap'],
  ['substitute','暗影替死','遭受致命攻擊時消耗一影，抵擋該次傷害。'],
  ['dance100','百刃亂舞','亂舞提升至 100 段。','進化',0,'dance16']
]);
assassinBranch(6,[
  ['legion','幻影軍團','召出 6 影，持續 20 秒。一般影隊只保留一組。',18,14],
  ['sixSides','六方絕殺','六影環繞單一目標，每影連斬 10 次。',8,12,'legion',40],
  ['voidVeil','虛空潛行','遁入虛空 4 秒，敵人無法鎖定或命中。',14,10],
  ['mirrorPower','幻影模仿','分身繼承提升至 60%。'],
  ['chase','無限追擊','暴擊有 25% 機率多刺一刀，追加刀不再觸發追擊。'],
  ['splitHunt','暗影掌控','分身優先分頭攻擊其他敵人，單一目標時集中輸出。','進化',0,'shade']
]);
assassinBranch(7,[
  ['reaperForm','死神降臨','化身死神 12 秒，普攻速度提高 80%。',20,14],
  ['deathClock','死亡倒數','記錄目標 5 秒內的實際損血，期滿額外結算一次。',12,12],
  ['lastBreath','靈魂撕裂','撕裂靈魂，追加目標已損生命的 15%，首領有上限。',7,9],
  ['deathSight','死亡凝視','鎖定範圍內優先選擇生命最低者。'],
  ['killGuard','不死殺意','每次擊殺後免疫攻擊 1 秒。'],
  ['trueStrike','絕對暗殺','破隱首擊穿透 25% 的副本減傷。','進化']
]);
assassinBranch(8,[
  ['nightRealm','暗影國度','黑夜持續 12 秒，所有攻擊都視為背刺。',20,16],
  ['shade12','十二影衛','召出 12 影同步攻擊，持續 24 秒。',22,18],
  ['shadowSwarm','萬影噬殺','令所有分身集中突擊一名敵人，每影 100 刀。',10,15,'shade12',100],
  ['pressure','君王威壓','每 100 層印記使該目標承受的刺客傷害增加 5%，最多 100%。',null,0,'weakPoint'],
  ['reborn','暗影重生','一般影隊逾時或替死後，3 秒後自動補回。融合時停止重生。'],
  ['rangedKnife','無形之刃','雙刃附帶遠距刀氣，普攻距離提高至 245。','進化']
]);
assassinBranch(9,[
  ['endlessKill','無盡殺戮','長按本職 J 自動追到敵後，每次高速連刺四刀。','進化'],
  ['mergeShades','萬影歸一','吸收現有分身 10 秒，疊加每影的攻擊力與攻速。',15,12],
  ['calamity','暗影天災','每名敵人腳下召出一影突刺 12 次，留場同步攻擊 12 秒。',12,18],
  ['unseen','絕對零感','持續隱身 10 秒，攻擊不解除。',18,16],
  ['deathPact','死神契約','12 秒內每段命中額外疊加 2 層印記。',18,15,'weakPoint'],
  ['deathList','死亡名單','消耗全部殺意，血月下每敵十影各斬百刀，倒數後引爆印記。每敵終結＝攻擊力 × 印記 × 消耗殺意。冷卻固定 30 秒。',30,0,'weakPoint'],
  ['killCycle','殺戮永動','每次擊殺額外回復 50 殺意與 10 MP，連殺可持續出招。'],
  ['shadeMaster','暗影主宰','影分身繼承本體 100% 攻擊力。'],
  ['unbound','超越極速','突破每秒 8 次普攻的試玩上限。'],
  ['reaperEye','死神之眼','靈魂收割可對低血首領造成最多 5% 生命上限的處決傷害。',null,0,'reap']
]);
export const assassinTier=p=>p.raidForm?9:summonLevel(p.rank).tier;
export const intentLimit=p=>[100,200,300,500,800,1200,2000,3500,6000,10000][assassinTier(p)];
export const assassinSP=p=>availableSP(p.rank,p.assassin.sp,assassinTree);
export const assassinReason=(p,k)=>skillRequirement(p.rank,assassinTier(p),p.assassin.sp,assassinTree,k);
export const freshAssassin=(sp={})=>({sp,mp:100,intent:0});
export function learnAssassin(p,k) {
  const why=assassinReason(p,k);
  if(why) return why;
  p.assassin.sp[k]=1;
  return '已學習「'+assassinTree[k].name+'」';
}
export function validAssassin(p) {
  const a=p.assassin;
  if(p.career.job!==ASSASSIN) return a===undefined;
  if(!a || !Number.isSafeInteger(p.rank) || p.rank<1 || p.rank>summonTierEnd(9) ||
    !Number.isFinite(a.mp) || a.mp<0 || a.mp>martialMana(p) || !Number.isInteger(a.intent) ||
    a.intent<0 || a.intent>intentLimit(p) || !a.sp || typeof a.sp!=='object' || Array.isArray(a.sp)) return false;
  return Object.entries(a.sp).every(([k,v])=>Object.hasOwn(assassinTree,k) && v===1 &&
    assassinTree[k].tier<=assassinTier(p) && (!assassinTree[k].requires || a.sp[assassinTree[k].requires])) && assassinSP(p)>=0;
}
// 已進化的技能仍用原本的代號與冷卻。配置頁及快捷欄顯示當前效果。
export function assassinUpgrade(p,k) {
  const sp=p.assassin.sp;
  if(k==='ambush' && sp.ambushPlus) return {...assassinTree.ambushPlus,desc:assassinArts.ambush.desc+assassinTree.ambushPlus.desc};
  if(k==='veil' && sp.longVeil) return {...assassinTree.longVeil,desc:assassinArts.veil.desc+assassinTree.longVeil.desc};
  if(k==='knifeDance' && (sp.dance100 || sp.dance16)) return sp.dance100?assassinTree.dance100:assassinTree.dance16;
  if(k==='shade') {
    const count=sp.shade3?3:1,power=sp.shadeMaster?100:sp.mirrorPower?60:30;
    return {name:sp.shade3?assassinTree.shade3.name:assassinArts.shade.name,desc:'召出 '+count+' 影，持續 20 秒。同步攻擊，每影繼承 '+power+'% 攻擊力。'};
  }
}
export function assassinBasic(p) {
  const sp=p.assassin.sp;
  return {...assassinKit.basic,range:sp.rangedKnife?245:76,...(sp.endlessKill?{name:'無盡殺戮',desc:assassinTree.endlessKill.desc,range:340}:{})};
}
