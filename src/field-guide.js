// 就職後的功能教學與原首趟操作鎖定分離。完成代表已閱讀操作指引，不代表已消耗資源或完成任務。
import { validFieldProgress } from './field-progress.js';
import { inProfession } from './progression.js';
import { inside } from './physics.js';
import { collapsing } from './world.js';

export const lessons=[
  {id:'arts',title:'技能配置',hint:'六鍵皆可配置。J 預設長按普攻，換招後單按施放，卸下即可恢復。召喚師預設按 K 管理契約，升級後在技能樹投入 SP。可點「套用本職預設」，或將天賦、套裝技能換入任一格；替換不會重置冷卻。'},
  {id:'routes',title:'分支任務',hint:'右上任務鍵可查看當層目標及進度。達標後回電梯領獎，每層一次；在電梯內也可以改選玩法分支。'},
  {id:'map',title:'探索與撤離',hint:'開門前先看地圖。末日世界的補給站可解析隱藏規則，樣本帶回電梯才安全。崩塌與最低停留分開倒數。'},
  {id:'inventory',title:'背包與電梯箱',hint:'靠近即食補給自動拾取，按 F 搬整箱回電梯自動入庫。沙發、電視、販賣機等都能先按 X 搜索，再按 F 搬回艙內放下，按 X 使用。背包可收納、拆解手中家具或使用信標。點頭像旁的飲食列查看飽足、水分還能撐多久。艙內可一鍵備糧，艙外缺補給時看指引找食物，或回艙暫停消耗。享用美食能提升心情，吃飽了也能享用。看到放大鏡時，靠近按 X 或點頭頂提示搜索，採集物帶回電梯會自動入庫，回艙按 B 點背包存入、點電梯箱取出。可切換單件、半組或整組，也可開啟回艙自動存入。'},
  {id:'home',title:'電梯管理',hint:'按 T → 使用生活設備，查看疲勞、壓力與清潔度。先安置發電機，以木材供電，飲水機可注入電梯箱的飲用水。也可以靠近設備按 X 使用。安置不同家具，達到幸福度門檻才能擴建，放鬆也能回復更多心情。靠近床、集雨儲水桶、壁爐、冰箱或工作台按 X 使用。農牧成熟後可鮮收，在壁爐添柴烹調，也可向左或向上擴建，不限次數，也能強化門板及取出家具。擴建後進入「種植與養殖」，在新增艙房建土地才能播種，建養殖場才能投餵。主動換樓抵達後成長，成熟即可收成。「家園與導航」可建設施、升級偵測器。點「製作工坊」查看配方。'},
  {id:'build',title:'自由建造',hint:'在電梯內開啟建造，選擇樓層及家具後拖曳調整位置。留意空位與碰撞，確認配置後再回遊戲。',cabin:true},
  {id:'craft',title:'製作工坊',hint:'使用電梯箱材料製作。安置工作台後可製作裝備、發電機與回程信標；家具製作後要放下才能生效。'},
  {id:'gear',title:'裝備管理',hint:'打怪有機會掉落裝備，也能在安全層找鐵叔購買或回艙製作。拾獲或購買只會自動穿上空欄。已穿戴才生效；防具、鞋靴等跟隨角色，不會隨家園繼承。'},
  {id:'character',title:'角色資訊',hint:'頭像或 C 可以查看等級、職業、天賦及裝備摘要。重新創角會永久放棄目前角色，請先閱讀保留清單。'},
  {id:'attributes',title:'屬性配點',hint:'點選加號調整自由點數，確認後才正式分配。本版僅幸運有效，其他點數可先保留。'},
  {id:'talents',title:'天賦成長',hint:'查看目前天賦、可用進化卡、抽取來源與效果。確認消耗前先閱讀預覽，不需要立即使用道具。'},
  {id:'fusion',title:'天賦融合',hint:'符合配方才可融合。查看預覽的材料、結果與階級，再決定是否接受；沒有材料時可先認識功能。'},
  {id:'trials',title:'天賦活動',hint:'查看試煉條件與當前進度。奇數樓可在電梯報名地下診所試煉，請依實際畫面條件判斷是否參與。'},
  {id:'fashion',title:'時裝與衣櫃',hint:'到「商店」選「時裝」可免費試穿。商店使用電梯幣，時裝也可選用試玩券。套用穿搭後才生效。'}
];
export const lessonFor=id=>lessons.find(item=>item.id===id);
export const lessonDone=(p,id)=>p.lessons?.includes(id)??false;
export function validLessons(p) {
  if(!validFieldProgress(p)) return false;
  const ids=p.lessons;
  return ids===undefined || Array.isArray(ids) && new Set(ids).size===ids.length && ids.every(id=>!!lessonFor(id));
}
export function lessonAvailable(s,id) {
  const topic=lessonFor(id);
  return !!topic && inProfession(s.hero) && !s.dead && !s.travel && (!topic.cabin || s.floor.room<0 && inside(s.hero));
}
export function nextLesson(s) {
  if(!inProfession(s.hero) || s.dead || s.travel || collapsing(s.floor)) return null;
  const todo=lessons.filter(item=>!lessonDone(s.hero,item.id));
  return todo.find(item=>lessonAvailable(s,item.id))??null;
}
export function markLesson(s,id,page) {
  if(id!==page || !lessonAvailable(s,id) || lessonDone(s.hero,id)) return false;
  s.hero.lessons=[...(s.hero.lessons??[]),id];
  return true;
}
