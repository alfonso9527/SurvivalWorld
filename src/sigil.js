// 裂隙星印是獨立的角色飾物，保留原有六個裝備欄和套裝計算。數值暫供試玩。
export const sigilTypes=['翠羽','爐心','星冕'];
export const sigilGrades=['稀有','史詩','傳說'];
export const sigilStats=['speed','reach','haul','guard'];
const sigilValue=[4,3,6,1];
const sigilLabel=['移速','拾取範圍','搬運移速','怪物減傷'];
export const sigilLimit=12;
export function validSigils(v) {
  if(v===undefined) return true;
  const nat=x=>Number.isSafeInteger(x) && x>=0;
  return !!v && nat(v.dust) && nat(v.serial) && nat(v.on) && Array.isArray(v.items) &&
    v.items.length<=sigilLimit && v.items.every(a=>a && nat(a.id) && a.id>0 && a.id<=v.serial &&
      nat(a.family) && a.family<3 && nat(a.grade) && a.grade<3 && nat(a.main) && a.main<4 &&
      nat(a.sub) && a.sub<4 && a.sub!==a.main && nat(a.level) && a.level<=3 && typeof a.awake==='boolean') &&
    new Set(v.items.map(a=>a.id)).size===v.items.length && (!v.on || v.items.some(a=>a.id===v.on));
}
function sigilAmount(a,k) {
  return a.main===k?sigilValue[k]*(1+a.grade+a.level):a.awake && a.sub===k?sigilValue[k]*(1+a.grade):0;
}
export function sigilBonus(p,key) {
  const v=p.sigils;
  if(!v?.on) return 0;
  const a=v.items.find(o=>o.id===v.on);
  return a?sigilAmount(a,sigilStats.indexOf(key)):0;
}
export const sigilName=a=>sigilGrades[a.grade]+' · '+sigilTypes[a.family]+'星印 +'+a.level;
export function sigilText(a) {
  return sigilLabel[a.main]+' +'+sigilAmount(a,a.main)+'　'+(a.awake?sigilLabel[a.sub]+' +'+sigilAmount(a,a.sub):'潛能未鑑定');
}
export function sigilDiff(a,old) {
  return sigilLabel.map((n,i)=>{
    const d=sigilAmount(a,i)-(old?sigilAmount(old,i):0);
    return d?n+(d>0?' +':' ')+d:'';
  }).filter(Boolean).join('、')||'能力相同';
}
// 地圖種子決定兩個詞條，不消耗戰鬥或開箱亂數。背包滿時仍原地保留寶物。
export function grantSigil(p,seed,family,secret) {
  const v=p.sigils??={items:[],serial:0,on:0,dust:0};
  if(v.items.length>=sigilLimit || v.serial>=Number.MAX_SAFE_INTEGER) return '';
  const main=(seed>>>5)%4,sub=(main+1+(seed>>>12)%3)%4;
  const grade=secret?2:(seed>>>16)%3===0?1:0;
  const item={id:++v.serial,main,sub,grade,family,level:0,awake:false};
  v.items.push(item);
  if(!v.on) v.on=item.id;
  v.dust=Math.min(Number.MAX_SAFE_INTEGER,v.dust+4);
  return sigilName(item)+(v.on===item.id?' · 自動裝上':'')+' · 星砂 +4';
}
export function sigilChange(s,command,write) {
  const match=/^sigil-(equip|raise|wake|scrap)-(\d+)$/.exec(command);
  if(!match || !s.hero.sigils || s.dead || s.travel || s.duel) return '';
  const v=structuredClone(s.hero.sigils),a=v.items.find(o=>o.id===Number(match[2]));
  if(!a) return '';
  const op=match[1];
  let text='';
  if(op==='equip') {
    v.on=v.on===a.id?0:a.id;text=v.on?'已穿戴 '+sigilName(a):'已卸下星印';
  } else if(op==='scrap') {
    if(v.on===a.id || v.dust>Number.MAX_SAFE_INTEGER-3) return '';
    v.items=v.items.filter(o=>o!==a);v.dust+=1+a.grade;
    text='分解完成 · 星砂 +'+(1+a.grade);
  } else {
    const cost=op==='wake'?2:a.level+1;
    if(op==='wake'?a.awake:a.level>=3) return '';
    if(v.dust<cost) return '星砂不足，挑戰裂隙或分解備用星印取得。';
    v.dust-=cost;
    if(op==='wake') a.awake=true;else a.level++;
    text=sigilName(a)+'　'+sigilText(a);
  }
  if(!write({...s,hero:{...s.hero,sigils:v}})) return '儲存失敗，星砂與星印維持原狀。';
  s.hero.sigils=v;return text;
}
