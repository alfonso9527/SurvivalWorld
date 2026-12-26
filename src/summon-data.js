// 職業索引沿用存檔順序。階級及物種對應已確認，技能、射程及戰鬥數值皆為試玩值。
export const SUMMONER=5;
export const summonRoster=[
  {name:'黑白雙犬',members:[
    {name:'黑犬',shape:'hound',color:'#a1a6ff',fur:'#32345a',skill:'夜襲',reach:36},
    {name:'白犬',shape:'hound',color:'#fff4de',skill:'霜牙',reach:36,freeze:.6}
  ]},
  {name:'鶴',members:[{name:'鶴',shape:'crane',color:'#fff7e0',skill:'飛羽',reach:112}]},
  {name:'蟒',members:[{name:'蟒',shape:'python',color:'#71de9f',skill:'死亡纏繞',reach:48,freeze:2}]},
  {name:'七彩馬',members:[{name:'七彩馬',shape:'horse',color:'#ffd5ec',skill:'虹踏',reach:52}]},
  {name:'窮奇',members:[{name:'窮奇',shape:'tiger',color:'#ff9960',skill:'撕裂',reach:48}]},
  {name:'玉兔',members:[{name:'玉兔',shape:'rabbit',color:'#a8ffdf',skill:'月華',reach:116}]},
  {name:'夔牛',members:[{name:'夔牛',shape:'bull',color:'#70ccff',skill:'雷鳴',reach:64}]},
  {name:'土螻',members:[{name:'土螻',shape:'ram',color:'#ebbc74',skill:'血肉吞噬',reach:58}]},
  {name:'鳳凰',members:[{name:'鳳凰',shape:'phoenix',color:'#ff7751',skill:'焚天火海',reach:130}]},
  {name:'應龍',members:[{name:'應龍',shape:'dragon',color:'#ffd977',skill:'呼風喚雨',reach:144}]}
];
// 累計等級沿用既有存檔。每階滿級後在公會挑戰下一階的召喚師。
export const summonTierEnd=tier=>(tier+1)*(99+50*tier);
export function awaitingTrial(p) {
  const tier=p.legion||p.blood||p.assassin||p.swordplay||p.bow?summonLevel(p.rank).tier:p.pack?.tier;
  return (p.career?.job===SUMMONER || !!p.legion || !!p.blood || !!p.assassin || !!p.swordplay || !!p.bow) && tier<9 && p.rank===summonTierEnd(tier);
}
export function summonLevel(rank) {
  let tier=0,level=rank;
  while(tier<9 && level>tier*100+99) {
    level-=tier*100+99;
    tier++;
  }
  return {tier,level:Math.min(level,999),max:tier*100+99};
}
export const summonKit={
  basic:{name:'靈魂彈',desc:'向前發射靈彈，攻擊單一敵人。',range:128,limit:1,color:'#82ffda'},
  arts:['summon','focusPack',null,'mendPack','rallyPack']
};
export const summonCommands={
  summon:{name:'萬靈契約',desc:'管理全部已解鎖的夥伴，可個別或全體召喚、收回及付費復甦。',seconds:0,color:'#82ffda',carry:true},
  focusPack:{name:'獵殺指令',desc:'鎖定附近生命最高的目標，5 秒內集火增傷。',seconds:7,color:'#ffc277'},
  mendPack:{name:'生命共鳴',desc:'消耗 12 MP，治療全體出戰成員。',seconds:10,color:'#8eff98',mp:12},
  rallyPack:{name:'極限解放',desc:'消耗 20 MP，6 秒內提高全軍攻擊、攻速與技能恢復。',seconds:16,color:'#ff9fd3',mp:20}
};
