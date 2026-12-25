import { advancedSwordArts } from './sword-tree.js';
// 一般職業接在既有編號之後。以下招式、劍意與修行數值均為試玩值。
export const SWORDSMAN=6;
export const intentLimit=5;
export const swordKit={
  basic:{name:'三連劍',desc:'命中接續三段，每段劍意 +1，第三段至少雙倍傷害並再得 1 點。',range:74,color:'#88ede9'},
  arts:['moonCut','drawCut','windCut','bladeGuard','thousandCuts']
};
export const swordArts={
  ...advancedSwordArts,
  moonCut:{name:'挑月斬',desc:'前方上挑 2 倍，命中劍意 +2',seconds:1.5,hit:true,range:94,scale:2,color:'#8ceafa'},
  drawCut:{name:'拔刀斬',desc:'消耗 2 劍意，向前發出貫穿劍氣，造成 5 倍傷害',seconds:2,cost:2,hit:true,range:178,scale:5,color:'#b0cdff'},
  windCut:{name:'踏風斬',desc:'旋身斬擊周圍敵人 2.25 倍，移速提升 2 秒',seconds:4,hit:true,range:99,radial:true,scale:2.25,speed:2,color:'#7ce8ba'},
  bladeGuard:{name:'架劍',desc:'短暫格擋一次敵襲，劍意 +2，3 秒內下次劍招命中增傷',seconds:3,color:'#ffe897'},
  thousandCuts:{name:'千鋒斬',desc:'消耗 5 劍意，釋放交錯劍光，對周圍敵人造成基礎 10 倍傷害',seconds:6,cost:5,hit:true,range:152,radial:true,scale:10,color:'#fff0ae'}
};
export const swordPaths={
  chain:{name:'連鋒',desc:'連段時限 +0.15 秒，第三段倍率 +0.2'},
  reach:{name:'劍氣',desc:'拔刀斬射程 +12，千鋒斬倍率 +0.5'},
  guard:{name:'心眼',desc:'格擋時限 +0.05 秒，反擊增傷 +10%'}
};

// 戰鬥、存檔上限、技能頁與劍光共用當前修行效果。
export function swordStats(tree,sp={}) {
  return {window:1.35+.15*tree.chain,third:2+.2*tree.chain+.4*(sp.endsMeet||0),range:swordArts.drawCut.range+12*tree.reach+8*(sp.farEdge||0)+(sp.longDraw?48:0),
    finish:swordArts.thousandCuts.scale+.5*tree.reach+(sp.manyCuts?2:0),guard:.65+.05*tree.guard+.04*(sp.braced||0)+(sp.mirrorGuard?.15:0),counter:50+10*tree.guard+8*(sp.retaliation||0)};
}
