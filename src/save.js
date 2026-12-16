// 原型單獨使用一筆快照，同步保存樓層、角色與家園，避免一邊扣除另一邊未入帳。
const KEY='survivalworld:prototype:v1';
function valid(s) {
  if(!s?.hero || !s?.home || !s?.floor) return false;
  const {hero:p,home:h,floor:f}=s;
  return [p.x,p.y,p.hp,p.id,p.food,p.gear,h.food,h.gear,h.door,h.armor,f.elapsed,f.n,s.travel].every(Number.isFinite)
    && Number.isInteger(h.armor) && h.armor>=0 && h.armor<=3
    && [p.food,p.gear,p.kills,h.food,h.gear,f.n].every(n=>Number.isSafeInteger(n) && n>=0)
    && f.n>0 && Number.isInteger(f.theme) && f.theme>=0 && f.theme<3 && [p.traits,f.blocks,f.objects,f.loot,f.enemies,f.ledges,h.items].every(Array.isArray)
    && p.traits.length>0 && p.traits.every(n=>Number.isInteger(n) && n>=0 && n<=6)
    && [...h.items,...f.objects,...(p.carry?[p.carry]:[])].every(o=>['box','shelf','fridge'].includes(o?.type))
    && [...f.blocks,...f.objects,...f.loot,...f.enemies,...f.ledges,...h.items].every(o=>Number.isFinite(o?.x));
}
export function storage(getStore,notify) {
  let old=null,blocked=false;
  function stop(message) { blocked=true;notify(message); }
  function read() {
    try {
      old=getStore().getItem(KEY);
      if(old===null) return null;
      const data=JSON.parse(old);
      if(data.version===1 && valid(data.state)) return data.state;
      stop('存檔格式不同，已保留原檔。本次僅暫存。');
    } catch {stop('無法讀取存檔，保留原檔。本次僅暫存。');}
    return null;
  }
  function write(state) {
    if(blocked) return;
    try {
      const store=getStore();
      if(store.getItem(KEY)!==old) return stop('另一分頁已更新進度，請重新載入。');
      const next=JSON.stringify({version:1,state});
      if(next===old) return;
      store.setItem(KEY,next);
      old=next;
    } catch { stop('無法寫入存檔。本次僅暫存。'); }
  }
  return {read,write};
}
