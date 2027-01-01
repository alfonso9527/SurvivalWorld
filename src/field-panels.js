import { kitPosition, fieldChange, fieldGear } from './field-kit.js';
import { uiGlyph, artGlyph } from '../assets/interface-icons.js';
import { drawWarehouseItem } from '../assets/warehouse-icons.js';
import { gearIcon } from '../assets/gear-icons.js';
import { mannequin } from './fashion-ui.js';
import { abilityNames, attributeValue, pointsLeft } from './attributes.js';
import { carriedCounts, lockerItem } from './locker.js';
import { warehouseCounts } from './warehouse.js';
import { canOpenChest } from './inventory.js';
import { stockPage, stockTypes, visibleStock } from './inventory-ui.js';
import { provisions } from './provision-data.js';
import { provisionReason } from './kitchen.js';
import { itemDetails, expiryTip } from './item-tip.js';
import { gearName, gearSlots, equippedItem, gearContrast } from './equipment.js';
import { raidStats } from './raid-gear.js';
import { lockedItem } from './partner-data.js';
import { bindingKeys } from './skill-bar.js';
import { ART, JOBS, artTitle, known, equippedArt, prayerSlot, recharge } from './careers.js';
import { basicAttack } from './job-combat.js';
import { mappedKey } from './action-keys.js';

