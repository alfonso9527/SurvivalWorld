import { changePartner } from './partners.js';
import { lockedItem } from './partner-data.js';
import { equipmentSections, paintSections } from './companion-ui.js';
import { sigilPanel } from './sigil-ui.js';
import { sigilChange } from './sigil.js';
import { raidWardrobe } from './raid-ui.js';
import { gearIcon } from '../assets/gear-icons.js';
import { gearContrast, gearSlots, gearItems, gearName, gearLabels, gearBonus, gearText, slotItems, equippedItem } from './equipment.js';
import { saveGear, quote, MATERIALS } from './workshop.js';
import { raidItems, raidStats, raidSets, raidItemText } from './raid-gear.js';
import { makeLook } from './fashion.js';
import { mannequin } from './fashion-ui.js';

function gearLock(p,id){
  return '<button class="palLock" data-act="gear-lock-'+id+'" aria-pressed="'+lockedItem(p,id)+'">'+(lockedItem(p,id)?'已鎖定':'鎖定')+'</button>';
}
function raidChoices(p,slot) {
  return (p.raidGear?.owned||[]).map(id=>raidItems[id]).filter(o=>o.slot===slot).sort((a,b)=>b.tier-a.tier).map(o=>{
    const on=equippedItem(p,slot)===o.id,set=raidSets[o.set];
    return '<div class="gearItem'+(on?' worn':'')+'"><canvas width="24" height="24" data-piece="'+o.id+'"></canvas>'+
      '<div><b style="color:'+set.color+'">'+o.name+'</b><strong>'+raidItemText(o)+'</strong>'+
      '<small>'+set.label+' · 目前穿戴 '+(raidStats(p).counts[o.set]||0)+' 件</small>'+gearLock(p,o.id)+'</div>'+
      '<button class="do" data-act="gear-wear-'+o.id+'">'+(on?'卸下':equippedItem(p,slot)?'替換':'穿戴')+'</button></div>';
  }).join('');
}
export function setupEquipment(s,write,onSuccess,initial='weapon') {
  const content=document.getElementById('content');
  let slot=Object.hasOwn(gearSlots,initial)?initial:'weapon',plain=false,confirmId=0;
  function render(message='') {
    const nav=equipmentSections('body');
    const p=s.hero;
    const slots=Object.entries(gearSlots).map(([k,label])=>{
      const key=equippedItem(p,k);
      return '<button data-act="gear-slot-'+k+'" aria-pressed="'+(slot===k)+'"><canvas width="24" height="24" data-icon="'+k+'"></canvas>'+
        '<span>'+label+'</span><b>'+(key?gearName(key).split(' · ')[0]:'空欄')+'</b></button>';
    }).join('');
    const choices=raidChoices(p,slot)+slotItems(slot).map(id=>{
      const item=gearItems[id],owned=p.owned[id],on=p.wear[id];
      const {cost,reason}=quote(s,id);
      const price=Object.entries(cost).map(([k,n])=>MATERIALS[k]+' '+s.home[k]+'/'+n).join('　');
      const label=on?'卸下':owned?(equippedItem(p,slot)?'替換':'穿戴'):'查看配方';
      return '<div class="gearItem'+(on?' worn':'')+'"><canvas width="24" height="24" data-piece="'+id+'"></canvas>'+
        '<div><b>'+item.tier+'階 '+item.name+'</b><strong>'+gearText(id)+'</strong><small>'+
        (owned?(on?'穿戴中':'已擁有'):price+(reason?' · '+reason:''))+'</small>'+(owned?gearLock(p,id):'')+'</div>'+
        '<button class="do" data-act="gear-'+(owned?'wear-':'make-')+id+'"'+(!owned && reason?' title="'+reason+'"':'')+'>'+label+'</button></div>';
    }).join('');
    const stats=Object.entries(gearLabels).map(([key,label])=>{
      const value=gearBonus(p,key);
      return value?'<span>'+label+' <b>+'+value+'</b></span>':'';
    }).join('');
    content.innerHTML=nav+(p.divine?'<p class="portGearNote">請神使 · 已取得的 0～9 階裝備皆可穿戴，六個部位可跨階混搭。</p>':'')+sigilPanel(p,confirmId)+'<div class="gearGrid"><div class="gearDisplay"><canvas id="gearModel" width="104" height="96"></canvas>'+
      '<div><b>倖存者 '+p.id+'</b><small>'+(plain?'預覽裝備原貌':'顯示目前穿搭')+'</small>'+
      '<button class="do" data-act="gear-plain">'+(plain?'顯示時裝':'隱藏時裝預覽')+'</button></div></div>'+
      '<div><div class="gearSlots">'+slots+'</div><div class="gearChoices">'+choices+'</div></div></div>'+
      '<section class="gearTotals"><b>裝備加成</b>'+(stats||(raidStats(p).life?'套裝屬性見下方':'尚未穿戴裝備'))+'</section>'+raidWardrobe(p)+
      '<div role="status" class="gearMessage">'+(message||'每欄擇一。時裝可以蓋住裝備外觀，兩者加成各自生效。')+'</div>'+
      '<div class="quick"><button class="do" data-act="tab-craft">工坊與工作台</button><button class="do" data-act="tab-fashion">時裝商店</button></div>'+
      '<p>卸下後到背包存入倉庫，下一位角色可繼承。</p>';
    for(const item of content.querySelectorAll('.gearItem')){
      const id=item.querySelector('[data-piece]').dataset.piece;
      item.dataset.tip=gearName(id);
      item.dataset.info=gearContrast(p,id);
      item.dataset.tier=(raidItems[id]??gearItems[id]).tier;
      item.tabIndex=0;
      if(!item.classList.contains('worn')){
        const line=document.createElement('small');
        line.className='compareGear';line.textContent=item.dataset.info;
        item.querySelector('div').append(line);
      }
    }
    paintSections(content);
    mannequin(document.getElementById('gearModel'),p,plain?makeLook():p.look);
    for(const canvas of content.querySelectorAll('[data-icon]')) {
      const k=canvas.dataset.icon;
      gearIcon(canvas,k,equippedItem(p,k));
    }
    for(const canvas of content.querySelectorAll('[data-piece]')) gearIcon(canvas,slot,canvas.dataset.piece);
  }
  function act(command) {
    const [task,id,n]=command.split('-');
    const approved=confirmId;
    confirmId=0;
    if(task==='lock'){
      const result=changePartner(s,'lock',id,write);
      return render(result?'已更新同款裝備保護':'無法儲存');
    }
    if(task==='sigil') {
      if(id==='ask') confirmId=Number(n);
      if(id==='scrap' && approved!==Number(n)) return;
      const msg=sigilChange(s,command,write);
      render();
      document.getElementById('feedback').textContent=msg;
      return;
    }
    if(task==='plain') plain=!plain;
    else if(task==='slot' && Object.hasOwn(gearSlots,id)) slot=id;
    else if(task==='wear' && (slotItems(slot).includes(id) || raidItems[id]?.slot===slot)) {
      if(!saveGear(s,id,false,write)) return render('未能完成，已保留原本的材料與裝備。');
      onSuccess();
      return render(gearName(id)+(equippedItem(s.hero,slot)===id?'已穿戴':'已卸下'));
    } else return;
    render();
  }
  render();
  return {act};
}
