// 純顯示佇列。只留命中瞬間的世界座標與數值，避免重播或持有已離場的角色。
export function makeCombatFeedback() {
  const numbers=[],casts=[];
  const ids=new WeakMap();
  let seq=0;
  function clear() {numbers.length=casts.length=0;}
  function advance(dt) {
    for(const list of [numbers,casts]) {
      for(let i=list.length-1;i>=0;i--) {
        const v=list[i];
        v.age+=dt;
        if(v.age>=v.life) list.splice(i,1);
      }
    }
  }
  function cast(data) {
    if(casts.length>=6) casts.shift();
    const grand=['possession','unite','avatar','sanctum','soulBurst','awaken'].includes(data.key);
    casts.push({...data,age:0,life:data.liberated || ['unite','sanctum','possession'].includes(data.key)?1.24:grand?.85:.57});
  }
  function hit(x,y,event) {
    const {amount,source,critical,kind,big,duel,target}=event;
    if(target && !ids.has(target)) ids.set(target,++seq);
    const id=ids.get(target);
    if(!(amount>0) || !Number.isFinite(amount)) return;
    const offset=source==='hurt'?59:kind==='pillar'?34:duel?126:big||kind==='bat'?107:85;
    // 短時間連擊先逐筆錯開。超過三筆後，同點同類的後續命中合計並附上段數。
    const recent=numbers.filter(n=>n.id===id && n.x===x && n.y===y-offset && n.source===source &&
      n.critical===!!critical && n.age<.11);
    if(recent.length>=3) {
      const last=recent[recent.length-1];
      last.amount+=amount;last.count++;
      return;
    }
    if(numbers.length>=40) numbers.shift();
    const overlap=numbers.filter(n=>Math.abs(n.x-x)<18 && n.age<.08).length;
    numbers.push({id,x,y:y-offset,amount,count:1,source,critical:!!critical,
      age:-Math.min(.14,.04*overlap),life:critical?.91:.77});
  }
  return {numbers,casts,hit,cast,clear,advance};
}
