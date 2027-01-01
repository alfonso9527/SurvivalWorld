import { farmKinds } from './farm-data.js';

// 生產依全家園批次結算。畫面按施工順序分配，優先保留上一幕仍在生長的品種。
// 僅記錄實際建好的位置，舊檔多出的批次仍可在農牧頁收成。
export function makeFarmScene() {
  let sites,stamp,layout={};
  return function update(h,selected) {
    if(!h.farmSites) {
      sites=undefined;
      return layout={};
    }
    const signature=JSON.stringify(h.farm);
    if(sites===h.farmSites && stamp===signature) return layout;
    const advanced=sites===h.farmSites && stamp!==signature;
    sites=h.farmSites;
    stamp=signature;
    const next={},keys=Object.keys(sites);
    for(const key of keys) next[key]={};
    const batches=[];
    for(const [id,spec] of Object.entries(farmKinds)) {
      h.farm?.[id]?.forEach((count,left)=>{
        if(count) batches.push({id,left,count,group:spec.group});
      });
    }
    for(const key of keys) for(const group of Object.keys(sites[key])) {
      const pin=h.farmPins?.[key]?.[group],prev=pin??layout[key]?.[group];
      const left=advanced && !pin?Math.max(0,prev?.left-1):prev?.left;
      const match=prev?.id && batches.find(b=>b.id===prev.id && b.left===left && b.count);
      if(match) {match.count--;next[key][group]=!pin && prev.left===left?prev:{id:prev.id,left};}
      else next[key][group]={};
    }
    if(next[selected]) keys.unshift(selected);
    for(const key of keys) for(const group of Object.keys(next[key])) {
      if(next[key][group].id) continue;
      const b=batches.find(v=>v.count && v.group===group);
      if(b) {b.count--;next[key][group]={id:b.id,left:b.left};}
    }
    layout=next;
    return layout;
  };
}
