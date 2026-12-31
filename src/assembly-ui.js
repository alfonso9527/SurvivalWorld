import { assemblyBook, assemblyParts, assemblyMatch, assemblyLayout, assemblyKeys } from './assembly.js';
import { MATERIALS, quote, hasDevice, EQUIP } from './workshop.js';
import { itemDetails } from './item-tip.js';
import { materialHelp } from './material-guide.js';
import { canOpenChest } from './inventory.js';
import { paintAssembly } from '../assets/assembly-icons.js';

const partIcon=k=>'<canvas width="32" height="32" aria-hidden="true" data-assembly-icon="'+k+'"></canvas>';
const assemblyGroup=k=>Object.keys(assemblyBook).find(name=>Object.hasOwn(assemblyBook[name],k));
const partTypes=Object.values(assemblyParts);

export function assemblyStart(s,key){
  if(!assemblyKeys.includes(key)){
    key=hasDevice(s.elevator,'bench')?'generator':'bench';
    if(hasDevice(s.elevator,key))key=assemblyKeys.find(id=>!quote(s,id).reason)??'box';
  }
  return {grid:assemblyLayout(key),category:assemblyGroup(key),part:'wood'};
}

export function editAssembly(model,cmd){
  const {grid}=model;
  const [op,arg,to]=cmd.split('-');
  if(op==='make' && assemblyKeys.includes(arg)){
    model.grid=assemblyLayout(arg);
    model.category=assemblyGroup(arg);
  }else if(op==='group' && Object.hasOwn(assemblyBook,arg))model.category=arg;
  else if(op==='part' && partTypes.includes(arg))model.part=arg;
  else if(cmd==='empty')model.grid=assemblyLayout('');
  else if(op==='cell' && /^[0-8]$/.test(arg))grid[arg]=grid[arg]?'':model.part;
  else if(op==='drop' && /^[0-8]$/.test(to)){
    if(partTypes.includes(arg)){model.part=arg;grid[to]=arg;}
    else if(/^[0-8]$/.test(arg) && grid[arg])[grid[arg],grid[to]]=[grid[to],grid[arg]];
    else return false;
  }else return false;
  return true;
}

function patternBook(s,model,selected){
  const groups=Object.keys(assemblyBook).map(label=>'<button data-act="group-'+label+'" aria-pressed="'+(model.category===label)+'">'+label+'</button>');
  const aboard=canOpenChest(s);
  const tiles=Object.keys(assemblyBook[model.category]).map(key=>{
    const {name,desc,reason:condition,sponsor}=quote(s,key);
    const reason=aboard?condition:'回電梯製作';
    const flag=!reason?'ready':reason.startsWith('缺')?'short':'locked';
    const caption=reason.startsWith('缺')?'缺材料':reason==='需先安置工作台'?'需工作台':reason==='請先放下手中家具'?'搬運中':
      reason==='先解鎖壁爐'?'未解鎖':reason || (sponsor?'委託供料':'可製作');
    return '<button type="button" class="formula '+flag+'" data-tip="'+name+'" data-info="'+desc+'" data-act="make-'+key+'" aria-pressed="'+(selected===key)+'">'+
      partIcon(key)+'<span>'+name+'<small>'+caption+'</small></span></button>';
  });
  return '<section class="patternBook" aria-label="配方簿"><div class="matHead"><strong>配方簿</strong><span>點選自動排料</span></div>'+
    '<div class="patternGroups" role="group" aria-label="配方分類">'+groups.join('')+'</div>'+
    '<div class="formulas">'+tiles.join('')+'</div></section>';
}

