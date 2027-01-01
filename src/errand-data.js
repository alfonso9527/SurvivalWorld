import { ridingHint } from './contract-data.js';
import { horizonHint } from './horizon-data.js';
import { purchaseHint } from './shop-data.js';
import { portHint, metroHint } from './plaza-data.js';
import { godHint } from './divine-data.js';
import { campHint } from './outpost-hint.js';
import { reaperHint, reaperPathHint } from './reaper-data.js';
import { bloodHint, bloodShowHint } from './blood-data.js';
import { assassinHint } from './assassin-data.js';
import { endMultipliers, scarHint } from './blade-routes.js';
import { huntHint } from './bow-resonance.js';
import { arrowScale } from './bow-data.js';
import { soulBurstPerSoul, spiritAttackHint } from './contract-data.js';
// 每章有固定的任務代號與旗標。地點、對話、獎勵均為試玩安排，不改世界難度。
export const dronePost=44;
export const bladeHint='請神使借用神兵、召喚師以契書施法，短劍不會顯示在身上，裝備加成仍然生效。';
export const errandStories=[
  null,
  {title:'留一個人的位置',name:'小叮',role:'引導機',x:dronePost,
    brief:'有人在求救！搬件家具回來，替她留個位置。',
    ask:'剛才有人在求救。要是我們能找到她，至少得讓她有地方坐。你能去超市搬件家具回來嗎？切換分頁不會暫停，小心怪物和崩塌倒數。內測註冊可以取公開暱稱，進遊戲後也能在「雲端帳號」改名。換樓會自動存檔。雲端備份可向管理員申請異常救援，未帶復活卡時，正常死亡仍為永久死亡。換機時讓這裡保持連線，或到「雲端帳號」同步並登出。離線時先核對存檔時間。變更密碼也在「雲端帳號」，新密碼至少 6 字，別把密碼告訴別人。',
    goal:'把家具搬回艙裡放下，擊退練習怪，關好門回來找我。',
    end:'她在一座亮燈的塔裡！下一層可以先試招，再選職業。',coins:1,flags:[]},
  {title:'聽見劍鳴的人',name:'岑鋒',role:'神秘刀客',x:292,look:5,coat:'#394484',hair:'#ccd8f4',color:'#a7d9ff',
    brief:'怪物扯斷了公會的通訊線。你掩護我，我來接線。',
    ask:'別踩那截電線！剛才有隻傢伙扯斷了公會的通訊線。你掩護我，我把它接回去。拿刀的話，先長按普攻蓄劍心，再用挑月斬接拔刀斬，看到「追斬」能再按一次，最後接千鋒斬！接招看按鍵亮光。普攻三連劍回魔。其他招式會花劍心，每一段只要打中就能補回來。精準閃避也能蓄心。蓄滿之後，每刀打中幾隻就額外回幾點 MP！'+bloodHint+'每段命中回復出手前攻擊力的 1%，免疫感冒與骨折。'+bloodShowHint+godHint+reaperPathHint+reaperHint+ridingHint+assassinHint+'弓箭手長按 J 鎖敵，K 三連矢後按 O 回收留矢。每箭基礎倍率是 '+arrowScale+'，勝在箭多。'+huntHint+'想讓每下更痛，刀客先加力量，弓箭手和刺客先加敏捷。點頭像看配點，確認前可以重設。以前分錯了？花 10 電梯幣能全部洗點，連創角投的自由點也能拿回來。死靈君王、噬血者、刺客、弓箭手、刀客和召喚師都能在技能頁選 0～9 階，先看看下一階想學什麼。升級存下的 SP，轉階後就能拿來學新招。'+spiritAttackHint+'召喚師七階能用「靈魂爆發」，每點靈魂能打出夥伴主攻總和的 '+soulBurstPerSoul+' 倍傷害，但出戰夥伴都會陣亡，記得留魔力復甦。九階召喚師施放「萬靈附生」後，夥伴會留在場上，跟你共享附生後的攻擊力。九階刀客的「終焉」會停住時間，收刀時每個敵人再吃全場時停總傷害的 '+endMultipliers.finish+' 倍。七影同斬，施放前每點劍心另扣敵人生命上限 1%。'+scarHint+'想試招就翻開這層的技能筆記吧。',
    goal:'在街上成功施放一次技能，並擊倒有紅色標記的怪物。點「配鍵」改鍵或調特效。夥伴的擊殺也算。',
    end:'接上了！聽，是個孩子的聲音……「水還在箱子裡」。沿著線去找她吧。',coins:2,flags:['skill','kill']},
  {title:'忘在箱裡的水',name:'小禾',role:'飢餓的倖存者',x:284,look:1,coat:'#a26843',hair:'#663643',color:'#ffcf6a',
    brief:'哥哥還沒回來。能幫我找一罐食物和一瓶水嗎？',
    ask:'背包搜尋過了，我把水落在街上了。還有一個人躲在暗處，我一直不敢喊他。你能替我們找點吃的嗎？',
    goal:'到街上打開兩處標記，帶回任務罐頭和水。在背包打包物資，交給小禾。按「食藥」找水。小窗先選再存取。',
    end:'你看，燈又閃了一下！那是哥哥跟我約好的暗號。',coins:2,flags:['food','water','parcel']},
  {title:'一張放得下地圖的桌子',name:'阿鉚',role:'工程師',x:305,look:3,coat:'#426775',hair:'#463642',color:'#ffbb59',
    brief:'塔裡的路線圖還沒修好，幫我搭個工作台吧。',
    ask:'我在修塔裡的路線圖，可這裡連張桌子都沒有。同樣的東西一格能放 99 件，放不下就擴倉。找回維修箱，進工坊選工作台。木材排在零件上面，一邊兩份，我來出材料。',
    goal:'拾回維修箱，回艙製作並放下工作台，擴建一間艙房。已有的設施也算。',
    end:'圖拼好了。多的家具先收納，就能在工作台批量拆解。紅線通往一間診所，最後一筆歪得厲害，像是畫圖的人受了傷。',coins:2,flags:['parts','bench','expand']},
  {title:'白袍上的血跡',name:'白露',role:'受傷的醫師',x:289,look:2,coat:'#e4e6de',hair:'#64496d',color:'#ff8f9a',
    brief:'手抖得調不了藥，能幫我帶一劑解毒劑回來嗎？',
    ask:'我的手一直在抖，量不準藥。請把藍箱裡的藥草帶回電梯，照急救配方調一劑給我。你也要照顧好自己，別穿著髒衣服到處跑。',
    goal:'取回兩份藥草和水，進艙調製解毒劑，帶回一劑替白露治療。',
    end:'好多了。回艙開「電梯生活」就能洗衣、淋浴。清潔能預防感冒，病了還要治療。感染和中毒只有現實一小時。這袋種子，替我交給阿穗。',coins:3,flags:['herbs','mix']},
  {title:'還能吃到熱飯嗎',name:'阿穗',role:'農夫',x:298,look:0,coat:'#527647',hair:'#87522f',color:'#bfe490',
    ask:'白露的種子還在！救援隊今晚就到，等不及收成。田邊還有一根胡蘿蔔，你能先熬碗湯嗎？',
    goal:'找回種苗和胡蘿蔔，回艙播種，用現成的胡蘿蔔煮湯帶回來。播下的種子下次主動換樓才成長。',
    end:'農田要搬家，點場地就行。喝了湯，他終於肯開口了。他說，塔裡有人在收集能改變天賦的碎片。',coins:3,flags:['crop','bench','expand','plot','plant','stove','fire','soup']},
  {title:'兩道指紋',name:'雁博士',role:'研究員',x:288,look:4,coat:'#bcbada',hair:'#375369',color:'#89ffe3',
    ask:'樣本上有兩道指紋，卻只屬於一個人。幫我把兩片樣本帶回來，看看你的天賦有沒有相同的紋路。',
    goal:'採集兩份樣本，在融合頁依序放入兩種樣本，比對融合結果。也可預覽自己的有效配方。',
    end:'原來是融合留下的痕跡。兩種天賦都會消失，確認前一定想清楚。替我把這張頻譜帶給遠舟。',coins:3,flags:['violet','amber','read']},
  {title:'診所沒有的房間',name:'遠舟',role:'探險家',x:302,look:6,coat:'#337468',hair:'#594637',color:'#a6eeab',
    ask:'先看看地圖。第一道牆前是世界支線，牆後才是診所。診所裡藏著接收器，能讓你預先看見隱藏規則。',
    goal:'進入地下診所找出暗格。回艙啟用偵測，在地圖標記訊號，再到街角天線校準。',
    end:'收到了！「星燈商街，等待最後一班電梯。」一個擴建艙住一人。黑色的艙房要先敲門，對方說請進就會自動進門。造反時按住普攻反擊，雙方都可能死亡。記得把食物和水送進生活艙，別讓居民餓死或造反搶物資。世界階級只會上下差一階，高階物資更多。想回舊樓層，回艙關門後到電梯管理選「回訪樓層」。倒數不會停，世界崩塌前記得回去。你看，塔門前還有人在揮手。',coins:3,flags:['signal','radar','pin','map']},
  {title:'劍鞘上的星星',name:'鐵叔',role:'流浪鐵匠',x:286,look:3,coat:'#995537',hair:'#453749',color:'#ffcc63',
    ask:'搜救隊的劍鞘上都刻了一顆星。一隻怪物叼走了隊員的短劍，我得知道他還活著。',
    goal:'擊倒標記獵物。看見鋼鋒短劍落地，走近按 Z 或點「撿取」，再到裝備頁穿上，也能拖到武器欄。自動穿戴也算，已佩戴可用「雙窗」核對。'+bladeHint,
    end:'劍還熱著。他就在前面！帶著它去吧，別讓他等太久。公會三樓的星門能選 0～9 階。進去前先看首領的模樣，正式挑戰打贏了，就能收集那一階的套裝。'+purchaseHint,coins:3,flags:['kill','blade','wear']},
  {title:'最後一班電梯',name:'青岫',role:'公會調查員',x:302,look:5,coat:'#644c98',hair:'#37314e',color:'#e4bcff',
    ask:'我在這裡守門。最後一位隊員困在街尾，他一個人走不回來。請替他清路，把人送進電梯。',
    goal:'擊倒標記獵物，在街上找到失聯隊員，護送回艙後來領介紹信。',
    goodbye:'最後一位也到齊了。拿好介紹信，到第十一層星燈商街進公會塔，把信交給一樓的星野。她會帶你認識公會。',
    end:'最後一位也到齊了。這是公會介紹信，交給星燈商街高塔一樓的星野。升階靠二樓水晶，三樓星門可以自己選關。'+portHint+metroHint+horizonHint+'各安全層都能向梨安一次買多張九階體驗卡，借你一場本職絕招，屬性還是你自己的。用卡打贏也能拿到整場經驗，想拿裝備就選正式挑戰。看見首領蓄力，先看腳下。聽見震鐘就跳，遇上暴雪就留意腳印。正式挑戰擊倒首領後別急著走，走近按 Z 或點「撿取」，把地上的套裝帶走。'+campHint+'這一次，換我們替你留燈。',coins:5,flags:['kill','found','safe']}
];
// 任務點位避開門口與第一道高牆，只有診所的暗格使用房內座標。
export const errandSites={
  food:[413,'罐頭袋','拾取罐頭'],water:[552,'藍色水箱','取出飲用水'],note:[645,'舊信箱','取回家書'],
  parts:[567,'維修箱','取回維修材料'],herbs:[486,'醫療箱','採集藥草與水'],crop:[534,'種苗籃','取回種苗與胡蘿蔔'],
  violet:[391,'紫色樣本','採集紫色樣本'],amber:[607,'琥珀樣本','採集琥珀樣本'],
  signal:[147,'牆後暗格','取回接收器'],photo:[-138,'褪色相片','拾起合照'],found:[647,'失聯隊員','開始護送']
};
export const errandOrder={3:['food','water'],4:['parts'],5:['herbs'],6:['crop'],7:['violet','amber'],8:['signal'],10:['found']};
export const errandExtra=n=>n===3?['letter','note']:n===7?['violetFirst','amberFirst']:n===8?['photo']:n===10?['registered']:[];
export const errandPay=(n,r)=>errandStories[n].coins+(r?.marks.includes('note')?2:0)+(r?.marks.includes('photo')?2:0);
