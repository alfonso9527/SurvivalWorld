import { MEDIUM } from './divine-data.js';
import { REAPER } from './reaper-data.js';
import { BLOOD } from './blood-data.js';
import { ASSASSIN } from './assassin-data.js';
import { ARCHER } from './bow-data.js';
import { SWORDSMAN } from './sword-data.js';
import { SUMMONER } from './summon-data.js';
// 第一批試玩事件。觸發機率、成本、後續間隔與報酬均為暫定值。
export const signalLesson='12 樓起，換樓、運行、留艙或外出都可能收到異常訊號。按 Y 或點訊號，回艙再處理。追兵能殺死角色，永久共生需要另行確認。';
export const signalPhases={leave:'換樓瞬間',shaft:'井道運行',idle:'艙內停留',away:'離艙探索'};
export const signalFiles={
  rider:['多出來的乘客','詭異','乘客數 02','你獨自站在電梯裡，地上卻有兩排濕腳印。廣播響起：「請第二位乘客報出姓名。」','#b7a3ff'],
  bridge:['兩座電梯接軌','接軌','對艙 07','左牆傳來金屬咬合聲。一座沒亮燈的貨梯貼了上來，裡面有人拿扳手輕敲交易窗。','#6ce2ff'],
  heart:['活著的電梯','異變','脈搏 72','牆縫裡透出紅光，跟著你的心跳起伏。送餐口吐出一張收據，上面只有兩個字。「好餓。」','#ff8396'],
  minus:['不存在的樓層','異界','F − ██','樓層顯示器開始倒數。牆後浮出一座倒懸的車站，三盞月台燈正沿著地板依次亮起。','#93aaff'],
  future:['來自未來的自己','預兆','時間 +01','監視器裡的你，臉上多了一道傷疤。「下一站先別開門，聽完我的錄音。」訊號只夠接收一次。','#79e5ee'],
  parcel:['無主的白匣','機遇','投遞 01','天花板落下一只結霜的白匣。裡面的口糧還沒過期，拆掉保存裝置也能取出晶石。','#7af5bd'],
  surge:['逆流短路','危機','超載警報','門邊電弧竄向生活區。紅線通往驅動器，藍線連著一台發出抓撓聲的維修箱。','#ffae63'],
  rescue:['藏在貨箱的少女','訪客','呼救頻道','「可以讓我躲在這裡嗎？」少女用斗篷蓋住傷口。她手裡的銀色徽章，跟追捕令上的一模一樣。','#ffd781'],
  hunt:['追兵的最後通牒','追捕','銀徽章 Ⅱ','「交出那個女孩，或者讓我們進來找。」門板上亮起兩枚切割器的紅點。','#ff9576'],
  crown:['失落王國的來信','重逢','銀徽章 Ⅲ','少女把銀徽章別上衣領。「我的國家早就消失了。你替我留了一扇門，我想替大家守住它。」','#ffd781'],
  warning:['尚未發生的事故','預兆','錄音 02','錄音裡的你說：「門軸夾著一枚識別晶片。趁門還沒動，先把它拆下來。」','#79e5ee']
};
export const firstSignals=['rider','bridge','heart','minus','future','parcel','surge','rescue'];
export const signalPaths={rider:[42,171],bridge:[172,42],minus:[42,172,101],surge:[42,172],hunt:[172,42]};
export const signalGifts={
  rider:['你循著腳印找到藏在通風管裡的倖存者。',{residents:1}],
  bridge:['你從對艙拉回完好的貨架。',{gear:4,wood:3}],
  minus:['月台的影子退去，你帶回了一份負樓層的航行紀錄。',{gem:3,research:3}],
  surge:['斷路器復位，維修箱裡留下了可用的備件。',{gear:4}],
  hunt:['追兵失去了你們的訊號。銀徽章在掌心發燙。',{research:2}]
};
export const signalRes={food:'罐頭',gear:'零件',wood:'木材',gem:'晶石',research:'研究資料',residents:'居民'};
export const signalNames=items=>Object.entries(items).map(([k,n])=>signalRes[k]+' +'+n).join('、');
export const signalJobs={
  rider:[SUMMONER,'召喚師 · 契約追蹤','派契約獸循氣味找到乘客。'],
  surge:[SWORDSMAN,'刀客 · 斬斷導線','切斷故障迴路，保留設備。'],
  bridge:[ASSASSIN,'刺客 · 潛入對艙','繞過守衛，取回補給。'],
  hunt:[ARCHER,'弓箭手 · 破壞追蹤器','射穿追兵的訊號源。'],
  rescue:[BLOOD,'噬血者 · 感知脈搏','辨識傷勢，無須耗費罐頭即可救援。'],
  future:[REAPER,'死靈君王 · 追問亡者','確認錄音的真偽，並取回研究資料。'],
  minus:[MEDIUM,'請神使 · 神明引路','辨認真正的月台，直接帶回航行紀錄。']
};
export const signalRoutes={
  rider:[['trace','檢查兩排腳印','沿光柱搜尋乘客'],['fight','強行拆開通風管','放出潛伏的怪物，擊倒後取回晶石']],
  bridge:[['trade','打開交易窗','電梯箱 1 罐頭換 3 零件'],['trace','搭起貨橋','走過兩處接點，從對艙拉回貨物'],['fight','撬開警戒貨櫃','驚動兩名守衛，勝利可得晶石']],
  heart:[['feed','放入 1 罐頭','從電梯箱餵食，只喚醒它，稍後再決定'],['study','採樣後分離','研究資料 +2，電梯保持原狀']],
  minus:[['trace','開啟負樓層投影','在艙內踏過三盞月台燈，收集晶石與研究資料']],
  future:[['trust','保存未來的錄音','下次主動抵達新普通樓層，首次開門前查看訊號'],['sell','拆下監視器晶片','零件 +2，放棄追查未來']],
  parcel:[['take','取出緊急口糧','罐頭 +3'],['scrap','拆解保存裝置','晶石 +2']],
  surge:[['trace','手動重接迴路','走到兩端接點，保護設備'],['vent','讓門板承受衝擊','門耐久 −18，首台可用家電耐久 −1，保住 2 晶石'],['fight','打開維修箱','放出帶電的入侵者，擊倒後取回晶石']],
  rescue:[['save','包紮並藏好她','電梯箱消耗 1 罐頭，兩層後留意追兵'],['sell','交出她的行蹤','零件 +2，故事到此結束']],
  hunt:[['fight','迎戰追兵','擊敗兩名追兵，保護少女'],['trace','偽造目的地','在兩端送出假訊號，甩開追兵']],
  crown:[['welcome','邀她留在家園','居民 +1、研究資料 +3'],['part','護送她前往別處','帶回王國留下的 5 顆晶石']],
  warning:[['chip','拆下識別晶片','回收晶石 +4'],['sell','關閉錄音','零件 +2']]
};
