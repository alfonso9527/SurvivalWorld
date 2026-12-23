import { guideCases, guideMeet, conversationOptions } from './guide-talk.js';
// 正式版前的功能依主題加入前十層。步驟代號用於讀檔，發布後不可換給其他主題。
const lessonTargets={layout:'#editTools',power:'.aidActions',care:'.conditionBars',conditions:'.aidLine',farm:'.farmStock',luck:'.statEditor',store:'.shopBalance',cooking:'#fireplace',navigation:'[data-act="research"]'};
const visitLesson=(id,title,page,text,target=lessonTargets[id]??'')=>({id,title,page,text,target});
const practiceLinks={
  pact:['summoner&tier=0','練習召喚'],escape:['worlds&world=outbreak','探索災變世界'],
  furnish:['living&start=furniture','試用家具'],deadline:['living&start=emergency','練習急救'],
  growth:['farm','試種與養殖'],boss:['monsters&foe=king','挑戰晶冠王'],
  street:['haven','走訪商街'],guild:['haven&start=guild','參觀公會'],rank:['promotion&tier=0','試打轉階']
};
const caseLesson=(id,title,text,answer,why)=>({id,title,text,...conversationOptions(guideCases[id],answer),why,demo:practiceLinks[id]});
export const floorCourses=[
  {n:1,title:'第一次穿越',intro:'聽見門外的腳步了嗎？我會照亮你下一步要用的按鍵。',steps:[
    {id:'birth',title:'甦醒與天賦',text:'檢查初始屬性，自由點數可以保留。確認後免費抽取出生天賦，查看效果再開始探索。'},
    {id:'haul',title:'搬回第一件家具',text:'走近「！」小叮按 E 接任務。第二層起開門到街上接任務，跟著紅記或金色箭頭行動，回綠色問號交付。任務日誌可補接舊章。按 E 開門，A、D 左右移動，空白鍵跳躍，S 下穿平台。到木箱旁按 F 搬起，往左回艙再按 F 放下。沒空位時按 B 收納。'},
    {id:'departure',title:'擊退入侵者',text:'空手長按 J 擊倒練習怪。回艙按 E 關妥門，找「？」小叮交任務，再按 R 換樓。首趟免等停留，交貨並抵達下一層才可選職業。'}
  ]},
  {n:2,title:'找到戰鬥節奏',intro:guideMeet.role[0],steps:[
    visitLesson('role','認識自己的職業','character','按 C 或點頭像，找出職業、等級與升級所需經驗。就職後職業固定，分支仍能更換。角色陣亡會失去個人成長，電梯、家園和箱內物資留給下一位。','[data-act="tab-attributes"]'),
    visitLesson('keys','配置六個戰鬥鍵','arts','按 V 找到 J 和 K。J 預設長按本職普攻，換招後單按施放，卸下可還原。K、L、U、I、O 可換職業、天賦和套裝招，換鍵不清冷卻。','.loadout'),
    visitLesson('branch','選一條任務路線','routes','查看當層任務與領獎條件。狩獵打怪、探勘查訪、營造拆路障。回艙可換分支或領獎，每層只領一次。嚮導能釘選功能，追蹤委託、世界或家園。Esc 暫停看操作，M 切換音效。','[data-act="reward"]'),
    caseLesson('pact','召喚師的契約','召喚師從黑白雙犬起步。預設 K 管理召喚或收回，可讓多隻共存並自動出招。L 集火、I 治療、O 解放。V 可進技能樹分配 SP，轉階後解鎖新夥伴與技能。陣亡可耗魔復甦。土螻出戰後可餵食隨身材料或未穿戴裝備，餵下的物資會消耗。',1,'收回夥伴可減少負擔。魔力耗盡時夥伴會被自動收回。')
  ]},
  {n:3,title:'出門帶什麼',intro:guideMeet.pack[0],steps:[
    visitLesson('pack','把物資帶在身上','inventory','按 B，點背包存入、點電梯箱取出。切換單件、半組或整組，電腦也可拖曳或 Shift 點擊。可自選回艙自動存入。只有箱內物資能在陣亡後保留。','.bagTools'),
    visitLesson('rations','準備餐食與飲水','provisions','查看飽足、水分和心情。艙內可一鍵備糧，出門只能用隨身物資。點頭像下的飲食列選餐，或按 B 點餐飲。美食提高心情，影響暴擊與珍稀開箱機率。Q 可補血。','.needPair'),
    visitLesson('scavenge','找出補給和退路','map','按 G 看地圖，右上可調小地圖大小。靠近散裝物資自動拾取，金色放大鏡處按 X 搜索，整箱按 F 搬回艙自動拆封。用 E 進入支線，記住中央出口和回程方向。'),
    caseLesson('escape','出口封閉了','小禾的補給要在背包打包，家書是選接的支線。開門後最低停留與崩塌分開計時，關門不重置。完全崩塌會自動撤離，留在外面永久死亡。背包可使用已安置且有供電的回程信標。',0,'信標每層只有一次機會。最低停留限制主動換樓，不妨礙提早回艙。')
  ]},
  {n:4,title:'把電梯變成家',intro:guideMeet.cabin[0],steps:[
    visitLesson('cabin','幸福度與擴建','home','帶維修箱回艙後，從任務提示進入工坊製作工作台，按 F 放下後再擴建。按 T 查看幸福度。安置不同種類的家具，提升舒適、飲食、娛樂、收納和工作分數。達標並存好材料後可向左或向上擴建，也能加大電梯箱或強化門板。','[data-act="tab-build"]'),
    visitLesson('layout','安置與收納','build','按 N 查看艙房及重排功能，選擇手中、收納或已放下的家具。拖曳預覽，避開碰撞再確認。空艙可先看可用區域。按 B 開啟背包可收納家具。選擇拆解會消耗家具。'),
    visitLesson('bench','找到工作台配方','craft','從電梯管理進工坊，查看工作台材料。先把零件與木材存進電梯箱。製作後按 F 安置，才能做裝備、發電機與回程信標。','[data-act="make-bench"]'),
    caseLesson('furnish','設備為什麼沒反應','搬運時不能攻擊。靠近已安置的沙發、電視等按 X 放鬆，床鋪可睡眠。收進電梯的家具要重新擺放才有效。',1,'收納能保住家具，安置後才提供效果。')
  ]},
  {n:5,title:'守住生命線',intro:guideMeet.power[0],steps:[
    visitLesson('power','停電時的第一步','aid','看電量與設備耐久。沒電時照明和主動換樓會停止，先手搖復電。發電機燒木材、蓄電池儲電。損壞的設備要修理，也可設定自動補給。'),
    visitLesson('care','睡眠、溫度與衛生','domestic','留意疲勞、壓力、體溫與清潔。缺眠會打空，過冷過熱會減速。床鋪補眠、沙發減壓、電視娛樂、冷氣調溫。飲水機供水，淋浴與洗衣分別清潔身體和衣物。'),
    visitLesson('conditions','讀懂頭像下的警報','aid','感冒和中毒不能外出，醫藥櫃可處理傷勢和感冒。骨折愈久走得愈慢，現實 3 小時後失能，抵達安全層可叫醫師。感染和中毒各需一劑解毒劑。'),
    caseLesson('deadline','離線也在倒數','遊戲 1 天是現實 1 小時。感染逾時屍變死亡，中毒逾時也會永久死亡。兩者都從各自發病時刻算起。',0,'選單、睡眠與離線都不會暫停解毒期限。看頭像下的倒數，先處理最急的一項。')
  ]},
  {n:6,title:'下一餐的來源',intro:guideMeet.farm[0],steps:[
    visitLesson('farm','種植與養殖','farm','在擴建艙選空位，建土地播種或建養殖場投餵。小麥、胡蘿蔔、薄荷和雞、魚、牛各有產物。查看成熟所需趟數，收成後可再次使用。'),
    visitLesson('cooking','從生水到熱湯','kitchen','靠近集雨桶按 X 取生水。從電梯管理進壁爐，用電梯箱的材料解鎖、添柴，再煮沸生水或烹調。注意配方和剩餘火力。'),
    visitLesson('cold','管理保存期限','provisions','看易腐餐點的剩餘趟數。鮮收可煮料理，也可選擇製罐。冰箱冷藏空間有限，背包不冷藏，存取時先移動較早到期的食品。微波爐能加熱餐點提高心情。'),
    caseLesson('growth','等待收成','農牧成長和食品腐敗都跟著主動換樓抵達結算。',1,'待在原地、重新讀檔或崩塌強制撤離都不會推進農牧。')
  ]},
  {n:7,title:'力量的代價',intro:guideMeet.luck[0],steps:[
    visitLesson('luck','查看幸運的影響','attributes','從角色資訊進入配點。找出幸運與效果預覽，查看暴擊、珍稀開箱等機率。調整後按確認才生效。這次可直接返回，不必花點數。'),
    visitLesson('genes','抽取與進化','talents','按 P 查看天賦、階級和通知。試玩補給每名角色可領一次。每層首個補給箱可取得結晶，用來抽未持有天賦。守衛寶庫可取進化卡，指定升一階，最高 SSS。','[data-act="tab-fusion"]'),
    visitLesson('fusion','核對融合條件','fusion','查看融合配方。材料符合時先讀取預覽，核對失去的天賦、結果與階級，再決定是否接受。新紀錄可回天賦通知查看。'),
    visitLesson('clinic','看懂試煉條件','trials','奇數樓在艙內查看診所試煉，確認剩餘時間和目標再報名。診所變異可預覽或拒絕，隱藏密室的污染箱可能永久替換天賦。'),
    caseLesson('risk','陌生的污染箱','藏在密室裡的箱子和一般補給箱有不同風險。',0,'天賦通知能查閱紀錄，不能還原已接受的永久變化。')
  ]},
  {n:8,title:'讀懂世界訊號',intro:guideMeet.rules[0],steps:[
    visitLesson('rules','判讀地圖與危害','map','點小地圖查看完整地圖，對照危害、停留和崩塌時間。世界可能連續或永不崩塌。末日區按 E 啟動補給站，解析隱藏規則。留意感染、核污染、低溫、洪水和熱浪。'),
    visitLesson('navigation','帶回樣本再研發','shelter','從電梯管理進家園與導航。樣本回艙自動保存，研究資料可研發偵測器。看設施、研究及到訪紀錄。解鎖指定穿越後，補充導航電力再選曾到訪的世界。'),
    visitLesson('signals','訪客、支線與寶庫','map','看地圖上的訊號，站穩按 E 互動。流浪商人可交易，倖存者要護送，研究員可交付研究紀錄。路障用攻擊拆除。擊倒晶冠守衛才可開寶庫，留意出口封閉時間。'),
    caseLesson('boss','晶冠王的前搖','先看退路再挑戰。遇到俯衝或鑽地先離開落點。晶冠王的橘色震波要跳過，紫色劍影要繞背。半血後當心晶牢。',1,'用跳躍避開地面攻擊，落地後再找機會反擊。')
  ]},
  {n:9,title:'把戰利品用在刀口',intro:guideMeet.gear[0],steps:[
    visitLesson('gear','整理六個裝備欄','gear','查看武器、防具、鞋靴、手套、護符與戒指。怪物可掉裝，工作台可製作，安全層可向鐵叔購買。新裝備只自動穿上空欄，重複掉落會回收零件。'),
    visitLesson('store','區分電梯幣與零件','shop','擊倒敵人可得電梯幣。在商店切換道具、素材、時裝和電梯布置，先看價格和送達位置。藥包進背包，食物和材料送到電梯箱，材料格滿了要先騰空。'),
    visitLesson('style','試穿與套裝技能','fashion','在時裝頁先試穿，查看衣櫃、套裝效果和技能欄，再決定購買或套用。時裝可使用試玩券。頭像進角色資訊可換原裝顏色。'),
    visitLesson('studio','預覽電梯布置','studio','查看背景、掛飾和家具樣板，先看家具收納數及幸福度變化。套用樣板前需空手回艙，農牧場保留原位。'),
    caseLesson('inherit','誰能繼承裝備','重新創角和永久死亡都會失去原角色的成長、裝備及隨身物資。新角色須再完成首趟搬運。暫停選單的刪除帳號會連家園和備份一起刪除。',0,'出發前記得把要保留的散裝物資存入電梯箱。')
  ]},
  {n:10,title:'通往星燈商街',intro:guideMeet.haven[0],steps:[
    visitLesson('haven','確認下一站','map','第 11、21、31 層起每十層固定停靠安全層，優先於指定航線。開門後免等停留，沒有崩塌與飢渴消耗。商街空手站穩按 X 或 E 交談。'),
    caseLesson('street','商街求助','餐廳可用餐，超市能買補給，醫院治療及販售藥包，鐵匠鋪有裝備與維修，交易市場收購材料。',1,'失能仍可操作電梯，抵達安全層可從急救頁呼叫醫師。'),
    caseLesson('guild','走進電梯公會','空手到塔門按 E。一般大廳找星野登記，每個安全層一次。右側樓梯上二樓轉階大廳，再從左側樓梯上三樓副本大廳。三樓目前只開放參觀。',0,'塔內樓梯只移動到另一個大廳，不會穿越世界。'),
    caseLesson('rank','萬靈神域','目前只有召喚師能轉階。當階封頂後到水晶挑戰同職業試煉師，五分鐘內擊倒對手升一階。落敗可重試。0 階雙犬起步，逐階開放鶴、蟒、七彩馬、窮奇、玉兔、夔牛、土螻、鳳凰、應龍。',1,'轉階不收費。其他職業可先認識流程，無須轉職或打贏試煉才能離開教學。')
  ]}
];
