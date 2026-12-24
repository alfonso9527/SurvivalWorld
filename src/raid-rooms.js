import { summonLevel } from './summon-data.js';
import { raidItems } from './raid-gear.js';
import { raidMoves, raidPatterns, raidPhaseTitle } from './raid-data.js';

// 三段招式由各房間獨立輪替，預警秒數、傷害與機關參數均為試玩值。
const roomMove=(name,hint,wind,hit,shape)=>({name,hint,wind,hit,shape});
export const raidRooms=[
  {id:'clock',name:'終鐘守衛',place:'午夜鐘塔',color:'#ffcc79',phases:raidPhaseTitle,moves:raidMoves,patterns:raidPatterns,
    rule:'閃避三招，擊碎鐘甲',guide:'震鐘時跳起，墜錘與回音要離開紅框，擺刃時換邊避免被推開。十二點報時要站進綠柱。閃過三招讓鐘甲破裂，趁機猛攻！'},
  {id:'rail',name:'吞軌巨獸',place:'廢棄終點站',color:'#ffb36b',phases:['進站','脫軌','暴走'],
    rule:'引導衝撞，撞碎鐵甲',guide:'鳴笛時跑到亮起的緩衝器，把巨獸引向車擋。燈變綠後跳過衝撞，趁牠暈眩時反擊。暴走時會連衝三次。',moves:{
      horn:roomMove('死亡鳴笛','引到車擋再跳',3,7,'rail'),stomp:roomMove('鐵蹄震地','跳過碎石',1.9,6,'jump'),
      steam:roomMove('高壓蒸汽','繞到背後',2.3,7,'side'),express:roomMove('暴走列車','連續起跳',2.3,8,'rail')
    },patterns:[['horn','stomp','steam'],['horn','steam','stomp','express'],['express','steam','horn','stomp']]},
  {id:'tide',name:'深海女皇',place:'沉沒水族館',color:'#6be8ff',phases:['潮生','潛流','深淵'],
    rule:'追逐氣泡，維持氧氣',guide:'水面高過頭頂時開始耗氧。走進發亮氣泡補滿氧氣，低於一半時補氧還能反擊。小心激流推人、觸手短暫束縛。最後整座水族館都會淹沒。',moves:{
      current:roomMove('深海激流','離開浪頭',2,6,'aim'),bind:roomMove('麻痺觸手','離開觸手',1.85,6,'aim'),
      jet:roomMove('高壓水砲','跳過水柱',1.7,7,'jump'),flood:roomMove('海洋吞噬','躲進氣泡',2.9,8,'bubble')
    },patterns:[['current','bind','jet','flood'],['flood','current','jet','bind'],['bind','jet','flood','current','jet']]},
  {id:'mirror',name:'千面花魁',place:'百鬼戲院',color:'#ff91b1',phases:['開幕','幻舞','鏡界'],
    rule:'看腳下的影子，辨認真身',guide:'只有真身腳下有黑色影子。站到影子上按 J 或點普攻確認，契約獸會跟著集火。攻擊假身會累積幻惑，三次後左右短暫反轉。鏡面翻轉後重新找影子。',moves:{
      doubles:roomMove('鬼面幻身','黑影上按 J 或普攻',4.5,7,'mask'),petals:roomMove('血色花雨','走進花雨空隙',2.2,6,'gaps'),
      fan:roomMove('殘月飛扇','跳過折返扇',1.95,6,'jump'),swap:roomMove('鏡花水月','換位後找黑影',5,8,'mask')
    },patterns:[['doubles','petals','fan'],['swap','fan','doubles','petals'],['swap','petals','fan','doubles']]},
  {id:'forge',name:'熔核暴君',place:'熔岩鑄造廠',color:'#ff975f',phases:['點火','赤熱','熔毀'],
    rule:'等裝甲燒紅再開冷卻閥',guide:'站在任一側藍色閥門旁稍候就能降溫。熱度 70 以上再冷卻能碎甲，達 100 會持續灼傷。核心過載時開閥能中斷爆炸。',moves:{
      overload:roomMove('核心過載','走到藍閥降溫',3.7,8,'vent'),punch:roomMove('熔岩重拳','遠離地裂',1.95,7,'aim'),
      rain:roomMove('鋼鐵暴雨','避開熔鐵',2.25,6,'gaps'),breath:roomMove('熾熱吐息','穿到背面',2.15,7,'side')
    },patterns:[['punch','overload','rain','breath'],['overload','rain','punch','breath'],['overload','breath','rain','overload','punch']]},
  {id:'snow',name:'極寒獵王',place:'永夜雪原',color:'#a0efff',phases:['雪跡','潛獵','白夜'],
    rule:'收刀靜止，讓獵王撲空',guide:'獵王靠聲音捕獵。無聲狩獵時放開移動、攻擊、跳躍與技能鍵，等噪音歸零。契約獸不會製造噪音。暴風雪中觀察腳印判斷撲擊方向。',moves:{
      hush:roomMove('無聲狩獵','放開按鍵靜止',2.6,8,'quiet'),fangs:roomMove('冰牙撕裂','拉開距離',1.75,6,'close'),
      roar:roomMove('極寒咆哮','跳過冰浪',1.95,6,'jump'),stalk:roomMove('暴雪潛伏','遠離雪地足跡',2.45,7,'side')
    },patterns:[['hush','fangs','roar'],['stalk','hush','roar','fangs'],['stalk','fangs','hush','roar','stalk']]},
  {id:'storm',name:'雷霆聖龍',place:'天空神殿',color:'#fff093',phases:['雷雲','極變','天罰'],
    rule:'異極相吸，貼近龍身破盾',guide:'左側的「−」和右側的「＋」會改變你的電極。與龍盾同極會被排斥，異極會被吸引。帶著相反電極靠近龍身，擊碎龍盾阻止神域裁決。',moves:{
      bolt:roomMove('神罰落雷','持續移出雷圈',1.85,6,'aim'),arc:roomMove('雷霆龍息','跳過電弧',1.9,7,'jump'),
      net:roomMove('天雷之翼','站進電網缺口',2.15,6,'gaps'),verdict:roomMove('神域裁決','異極撞盾',4.4,8,'pole')
    },patterns:[['bolt','verdict','arc','net'],['net','verdict','bolt','arc'],['verdict','bolt','net','verdict','arc']]},
  {id:'music',name:'亡魂指揮家',place:'失落音樂廳',color:'#dea5ff',phases:['序曲','變奏','終曲'],
    rule:'按照亮起的順序踩琴鍵',guide:'看上方的左、中、右譜面。節拍圈收攏時要站在發光琴鍵上，連續三拍正確就能打斷演奏。無聲也能看拍點，終曲會加快速度。',moves:{
      score:roomMove('死亡交響曲','按順序踩鍵',1.8,6,'beat'),strings:roomMove('悲鳴弦樂','避開琴弦',2.25,6,'gaps'),
      bass:roomMove('重低音','跟著節拍跳',1.85,7,'jump'),finale:roomMove('最終樂章','快速踩鍵',1.45,7,'beat')
    },patterns:[['score','strings','bass'],['score','bass','strings','finale'],['finale','strings','bass','finale']]},
  {id:'ink',name:'禁忌記錄者',place:'虛空圖書館',color:'#a7a3ff',phases:['抄錄','重演','禁史'],
    rule:'把自己的攻擊留在一側',guide:'墨跡會記下你的走位和攻擊。看到回放預告，離開原來的路線。拿武器的墨影攻擊範圍更大。後期會倒放，還會疊加兩段紀錄。',moves:{
      replay:roomMove('歷史重演','離開墨影路徑',2.2,7,'trace'),book:roomMove('禁書降臨','避開巨書',1.95,7,'aim'),
      spill:roomMove('墨海侵蝕','墨池會殘留',2.05,6,'aim'),reverse:roomMove('篡改記憶','逆向重播',2.2,8,'trace')
    },patterns:[['book','replay','spill'],['spill','reverse','book','replay'],['reverse','spill','replay','book']]},
  {id:'zero',name:'零號司梯者',title:'最初的乘客',place:'世界終點',color:'#69f0ce',phases:['乘客','管理者','世界終點'],
    rule:'穿過電梯門，封印世界規則',guide:'樓層會在不同世界之間切換。管理者階段走進亮起的電梯門，從每對規則中選一項封印。最終階段所有未封印的規則一起生效，黑暗中仍能看見預警。',moves:{
      doors:roomMove('強制關門','進入門縫',2.1,7,'gap'),cable:roomMove('鋼索穿刺','移出鋼索',1.75,6,'aim'),
      shift:roomMove('樓層錯亂','跳過樓板',2,7,'jump'),seal:roomMove('規則封印','進入一扇門',4.5,7,'choice'),
      tear:roomMove('跨界撕裂','躲到雙手之間',2.35,8,'gap')
    },patterns:[['doors','cable','shift'],['seal','cable','seal','shift','doors'],['tear','cable','doors','tear','shift']]}
];
export const roomForHero=p=>raidRooms[p.raidDrop?raidItems[p.raidDrop.id].tier:summonLevel(p.rank).tier];
export const towerRules=['重力顛倒','時間扭曲','世界崩塌','能源中斷'];
export const pianoKeys=['左','中','右'];
