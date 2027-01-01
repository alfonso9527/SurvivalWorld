import { jobIcons } from './job-icons.js';

export const cabinSymbols={
  craft:'M3 6l4-4 10 10-4 4zM6 10 2 14l-1 5 5-1 4-4M15 5l4-2 2 2-2 5-2 1M14 16l5 5 2-2-5-5',
  build:'M2 6l10-4 10 4-10 5zM2 6v11l10 5 10-5V6M12 11v11M7 4l10 5v5',
  inventory:'M3 10V7q0-4 4-4h10q4 0 4 4v3M3 10h18v10H3zM10 10v4h4v-4M7 4v5m10-5v5',
  studio:'M4 14l11-11q3-2 5 0t0 5L9 18M4 14q-3 1-2 7 7 0 7-3zM12 6l5 5',
  domestic:'M3 12V5q2-4 5 0l2 3m-4 0 5-3M2 12h20l-2 7H4zM6 19v2m12-2v2',
  kitchen:'M3 11h18v3q0 6-7 6h-4q-7 0-7-6zM3 13H1m20 0h2M7 8q-3-2 0-5m5 5q-3-2 0-5m5 5q-3-2 0-5',
  farm:'M12 21V12Q2 13 2 4q10 0 10 8m0 3q0-10 10-10 0 10-10 10M5 21h14',
  outpost:'M2 11 12 2l10 9M5 9v12h14V9M10 21v-7h4v7',
  stops:'M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v6l4 2',
  shelter:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M16 8l-2 6-6 2 2-6z',
  signal:'M12 14v7M7 21h10M10 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 5a7 7 0 0 0 0 10M17 5a7 7 0 0 1 0 10M4 2a11 11 0 0 0 0 16M20 2a11 11 0 0 1 0 16',
  zero:'M4 21V4h16v17M8 21V8h8v13M2 21h20M12 8v13'
};

