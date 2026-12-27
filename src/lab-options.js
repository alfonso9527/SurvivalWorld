import { fullTrialLegion } from './legion-formation.js';
import { godOf, godForms } from './divine-data.js';
import { raidSets, raidPools } from './raid-gear.js';
import { raidRooms } from './raid-rooms.js';
import { receiveRaidItem, toggleGear, equippedItem } from './equipment.js';
import { reaperMana, legionLimit } from './reaper-data.js';
import { keepSoul, soulLoad, soulCount, soulUpkeep } from './legion.js';
import { soulBook, soulSpec, soulWeight } from './soul-index.js';
import { bloodCap } from './blood-data.js';
import { starChoice } from './star-armor.js';

export function fitLabSet(p,set) {
  if(!Object.hasOwn(raidSets,set)) return false;
  for(const item of raidPools[9]) if(item.set===set) {
    if(!p.raidGear?.owned.includes(item.id)) receiveRaidItem(p,item);
    if(equippedItem(p,item.slot)!==item.id) toggleGear(p,item.id);
  }
  p.hp=p.max;
  if(p.legion) p.legion.mp=reaperMana(p);
  if(p.blood) p.blood.pool=bloodCap(p);
  return true;
}
// 只在隔離試打頁建立臨時名單。先完成新名單再替換，避免無效輸入清掉原隊伍。
export function deployLab(lab,kind,count) {
  const p=lab.state.hero;
  if(!p.legion || lab.run || !Number.isSafeInteger(count) || count<0 || count>legionLimit(p)) return false;
  const a={...p.legion,rows:[],guard:0,seq:0,seen:[],souls:[]},test={...p,legion:a};
  if(kind==='mix' && count===legionLimit(p)) {
    if(!fullTrialLegion(test)) return false;
    p.legion=test.legion;
    return true;
  }
  if(kind==='mix') {
    if(count) {
      if(count<116) return false;
      keepSoul(test,soulSpec({kind:'king',big:true,duel:true},0),1,true);
      keepSoul(test,soulSpec({},8,true),1,true);
      keepSoul(test,soulSpec({kind:'ape',big:true},9),3,true);
      const left=count-soulLoad(a);
      if(left && !keepSoul(test,soulSpec({kind:'lynx'},9),left,true)) return false;
    }
  } else {
    const spec=soulBook().find(d=>d.id===kind);
    if(!spec || !count || !keepSoul(test,spec,count,true)) return false;
  }
  p.legion=a;
  return true;
}
export function labFormation(p) {
  if(p.divine) return godOf(p).name+'・'+godForms[p.divine.form];
  const a=p.legion;
  return a?a.rows.filter(r=>r.out).map(r=>r.d.name+' × '+r.n).join('、')||'單人':'';
}
function setupSelect(key,name,values,current) {
  return '<label>'+name+'<select id="'+key+'">'+values.map(([id,n])=>
    '<option value="'+id+'"'+(id===current?' selected':'')+'>'+n+'</option>').join('')+'</select></label>';
}
export function labOptions(lab) {
  const p=lab.state.hero,a=p.legion;
  const controls=setupSelect('testRoom','首領',raidRooms.map((o,i)=>[i,i+' 階 '+o.name]),lab.room)+
    setupSelect('testSet','九階六件裝備',Object.entries(raidSets).map(([k,s])=>[k,s.name]),lab.set);
  let army='';
  if(a) {
    const rows=[[0,'單人'],[122,'小隊'],[1000,'千槽'],[18000,'萬八槽'],[30900,'十王滿編']];
    const kinds=soulBook().map(o=>[o.id,o.name+' · '+o.tier+' 階 · '+soulWeight(o)+' 槽']);
    const load=soulLoad(a,true);
    army='<div class="armySetup"><b>軍團　'+soulCount(a)+' 隻 · '+load+' / '+legionLimit(p)+' 槽</b>'+
      '<small>維持 '+Number((load*soulUpkeep(false)).toFixed(2))+' MP／秒</small><div>'+
      rows.map(([n,label])=>'<button data-act="lab-army-'+n+'">'+label+'</button>').join('')+'</div>'+
      '<p>'+labFormation(p)+'</p><details><summary>單一物種試打</summary><div class="testPick">'+
      setupSelect('testKind','物種',kinds,kinds[0][0])+
      '<label>隻數<input id="testCount" type="number" min="1" max="30900" step="1" value="1"></label>'+
      '<button data-act="lab-apply">更換軍團</button></div>同種首領限一隻，換隊不改技能及配點。</details></div>';
  }
  return '<div class="testPick">'+controls+'</div>'+starChoice(lab.deep,true)+army;
}
export function scoreBreakdown(r) {
  const b=r.sources;
  if(!b) return '';
  const parts=[['hero','本體'],['spirit',r.id==='divine'?'神力追擊':'召喚物／軍團'],['status','持續傷害'],['finish',r.id==='divine'?'斬殺':'終焉結算']];
  return '<div class="sourceBars">'+parts.filter(([k])=>b[k]>0).map(([k,title])=>{
    const pct=100*b[k]/Object.values(b).reduce((n,x)=>n+x,0);
    return '<div><span>'+title+'</span><meter value="'+Math.min(100,pct)+'" max="100"></meter><b>'+Math.round(b[k]).toLocaleString('zh-TW')+' · '+pct.toFixed(1)+'%</b></div>';
  }).join('')+'</div>';
}
