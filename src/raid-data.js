// 各安全層的梨安販售，使用同一筆電梯幣餘額。
export const raidCardPrice=100;
export const raidCardCount=p=>p.raidCards??0;
export const hasRaidSkills=p=>!!(p.legion || p.blood || p.assassin || p.bow || p.swordplay || p.pack);

// 終鐘守衛試玩表。領地、節奏、攻擊力和生命可獨立調整，不改世界難度。
export const clockBounds=[416,1017];
export const clockCenter=710;
// 各階固定試玩血量，所有職業及模式共用。既有亡靈沿用取得當時的快照。
const raidHealth=[4800,7200,10000,13500,17000,22000,28000,35000,42000,3000000];
export const raidLife=tier=>raidHealth[tier];
export const raidDamageHint='首領血量固定，連擊不衰減。護盾、鏡像與破綻仍會影響傷害。';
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
export const raidPhaseTitle=['巡鐘','逆擺','午夜'];
