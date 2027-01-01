import { paintInterior } from '../assets/interior.js';
import { cabinHappiness, happinessPreview } from './happiness.js';
import { placementBenefit } from './happiness-ui.js';
import { commitFarmMove, relocationLocked } from './farm-move.js';
import { farmSites } from './farm-data.js';
import { bayKey, validFarmBay } from './farm-bays.js';
import { drawFarmBay, drawFarmTile, farmBoxes } from '../assets/farm-scene.js';
import { GOODS, GATE } from './data.js';
import { prop } from '../assets/props.js';
import { rect, fade, textAt } from '../assets/paint.js';
import {
  BAY, DECK, CLEAR, widths, deckLeft, deckOf, layouts, validLayout, reshape, sourceItem, fitsCabin, arrange, putAway, footDeck,
} from './building.js';

// 拖曳只改預覽。套用時重新檢查同一件物品、艙房界線與兩軸碰撞。
export function setupEditor(s,persist,farmLayout,write) {
  const h=s.elevator,host=document.getElementById('content');
  let offset=0,crop=null;
  const aim=(bay,side=0)=>{crop.bay=bay;crop.side=side;};
  let level=Math.min(h.decks.length,footDeck(s.hero)),pick=null,zoom=false;
  const control=(key,text,on=false)=>'<button class="do'+(on?' current':'')+'" data-edit="'+key+'">'+text+'</button>';
  function choose(kind,index) {
    const src=sourceItem(s,kind,index);
    if(!src) return;
    crop=null;
    if(kind==='room') {
      level=deckOf(src);
      offset=Math.max(0,Math.floor((GATE-src.x)/BAY)-2);
    }
    pick={src,kind,index,x:kind==='room'?src.x:105-offset*BAY,alt:kind==='room'?(src.rise||0)%DECK:0};
  }
  if(s.hero.carry) choose('hand',0);
  else if(h.items.length) choose('room',0);
  else if(s.home.packed.length) choose('packed',0);
  function render(notice='') {
    const score=cabinHappiness(h).score;
    let detail='';
    if(pick?.kind==='room') {
      const after=cabinHappiness({items:h.items.filter(o=>o!==pick.src)}).score;
      detail=' · 收納後 '+after;
    } else if(pick) detail=' · '+placementBenefit(happinessPreview(h,pick.src.type));
    const plans=layouts(h.tier+1),plan=widths(h);
    // 固定畫布大小，長艙以重疊視窗分段編輯，座標仍是原本的世界座標。
    const span=Math.min(plan[level],6),maxOffset=plan[level]-span;
    offset=Math.min(offset,maxOffset);
    const edge=deckLeft(h,level),left=-(offset+span-1)*BAY,right=GATE-offset*BAY;
    const levels=plan.length<=10?plan.map((n,i)=>control('level-'+i,(i+1)+' 層',level===i)).join(''):
      '<label>樓層 <input id="deckNumber" type="number" min="1" max="'+plan.length+'" value="'+(level+1)+'"> / '+plan.length+'</label>'+control('goLevel','前往');
    const pages=maxOffset?'<div class="editrow">'+control('far','最左')+control('prev','往左')+
      '<label>艙號 <input type="number" id="bayNumber" min="1" max="'+plan[level]+'" value="'+(offset+1)+'"> / '+plan[level]+'</label>'+
      control('goBay','前往')+control('next','往右')+control('near','門邊')+'</div>':'';
    const bank=(list,k)=>list.map((o,i)=>control(k+'-'+i,GOODS[o.type].name+(k==='room'?' · '+(deckOf(o)+1)+' 層':''),pick?.src===o)).join('');
    const tools=[];
    if(!relocationLocked(s)) for(let b=offset;b<offset+span;b++) {
      const key=bayKey(level,b);
      for(const g of Object.keys(s.home.farmSites?.[key]??{})) tools.push(control('crop-'+b+'-'+g,'艙 '+(b+1)+' · '+farmSites[g].name,crop?.key===key && crop.group===g));
    }
    const message=document.getElementById('feedback');
    message.textContent=notice;
    host.innerHTML='<div id="atelier"><div class="editrow">'+levels+
      (plan[level]>1?control('zoom',zoom?'縮小檢視':'放大檢視')+(zoom?control('west','左移視野')+control('east','右移視野'):''):'')+
      '</div>'+pages+'<div class="draftWindow"><canvas id="board" tabindex="0" aria-label="家具擺放預覽，可拖曳或用方向鍵移動"></canvas></div>'+
      '<div class="editrow" id="editTools">'+control('left','←')+control('right','→')+control('up','↑')+control('down','↓')+
      (crop?control('place','套用位置')+control('cancel','取消搬移'):control('floor','落地')+control('place','套用位置')+control('store','收納'))+'</div>'+
      (tools.length?'<div class="editrow">農牧 '+tools.join('')+'</div>':'')+
      '<div class="joyEdit">電梯幸福度 '+score+detail+'</div><p id="editNote"></p><div class="editrow">'+(s.hero.carry?control('hand-0','手中 · '+GOODS[s.hero.carry.type].name,pick?.kind==='hand'):'')+
      bank(h.items,'room')+'</div>'+(s.home.packed.length?'<h2>收納家具</h2><div class="editrow">'+bank(s.home.packed,'packed')+'</div>':'')+
      '<h2>重排艙房　·　數字由底層往上排列</h2><div class="editrow">'+plans.map((q,i)=>control('shape-'+i,q.join(' + '),q.join()===plan.join())).join('')+'</div>'+
      (h.tier>=10?'<div class="editrow"><label>共 '+(h.tier+1)+' 間 <input id="customPlan" aria-label="由底往上每層間數，以加號分隔" value="'+plan.join('+')+'"></label>'+control('custom','套用排列')+'</div><p>由底往上填入各層間數，用 + 分隔。上層不能比下層寬，總間數須相同。</p>':'')+
      '<p>從電梯頁向左或向上擴建後，可免費重排空間。改動前先移走超出新範圍的家具。編輯時遊戲暫停。</p></div>';
    const root=document.getElementById('atelier'),board=document.getElementById('board');
    const field=right-left+4,ground=146;
    board.width=field;board.height=ground+10;
    const scaled=Math.round(field*1.65)+'px';
    board.style.width=zoom && plan[level]>1?'max(100%, '+scaled+')':'min(100%, '+scaled+')';
    const c=board.getContext('2d');
    // 建造時遊戲暫停，預覽固定在目前生長階段，使用與遊戲相同的地板座標。
    const farm=s.home.farmSites && farmLayout?{
      layout:farmLayout(s.home),align:s.home.farmAlign,time:0,paint:(ctx,group,tile)=>drawFarmTile(ctx,group,tile,0,3)
    }:null;
    const draft=()=>pick && {type:pick.src.type,x:pick.x,rise:level*DECK+pick.alt};
    const ok=()=>pick && fitsCabin(h,draft(),pick.kind==='room'?pick.index:-1);
    const target=()=>bayKey(level,crop.bay);
    const available=()=>validFarmBay(plan,target()) && (target()!==crop.key || crop.side!==0);
    function paint() {
      fade(c,0,0,field,board.height,'#0c1b2a','#1b3242');
      if(h.interior) {
        c.save();c.globalAlpha=.6;
        for(let i=0;i<span;i++) paintInterior(c,h.interior,23+i*BAY,ground);
        c.restore();
      }
      for(let x=20;x<field;x+=10) rect(c,x,20,1,CLEAR,'#8dcbda24');
      for(let y=ground;y>=20;y-=10) rect(c,20,y,field-38,1,'#8dcbda24');
      for(let i=0;i<span;i++) {
        rect(c,i*BAY+18,18,2,CLEAR+2,'#e0ad5850');
        textAt(c,(level+1)+' 層 · 艙 '+(offset+span-i),i*BAY+60,10,9,'#eed9a3');
      }
      rect(c,20,ground,field-38,5,'#e1ad5d');
      if(!offset) rect(c,field-17,20,15,CLEAR,'#c34d4960');
      if(farm) {
        c.save();c.translate(-left,0);
        const items=pick?h.items.filter(o=>o!==pick.src).concat(draft()):h.items;
        for(let i=offset;i<offset+span;i++) drawFarmBay(c,farm,level,i,ground,items);
        c.restore();
      }
      for(const o of h.items) if(deckOf(o)===level && o!==pick?.src) prop(c,o.type,o.x-left,ground-(o.rise||0)%DECK);
      const valid=ok();
      if(pick) {
        const d=GOODS[pick.src.type],x=pick.x-left,y=ground-pick.alt;
        prop(c,pick.src.type,x,y);
        c.strokeStyle=valid?'#79ffbc':'#ff6e68';c.lineWidth=2;
        c.strokeRect(x-d.w/2-1,y-d.h-1,d.w+2,d.h+2);
      }
      if(crop){
        const legal=available(),swap=target()!==crop.key && s.home.farmSites[target()]?.[crop.group];
        const x=100-crop.bay*BAY-left+(crop.side||0)*39;
        c.strokeStyle=legal?'#7effcc':'#f09977';c.lineWidth=2;
        c.strokeRect(x-39,ground-58,78,58);
        if(legal){
          c.save();c.globalAlpha=.68;c.translate(x-38,ground-56);
          farm.paint(c,crop.group,farm.layout[crop.key][crop.group]);c.restore();
        }
        root.querySelector('[data-edit="place"]').disabled=!legal;
        document.getElementById('editNote').textContent=farmSites[crop.group].name+' · '+(target()==='0:0'?'主艙不能施工':!legal?'拖曳、點選位置或切換樓層':(swap?'交換至 ':'搬到 ')+(level+1)+'F · 艙 '+(crop.bay+1)+(crop.side<0?' 左側':crop.side>0?' 右側':''));
        return;
      }
      root.querySelector('[data-edit="place"]').disabled=!valid;
      root.querySelector('[data-edit="store"]').disabled=pick?.kind!=='room';
      document.getElementById('editNote').textContent=pick?
        GOODS[pick.src.type].name+'　橫向 '+(pick.x-edge)+'　高度 '+pick.alt+'　'+(valid?'拖曳或按方向鍵，按套用位置保存。':'位置重疊或越界，請移開。'):
        '在工坊製作家具，或搬進電梯。選好家具可拖曳、上下移動或換層。';
    }
    function move(x,y) {
      if(!pick) return;
      const d=GOODS[pick.src.type];
      pick.x=Math.max(edge+20+d.w/2,Math.min(GATE-14-d.w/2,Math.round(x)));
      pick.alt=Math.max(0,Math.min(CLEAR-d.h,Math.round(y)));
      paint();
    }
    let drag;
    function point(e) {
      const b=board.getBoundingClientRect();
      return [left+(e.clientX-b.left)*field/b.width,ground-(e.clientY-b.top)*board.height/b.height];
    }
    function aimAt(x) {
      const b=Math.max(offset,Math.min(offset+span-1,Math.round((100-x)/BAY)));
      aim(b,x<100-b*BAY?-1:1);
    }
    board.onpointerdown=e=>{
      if(e.button!==0) return;
      e.preventDefault();board.focus({preventScroll:true});
      const [x,y]=point(e);
      if(crop) {aimAt(x);drag='crop';board.setPointerCapture(e.pointerId);paint();return;}
      if(farm && !relocationLocked(s) && y>=0 && y<=56) {
        const b=Math.round((100-x)/BAY);
        const tile=farmBoxes(farm,level,b,h.items).find(box=>x>=box.x && x<box.x+box.width);
        if(tile) {
          crop={key:tile.key,group:tile.group,bay:b,side:0};pick=null;
          drag='crop';board.setPointerCapture(e.pointerId);paint();return;
        }
      }
      const hit=h.items.findIndex(o=>deckOf(o)===level && Math.abs(x-o.x)<=GOODS[o.type].w/2 &&
        y>=(o.rise||0)%DECK && y<=(o.rise||0)%DECK+GOODS[o.type].h);
      const inPreview=pick && Math.abs(x-pick.x)<=GOODS[pick.src.type].w/2 && y>=pick.alt && y<=pick.alt+GOODS[pick.src.type].h;
      if(hit>=0 && !inPreview && pick?.src!==h.items[hit]) {
        choose('room',hit);
        root.querySelectorAll('[data-edit^="room-"],[data-edit^="packed-"],[data-edit^="hand-"]').forEach(b=>b.classList.toggle('current',b.dataset.edit==='room-'+hit));
      }
      if(!pick) return;
      if(hit<0 && !inPreview) move(x,y-GOODS[pick.src.type].h/2);
      drag=[x-pick.x,y-pick.alt];board.setPointerCapture(e.pointerId);paint();
    };
    board.onpointermove=e=>{
      if(!drag)return;
      const [x,y]=point(e);
      if(drag==='crop'){aimAt(x);paint();}
      else move(x-drag[0],y-drag[1]);
    };
    board.onlostpointercapture=board.onpointercancel=board.onpointerup=()=>{
      const refresh=drag==='crop';drag=null;if(refresh)render();
    };
    const shifts={left:[-1,0],right:[1,0],up:[0,1],down:[0,-1]};
    function nudge(dir,step) {
      if(crop) {
        if(shifts[dir][1]) {
          level=Math.max(0,Math.min(plan.length-1,level+shifts[dir][1]));
          aim(Math.min(crop.bay,plan[level]-1));offset=Math.max(0,crop.bay-2);
        } else {
          const dx=shifts[dir][0];
          if(crop.side!==dx)aim(crop.bay,dx);
          else {aim(Math.max(0,Math.min(plan[level]-1,crop.bay-dx)),-dx);offset=Math.max(0,crop.bay-2);}
        }
        return render();
      }
      if(pick) move(pick.x+step*shifts[dir][0],pick.alt+step*shifts[dir][1]);
    }
    board.onkeydown=e=>{
      const dir=e.key.replace('Arrow','').toLowerCase();
      if(shifts[dir]) {e.preventDefault();nudge(dir,e.shiftKey?10:1);}
    };
    root.onclick=e=>{
      const cmd=e.target.closest('[data-edit]')?.dataset.edit;
      if(!cmd) return;
      const [op,index]=cmd.split('-'),i=Number(index);
      if(op==='crop'){
        pick=null;crop={key:bayKey(level,i),group:cmd.split('-')[2],bay:i,side:0};
        return render();
      }
      if(op==='cancel'){crop=null;return render();}
      if(op==='place' && crop){
        if(!available())return;
        const msg=commitFarmMove(s,crop.group,crop.key,target(),crop.side,farm.layout,write);
        if(!msg) return render('此處無法搬移');
        crop=null;return render(msg);
      }
      if(op==='zoom') {zoom=!zoom;return render();}
      if(op==='west'||op==='east') {box.scrollLeft+=box.clientWidth*(op==='west'?-.65:.65);return;}
      if(shifts[op]) return nudge(op,2);
      if(op==='floor' && pick) return move(pick.x,0);
      if(['prev','next','near','far','goBay'].includes(op)) {
        const next=op==='prev'?offset+span-1:op==='next'?offset-span+1:op==='near'?0:op==='far'?maxOffset:document.getElementById('bayNumber').valueAsNumber-1;
        if(!Number.isSafeInteger(next)) return;
        offset=Math.min(maxOffset,Math.max(0,next));
        if(crop) aim(offset);
        if(pick) pick.x=105-offset*BAY;
        return render();
      }
      if(op==='shape' || op==='custom') {
        const selected=op==='shape'?plans[i]:document.getElementById('customPlan').value.split(/[+＋]/).map(n=>Number(n.trim()));
        if(selected.join()===plan.join()) return;
        if(!validLayout(selected,h.tier+1)) {message.textContent='請核對總間數，並由大到小填寫各層正整數。';return;}
        if(!reshape(s,selected)) {message.textContent='有家具或怪物超出新範圍，請先移開。';return;}
        level=0;offset=0;pick=null;crop=null;persist();return render('艙房已重排，角色回到底層');
      }
      if(op==='place' || op==='store') {
        if(!pick || pick.src!==sourceItem(s,pick.kind,pick.index)) return;
        const placed=op==='store'?pick.kind==='room' && putAway(s,pick.index):
          arrange(s,pick.kind,pick.index,pick.x,draft().rise);
        if(!placed) return op==='store'?render('倉庫空間不足，請先整理或擴倉'):undefined;
        persist();pick=null;return render(op==='place'?'位置已保存':'已收納');
      }
      if(op==='level' || op==='goLevel') {
        const target=op==='level'?i:document.getElementById('deckNumber').valueAsNumber-1;
        if(!Number.isInteger(target) || target<0 || target>=plan.length) return;
        level=target;offset=0;if(crop) aim(0);if(pick) pick.x=105;
      }
      else choose(op,i);
      render();
    };
    for(const input of root.querySelectorAll('input')) input.onkeydown=e=>{
      if(e.key==='Enter') {e.preventDefault();input.parentElement.nextElementSibling.click();}
    };
    paint();
    const box=board.parentElement;
    box.scrollLeft=box.scrollWidth*((crop?100-crop.bay*BAY:pick?.x??105)-left)/field-box.clientWidth/2;
  }
  render();
}
