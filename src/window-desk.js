import { gearIcon } from '../assets/gear-icons.js';
import { drawWarehouseItem } from '../assets/warehouse-icons.js';
import { mannequin } from './fashion-ui.js';
import { gearItems, gearSlots, gearName, equippedItem } from './equipment.js';
import { raidItems } from './raid-gear.js';
import { carriedCounts, lockerItem } from './locker.js';
import { provisions } from './provision-data.js';
import { mappedKey } from './action-keys.js';
import { brokerSite } from './recycling.js';

const sheetPages=['inventory','gear','home','craft','arts'];
const movablePages=[...sheetPages,'broker','talents','map','character','pause','provisions'];
export const softWindow=name=>!name || sheetPages.includes(name);
export function windowPoint(w,h,width,height,x,y){
  return [Math.round(Math.max(0,w-width)*Math.min(1,Math.max(0,x))),Math.round(Math.max(0,h-height)*Math.min(1,Math.max(0,y)))];
}
export function gameWindows(device,{state,page,blocked,close,pin,menu,wear,meal,feedback}){
  const {profile,write}=device;
  const get=k=>document.getElementById(k),modal=get('modal'),side=get('pairEquip'),mini=get('fieldPocket');
  let paired=false,pinned='',moving=null,last='',timer=0;
  function place(node,id){
    const pos=profile.pos[id];
    const free=innerWidth>760 && innerHeight>530;
    if(!pos || !free || node===modal && !movablePages.includes(id)){
      for(const k of ['inset','margin'])node.style.removeProperty(k);
      return;
    }
    const [x,y]=windowPoint(innerWidth,innerHeight,node.offsetWidth,node.offsetHeight,...pos);
    node.style.inset=y+'px auto auto '+x+'px';node.style.margin='0';
  }
  function fit(){
    if(moving)return;
    if(modal.open)place(modal,page());
    if(!mini.hidden)place(mini,'mini');
  }
  function draggable(node,handle){
    handle.addEventListener('pointerdown',e=>{
      if(e.button!==0 || !e.isPrimary || e.target.closest('a,button,input') || innerWidth<=760 || innerHeight<=530 ||
        node===modal && !movablePages.includes(page()))return;
      const r=node.getBoundingClientRect();
      moving={id:e.pointerId,key:node===modal?page():'mini',dx:e.clientX-r.left,dy:e.clientY-r.top};
      handle.setPointerCapture(e.pointerId);e.preventDefault();
    });
    handle.addEventListener('pointermove',e=>{
      if(!moving||moving.id!==e.pointerId)return;
      const w=Math.max(1,innerWidth-node.offsetWidth),h=Math.max(1,innerHeight-node.offsetHeight);
      profile.pos[moving.key]=[Math.max(0,Math.min(1,(e.clientX-moving.dx)/w)),Math.max(0,Math.min(1,(e.clientY-moving.dy)/h))];
      place(node,moving.key);
    });
    handle.addEventListener('lostpointercapture',e=>{if(moving?.id===e.pointerId){moving=null;write();fit();}});
  }
  draggable(modal,modal.querySelector('.menuHeading'));draggable(mini,mini.querySelector('.miniHead'));
  window.addEventListener('resize',fit);
  const resize=new ResizeObserver(fit);resize.observe(modal);resize.observe(mini);
  get('deskClose').onclick=close;
  get('deskHelp').onclick=()=>{
    const tip=get('featureTip');
    if(tip.hidden)return menu('help');
    if(tip.classList.toggle('wantHelp')){const d=tip.querySelector('details');if(d)d.open=true;}
  };
  get('deskPin').onclick=()=>{pinned=page();last='';pin();};
  get('deskPair').onclick=()=>{
    paired=page()==='gear'||!paired;
    if(page()==='gear')menu('inventory');
    else sync();
  };
  function outfit(root,p){
    root.innerHTML='<canvas class="dressDoll" width="104" height="96" aria-label="目前穿搭"></canvas>'+
      Object.entries(gearSlots).map(([id,label])=>{
        const key=equippedItem(p,id);
        const title=label+' · '+(key?gearName(key):'空欄');
        return '<button type="button" data-worn="'+id+'" data-tip="'+title+'" data-info="點選查看同部位裝備" title="'+title+'"><canvas width="24" height="24"></canvas>'+label+'</button>';
      }).join('');
    mannequin(root.firstChild,p,p.look);
    for(const btn of root.querySelectorAll('[data-worn]'))gearIcon(btn.firstChild,btn.dataset.worn,equippedItem(p,btn.dataset.worn));
  }
  function sync(){
    const id=page(),sheet=sheetPages.includes(id)&&!blocked(),pair=sheet && id==='inventory' && paired;
    modal.classList.toggle('gameSheet',sheet);modal.classList.toggle('hasPair',pair);
    modal.classList.toggle('moveSheet',movablePages.includes(id));
    side.hidden=!pair;
    if(pair)outfit(side.querySelector('.outfit'),state.hero);
    get('deskPair').hidden=!['inventory','gear'].includes(id);
    get('deskPair').textContent=pair?'收合裝備':'雙窗';
    get('deskPair').setAttribute('aria-pressed',String(pair));
    get('deskPin').hidden=!['inventory','gear'].includes(id);
    get('deskSalvage').hidden=id!=='gear'||brokerSite(state)!=='bench';
    get('deskCaption').textContent=({inventory:'單擊選取 · 雙擊使用 · 拖曳整組',gear:'雙擊穿脫　·　移入比較',arts:'拖曳招式到快捷格，或展開後按鍵',craft:'點選配方　·　按 '+mappedKey('KeyB')+' 查看背包',home:'按 '+mappedKey('Equal')+' 開工坊'})[id]??'';
    if(!pair)side.querySelector('.outfit').replaceChildren();
    if(!id){get('featureTip').classList.remove('wantHelp');modal.style.removeProperty('inset');modal.style.removeProperty('margin');}
    fit();
  }
  function goSlot(btn){
    const id=btn.dataset.worn;
    menu('gear');
    if(page()==='gear')modal.querySelector('[data-act="gear-slot-'+id+'"]')?.click();
  }
  side.onclick=e=>{
    const btn=e.target.closest('[data-worn]');
    if(btn)goSlot(btn);
  };
  mini.onclick=e=>{
    if(e.target.closest('[data-unpin]')){pinned='';mini.hidden=true;return;}
    if(e.target.closest('[data-expand]'))return menu(pinned);
    const btn=e.target.closest('[data-worn]');
    if(btn)return goSlot(btn);
    const item=e.target.closest('[data-field-item]');
    if(item)menu('inventory');
  };
  function tick(visible,now,p){
    if(!visible||!pinned){mini.hidden=true;return;}
    if(now<timer&&!mini.hidden)return;
    timer=now+280;
    const bag=pinned==='inventory',items=bag?[...carriedCounts(p)].slice(0,12):[];
    const sig=JSON.stringify([pinned,items,p.wear,p.raidGear?.wear,p.look,p.id]);
    mini.hidden=false;
    if(sig===last)return;
    last=sig;
    mini.querySelector('strong').textContent=bag?'隨身物資':'穿戴中';
    const body=mini.querySelector('section');
    body.className=bag?'miniStock':'outfit';
    if(!bag)outfit(body,p);
    else{
      body.innerHTML=items.map(([id,n])=>'<button data-field-item="'+id+'" title="'+lockerItem(id)[0]+'"><canvas width="32" height="32"></canvas><b>'+n+'</b></button>').join('')||'<small>背包空空</small>';
      for(const c of body.querySelectorAll('canvas'))drawWarehouseItem(c,c.parentNode.dataset.fieldItem);
    }
    fit();
  }
  modal.addEventListener('dblclick',e=>{
    if(page()!=='gear'||blocked()||e.target.closest('button'))return;
    e.target.closest('.gearItem')?.querySelector('[data-act^="gear-wear-"]')?.click();
  });
  function quickUse(slot){
    if(page()!=='inventory'||blocked()||!slot.closest('[data-side=pack]'))return;
    const id=slot.dataset.item;
    if(gearItems[id]||raidItems[id])return {label:'穿戴',run:()=>wear(id)};
    if(provisions[id]&&!slot.dataset.act?.startsWith('meal-'))
      return {label:provisions[id].beverage||id==='water'?'飲用':'食用',run:()=>meal(id)};
  }
  // 單擊只改選取。選取後立即顯示操作列，不計時，也不推測玩家是否想存入。
  function useSlot(e,slot,transfer){
    if(!e.detail||e.shiftKey){if(e.detail<=1)transfer();return;}
    const use=quickUse(slot),rack=slot.closest('.bagPair');
    if(!rack||blocked())return;
    if(e.detail===2){if(use)use.run();else transfer();return;}
    if(e.detail!==1)return;
    rack.querySelector('.pickedItem')?.classList.remove('pickedItem');
    slot.classList.add('pickedItem');
    let bar=rack.parentElement.querySelector('.bagCommand');
    if(!bar){bar=document.createElement('div');bar.className='bagCommand';rack.after(bar);}
    bar.replaceChildren(slot.dataset.tip);
    const add=(label,fn)=>{
      const b=document.createElement('button');b.textContent=label;b.className='do';b.type='button';
      b.onclick=()=>{if(slot.isConnected && page()==='inventory' && !blocked())fn();};
      bar.append(b);
    };
    if(use)add(use.label,use.run);
    if(slot.dataset.act)add(slot.dataset.op,transfer);
    else if(!use)feedback(slot.dataset.op);
  }
  return {sync,fit,tick,useSlot,quickUse};
}