export function assemblyPanel(s,model){
  const action=(cmd,label)=>'<button class="do" data-act="'+cmd+'">'+label+'</button>';
  model??=assemblyStart(s);
  const key=assemblyMatch(model.grid),q=key?quote(s,key):null;
  const reason=canOpenChest(s)?q?.reason:'回電梯製作';
  const station=hasDevice(s.elevator,'bench')?'工作台已安置':'基礎工具';
  const stock=q?.sponsor?q.cost:s.home,used={};
  const squares=model.grid.map((k,i)=>{
    if(k)used[k]=(used[k]??0)+1;
    const lack=k && used[k]>(stock[k]??0);
    const label='第 '+(Math.floor(i/3)+1)+' 行第 '+(i%3+1)+' 格，'+(k?MATERIALS[k]+(lack?'不足':'')+'，點擊移除':'放入'+MATERIALS[model.part]);
    return '<button type="button" data-act="cell-'+i+'" data-square="'+i+'" aria-label="'+label+'" class="'+
      (k?'filled':'')+(lack?' missing':'')+'"'+(k?' data-piece-from="'+i+'"':'')+'>'+(k?partIcon(k):'')+'</button>';
  });
  const materials=partTypes.map(k=>'<button data-act="part-'+k+'" data-tip="'+MATERIALS[k]+'" data-info="'+itemDetails(k)+'" data-piece-from="'+k+'" aria-pressed="'+(model.part===k)+'">'+
    partIcon(k)+'<span>'+MATERIALS[k]+'<b>×'+s.home[k]+'</b></span></button>');
  const cost=Object.entries(used).map(([id,n])=>'<span'+(n>(stock[id]??0)?' class="lack"':'')+'>'+MATERIALS[id]+' × '+n+'</span>').join('');
  const result=q?partIcon(key)+'<b>'+q.name+'</b>':'<span class="questionMark">?</span><b>'+(cost?'未匹配配方':'等待放料')+'</b>';
  const take=q && !reason?(EQUIP[key]?'製作並穿戴':key==='kits'?'收進背包':'製作並搬起'):'取出成品';
  const note=q?(reason?q.desc+' · '+reason:q.desc):cost?'試著調整材料的位置，或點配方簿查看排法。':'先選下方材料，再點格子放入。';
  return '<div class="assemblyDesk"><section class="assemblyMat" aria-label="合成台">'+
    '<div class="matHead"><strong>合成台</strong><span>'+station+'</span><button data-act="empty"'+(cost?'':' disabled')+'>清空</button></div>'+
    '<div class="assemblyLine"><div class="squares" role="group" aria-label="三乘三合成格">'+squares.join('')+'</div>'+
    '<svg viewBox="0 0 32 24" aria-hidden="true"><path d="M0 9h18V3l12 9-12 9v-6H0Z"/></svg>'+
    '<div class="assemblyOutput" aria-live="polite">'+result+'</div></div>'+
    '<div class="assemblyCost">'+(q?.sponsor?'<b>委託供料</b>':'')+(cost||'每格放一份材料')+'</div>'+
    '<div class="assemblyNote'+(reason?' lack':'')+'">'+note+'</div>'+
    '<button type="button" class="takeProduct" data-act="assemble" data-product="'+key+'"'+(!q || reason?' disabled':'')+'>'+take+'</button>'+
    '<div class="matHead partHead"><strong>電梯箱</strong><button data-act="tab-inventory">整理背包 ›</button></div>'+
    '<div class="assemblyParts" role="group" aria-label="箱內材料">'+materials.join('')+'</div>'+
    '<div class="matHint">拖入材料 · 點格取回</div>'+
    (reason?.startsWith('缺')?materialHelp(s,q.cost,action):'')+
    '</section>'+patternBook(s,model,key)+'</div>';
}

// 局部更新不重置配方簿捲動位置，也不打斷鍵盤與教學提示。
export function redrawAssembly(root,s,model,cmd){
  const list=root.querySelector('.formulas'),top=cmd.startsWith('group-')?0:list.scrollTop;
  const desk=root.querySelector('.assemblyDesk');
  desk.outerHTML=assemblyPanel(s,model);
  paintAssembly(root);
  root.querySelector('.formulas').scrollTop=top;
  const focus=root.querySelector('[data-act="'+cmd+'"]');
  focus?.focus({preventScroll:true});
  if(cmd.startsWith('make-'))root.scrollTop=0;
}

// 滑鼠、手指和觸控筆共用同一套拖放。取消或拖到格外不改排法。
export function bindAssemblyDrag(root,change){
  let drag=null;
  function stop(){
    if(!drag)return;
    drag.target?.classList.remove('landing');
    drag.ghost?.remove();
    drag=null;
  }
  root.addEventListener('pointerdown',e=>{
    const source=e.target.closest('[data-piece-from]');
    if(!source || !e.isPrimary || e.button!==0)return;
    stop();
    drag={from:source.dataset.pieceFrom,source,id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  root.addEventListener('pointermove',e=>{
    if(!drag || drag.id!==e.pointerId)return;
    if(!root.contains(drag.source))return stop();
    if(!drag.ghost){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
      root.setPointerCapture(e.pointerId);
      const ghost=document.createElement('aside');
      ghost.className='assemblyGhost';
      ghost.append(drag.source.querySelector('canvas').cloneNode());
      root.append(ghost);paintAssembly(ghost);drag.ghost=ghost;
    }
    drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
    drag.target?.classList.remove('landing');
    drag.target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-square]');
    drag.target?.classList.add('landing');
  });
  root.addEventListener('pointerup',e=>{
    if(!drag || drag.id!==e.pointerId)return;
    const from=drag.from,to=drag.ghost && document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-square]')?.dataset.square;
    stop();
    if(to!==undefined && root.contains(e.target))change('drop-'+from+'-'+to);
  });
  for(const event of ['pointercancel','lostpointercapture'])root.addEventListener(event,e=>{
    if(drag?.id===e.pointerId && (e.target===root || event==='pointercancel'))stop();
  });
  window.addEventListener('blur',stop);
}
