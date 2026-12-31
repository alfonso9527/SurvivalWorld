import { partnerHint } from './partner-data.js';
import { revivalPrice, revivalSeconds } from './revival-data.js';

// 商店以電梯幣計價，單價均為暫定試玩值。時裝另可使用原有試玩券兌換。
export const purchaseHint='購買時可直接輸入數量，或按「最多」再確認總價。買入的道具與素材直接放進隨身背包。回艙按 B 可存入倉庫。家具和設備存入後，取出即可搬放。裝備欄可管理寵物與坐騎。'+partnerHint+'每座安全層的交易市場都能買復活卡，每張 '+revivalPrice+' 電梯幣，隨身攜帶才會自動消耗，'+revivalSeconds+' 秒後在電梯復活。內測時點遊戲右上角的信封開啟收件夾。數字代表未讀信，金色「領」表示還有禮物。開信後按「領取附件」才會入帳。';
export const antidotePrice=3;
export const outfitCoinPrice=20;
export const shopSections={shop:'道具',fashion:'時裝',materials:'素材',studio:'電梯',partners:'夥伴'};
export const supplies={
  food:{page:'shop',price:2,tip:'補充飽足與生命，也能當食材。外出時可直接吃。',color:'#ffbd70'},
  water:{page:'shop',price:1,tip:'買好就能喝，也可存進倉庫煮燉湯。',color:'#78dcff'},
  kits:{page:'shop',price:4,tip:'外出時可補血。存入倉庫可留給下一位角色。',color:'#ff978f'},
  wood:{page:'materials',price:2,tip:'可為壁爐生火、擴建艙房與倉庫，或製作家具。',color:'#f3b974'},
  herb:{page:'materials',price:2,tip:'在工坊製作隨身藥包。',color:'#a2e878'},
  gear:{page:'materials',price:4,tip:'可擴建、維修或製作設備。',color:'#b0dbf2'},
  gem:{page:'materials',price:6,tip:'製作發電機、回程信標與進階裝備。',color:'#d6a0ff'}
};
