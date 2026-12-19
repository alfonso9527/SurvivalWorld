// 職業索引沿用存檔順序。階級及物種對應已確認，技能、射程及戰鬥數值皆為試玩值。
export const SUMMONER=5;
export const summonRoster=[
  {name:'黑白雙犬',members:[
    {name:'黑犬',shape:'hound',color:'#a1a6ff',fur:'#32345a',skill:'夜襲',reach:36},
    {name:'白犬',shape:'hound',color:'#fff4de',skill:'霜牙',reach:36,freeze:.6}
  ]},
  {name:'鶴',members:[{name:'鶴',shape:'crane',color:'#fff7e0',skill:'飛羽',reach:112}]},
  {name:'蟒',members:[{name:'蟒',shape:'python',color:'#71de9f',skill:'纏縛',reach:48,freeze:1}]},
  {name:'七彩馬',members:[{name:'七彩馬',shape:'horse',color:'#ffd5ec',skill:'虹踏',reach:52}]},
  {name:'窮奇',members:[{name:'窮奇',shape:'tiger',color:'#ff9960',skill:'撕裂',reach:48}]},
  {name:'玉兔',members:[{name:'玉兔',shape:'rabbit',color:'#a8ffdf',skill:'月華',reach:116}]},
  {name:'夔牛',members:[{name:'夔牛',shape:'bull',color:'#70ccff',skill:'雷鳴',reach:64,freeze:1}]},
  {name:'土螻',members:[{name:'土螻',shape:'ram',color:'#ebbc74',skill:'岩突',reach:58}]},
  {name:'鳳凰',members:[{name:'鳳凰',shape:'phoenix',color:'#ff7751',skill:'焚羽',reach:130}]},
  {name:'應龍',members:[{name:'應龍',shape:'dragon',color:'#ffd977',skill:'天雷',reach:144,freeze:1.2}]}
];
// 正式升階條件待定。由累計等級換算各階 99、199、299…級的試玩進度，不改原經驗或配點。
export function summonLevel(rank) {
  let tier=0,level=rank;
  while(tier<9 && level>tier*100+99) {
    level-=tier*100+99;
    tier++;
  }
  return {tier,level:Math.min(level,999),max:tier*100+99};
}
export const summonKit={
  basic:{name:'靈彈',desc:'向前發射靈彈，攻擊單一敵人。',range:128,limit:1,color:'#82ffda'},
  arts:['summon','focusPack','recallPack','mendPack','rallyPack']
};
export const summonCommands={
  summon:{name:'召喚',desc:'僅召喚當階夥伴，0 階為黑白雙犬。自動跟隨、攻擊與施放技能。',seconds:3,color:'#82ffda'},
  focusPack:{name:'集火',desc:'5 秒內集中攻擊附近生命值最高的敵人。',seconds:7,color:'#ffc277'},
  recallPack:{name:'收回',desc:'全體收回，保留生命與技能冷卻。',seconds:2,color:'#adcaff',carry:true},
  mendPack:{name:'療癒',desc:'為每隻出戰夥伴恢復 10 點生命。',seconds:10,color:'#8eff98'},
  rallyPack:{name:'鼓舞',desc:'6 秒內召喚物普攻及主動技傷害加倍。',seconds:16,color:'#ff9fd3'}
};