// 圖示只負責辨識。名稱、按鍵、消耗、效果與操作條件仍取自原本的遊戲資料。
const uiPaths={
  lastBlade:'M4 15C0 6 10 -1 18 4M19 7A9 9 0 0 1 9 21M2 22 20 4 15 13 5 20zM6 11l7 7',
  eclipse:'M12 3a9 9 0 1 0 9 9Q10 16 12 3zM16 3l-1 4 3 2 4-1M4 22 17 6m-5 1 5-1-1 5',
  royalFall:'M3 4l5 4 4-6 4 6 5-4-2 8H5zM6 15l6 7 6-7M9 15l3 3 3-3',
  redMoon:'M14 2a10 10 0 1 0 8 12A10 10 0 0 1 14 2zM13 11q-6 7 0 7 5 0 0-7z',
  blackBook:'M5 3h14v18H5zM3 7h4m-4 5h4m-4 5h4M10 7l6 9m0-9-6 9',
  spiritStar:'M12 2l3 7 7-1-5 6 2 8-7-5-7 5 2-8-5-6 7 1zM12 10l2 3-2 2-2-2z',
  skySplit:'M2 6l6-3 4 2 5-2 5 3M2 18l6 3 4-2 5 2 5-3M14 2 8 12h7L9 22M3 10l2 2-2 2m18-4-2 2 2 2',

  settings:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h6m4 0h8M7 4h4v4H7zM14 10h4v4h-4zM9 16h4v4H9z',
  partners:'M4 20q9-4 8-10L6 13l-3-3 6-6V2l4 2q9 1 8 16zM10 7h1M16 8q3 3 2 8',
  help:'M16 16l6 6M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0M10 7h.1M10 10v3',
  bladeDraw:'M3 20Q5 7 21 3 8 10 3 20zM9 19l10-9M17 8l4 4',
  tornado:'M2 7Q6 2 22 5l-9 3H5M3 12q7-4 17-2l-7 4H6M8 17l8-1-6 6',
  flurry:'M3 14 14 3M3 20 20 3M10 21 21 10',
  thermometer:'M10 14V4a2 2 0 0 1 4 0v10a4 4 0 1 1-4 0M12 9v9M17 5h3m-3 4h2',
  mail:'M2 5h20v14H2zM3 6l9 7 9-7',
  ...cabinSymbols,...jobIcons,
  home:'M4 21V5h16v16H4M12 6v15M9 2h6M2 21h20',
  horizon:'M3 14a9 9 0 1 1 18 0M6 20l6-14 6 14-6-4zM1 15h4m14 0h4',
  gear:'M7 3l5 3 5-3 5 5-3 4-2-2v11H7V10l-2 2-3-4zM8 4l4 8 4-8M7 16h10',
  arts:'M14 2 4 14h7l-1 8 10-13h-7z',talents:'M3 8l5-5h8l5 5-9 13zM3 8h18M12 3 8 8l4 13 4-13z',
  character:'M7 8a5 5 0 1 1 10 0 5 5 0 1 1-10 0M3 21a9 6 0 0 1 18 0z',
  map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17',
  shop:'M2 10l3-7h14l3 7q-3 5-7 0-3 5-6 0-4 5-7 0M5 13v8h14v-8M10 21v-5h4v5',
  move:'M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5',jump:'M3 19q1-16 16-13M14 2l6 4-4 6M12 19h10',
  down:'M3 9h5m8 0h5M12 2v19m-6-6 6 6 6-6',door:'M5 20V3h13v17M3 21h18M5 3l9 3v15M11 12h1',
  next:'M3 17l9-8 9 8M3 10l9-8 9 8M12 15v7',
  food:'M5 4h14v16H5zM4 3h16M4 21h16M5 9h14M5 15h14',
  water:'M12 2Q4 12 5 16a7 7 0 0 0 14 0Q20 12 12 2zM9 15q0 3 3 3',
  heart:'M12 21 3 12A6 6 0 0 1 12 4a6 6 0 0 1 9 8zM5 12h4l2-4 2 7 2-3h4',
  mood:'M2 12a10 10 0 1 0 20 0 10 10 0 0 0-20 0M8 8v2m8-2v2M7 14q5 7 10 0',
  target:'M12 1v6m0 10v6M1 12h6m10 0h6M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0M11 12h2',
  search:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M15 15l6 6M7 10q0-3 3-3',
  handin:'M4 3h16v17H4zM8 3V1h8v2M7 12l4 4 7-8',
  plant:'M12 20v-8Q4 13 3 4q8 0 9 8m0 3q1-10 9-10 0 10-9 10M4 21h16',
  fire:'M13 2C5 6 11 10 5 12Q1 21 12 22q12-1 7-15l-3 5zM12 14q-6 7 0 8 6-1 0-8z',
  pair:'M5 3l5 5-5 5-4-5zM18 11l5 5-5 5-5-5zM13 6h6v2M5 16v3h5',
  clock:'M3 13a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9 1h6m-3 6v6l4 2',
  dash:'M10 4l8 8-8 8h5l7-8-7-8zM2 8h6m-7 4h11m-9 4h5',
  cut:'M3 19Q14 14 20 2q-1 13-17 17zM7 22q11-2 14-11',
  rain:'M3 12V3l3 4m-3-4L1 7M12 20V5m-4 11 4 5 4-5M21 3v9m-3-3 3 4 2-4',
  bite:'M3 4q9 4 18 0l-4 13-3-9h-4L7 17zM4 15q8 11 16 0',
  burst:'M11 2l3 7 7-3-4 7 5 5-8-1-4 5-1-7-7-2 6-4-3-6z',
  eye:'M2 12q10-15 20 0-10 15-20 0M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  chain:'M7 11 4 14a4 4 0 1 0 6 6l3-3M17 13l3-3a4 4 0 1 0-6-6l-3 3M8 16l8-8',
  wings:'M12 20 7 17 2 4l8 4 2 5 2-5 8-4-5 13zM4 9l5 3m11-3-5 3',
  spear:'M3 21 16 8m-2-2 8-4-4 8-4-4M6 14l4 4',
  echo:'M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2zM4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  book:'M12 6q-4-3-10-2v14q6-1 10 2 4-3 10-2V4q-6-1-10 2v14',
  skull:'M5 15a9 8 0 1 1 14 0h-2v6H7v-6zM7 10l2 2m8-2-2 2M10 21v-3m4 3v-3',
  add:'M4 12h16M12 4v16'
};
export function uiGlyph(id,color='currentColor'){
  return '<svg class="uiGlyph" viewBox="0 0 24 24" fill="none" stroke="'+color+'" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(uiPaths[id]??uiPaths.echo)+'"/></svg>';
}
const talentSigns=['dash','craft','heart','inventory','wave','heal','echo','search','food','book','ward','clock','fire','horizon','wings','bnGive','wings','plant','spear','burst','build','gear','target','chain','jump','talents','skull'];
export function talentGlyph(id){return uiGlyph(talentSigns[id]);}
const artSigns={
  wave:'wave',heal:'heal',frost:'frost',ward:'ward',pull:'pull',mendPack:'heal',rallyPack:'nrCut',pullBack:'pull',
  windCut:'tornado',swiftPierce:'spear',cloudRift:'dash',bladeEnd:'lastBlade',gdEnd:'skySplit',deathList:'blackBook',possession:'spiritStar',soulBurst:'burst',explode:'burst',bind:'chain',imbue:'fire',
  knifeDance:'cut',mistStep:'dash',throat:'spear',vaultShot:'jump',shaftRain:'rain',recallArrows:'pull',
  gdCloud:'wings',gdArmy:'character',gdStop:'chain',gdChange:'spear',gdGiant:'burst',gdFlash:'dash',gdEye:'eye',gdBody:'ward',
  gdRing:'target',gdSilk:'chain',gdWheel:'fire',gdArms:'wave',gdHorse:'dash',gdReturn:'cut',gdFear:'nrCut',gdDragon:'wave',
  gdRift:'cut',gdRam:'dash',gdCry:'ward',gdSpin:'rain',nrEnd:'royalFall',bnMoon:'redMoon',sunShot:'eclipse',
  summon:'summon',focusPack:'target',barrier:'ward',infuse:'wings',moonCut:'moonCut',drawCut:'bladeDraw',trio:'trio',drawBow:'target',
  veil:'eye',ambush:'veil',bnGive:'bnGive',bnBite:'bite',bnEdge:'cut',bnStep:'dash',bnTake:'heart',
  nrCut:'cut',nrBlink:'dash',nrMark:'skull',nrDrain:'bnGive',nrDive:'spear',prayer:'fire',sprint:'dash',echo:'echo',foxfire:'fire'
};
const artMotifs=[
  [/旋風|氣旋/,'tornado'],[/千鋒|百影|連斬|連劍/,'flurry'],[/終焉|歸墟|天災|天地俱滅|射日|爆發|引爆|爆裂|滅世/,'burst'],[/降神|天眼|凝視|定身|印記|隱匿/,'eye'],
  [/刃|斬|拔刀|連擊|撕裂|爪/,'cut'],[/收割|亡|死亡|審判|噬魂|死神/,'skull'],[/護|守|壁|鎧|體|甲|不屈/,'ward'],
  [/箭雨|槍林|雨|落雷/,'rain'],[/突|步|疾|閃|速|瞬|影遁|衝|移形|奔|穿雲/,'dash'],[/弓|箭|射/,'trio'],
  [/槍|突刺|穿刺|貫穿/,'spear'],[/禁|束|鏈|縛|連結|綾|牽引/,'chain'],[/風|翼|羽|飛|蝠/,'wings'],
  [/焰|火|燎|燒/,'fire'],[/冰|霜|雪/,'frost'],[/復|生|回血|回流|治|療/,'heart'],[/咬|噬/,'bite'],[/血|祭|汲/,'bnGive'],
  [/召|獸|犬|靈魂|契|夥伴/,'summon'],[/軍|王|君|令/,'nrCut'],[/域|界|國度|天宮/,'horizon'],[/劍|刀|棒|兵/,'wave']
];
export function artGlyph(key,name,color){
  const icon=artSigns[key]??artMotifs.find(([re])=>re.test(name))?.[1]??(key?'arts':'add');
  return uiGlyph(icon,color);
}
