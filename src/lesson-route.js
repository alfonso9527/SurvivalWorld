import { area } from './regions.js';
import { errandStories } from './errand-data.js';
import { inCabin } from './survival.js';
import { hasDevice } from './workshop.js';
import { farmCapacity } from './farm.js';
import { openingGuide } from './guide.js';
import { travelAtDoor } from './quest-route.js';

// 日誌把同一件事的多個旗標合起來。已有設施與舊課程沿用原本進度，不另記完成狀態。
const chapterRoutes=[null,
  [['open','開門'],['haul','搬回家具'],['practice','擊退練習怪'],['close','關門']],
  [['skill','街上施法'],['kill','擊倒紅記獵物']],
  [['food','拿罐頭'],['water','取水'],['parcel','背包打包']],
  [['parts','取維修箱'],['bench','做工作台並放下'],['expand','擴建']],
  [['herbs','取醫療箱'],['mix','回艙調藥']],
  [['crop','拿種苗'],['expand','備妥擴建艙'],['plot','開墾'],['plant','播種'],['stove','建壁爐'],['fire','生火'],['soup','煮湯']],
  [['violet','取紫色樣本'],['amber','取琥珀樣本'],['pair','放第一份'],['read','比對另一份']],
  [['signal','診所取接收器'],['radar','啟用偵測'],['pin','地圖定位'],['map','天線校準']],
  [['kill','擊倒獵物'],['blade','撿劍'],['wear','裝備並核對']],
  [['kill','清路'],['found','找到隊員'],['safe','開門護送回艙']]
];
export function lessonRoute(s,n) {
  const p=s.hero,r=p.quests?.[n],marks=r?.marks??[],c=s.elevator;
  const guide=n===1?openingGuide(s):null;
  function checked(id) {
    if(!r) return false;
    if(id==='handin') return r.done;
    if(r.done || marks.includes('legacy')) return true;
    if(n===1) return (guide?.step??0)>({open:1,haul:3,practice:4,close:5})[id];
    if(id==='bench') return hasDevice(c,'bench');
    if(id==='expand') return c.tier>0;
    if(id==='plot') return !!farmCapacity(s.home,'plot');
    if(id==='stove') return s.home.hearth!==undefined;
    if(id==='fire') return !!s.home.hearth || marks.includes('soup');
    if(id==='radar') return !!c.radar;
    if(id==='blade') return !!p.owned.blade;
    if(id==='pair') return ['violetFirst','amberFirst','read'].some(k=>marks.includes(k));
    return marks.includes(id);
  }
  return [...chapterRoutes[n],['handin','回報'+errandStories[n].name]].map(([id,name])=>({id,name,done:checked(id)}));
}

// 帶路會在近敵前停下。怪物仍在攻擊距離時，讓防身提示留在畫面上。
export function lessonThreat(s,q) {
  if(!q || q.close || !['take','offer','back','finish','enter','exit'].includes(q.phase) ||
     s.hero.fieldTraining?.muted || inCabin(s) || s.hero.carry) return false;
  const p=s.hero;
  return area(s.floor).enemies.some(m=>m.hp>0 && !m.practice && Math.abs(m.x-p.x)<=75 && Math.abs(m.y-p.y)<64);
}

// 引導只標出下一次輸入。戰鬥、緊急撤退與選單不受額外鎖定。
export function lessonFocus(s,q,primary) {
  if(!q || s.hero.fieldTraining?.muted) return;
  if(primary || travelAtDoor(s,q)) return 'door';
  if(q.focus) return q.focus;
  if(q.phase==='wall' && Math.abs(q.x-s.hero.x)<60) return 'attack';
  if(q.phase==='work') return q.page??(s.hero.carry?'moveItem':'build');
  if(q.phase==='back' && inCabin(s) || q.close) return;
  return q.control;
}
