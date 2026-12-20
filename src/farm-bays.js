// 艙號從門側起算，座標從零開始。主艙 0:0 不開放農牧建設。
export const bayKey=(level,bay)=>level+':'+bay;
export function addedBay(plan,index) {
  if(!Number.isSafeInteger(index) || index<1) return null;
  for(let level=0;level<plan.length;level++) {
    if(index<plan[level]) return bayKey(level,index);
    index-=plan[level];
  }
  return null;
}
export function validFarmBay(plan,key) {
  if(!/^(0|[1-9]\d*):(0|[1-9]\d*)$/.test(key) || key==='0:0') return false;
  const [level,bay]=key.split(':').map(Number);
  return level<plan.length && bay<plan[level];
}
// 平時依座標保存，向左加蓋不會影響樓上。主動重排時，依由下往上、由右往左的順序搬遷。
export function rearrangeFarm(sites,before,after) {
  const offsets=[0];
  for(const width of before) offsets.push(offsets.at(-1)+width);
  const entries=Object.entries(sites).map(([key,site])=>{
    const [level,bay]=key.split(':').map(Number);
    return [offsets[level]+bay,site];
  }).sort(([a],[b])=>a-b);
  let level=0,start=0;
  const result={};
  for(const [index,site] of entries) {
    while(index>=start+after[level]) start+=after[level++];
    result[bayKey(level,index-start)]=site;
  }
  return result;
}
