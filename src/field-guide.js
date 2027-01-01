// 就職後的功能教學與原首趟操作鎖定分離。完成代表已閱讀操作指引，不代表已消耗資源或完成任務。
import { incenseRate } from './divine-data.js';
import { validFieldProgress } from './field-progress.js';
import { inProfession } from './progression.js';
import { inside } from './physics.js';
import { collapsing } from './world.js';

export const lessons=[
  {id:'arts',title:'技能配置',hint:'拖招式到快捷格，或點招式再點鍵位。⛶ 看技能樹。戰鬥中點目標列可展開。冷卻剩 0.15 秒可先按。點配鍵或按 ] 看鍵盤圖。特效頁分開調自己與其他玩家，也能關命中頓感。拖曳、點兩鍵或選功能後按新鍵，重複鍵會互換。灰鍵保留，按錯可復原。F1～F4 用道具，按反引號切列。請神使按 V 管理萬神錄，按 6～8 切境界，9 送神，凡人按 O 燒香拜佛。每 '+incenseRate+' 香火可抵 1 秒請神冷卻。召喚師、刀客、弓箭手、刺客、噬血者與死靈君王可選 0～9 階。點招式旁的按鍵配置，點上方欄位卸下。J 卸下後恢復普攻。'},
  {id:'routes',title:'分支任務',hint:'右上任務鍵可查看當層目標及進度。達標後回電梯領獎，每層一次；在電梯內也可以改選玩法分支。'},
  {id:'map',title:'探索與撤離',hint:'開門前先看地圖。切換分頁不會暫停，怪物仍會攻擊。末日世界的補給站可解析隱藏規則，樣本帶回電梯才安全。崩塌與最低停留分開倒數。'},
  {id:'inventory',title:'背包與電梯箱',hint:'B 開小窗，點「裝備」並排。拖標題移動，Esc 逐窗關閉。單擊選取，雙擊使用，右鍵選操作。拖補給到 F1～F4。⛶ 開完整頁，可搜尋、雙窗和釘選。手機點物品後可選穿戴、飲食或存取。每格同類 99 件，可反覆擴倉。存進倉庫才可繼承。按 X 搜索、F 搬箱。'},
  {id:'home',title:'電梯管理',hint:'按 T 在探索選「回訪樓層」回到舊場景，已崩塌的世界不能返回。在日常選「生活設備」，查看疲勞、壓力與清潔度。先安置發電機，以木材供電，飲水機可注入電梯箱的飲用水。也可以靠近設備按 X 使用。安置不同家具，達到幸福度門檻才能擴建，放鬆也能回復更多心情。靠近床、集雨儲水桶、壁爐、冰箱或工作台按 X 使用。農牧成熟後可鮮收，在壁爐添柴烹調，也可向左或向上擴建，不限次數，也能強化門板及取出家具。擴建後進入「種植與養殖」，在新增艙房建土地才能播種，建養殖場才能投餵。主動換樓抵達後成長，成熟即可收成。「家園與導航」可建設施、升級偵測器。點「製作工坊」查看配方。建設、日常與探索功能各自成組。'},
  {id:'build',title:'自由建造',hint:'在電梯內開啟建造，選擇樓層及家具後拖曳調整位置。留意空位與碰撞，確認配置後再回遊戲。',cabin:true},
  {id:'craft',title:'製作工坊',hint:'點「製作」或從背包進入。選電梯箱材料，再點 3×3 格子放入，也可拖放。點配方簿會自動排料。確認取出才扣料，找空位點「放下」或按 F 安置工作台後可做裝備與電器。點「批量拆解家具」可選倉庫家具，預覽木材和零件再確認。'},
  {id:'gear',title:'裝備管理',hint:'按 - 看穿搭，點選或從背包拖到部位。⛶ 開完整頁，移入比較，雙擊穿脫。按 = 進工坊，先鎖定要留的裝備再拆解。商城裝備先入背包。按 Z 撿取或向鐵叔購買時，空欄會自動穿上。點「查看配方」可到工作台製作並穿戴。卸下後存入倉庫可繼承。到商店「夥伴」選購，裝備頁可設定三類寵物和一隻坐騎。先鎖定裝備，再到鐵匠鋪或交易市場批量出售。'},
  {id:'character',title:'角色資訊',hint:'頭像或 C 開角色小窗，⛶ 查看天賦及裝備摘要。重新創角會永久放棄目前角色，請先閱讀保留清單。'},
  {id:'attributes',title:'屬性配點',hint:'刀客主力量，弓箭手主敏捷。加點免費，全部洗點確認才扣 10 電梯幣。'},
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
