import { coinBalance } from './coins.js';
import { outfitCoinPrice } from './shop-data.js';
import { styleDetails, partText } from './fashion-info.js';
import { suitPowers } from './fashion-power.js';
import { hero } from '../assets/actors.js';
import { outfits, makeLook, sameLook, lookName, tryPiece, fashionParts, fashionPrice,
  purchaseFashion, changeLook, saveFashion } from './fashion.js';

const displayParts={all:'整套',...fashionParts};
const originalStyle={id:'',name:'原始造型',pieces:{hat:'原色兜帽',suit:'原裝外套',back:'紅圍巾',hair:'銀白髮',face:'無臉飾',gloves:'原裝手套',shoes:'原裝鞋',weapon:'裝備原貌'},accent:'#ffd071'};
const outfitById=id=>outfits.find(o=>o.id===id) || originalStyle;
const styleButton=(cmd,label,active)=>'<button type="button" data-act="style-'+cmd+'"'+
  (active===undefined?'':' aria-pressed="'+active+'"')+'>'+label+'</button>';

// 縮圖、試衣台與遊戲使用同一個紙娃娃。試穿期間不寫入角色，也不播放受傷與攻擊效果。
export function mannequin(canvas,p,look,time=0,dir=1,walk=false) {
  const c=canvas.getContext('2d');
  c.clearRect(0,0,canvas.width,canvas.height);
  c.imageSmoothingEnabled=false;
  const x=canvas.width/2+dir*4,y=canvas.height-10;
  c.fillStyle='#06122299';
  c.beginPath();c.ellipse(x,y,17,3,0,0,Math.PI*2);c.fill();
  hero(c,{...p,x,y,dir,look,grounded:true,hurt:0,swing:0,carry:null},time,false,walk?Math.sin(time*12):0,walk?1:0);
}
export function setupFashion(s,write,onSuccess) {
  const node=id=>document.getElementById(id);
  const container=node('content');
  let closet=false,part='all',review='',dir=1,walk=false;
  const initial=outfits.find(o=>!s.home.wardrobe.owned.includes(o.id)) || outfits[0];
  let preview=Object.values(s.hero.look).some(Boolean)?{...s.hero.look}:makeLook(initial.id);
  // 可混搭預覽尚未收藏的部件。一次只確認一套，所有部件入櫃才可套用。
  const missing=()=>outfits.filter(o=>Object.values(preview).includes(o.id) && !s.home.wardrobe.owned.includes(o.id));
  function nextPurchase() {
    const pending=missing();
    return pending.find(o=>o.id===preview[part]) || pending[0];
  }
  const still=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  let stage;
  function draw(time) {
    if(!still || walk) mannequin(stage,s.hero,preview,time,dir,walk);
  }
  function render(note='',focus='') {
    const {owned,tickets}=s.home.wardrobe;
    const items=outfits.filter(o=>!closet || owned.includes(o.id));
    const offer=nextPurchase();
    const wearing=sameLook(s.hero.look,preview);
    const buy=!!offer;
    const title=lookName(preview);
    const detail=part==='all'?'頭飾、服裝及背飾決定套裝技能':fashionParts[part]+' · '+outfitById(preview[part]).pieces[part];
    const accent=outfitById(preview[part] || preview.suit || preview.hat || preview.back).accent;
    const cards=items.map(o=>{
      const full=makeLook(o.id),trial=tryPiece(preview,part,o.id);
      const current=part==='all'?sameLook(s.hero.look,full):s.hero.look[part]===o.id;
      const label=part==='all'?(suitPowers[o.id]?'專屬技能 · ':'')+
        (current?'穿著中':owned.includes(o.id)?'已擁有':outfitCoinPrice+' 電梯幣'):partText(o.id,part);
      return '<button type="button" data-act="style-pick-'+o.id+'" aria-pressed="'+sameLook(preview,trial)+
        '" style="--tint:'+o.accent+'"><canvas aria-hidden="true" id="thumb-'+o.id+'" width="104" height="96"></canvas>'+
        '<b>'+(part==='all'?o.name:o.pieces[part])+'</b><span>'+label+'</span></button>';
    }).join('');
    const coins=coinBalance(s.home);
    const price=outfitCoinPrice+' 電梯幣';
    const action=review?
      '<strong>用 '+(review.payment==='coins'?price:fashionPrice+' 張試玩券')+' 購買「'+outfitById(review.id).name+'」整套？</strong>'+
      styleButton('cancel','取消')+'<button class="stylePrimary" data-act="style-pay-'+review.id+'">確認購買</button>':
      '<span role="status">'+(note || (wearing?'目前穿搭':buy?
        (coins<outfitCoinPrice?'電梯幣不足':'購買'+offer.name+'整套'):'試穿中，套用後才會儲存'))+'</span>'+
      (buy?'<button data-act="style-ticket"'+(tickets<fashionPrice?' disabled':'')+'>'+fashionPrice+' 張券兌換</button>'+
        '<button class="stylePrimary" data-act="style-buy"'+(coins<outfitCoinPrice?' disabled':'')+'>'+price+'購買</button>':
        '<button class="stylePrimary" data-act="style-wear"'+(wearing?' disabled':'')+'>'+
        (wearing?'已穿上':part==='all' && !closet?'穿上整套':'套用穿搭')+'</button>');
    container.innerHTML='<div class="styleBar">'+styleButton('shop','精選套裝',!closet)+
      styleButton('closet','我的衣櫃 · '+owned.length,closet)+'<button data-act="tab-gear">裝備</button><b>電梯幣 × '+coins+'　試玩券 × '+tickets+'</b></div>'+
      '<div class="styleGrid"><div class="styleStage" style="--tint:'+accent+'">'+
      '<div class="styleMirror"><canvas width="104" height="96" id="mannequin" aria-label="試穿'+title+'"></canvas></div>'+
      '<div class="styleName"><strong>'+title+'</strong><span>'+detail+'</span>'+
      '<div>'+styleButton('turn','轉身')+styleButton('walk',walk?'站立':'走動')+'</div></div></div>'+
      '<div class="styleShelf"><div class="styleFilters">'+Object.entries(displayParts).map(([k,v])=>
        styleButton('part-'+k,v,part===k)).join('')+styleButton('clear',part==='all'?'還原':'卸下')+'</div>'+
      (cards?'<div class="styleCards">'+cards+'</div>':'<div class="styleEmpty">衣櫃還是空的。<br>到精選套裝試穿第一套時裝吧。</div>')+
      '</div></div><div class="styleActions">'+action+'</div>'+styleDetails(preview,wearing)+
      '<div class="styleInfo">售價、屬性及技能為試玩設定 · 永久收藏 · 重新創角不補發試玩券</div>';
    stage=node('mannequin');
    mannequin(stage,s.hero,preview,0,dir,walk);
    for(const o of items) mannequin(node('thumb-'+o.id),s.hero,tryPiece(preview,part,o.id));
    if(focus) container.querySelector('[data-act="style-'+focus+'"]')?.focus({preventScroll:true});
  }
  function act(cmd) {
    let note='',focus=cmd;
    if(cmd==='closet' || cmd==='shop') {
      if(closet===(cmd==='closet')) return;
      closet=cmd==='closet';
      part='all';
      if(closet) preview={...s.hero.look};
    } else if(cmd.startsWith('part-') && Object.hasOwn(displayParts,cmd.slice(5))) {
      part=cmd.slice(5);
    } else if(cmd==='clear') {
      preview=tryPiece(preview,part,'');
    } else if(cmd.startsWith('pick-')) {
      const item=outfitById(cmd.slice(5));
      if(!item.id || (closet && !s.home.wardrobe.owned.includes(item.id))) return;
      preview=tryPiece(preview,part,item.id);
    } else if(cmd==='turn' || cmd==='walk') {
      if(cmd==='turn') dir=-dir;
      else walk=!walk;
      render('',focus);
      return;
    } else if((cmd==='buy' || cmd==='ticket') && !closet && !review && nextPurchase()) {
      const id=nextPurchase().id,payment=cmd==='buy'?'coins':'ticket';
      if(!purchaseFashion(s,id,payment)) return;
      review={id,payment};
      render('','cancel');
      return;
    } else if(review && cmd==='pay-'+review.id) {
      if(saveFashion(s,purchaseFashion(s,review.id,review.payment),write)) {
        note=outfitById(review.id).name+' 已入櫃'+(missing().length?'，還差 '+missing().length+' 套':'，現在可以穿上');
        focus=missing().length?'buy':'wear';
        onSuccess();
      } else note='購買失敗，未扣款或扣券。請檢查存檔。';
    } else if(cmd==='wear' && !review) {
      if(saveFashion(s,changeLook(s,preview),write)) {
        note='已換上'+lookName(preview);
        onSuccess();
      } else note='未能儲存，已保留原穿搭。';
    } else if(cmd==='cancel' && review) focus=review.payment==='coins'?'buy':'ticket';
    else return;
    review='';
    render(note,focus);
  }
  render();
  return {act,draw};
}
