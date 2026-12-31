import { godRest, incenseRate } from './divine-data.js';

const longestRest=Math.max(...godRest);
const secondsLeft=({peak,passed})=>{
  const n=godRest[peak]-passed;
  if(n<=1e-8) return 0;
  return Math.abs(n-Math.round(n))<1e-8?Math.round(n):n;
};

// 記下本次最高境界及已等候、已抵扣的總秒數。低境界冷卻先結束，繼續降神的時間仍有效。
export function beginGodRest(a,form) {
  if(!form) {
    if(!a.rest && a.recast) a.recast=null;
    return;
  }
  if(!a.form) a.recast={peak:form,passed:0};
  if(!a.recast) return;
  a.recast.peak=Math.max(a.recast.peak,form);
  a.rest=secondsLeft(a.recast);
}
export function advanceGodRest(a,seconds) {
  if(!a.recast) return;
  a.recast.passed=Math.min(longestRest,a.recast.passed+seconds);
  a.rest=secondsLeft(a.recast);
  if(!a.rest && !a.form) a.recast=null;
}
export function validGodRest(a) {
  const r=a.recast;
  if(r==null) return a.rest===0;
  return Number.isInteger(r.peak) && r.peak>0 && r.peak<godRest.length && r.peak>=a.form &&
    Number.isFinite(r.passed) && r.passed>=0 && r.passed<=longestRest &&
    (a.form>0 || a.rest>0) && a.rest===secondsLeft(r);
}
// 舊版只有剩餘秒數。降神中採目前境界，已送神無法還原境界，採最短冷卻並折抵已經過的時間。
export function migrateGodRest(p) {
  const a=p?.divine;
  if(!a || a.recast!==undefined || !Number.isFinite(a.rest) || a.rest<=0 || a.rest>1800 ||
    !Number.isInteger(a.form) || a.form<0 || a.form>=godRest.length) return;
  a.recast={peak:a.form||1,passed:0};
  advanceGodRest(a,1800-a.rest);
}
// 顯示與結算共用相同進位規則，最後不足一秒只收一秒。不自動花費或提前儲值。
export function restQuote(a) {
  const due=Math.ceil(a.rest);
  return {due,limit:Math.min(due,Math.floor(a.incense/incenseRate))};
}
// 凡人技必須付足剩餘秒數，與萬神錄可部分抵扣的「最大」分開處理。
export function prayerQuote(a) {
  const {due,limit}=restQuote(a),cost=due*incenseRate;
  const reason=a.form?'請先送神':!a.recast || !due?'請神冷卻已結束':
    limit<due?'香火不足，還缺 '+(cost-a.incense)+' 香火':'';
  return {due,cost,reason};
}
export function pray(a) {
  const {reason,cost}=prayerQuote(a);
  if(reason)return reason;
  a.incense-=cost;
  advanceGodRest(a,a.rest);
  return '';
}
export function spendIncense(a,arg) {
  if(!a.recast || !a.rest) return '請神冷卻已結束';
  const {limit}=restQuote(a);
  const n=arg==='max'?limit:arg==='10'?10:arg==='1'?1:0;
  if(!limit) return '香火不足，每秒需要 '+incenseRate+' 香火';
  if(!n || n>limit) return '請確認可抵扣的秒數';
  a.incense-=n*incenseRate;
  advanceGodRest(a,Math.min(n,a.rest));
  return '';
}
