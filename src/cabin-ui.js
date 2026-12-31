import { canVisitPost } from './outpost.js';
import { farmSummary } from './farm-ui.js';
import { careSummary } from './domestic-ui.js';
import { inCabin } from './survival.js';
import { capacity, stored } from './workshop.js';

// 從功能入口直達原頁面，操作條件仍交由各系統判定。
const cabinSymbols={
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
export function cabinLinks(s){
  const h=s.home,c=s.elevator;
  const group=(title,links)=>'<section aria-label="'+title+'"><strong>'+title+'</strong><div>'+
    links.map(([key,label,hint,locked])=>'<button data-act="tab-'+key+'" data-tip="'+label+'" data-info="'+hint+'"'+(locked?' disabled':'')+'>'+
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+cabinSymbols[key]+'"/></svg>'+label+'</button>').join('')+'</div></section>';
  return '<div class="cabinLinks">'+
    group('建設',[
      ['craft','製作工坊','排列材料製作家具、設備與裝備'],
      ['build','自由建造','回電梯拖曳、擺放與調整樓層',!inCabin(s)],
      ['inventory','倉庫','整理背包 · 倉庫格 '+stored(h)+' / '+capacity(h)],
      ['studio','電梯布置','更換背景、搭配掛飾與家具']])+
    group('日常',[
      ['domestic','生活設備',careSummary(s)],
      ['kitchen','壁爐料理',h.hearth===undefined?'解鎖壁爐，燒木材烹調食物':'剩餘火力 '+h.hearth+' 次'],
      ['farm','種植與養殖',farmSummary(h,c)],
      ['outpost','星燈家園','空手回艙安排居民工作，查看歷代紀錄',!canVisitPost(s)]])+
    group('探索',[
      ['stops','回訪樓層','查看安全層與尚未崩塌的舊世界'],
      ['shelter','家園與導航','研究資料 '+(h.research??0)+' · 居民 '+(h.residents??0)+' 人'],
      ['signal','異常訊號','按 Y 查閱本次訊息、約定與共生狀態'],
      ['zero','零號航線','抵達 11 樓後可進化電梯，搜尋失聯的七號貨梯']])+'</div>';
}
