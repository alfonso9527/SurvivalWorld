import { gearIcon } from '../assets/gear-icons.js';
import { gearSlots, gearItems, gearLabels, gearBonus, gearText, slotItems, equippedItem } from './equipment.js';
import { saveGear, quote, MATERIALS } from './workshop.js';
import { makeLook } from './fashion.js';
import { mannequin } from './fashion-ui.js';

export function setupEquipment(s,write,onSuccess) {
  const content=document.getElementById('content');
  let slot='weapon',plain=false;
  function render(message='') {
    const p=s.hero;
    const slots=Object.entries(gearSlots).map(([k,label])=>{
      const key=equippedItem(p,k);
      return '<button data-act="gear-slot-'+k+'" aria-pressed="'+(slot===k)+'"><canvas width="24" height="24" data-icon="'+k+'"></canvas>'+
        '<span>'+label+'</span><b>'+(key?gearItems[key].name:'空欄')+'</b></button>';
    }).join('');
    const choices=slotItems(slot).map(id=>{
      const item=gearItems[id],owned=p.owned[id],on=p.wear[id];
      const {cost,reason}=quote(s,id);
      const price=Object.entries(cost).map(([k,n])=>MATERIALS[k]+' '+s.home[k]+'/'+n).join('　');
      const label=on?'卸下':owned?(equippedItem(p,slot)?'替換':'穿戴'):'製作並穿戴';
      return '<div class="gearItem'+(on?' worn':'')+'"><canvas width="24" height="24" data-piece="'+id+'"></canvas>'+
        '<div><b>'+item.name+'</b><strong>'+gearText(id)+'</strong><small>'+
        (owned?(on?'穿戴中':'已擁有'):price+(reason?' · '+reason:''))+'</small></div>'+
        '<button class="do" data-act="gear-'+(owned?'wear-':'make-')+id+'"'+(!owned && reason?' disabled':'')+'>'+label+'</button></div>';
    }).join('');
    const stats=Object.entries(gearLabels).map(([key,label])=>{
      const value=gearBonus(p,key);
      return value?'<span>'+label+' <b>+'+value+'</b></span>':'';
    }).join('');
    content.innerHTML='<div class="gearGrid"><div class="gearDisplay"><canvas id="gearModel" width="104" height="96"></canvas>'+
      '<div><b>倖存者 '+p.id+'</b><small>'+(plain?'預覽裝備原貌':'顯示目前穿搭')+'</small>'+
      '<button class="do" data-act="gear-plain">'+(plain?'顯示時裝':'隱藏時裝預覽')+'</button></div></div>'+
      '<div><div class="gearSlots">'+slots+'</div><div class="gearChoices">'+choices+'</div></div></div>'+
      '<section class="gearTotals"><b>裝備加成</b>'+(stats||'尚未穿戴裝備')+'</section>'+
      '<div role="status" class="gearMessage">'+(message||'每欄擇一。時裝可以蓋住裝備外觀，兩者加成各自生效。')+'</div>'+
      '<div class="quick"><button class="do" data-act="tab-craft">工坊與工作台</button><button class="do" data-act="tab-fashion">時裝商店</button></div>'+
      '<p>打怪可撿裝備，安全層找鐵匠鋪購買，或在電梯安置工作台後製作。數值與配方供試玩。角色死亡或重新創角會失去裝備，永久衣櫃保留。</p>';
    mannequin(document.getElementById('gearModel'),p,plain?makeLook():p.look);
    for(const canvas of content.querySelectorAll('[data-icon]')) {
      const k=canvas.dataset.icon;
      gearIcon(canvas,k,equippedItem(p,k));
    }
    for(const canvas of content.querySelectorAll('[data-piece]')) gearIcon(canvas,slot,canvas.dataset.piece);
  }
  function act(command) {
    const [task,id]=command.split('-');
    if(task==='plain') plain=!plain;
    else if(task==='slot' && Object.hasOwn(gearSlots,id)) slot=id;
    else if((task==='wear'||task==='make') && slotItems(slot).includes(id)) {
      if(!saveGear(s,id,task==='make',write)) return render('未能完成，已保留原本的材料與裝備。');
      onSuccess();
      return render(gearItems[id].name+(s.hero.wear[id]?'已穿戴':'已卸下'));
    } else return;
    render();
  }
  render();
  return {act};
}
