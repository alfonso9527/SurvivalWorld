// 各安全層的梨安販售，使用同一筆電梯幣餘額。
export const raidCardPrice=100;
export const raidCardCount=p=>p.raidCards??0;
export const hasRaidSkills=p=>!!(p.legion || p.blood || p.assassin || p.bow || p.swordplay || p.pack);

// 終鐘守衛試玩表。領地、節奏、攻擊力和鐘甲曲線可獨立調整，不改世界難度。
export const clockBounds=[416,1017];
export const clockCenter=710;
export const raidLife=tier=>21600*(tier+1)**2;
export const raidMoves={
  wave:{name:'震鐘',hint:'準備跳躍',wind:1.85,hit:6},
  hammer:{name:'墜錘',hint:'離開紅框',wind:1.9,hit:7},
  sweep:{name:'擺刃',hint:'換邊躲開擊退',wind:2.5,hit:7},
  refuge:{name:'十二點',hint:'站進綠色光柱',wind:2.9,hit:8},
  echo:{name:'回音',hint:'再離開一次紅框',wind:1.35,hit:6}
};
export const raidPatterns=[
  ['wave','hammer','wave','sweep'],
  ['refuge','wave','hammer','sweep','hammer'],
  ['hammer','echo','wave','refuge','sweep','wave']
];
export const clockPhase=m=>m.hp>m.max*.7?1:m.hp>m.max*.35?2:3;
export const raidExperienceFactor=tier=>10*(tier+1)**2;
// 同階同血量。刀客與召喚師的技能隨階級增長，副本基準依階級查表，不讀取個人裝備或已投入的點數。
export const clockImpact=tier=>46.45*(tier+1)**2;
const swordReference=[22,16,23,20,26,17,31,28,21,32];
// 噬血者會把整池加進攻擊力。只在星門按關卡套用暫定換算基準，體驗與正式挑戰相同。
const bloodReference=[100,250,500,1000,1500,2500,4000,5000,7500,10000];
export const clockReference=(tier,pack,sword=false,blood=false)=>blood?bloodReference[tier]:sword?swordReference[tier]:pack?[30,100,265,530,940,1400,2260,2860,3930,10300][tier]:12;
export const raidPhaseTitle=['巡鐘','逆擺','午夜'];

// 九階一次展開多個基礎技能，副本內以同一倍率換算，不套用於手動招式。試玩值。
export const bladeBookReference=15;