const panelTypes={inventory:['背包','KeyB'],gear:['裝備','Minus'],character:['角色','KeyC'],arts:['技能','KeyV']};
const fieldSlots=[5,0,1,2,3,4];
const drawerTab=(type,label,on)=>'<button data-show="'+type+'" aria-pressed="'+on+'">'+uiGlyph(type)+label+'</button>';
const tileInk=['#65e8c2','#ffc36d','#85c9ff','#d5b4ff','#ff989b','#a2d8ff'];
export function fieldPanels(device,{read,allow,ready,detail,write,play,note,bind,quick}){
  const root=document.getElementById('fieldPanels'),windows=new Map(),profile=device.profile;
  const small=()=>innerWidth<760||innerHeight<515;
  let front=0,motion=null,drag=null,chosen=null,part='weapon',spell='',category=0,sorted=false;
  let heroX=null,anchor=null,lastCheck=0,stamp='',serial=0;
  const pages=[0,0];
  const zone=name=>windows.get(name)?.querySelector('.fieldBody');
  const row=(word,act)=>'<button data-op="'+act+'">'+word+'</button>';
  const useable=id=>Object.hasOwn(provisions,id)||id==='kits'||id==='antidotes';
  const itemAction=id=>fieldGear(id)?'wear':Object.hasOwn(provisions,id)?'meal':useable(id)?'quick':'';
  function shelf(s,out){
    const all=out?warehouseCounts(s.home):carriedCounts(s.hero),which=Number(out);
    const stock=stockPage(visibleStock(all,{category,sorted}),pages[which]);
    pages[which]=stock.page;
    const page=stock.pages>1?'<button data-turn="-1" '+(!stock.page?'disabled':'')+'>‹</button>'+(stock.page+1)+'/'+stock.pages+'<button data-turn="1" '+(stock.page+1===stock.pages?'disabled':'')+'>›</button>':'';
    return '<section data-shelf="'+which+'"><div class="rackTitle">'+uiGlyph(out?'home':'inventory')+(out?'電梯倉庫':'隨身物資')+'<small>'+stock.used+' 格</small>'+page+'</div><div class="rackGrid">'+stock.cells.map(({id,index,qty})=>{
      const name=lockerItem(id)[0],tier=fieldGear(id)?.tier;
      return '<button draggable="true" data-stock="'+id+'" data-index="'+index+'" aria-pressed="false" title="'+name+' × '+qty+'" aria-label="'+name+' × '+qty+'"'+(tier!=null?' data-tier="'+tier+'"':'')+'><canvas width="32" height="32"></canvas><b>'+qty+'</b>'+(lockedItem(s.hero,id)?'<i>◆</i>':'')+'</button>';
    }).join('')+'<i></i>'.repeat(12-stock.cells.length)+'</div></section>';
  }
  function pack(s){
    const home=canOpenChest(s);
    return '<div class="fieldFilters">'+stockTypes.map((n,i)=>'<button data-group="'+i+'" aria-pressed="'+(i===category)+'">'+n+'</button>').join('')+
      '<button data-sort aria-pressed="'+sorted+'" title="依類別與數量整理">整理</button></div>'+shelf(s,false)+(home?shelf(s,true):'')+
      '<div class="fieldSelect" role="status"></div>';
  }
  function describe(s){
    const body=zone('inventory');
    if(!body)return;
    const dest=body.querySelector('.fieldSelect');
    const cells=[...body.querySelectorAll('[data-stock]')];
    const cell=cells.find(b=>chosen && b.dataset.stock===chosen.id&&Number(b.dataset.index)===chosen.index&&!!Number(b.closest('[data-shelf]').dataset.shelf)===chosen.out);
    for(const b of cells)b.setAttribute('aria-pressed',String(b===cell));
    if(!cell){
      chosen=null;
      dest.innerHTML='<small>點物品看用途 · 雙擊使用 · 拖曳存取</small>';
      return;
    }
    const {id,out}=chosen,home=canOpenChest(s),op=itemAction(id);
    const info=fieldGear(id)?gearContrast(s.hero,id):[itemDetails(id),expiryTip(out?s.home:s.hero,id)].filter(Boolean).join(' · ');
    dest.innerHTML='<b>'+lockerItem(id)[0]+'</b><small>'+info+'</small><div class="fieldOps">'+
      (!out&&op?row(op==='wear'?'穿戴':op==='meal'?(id==='water'||provisions[id].beverage?'飲用':'食用'):'使用',op):'')+
      (home?row(out?'取出':'存入','transfer')+row('整組','all'):'')+'</div>';
  }
  function outfit(p){
    const owned=[...Object.keys(p.owned).filter(k=>p.owned[k]),...(p.raidGear?.owned||[])].filter(id=>fieldGear(id)?.slot===part);
    const info=raidStats(p);
    return '<div class="fieldSuit"><canvas width="112" height="108" data-doll></canvas>'+
      Object.entries(gearSlots).map(([slot,n])=>{
        const id=equippedItem(p,slot);
        return '<button data-wear-slot="'+slot+'" aria-pressed="'+(slot===part)+'" title="'+(id?gearName(id):'空欄')+'"><canvas width="24" height="24"></canvas>'+n+'</button>';
      }).join('')+'</div><div class="fieldSet">套裝與副本加成　傷害 +'+info.power+'%　生命 +'+info.life+'</div>'+
      (owned.map(id=>{
        const on=equippedItem(p,part)===id;
        return '<button class="fieldChoice" data-piece-id="'+id+'" data-tier="'+fieldGear(id).tier+'" aria-pressed="'+on+'"><canvas width="32" height="32"></canvas><span><b>'+gearName(id)+'</b><small>'+gearContrast(p,id)+'</small></span><em>'+(on?'卸下':'穿戴')+'</em></button>';
      }).join('')||'<small>此部位還沒有裝備</small>');
  }
  function person(p){
    return '<div class="fieldHero"><canvas width="96" height="92" data-doll></canvas><div><b>'+JOBS[p.career.job].name+'</b><p>Lv. '+p.rank+'</p><strong data-hp></strong></div></div>'+
      '<div class="fieldValues">'+Object.entries(abilityNames).map(([k,n],i)=>'<span style="--ink:'+tileInk[i]+'">'+n+'<b>'+attributeValue(p,k)+'</b></span>').join('')+'</div>'+
      '<button class="fieldWide" data-expand>分配屬性　'+pointsLeft(p)+' 點　›</button>';
  }
  function skills(p){
    const ids=Object.keys(ART).filter(k=>known(p,k));
    if(!ids.includes(spell))spell='';
    return '<div class="slotStrip">'+fieldSlots.map(slot=>{
      const id=equippedArt(p,slot),n=prayerSlot(p,slot)?'燒香拜佛':id?artTitle(p,id):slot===5?basicAttack(p).name:'空位';
      return '<button title="'+n+'" aria-label="'+n+'" data-bind="'+slot+'" '+(id?'draggable="true" data-current="'+id+'"':'')+'>'+artGlyph(id||'basic',n,ART[id]?.color||'#8be6db')+'<b>'+mappedKey('Key'+bindingKeys[slot])+'</b></button>';
    }).join('')+'</div><div class="spellTip">'+(spell?'<b>'+artTitle(p,spell)+'</b>　點上方鍵位配置 '+(fieldSlots.some(i=>equippedArt(p,i)===spell)?row('卸下','clear'):''):'點招式再點鍵位 · 可拖曳至下方戰鬥列')+'</div><div class="spellTiles">'+ids.map(id=>{
      const name=artTitle(p,id),ink=ART[id].color||'#8af0df',slot=fieldSlots.find(i=>equippedArt(p,i)===id);
      return '<button draggable="true" data-spell="'+id+'" aria-pressed="'+(spell===id)+'" style="--ink:'+ink+'">'+artGlyph(id,name,ink)+'<span>'+name+'<small>冷卻 '+Number(recharge(p,id).toFixed(2))+' 秒</small></span>'+(slot!==undefined?'<b>'+mappedKey('Key'+bindingKeys[slot])+'</b>':'')+'</button>';
    }).join('')+'</div><button class="fieldWide" data-expand>技能樹與完整說明　›</button>';
  }
  function paint(name,s){
    const body=zone(name),p=s.hero,y=body.scrollTop;
    body.innerHTML=({inventory:()=>pack(s),gear:()=>outfit(p),character:()=>person(p),arts:()=>skills(p)})[name]();
    for(const c of body.querySelectorAll('canvas')){
      const b=c.parentNode.dataset;
      if(c.hasAttribute('data-doll'))mannequin(c,p,p.look);
      else if(b.wearSlot)gearIcon(c,b.wearSlot,equippedItem(p,b.wearSlot));
      else drawWarehouseItem(c,b.stock||b.pieceId);
    }
    if(name==='inventory')describe(s);
    if(name==='character')body.querySelector('[data-hp]').textContent='HP '+p.hp+' / '+p.max;
    body.scrollTop=y;
  }
  function signature(s){
    const p=s.hero,items=windows.has('inventory');
    return JSON.stringify([p.id,p.rank,p.hp>0,p.wear,p.owned,p.raidGear,p.look,p.attributes,p.career.slots,p.career.primary,p.career.styleSlots,p.divine?.form,
      items&&[...carriedCounts(p)],items&&canOpenChest(s)&&[...warehouseCounts(s.home)]]);
  }
  function refresh(){
    if(!windows.size)return;
    const s=read();stamp=signature(s);
    for(const [k,node] of windows){
      paint(k,s);
      for(const b of node.querySelectorAll('[data-show]'))b.setAttribute('aria-pressed',String(windows.has(b.dataset.show)));
    }
  }
  function fit(){
    const w=innerWidth,h=innerHeight;
    if(anchor==null)anchor=heroX;
    for(const [k,node] of windows){
      const pos=profile.pos['field'+k];
      const leftSide=k==='inventory'||k==='character',size=node.offsetWidth;
      // 靠近電梯時兩窗並排在遠端，玩家移動時不讓視窗追著滑鼠跑。
      const far=w-size-14,edge=(size+52)/w*100;
      let x=leftSide?14:far;
      if(anchor!=null && anchor<edge && leftSide)x=far-size-9;
      if(anchor!=null && anchor>100-edge && !leftSide)x=23+size;
      const offset=k==='character'||k==='arts'?42:0;
      const y=Math.max(7,Math.min(h-node.offsetHeight-144,Math.round(h*.17)+offset));
      const [left,top]=small()?[(w-node.offsetWidth)/2,6]:kitPosition(w,h,node.offsetWidth,node.offsetHeight,pos||[(x+(x>20?-offset:offset))/(w-node.offsetWidth||1),y/(h-node.offsetHeight||1)]);
      node.style.left=left+'px';node.style.top=top+'px';
    }
  }
  const arrange=()=>{if(!motion)fit();};
  const watcher=new ResizeObserver(arrange);
  function remove(name){
    const node=windows.get(name);if(!node)return;
    watcher.unobserve(node);node.remove();windows.delete(name);
    if(name==='inventory')chosen=null;
    if(name==='arts')spell='';
    if(!windows.size){front=0;anchor=null;}
    else refresh();
  }
  function reset(){
    for(const node of windows.values()){watcher.unobserve(node);node.remove();}
    windows.clear();chosen=drag=motion=anchor=null;root.classList.remove('dragging');front=0;spell='';hidePopup();
  }
  function toggle(name){
    hidePopup();
    if(windows.has(name)){remove(name);play('closeUI');return;}
    if(small())reset();
    const [label,key]=panelTypes[name];
    const node=document.createElement('section');
    node.className='fieldWindow';node.dataset.window=name;
    node.setAttribute('role','region');node.setAttribute('aria-label',label+'小窗');
    node.innerHTML='<div class="fieldHead">'+uiGlyph(name)+'<b>'+label+'</b><kbd>'+mappedKey(key)+'</kbd><small>遊戲中</small>'+
      '<button data-expand title="完整頁面" aria-label="完整頁面">⛶</button><button data-dismiss aria-label="關閉">✕</button></div>'+
      '<div class="fieldSwitch">'+Object.entries(panelTypes).map(([k,[word]])=>drawerTab(k,word,k===name)).join('')+'</div><div class="fieldBody"></div><output></output>';
    root.append(node);windows.set(name,node);node.style.zIndex=++front;
    refresh();fit();watcher.observe(node);play('openUI');
  }
  function intercept(name){
    if(!allow())return false;
    if(name==='pause'&&windows.size){
      if(!popup.hidden){hidePopup();return true;}
      remove([...windows].sort((a,b)=>Number(b[1].style.zIndex)-Number(a[1].style.zIndex))[0][0]);play('closeUI');return true;
    }
    if(!Object.hasOwn(panelTypes,name))return false;
    toggle(name);return true;
  }
  function tick(visible,now,x){
    heroX=x;
    if(!windows.size)return;
    if(!visible){reset();return;}
    if(anchor==null)fit();
    if(motion||drag||now<lastCheck)return;
    lastCheck=now+170;
    const s=read(),hp=zone('character')?.querySelector('[data-hp]');
    if(hp)hp.textContent='HP '+s.hero.hp+' / '+s.hero.max;
    if(signature(s)!==stamp){hidePopup();refresh();}
  }
  function tell(word){
    const node=[...windows.values()].sort((a,b)=>+b.style.zIndex-+a.style.zIndex)[0];
    if(!node){note(word);return;}
    const out=node.querySelector('output'),id=++serial;
    out.textContent=word;out.dataset.flash=id;
    setTimeout(()=>{if(+out.dataset.flash===id)out.textContent='';},1750);
  }
  function act(command){
    hidePopup();
    if(!allow()||!ready())return;
    if(command.op==='quick')return quick(command.id);
    const s=read();
    if(command.op==='meal'){
      const reason=provisionReason(s,'use-'+command.id);
      if(reason)return tell(reason);
    }
    const result=fieldChange(s,command,write);
    if(result){play('bank');if(command.op==='assign'||command.op==='clear')spell='';}
    refresh();tell(result||'無法操作，請確認狀態與容量');
  }
  const popup=document.createElement('div');
  popup.className='fieldPopup';popup.hidden=true;root.append(popup);
  function hidePopup(){popup.hidden=true;}
  function item(b){
    return {id:b.dataset.stock,index:Number(b.dataset.index),out:!!Number(b.closest('[data-shelf]').dataset.shelf)};
  }
  function select(b){
    chosen=item(b);describe(read());
  }
  root.oncontextmenu=e=>{
    const b=e.target.closest('[data-stock]');
    if(!b)return;
    e.preventDefault();select(b);
    popup.innerHTML=zone('inventory').querySelector('.fieldSelect').innerHTML+row('關閉','close');
    popup.hidden=false;
    popup.style.left=Math.min(e.clientX,innerWidth-popup.offsetWidth-6)+'px';
    popup.style.top=Math.min(e.clientY,innerHeight-popup.offsetHeight-6)+'px';
  };
  document.addEventListener('pointerdown',e=>{if(!popup.contains(e.target))hidePopup();},true);
  root.onclick=e=>{
    const b=e.target.closest('button');if(!b||!allow())return;
    const d=b.dataset,name=b.closest('[data-window]')?.dataset.window;
    if(d.dismiss!==undefined){play('closeUI');return remove(name);}
    if(d.expand!==undefined){reset();return detail(name);}
    if(d.show){
      const existing=windows.get(d.show);
      if(existing && d.show!==name){
        existing.style.zIndex=++front;
        play('chooseUI');return;
      }
      return toggle(d.show);
    }
    if(d.group!==undefined||d.sort!==undefined){
      if(d.sort!==undefined)sorted=!sorted;else category=+d.group;
      pages.fill(0);chosen=null;return refresh();
    }
    if(d.turn){pages[+b.closest('[data-shelf]').dataset.shelf]+=+d.turn;return refresh();}
    if(d.stock){
      select(b);
      if(e.pointerType==='touch'){
        const body=zone('inventory');
        body.scrollTop=body.scrollHeight;
      }
      if(e.shiftKey)return act({...chosen,op:'transfer',all:true});
      if(e.detail===2)return act({...chosen,op:!chosen.out&&itemAction(chosen.id)||'transfer'});
      return;
    }
    if(d.op==='close')return hidePopup();
    if(d.op==='clear')return act({op:'clear',slot:fieldSlots.find(i=>equippedArt(read().hero,i)===spell)});
    if(d.op&&chosen)return act({...chosen,op:d.op==='all'?'transfer':d.op,all:d.op==='all'});
    if(d.wearSlot){
      part=d.wearSlot;refresh();
      if(e.pointerType==='touch')zone('gear').querySelector('.fieldChoice')?.scrollIntoView({block:'nearest'});
      return;
    }
    if(d.pieceId)return act({op:b.getAttribute('aria-pressed')==='true'?'off':'wear',id:d.pieceId});
    if(d.spell){spell=spell===d.spell?'':d.spell;return refresh();}
    if(d.bind!==undefined){
      if(!spell){spell=d.current||'';return refresh();}
      return act({op:'assign',slot:+d.bind,id:spell});
    }
  };
  root.onpointerdown=e=>{
    const win=e.target.closest('.fieldWindow');if(!win)return;
    if(+win.style.zIndex!==front)win.style.zIndex=++front;
    const head=e.target.closest('.fieldHead');
    if(!head||e.target.closest('button')||e.button!==0||!e.isPrimary)return;
    const r=win.getBoundingClientRect();
    motion={win,id:e.pointerId,x:e.clientX-r.x,y:e.clientY-r.y};
    head.setPointerCapture(e.pointerId);e.preventDefault();
  };
  root.onpointermove=e=>{
    if(motion?.id!==e.pointerId)return;
    const {win,x,y}=motion,clamp=v=>Math.max(0,Math.min(1,v));
    const dx=innerWidth-win.offsetWidth,dy=innerHeight-win.offsetHeight;
    const pos=[clamp((e.clientX-x)/(dx||1)),clamp((e.clientY-y)/(dy||1))];
    if(!small())profile.pos['field'+win.dataset.window]=pos;
    win.style.left=Math.round(Math.max(0,dx)*pos[0])+'px';win.style.top=Math.round(Math.max(0,dy)*pos[1])+'px';
  };
  root.addEventListener('lostpointercapture',e=>{if(motion?.id===e.pointerId){motion=null;device.write();}});
  window.addEventListener('resize',()=>{hidePopup();if(small()&&windows.size>1)reset();else fit();});
  root.ondragstart=e=>{
    const b=e.target.closest('[draggable=true]');if(!b)return;
    drag=b.dataset.stock?item(b):{skill:b.dataset.spell||b.dataset.current};
    e.dataTransfer.setData('text/plain',drag.skill||drag.id);e.dataTransfer.effectAllowed='move';
    root.classList.add('dragging');
  };
  const destination=e=>e.target.closest('[data-shelf],[data-bind],[data-wear-slot],#bar .combatKeys button,#pocketBar [data-belt]');
  document.addEventListener('dragover',e=>{if(drag&&destination(e))e.preventDefault();});
  function stopDrag(){drag=null;root.classList.remove('dragging');}
  document.addEventListener('drop',e=>{
    if(!drag)return;
    const b=destination(e),d=b?.dataset,from=drag;stopDrag();
    if(!b||!allow())return;
    e.preventDefault();
    if(from.skill){
      const slot=d.bind!==undefined?+d.bind:fieldSlots[[...document.querySelectorAll('#bar .combatKeys button')].indexOf(b)];
      if(slot!==undefined)act({op:'assign',id:from.skill,slot});return;
    }
    if(d.belt!==undefined&&!from.out&&useable(from.id)){if(bind(+d.belt,from.id))tell('已放入道具快捷列');return;}
    if(d.wearSlot){
      if(from.out)return tell('先從倉庫取出裝備');
      if(fieldGear(from.id)?.slot!==d.wearSlot)return tell('請拖到對應部位');
      return act({...from,op:'wear'});
    }
    if(d.shelf!==undefined&&Boolean(+d.shelf)!==from.out)return act({...from,op:'transfer',all:true});
  });
  document.addEventListener('dragend',stopDrag);
  window.addEventListener('blur',()=>{hidePopup();stopDrag();});
  return {intercept,tick,reset,fit,toggle};
}
