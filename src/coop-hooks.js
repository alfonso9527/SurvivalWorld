// 只在共闖的固定步進內註冊，不進入角色存檔。只有成功取得的來源會分送一次。
export const coopSupport=new WeakMap();
export const coopActors=new WeakMap();
export function coopGain(p,id,n=1){
  if(n>0)coopActors.get(p)?.gain(id,n);
}
