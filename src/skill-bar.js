// 依此順序配置鍵盤、畫面、觸控與存檔欄位。保留原本兩個動作名稱。
export const artKeys=['K','L','U','I','O'];
export const artInputs=['skill','second','third','fourth','fifth'];
// 五個舊欄位的編號不變。J 沒有指定技能時沿用職業普攻。
export const primarySlot=artKeys.length;
export const bindingKeys=[...artKeys,'J'];
export const bindingInputs=[...artInputs,'attack'];
export const validSlot=n=>Number.isInteger(n) && n>=0 && n<bindingKeys.length;
export const baseArt=(a,i)=>i===primarySlot?a.primary??null:a.slots[i];
export function setBaseArt(a,i,k) {
  if(i!==primarySlot) a.slots[i]=k;
  else if(k) a.primary=k;
  else delete a.primary;
}

// 天賦與主動技能的對應僅供試玩。天賦原有效果、階級與抽取權重不變。
export const talentArts={0:'sprint',16:'sprint',24:'sprint',11:'echo',12:'echo',19:'echo',22:'echo',23:'echo'};
export const firstTalentArt=p=>talentArts[p.traits.find(id=>talentArts[id])] || null;
export const hasTalentArt=(p,k)=>p.traits.some(id=>talentArts[id]===k);
export function initialArts(p,job) {
  return [firstTalentArt(p),job.skill??null,null,null,null];
}
export function syncTalentArts(p) {
  const a=p.career;
  if(!a?.slots || a.legacyBasics) return;
  for(const i of bindingKeys.keys()) {
    const k=baseArt(a,i);
    if((k==='echo' || k==='sprint') && !hasTalentArt(p,k)) setBaseArt(a,i,null);
  }
}
export function expandSlots(a) {
  if(a.slots.length!==2) return;
  // 舊版交付過的通用技能及其配置，只由原角色保留。
  a.legacyBasics=true;
  a.slots.push(null,null,null);
}
