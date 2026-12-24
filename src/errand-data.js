// 每章有固定的任務代號與旗標。地點、對話、獎勵均為試玩安排，不改世界難度。
export const dronePost=44;
export const errandStories=[
  null,
  {title:'留一個人的位置',name:'小叮',role:'引導機',x:dronePost,
    ask:'剛才有人在求救。要是我們能找到她，至少得讓她有地方坐。你能去超市搬件家具回來嗎？',
    goal:'把家具搬回艙裡放下，擊退練習怪，關好門回來找我。',
    end:'有地方坐了！她說她在一座亮燈的塔裡。等電梯停穩，我把職業卡給你。',coins:1,flags:[]},
  {title:'聽見劍鳴的人',name:'岑鋒',role:'神秘劍士',x:292,look:5,coat:'#394484',hair:'#ccd8f4',color:'#a7d9ff',
    ask:'別踩那截電線！剛才有隻傢伙扯斷了公會的通訊線。你掩護我，我把它接回去。',
    goal:'在街上成功施放一次技能，並擊倒有紅色標記的怪物。夥伴的擊殺也算。',
    end:'接上了！聽，是個孩子的聲音……「水還在箱子裡」。沿著線去找她吧。',coins:2,flags:['skill','kill']},
  {title:'忘在箱裡的水',name:'小禾',role:'飢餓的倖存者',x:284,look:1,coat:'#a26843',hair:'#663643',color:'#ffcf6a',
    ask:'我把水落在街上了。還有一個人躲在暗處，我一直不敢喊他。你能替我們找點吃的嗎？',
    goal:'到街上打開兩處標記，帶回任務罐頭和水。在背包打包物資，交給小禾。',
    end:'你看，燈又閃了一下！那是哥哥跟我約好的暗號。',coins:2,flags:['food','water','parcel']},
  {title:'一張放得下地圖的桌子',name:'阿鉚',role:'工程師',x:305,look:3,coat:'#426775',hair:'#463642',color:'#ffbb59',
    ask:'我在修塔裡的路線圖，可這裡連張桌子都沒有。把維修箱找回來，我教你搭一間工坊。',
    goal:'拾回維修箱，回艙製作並放下工作台，擴建一間艙房。已有的設施也算。',
    end:'圖拼好了。紅線通往一間診所，最後一筆歪得厲害，像是畫圖的人受了傷。',coins:2,flags:['parts','bench','expand']},
  {title:'白袍上的血跡',name:'白露',role:'受傷的醫師',x:289,look:2,coat:'#e4e6de',hair:'#64496d',color:'#ff8f9a',
    ask:'我的手一直在抖，量不準藥。請把藍箱裡的藥草帶回電梯，照急救配方調一劑給我。',
    goal:'取回兩份藥草和水，進艙調製解毒劑，帶回一劑替白露治療。',
    end:'好多了。別等到像我這樣才急救。感染和中毒只有現實一小時。這袋種子，替我交給阿穗。',coins:3,flags:['herbs','mix']},
  {title:'還能吃到熱飯嗎',name:'阿穗',role:'農夫',x:298,look:0,coat:'#527647',hair:'#87522f',color:'#bfe490',
    ask:'白露的種子還在！救援隊今晚就到，等不及收成。田邊還有一根胡蘿蔔，你能先熬碗湯嗎？',
    goal:'找回種苗和胡蘿蔔，回艙播種，用現成的胡蘿蔔煮湯帶回來。播下的種子下次主動換樓才成長。',
    end:'喝了湯，他終於肯開口了。他說，塔裡有人在收集能改變天賦的碎片。',coins:3,flags:['crop','bench','expand','plot','plant','stove','fire','soup']},
  {title:'兩道指紋',name:'雁博士',role:'研究員',x:288,look:4,coat:'#bcbada',hair:'#375369',color:'#89ffe3',
    ask:'樣本上有兩道指紋，卻只屬於一個人。幫我把兩片樣本帶回來，看看你的天賦有沒有相同的紋路。',
    goal:'採集兩份樣本，在融合頁依序放入兩種樣本，比對融合結果。也可預覽自己的有效配方。',
    end:'原來是融合留下的痕跡。兩種天賦都會消失，確認前一定想清楚。替我把這張頻譜帶給遠舟。',coins:3,flags:['violet','amber','read']},
  {title:'診所沒有的房間',name:'遠舟',role:'探險家',x:302,look:6,coat:'#337468',hair:'#594637',color:'#a6eeab',
    ask:'這段頻譜一直在跳。診所圖上明明只有一個出口，為什麼牆後還有訊號？進去找找接收器吧。',
    goal:'進入地下診所找出暗格。回艙啟用偵測，在地圖標記訊號，再到街角天線校準。',
    end:'收到了！「星燈商街，等待最後一班電梯。」你看，塔門前還有人在揮手。',coins:3,flags:['signal','radar','pin','map']},
  {title:'劍鞘上的星星',name:'鐵叔',role:'流浪鐵匠',x:286,look:3,coat:'#995537',hair:'#453749',color:'#ffcc63',
    ask:'搜救隊的劍鞘上都刻了一顆星。一隻怪物叼走了隊員的短劍，我得知道他還活著。',
    goal:'擊倒標記獵物，拾取鋼鋒短劍，在裝備頁穿上它。自動穿戴也算，已佩戴可直接核對。',
    end:'劍還熱著。他就在前面！帶著它去吧，別讓他等太久。到了公會三樓，再試著收集同套的裝備。',coins:3,flags:['kill','blade','wear']},
  {title:'最後一班電梯',name:'青岫',role:'公會調查員',x:302,look:5,coat:'#644c98',hair:'#37314e',color:'#e4bcff',
    ask:'我在這裡守門。最後一位隊員困在街尾，他一個人走不回來。請替他清路，把人送進電梯。',
    goal:'擊倒標記獵物，在街上找到失聯隊員，護送回艙後來領介紹信。',
    end:'最後一位也到齊了。這是公會介紹信，交給星燈商街高塔一樓的星野。要是聽見三樓的鐘響，記得跳起來！這一次，換我們替你留燈。',coins:5,flags:['kill','found','safe']}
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
