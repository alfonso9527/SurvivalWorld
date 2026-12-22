import { interiorModes, interiorThemes, interiorIds } from './interior-data.js';
import { bareInterior, interiorQuote, applyInterior, suitePositions } from './interior.js';
import { cabinHappiness } from './happiness.js';
import { coinBalance } from './coins.js';
import { GOODS } from './data.js';
import { paintInterior, paintHanging } from '../assets/interior.js';
import { lift } from '../assets/city.js';
import { prop } from '../assets/props.js';
import { seed } from '../assets/paint.js';

function studioImage(canvas,d,rows,lit) {
  const c=canvas.getContext('2d');
  c.imageSmoothingEnabled=false;
  if(!d.wall) {c.save();c.translate(-23,-134);lift(c,seed(12));c.restore();}
  const bays=rows.length===2?[1,0]:[0];
  for(const i of bays) {
    const x=bays.length===2 && i===0?170:0;
    paintInterior(c,d,x,130);
    if(rows[i]) for(const o of suitePositions(rows[i])) prop(c,o.type,x+o.x-23,130,lit,0);
  }
}
function studioButton(cmd,label,active,disabled=false) {
  return '<button data-act="shop-room-'+cmd+'"'+(active===undefined?'':' aria-pressed="'+active+'"')+
    (disabled?' disabled':'')+'>'+label+'</button>';
}
function studioName(id,deco) {
  return id?interiorThemes[id][deco?2:0]:deco?'取下掛飾':'原始艙壁';
}

export function setupStudio(s,root,write,onSuccess) {
  let mode='wall',side='left',id=s.elevator.interior?.wall || interiorIds[0],review=null;
  function render(message='') {
    const d=s.elevator.interior??bareInterior(),deco=mode==='decor';
    const q=interiorQuote(s,mode,id,side),plan=q.rows.length>0,bal=coinBalance(s.home);
    const opts=plan?interiorIds:['',...interiorIds];
    const index=opts.indexOf(id),style=interiorThemes[id];
    const title=studioName(id,deco),name=style?(deco?style[0]:style[1]):'原廠';
    const cards=opts.map(key=>{
      const owned=!key || (plan?d.plans.includes(mode+'-'+key):deco?d.decor.includes(key):d.walls.includes(key));
      const width=deco?48:170,height=deco?40:130;
      return studioButton('pick-'+key,'<canvas width="'+width+'" height="'+height+'" data-pane="'+key+'" aria-hidden="true"></canvas>'+
        '<span>'+studioName(key,deco)+'</span>'+(owned && key?'<i aria-label="已擁有">✓</i>':''),key===id);
    }).join('');
    const modes=Object.entries(interiorModes).map(([k,v])=>studioButton('mode-'+k,v,k===mode)).join('');
    const extra=deco?'<div class="studioSides">'+studioButton('left','左掛位',side==='left')+studioButton('right','右掛位',side==='right')+'</div>':'';
    const goods=q.rows.map(row=>row.map(k=>GOODS[k].name).join('、')).join(' ／ ');
    const detail=plan?'含背景與'+style[2]+'，'+(q.owned?'使用現有家具重排。':'首次附贈實體家具，壁爐需添柴。')+goods:
      deco?'全艙共用。買一次可掛兩側，能與不同背景混搭。':'全艙同步更換，保留家具與兩側掛飾。';
    const changes=q.layout?.items?'主艙'+(q.rows.length===1?'':q.layout.upper?'與樓上':'與左鄰艙')+' · 收納 '+q.layout.stored+' 件 · 幸福度 '+
      cabinHappiness(s.elevator).score+' → '+cabinHappiness(q.layout).score:'';
    const price=q.price?q.price+' 電梯幣':q.current?'目前布置':'免費套用';
    const label=q.reason || (q.price?'購買並套用':plan?'重新布置':deco && !id?'取下':'套用');
    const info=review?(q.price?'確認後餘下 '+(bal-q.price)+' 電梯幣。':'確定更換目前布置？'):message;
    root.innerHTML='<div class="studioBar"><div class="studioModes">'+modes+'</div><b>電梯幣 × '+bal+'</b></div>'+
      '<section class="studioStage"><div class="studioView"><canvas width="'+(q.rows.length===2?340:170)+'" height="130" aria-label="'+title+'預覽"></canvas>'+
      '<div>'+studioButton('prev','‹ 上一款')+'<span>'+(index+1)+' / '+opts.length+'</span>'+studioButton('next','下一款 ›')+'</div></div>'+
      '<div class="studioOffer"><strong>'+title+'　<small>'+name+'</small></strong>'+extra+'<p>'+detail+'</p>'+
      (changes?'<p class="studioMove">'+changes+'</p>':'')+(info?'<div role="status">'+info+'</div>':'')+
      '<div class="studioBuy"><b>'+price+'</b>'+(review?studioButton('cancel','取消')+studioButton('pay',q.price?'確認購買':'確認套用'):
        studioButton('choose',label,undefined,!!q.reason))+'</div></div></section>'+
      '<div class="studioCaption">挑選'+interiorModes[mode]+'　·　✓ 已擁有　·　試玩價'+(plan?'已扣除已有的背景與掛飾':'')+'</div>'+
      '<div class="studioGallery">'+cards+'</div>';
    studioImage(root.querySelector('.studioView canvas'),q.interior,q.rows,!!s.home.hearth);
    for(const tile of root.querySelectorAll('[data-pane]')) {
      const k=tile.dataset.pane;
      if(!deco) studioImage(tile,{wall:k},[],false);
      else if(k) {
        const ctx=tile.getContext('2d');ctx.scale(1.45,1.45);paintHanging(ctx,k,16,14);
      } else {const ctx=tile.getContext('2d');ctx.fillStyle='#ffcd83';ctx.fillRect(15,19,18,2);}
    }
    root.scrollTop=0;
    if(review || message) root.querySelector('.studioBuy').scrollIntoView({block:'nearest'});
    if(review) root.querySelector('[data-act="shop-room-cancel"]').focus({preventScroll:true});
  }
  render();
  return cmd=>{
    if(!cmd.startsWith('shop-room-')) return;
    const op=cmd.slice(10),key=op.slice(5);
    const plan=mode==='standard' || mode==='deluxe';
    if(op==='pay') {
      if(!review) return;
      const active=review;review=null;
      if(!applyInterior(s,active,write)) return render('未能套用，保留原有布置和電梯幣。');
      onSuccess();
      return render('已套用 · '+studioName(id,mode==='decor')+(plan?' '+interiorModes[mode]:''));
    }
    review=null;
    if(op.startsWith('mode-') && Object.hasOwn(interiorModes,key)) {
      mode=key;
      if(!id && mode!=='decor' && mode!=='wall') id=interiorIds[0];
    } else if(op.startsWith('pick-') && (interiorIds.includes(key) || !plan && !key)) id=key;
    else if(op==='next' || op==='prev') {
      const opts=plan?interiorIds:['',...interiorIds];
      id=opts[(opts.indexOf(id)+(op==='next'?1:-1)+opts.length)%opts.length];
    } else if(op==='left' || op==='right') side=op;
    else if(op==='choose') {
      const q=interiorQuote(s,mode,id,side);
      if(!q.reason) review=q;
    } else if(op!=='cancel') return;
    render();
  };
}
