import { GOODS, GATE } from './data.js';
import { prop } from '../assets/props.js';
import { rect, fade, textAt } from '../assets/paint.js';
import {
  BAY, DECK, CLEAR, widths, deckLeft, deckOf, layouts, reshape, sourceItem, fitsCabin, arrange, putAway, footDeck,
} from './building.js';

// 拖曳只改預覽。套用時重新檢查同一件物品、艙房界線與兩軸碰撞。
export function setupEditor(s,persist) {
  const h=s.elevator,host=document.getElementById('content');
  let level=Math.min(h.decks.length,footDeck(s.hero)),pick=null,zoom=false;
  const control=(key,text,on=false)=>'<button class="do'+(on?' current':'')+'" data-edit="'+key+'">'+text+'</button>';
  function choose(kind,index) {
    const src=sourceItem(s,kind,index);
    if(!src) return;
    if(kind==='room') level=deckOf(src);
    pick={src,kind,index,x:kind==='room'?src.x:105,alt:kind==='room'?(src.rise||0)%DECK:0};
  }
  if(s.hero.carry) choose('hand',0);
  else if(h.items.length) choose('room',0);
  else if(s.home.packed.length) choose('packed',0);
  function render(notice='') {
    const plans=layouts(h.tier+1),plan=widths(h),left=deckLeft(h,level);
    const bank=(list,k)=>list.map((o,i)=>control(k+'-'+i,GOODS[o.type].name+(k==='room'?' · '+(deckOf(o)+1)+' 層':''),pick?.src===o)).join('');
    const message=document.getElementById('feedback');
    message.textContent=notice;
    host.innerHTML='<div id="atelier"><div class="editrow">'+plan.map((n,i)=>control('level-'+i,(i+1)+' 層',level===i)).join('')+
      (plan[level]>1?control('zoom',zoom?'顯示整層':'放大檢視')+(zoom?control('west','左移視野')+control('east','右移視野'):''):'')+
      '</div><div class="draftWindow"><canvas id="board" tabindex="0" aria-label="家具擺放預覽，可拖曳或用方向鍵移動"></canvas></div>'+
      '<div class="editrow" id="editTools">'+control('left','←')+control('right','→')+control('up','↑')+control('down','↓')+
      control('floor','落地')+control('place','套用位置')+control('store','收納')+'</div>'+
      '<p id="editNote"></p><div class="editrow">'+(s.hero.carry?control('hand-0','手中 · '+GOODS[s.hero.carry.type].name,pick?.kind==='hand'):'')+
      bank(h.items,'room')+'</div>'+(s.home.packed.length?'<h2>收納家具</h2><div class="editrow">'+bank(s.home.packed,'packed')+'</div>':'')+
      '<h2>重排艙房　·　數字由底層往上排列</h2><div class="editrow">'+plans.map((q,i)=>control('shape-'+i,q.join(' + '),q.join()===plan.join())).join('')+'</div>'+
      '<p>從電梯頁向左或向上擴建後，可免費重排空間。改動前先移走超出新範圍的家具。編輯時遊戲暫停。</p></div>';
    const root=document.getElementById('atelier'),board=document.getElementById('board');
    const field=GATE-left+4,ground=146;
    board.width=field;board.height=ground+10;
    const scaled=Math.round(field*1.65)+'px';
    board.style.width=zoom && plan[level]>1?'max(100%, '+scaled+')':'min(100%, '+scaled+')';
    const c=board.getContext('2d');
    const draft=()=>pick && {type:pick.src.type,x:pick.x,rise:level*DECK+pick.alt};
    const ok=()=>pick && fitsCabin(h,draft(),pick.kind==='room'?pick.index:-1);
    function paint() {
      fade(c,0,0,field,board.height,'#0c1b2a','#1b3242');
      for(let x=20;x<field;x+=10) rect(c,x,20,1,CLEAR,'#8dcbda24');
      for(let y=ground;y>=20;y-=10) rect(c,20,y,field-38,1,'#8dcbda24');
      for(let i=0;i<plan[level];i++) {
        rect(c,i*BAY+18,18,2,CLEAR+2,'#e0ad5850');
        textAt(c,(level+1)+' 層 · 艙 '+(plan[level]-i),i*BAY+60,10,9,'#eed9a3');
      }
      rect(c,20,ground,field-38,5,'#e1ad5d');
      rect(c,field-17,20,15,CLEAR,'#c34d4960');
      for(const o of h.items) if(deckOf(o)===level && o!==pick?.src) prop(c,o.type,o.x-left,ground-(o.rise||0)%DECK);
      const valid=ok();
      if(pick) {
        const d=GOODS[pick.src.type],x=pick.x-left,y=ground-pick.alt;
        prop(c,pick.src.type,x,y);
        c.strokeStyle=valid?'#79ffbc':'#ff6e68';c.lineWidth=2;
        c.strokeRect(x-d.w/2-1,y-d.h-1,d.w+2,d.h+2);
      }
      root.querySelector('[data-edit="place"]').disabled=!valid;
      root.querySelector('[data-edit="store"]').disabled=pick?.kind!=='room';
      document.getElementById('editNote').textContent=pick?
        GOODS[pick.src.type].name+'　橫向 '+(pick.x-left)+'　高度 '+pick.alt+'　'+(valid?'拖曳或按方向鍵，按套用位置保存。':'位置重疊或越界，請移開。'):
        '在工坊製作家具，或搬進電梯。選好家具可拖曳、上下移動或換層。';
    }
    function move(x,y) {
      if(!pick) return;
      const d=GOODS[pick.src.type];
      pick.x=Math.max(left+20+d.w/2,Math.min(GATE-14-d.w/2,Math.round(x)));
      pick.alt=Math.max(0,Math.min(CLEAR-d.h,Math.round(y)));
      paint();
    }
    let drag;
    function point(e) {
      const b=board.getBoundingClientRect();
      return [left+(e.clientX-b.left)*field/b.width,ground-(e.clientY-b.top)*board.height/b.height];
    }
    board.onpointerdown=e=>{
      if(e.button!==0) return;
      e.preventDefault();board.focus({preventScroll:true});
      const [x,y]=point(e);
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
    board.onpointermove=e=>{if(drag) {const [x,y]=point(e);move(x-drag[0],y-drag[1]);}};
    board.onlostpointercapture=board.onpointercancel=board.onpointerup=()=>{drag=null;};
    const shifts={left:[-1,0],right:[1,0],up:[0,1],down:[0,-1]};
    function nudge(dir,step) {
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
      if(op==='zoom') {zoom=!zoom;return render();}
      if(op==='west'||op==='east') {box.scrollLeft+=box.clientWidth*(op==='west'?-.65:.65);return;}
      if(shifts[op]) return nudge(op,2);
      if(op==='floor' && pick) return move(pick.x,0);
      if(op==='shape') {
        if(plans[i].join()===plan.join()) return;
        if(!reshape(s,plans[i])) {message.textContent='有家具或怪物超出新範圍，請先移開。';return;}
        level=0;pick=null;persist();return render('艙房已重排，角色回到底層');
      }
      if(op==='place' || op==='store') {
        if(!pick || pick.src!==sourceItem(s,pick.kind,pick.index)) return;
        const placed=op==='store'?pick.kind==='room' && putAway(s,pick.index):
          arrange(s,pick.kind,pick.index,pick.x,draft().rise);
        if(!placed) return;
        persist();pick=null;return render(op==='place'?'位置已保存':'已收納');
      }
      if(op==='level') {level=i;if(pick) pick.x=105;}
      else choose(op,i);
      render();
    };
    paint();
    const box=board.parentElement;
    box.scrollLeft=box.scrollWidth*((pick?.x??105)-left)/field-box.clientWidth/2;
  }
  render();
}
