import { survivingResidents } from './resident-care.js';
import { cabinSymbols } from '../assets/interface-icons.js';
import { canVisitPost } from './outpost.js';
import { farmSummary } from './farm-ui.js';
import { careSummary } from './domestic-ui.js';
import { inCabin } from './survival.js';
import { capacity, stored } from './workshop.js';

// 從功能入口直達原頁面，操作條件仍交由各系統判定。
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
      ['shelter','家園與導航','研究資料 '+(h.research??0)+' · 居民 '+survivingResidents(h)+' 人'],
      ['signal','異常訊號','按 Y 查閱本次訊息、約定與共生狀態'],
      ['zero','零號航線','抵達 11 樓後可進化電梯，搜尋失聯的七號貨梯']])+'</div>';
}
