// 召喚師、刀客、弓箭手、刺客、噬血者與死靈君王共用累計等級、學習門檻及費用。升階或讀檔不另發一份點數。
export const skillTerms=(tier,kind)=>({cost:Math.max(1,tier*5),max:['主動','被動','開關'].includes(kind)?3:1});
export function availableSP(rank,sp,tree) {
  return rank-1-Object.entries(sp).reduce((sum,[k,n])=>sum+tree[k].cost*n,0);
}
export function skillRequirement(rank,tier,sp,tree,key) {
  const d=Object.hasOwn(tree,key) && tree[key];
  if(!d || !d.tier || d.tier>tier) return '尚未開放';
  if((sp[key]||0)>=d.max) return '已滿級';
  if(d.requires && !sp[d.requires]) return '先學'+tree[d.requires].name;
  if(d.cost>availableSP(rank,sp,tree)) return 'SP 不足';
  return '';
}
