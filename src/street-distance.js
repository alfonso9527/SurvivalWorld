import { GATE } from './data.js';

// 主街里程從電梯門起算。箭頭則標示從角色到目標尚須行走的距離。
export const streetMark=x=>Math.ceil(Math.max(0,x-GATE)/10)+' m';
export const walkDistance=(from,to)=>Math.ceil(Math.abs(to-from)/10)+' m';
export const bearing=(from,to)=>from===to?'就在此處':(to<from?'← ':'→ ')+walkDistance(from,to);
