import { hero } from '../assets/actors.js';
import { outfits, makeLook, sameLook, lookName, tryPiece, fashionParts, fashionPrice,
  purchaseFashion, changeLook, saveFashion } from './fashion.js';

const displayParts={all:'整套',...fashionParts};
const originalStyle={id:'',name:'原始造型',pieces:{hat:'原色兜帽',suit:'原裝外套',back:'紅圍巾'},accent:'#ffd071'};
const outfitById=id=>outfits.find(o=>o.id===id) || originalStyle;
const styleButton=(cmd,label,active)=>'<button type="button" data-act="style-'+cmd+'"'+
  (active===undefined?'':' aria-pressed="'+active+'"')+'>'+label+'</button>';

// 縮圖、試衣台與遊戲使用同一個紙娃娃。試穿期間不寫入角色，也不播放受傷與攻擊效果。
function mannequin(canvas,p,look,time=0,dir=1,walk=false) {
  const c=canvas.getContext('2d');
  c.clearRect(0,0,canvas.width,canvas.height);
  c.imageSmoothingEnabled=false;
  const x=canvas.width/2+dir*4,y=canvas.height-10;
  c.fillStyle='#06122299';
  c.beginPath();c.ellipse(x,y,17,3,0,0,Math.PI*2);c.fill();
  hero(c,{...p,x,y,dir,look,grounded:true,hurt:0,swing:0},time,false,walk?Math.sin(time*12):0,walk?1:0);
}
export function setupFashion(s,write,onSuccess) {
  const node=id=>document.getElementById(id);
  const container=node('content');
  let closet=false,part='all',selected=outfits.find(o=>!s.home.wardrobe.owned.includes(o.id)) || outfits[0];
  let preview=makeLook(selected.id),review=false,dir=1,walk=false;
  const still=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  let stage;
  function draw(time) {
    if(!still || walk) mannequin(stage,s.hero,preview,time,dir,walk);
  }
  function render(note='',focus='') {
    const {owned,tickets}=s.home.wardrobe;
    const items=outfits.filter(o=>!closet || owned.includes(o.id));
    const acquired=owned.includes(selected.id);
    const wearing=sameLook(s.hero.look,preview);
    const buy=!closet && !acquired;
    const title=lookName(preview);
    const detail=Object.keys(fashionParts).map(k=>outfitById(preview[k]).pieces[k]).join('、');
    const accent=closet?outfitById(preview[part] || preview.suit || preview.hat || preview.back).accent:selected.accent;
    const cards=items.map(o=>{
      const full=makeLook(o.id),trial=tryPiece(preview,part,o.id);
      const current=part==='all'?sameLook(s.hero.look,full):s.hero.look[part]===o.id;
      const label=current?'穿著中':owned.includes(o.id)?'已擁有':fashionPrice+' 張券';
      return '<button type="button" data-act="style-pick-'+o.id+'" aria-pressed="'+sameLook(preview,trial)+
        '" style="--tint:'+o.accent+'"><canvas aria-hidden="true" id="thumb-'+o.id+'" width="88" height="80"></canvas>'+
        '<b>'+(part==='all'?o.name:o.pieces[part])+'</b><span>'+label+'</span></button>';
    }).join('');
    const label=buy?'購買套裝 · '+fashionPrice+' 張券':wearing?'已穿上':closet?'套用穿搭':'穿上整套';
    const disabled=buy?tickets<fashionPrice:wearing;
    const action=review?
      '<strong>花 '+fashionPrice+' 張試玩券購買「'+title+'」？</strong>'+styleButton('cancel','取消')+
        '<button class="stylePrimary" data-act="style-pay-'+selected.id+'">確認購買</button>':
      '<span role="status">'+(note || (buy && disabled?'試玩券不足':wearing?'目前穿搭':buy?'整套入櫃，三個部位可混搭':'試穿中，套用後才會儲存'))+'</span>'+
        '<button class="stylePrimary" data-act="style-'+(buy?'buy':'wear')+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
    container.innerHTML='<div class="styleBar">'+styleButton('shop','精選套裝',!closet)+
      styleButton('closet','我的衣櫃 · '+owned.length,closet)+'<b>試玩券 × '+tickets+'</b></div>'+
      '<div class="styleGrid"><div class="styleStage" style="--tint:'+accent+'">'+
      '<div class="styleMirror"><canvas width="104" height="86" id="mannequin" aria-label="試穿'+title+'"></canvas></div>'+
      '<div class="styleName"><strong>'+title+'</strong><span>'+detail+'</span>'+
      '<div>'+styleButton('turn','轉身')+styleButton('walk',walk?'站立':'走動')+'</div></div></div>'+
      '<div class="styleShelf">'+(closet?'<div class="styleFilters">'+Object.entries(displayParts).map(([k,v])=>
        styleButton('part-'+k,v,part===k)).join('')+styleButton('clear',part==='all'?'還原':'卸下')+'</div>':'')+
      (cards?'<div class="styleCards">'+cards+'</div>':'<div class="styleEmpty">衣櫃還是空的。<br>到精選套裝試穿第一套時裝吧。</div>')+
      '</div></div><div class="styleActions">'+action+'</div>'+
      '<div class="styleInfo">僅改變外觀 · 同一存檔永久收藏 · 重新創角不補發試玩券</div>';
    stage=node('mannequin');
    mannequin(stage,s.hero,preview,0,dir,walk);
    for(const o of items) mannequin(node('thumb-'+o.id),s.hero,tryPiece(preview,part,o.id));
    if(focus) container.querySelector('[data-act="style-'+focus+'"]')?.focus({preventScroll:true});
  }
  function act(cmd) {
    let note='',focus=cmd;
    if(cmd==='closet' || cmd==='shop') {
      closet=cmd==='closet';
      part='all';
      preview=closet?{...s.hero.look}:makeLook(selected.id);
    } else if(cmd.startsWith('part-') && closet && Object.hasOwn(displayParts,cmd.slice(5))) {
      part=cmd.slice(5);
    } else if(cmd==='clear' && closet) {
      preview=tryPiece(preview,part,'');
    } else if(cmd.startsWith('pick-')) {
      const item=outfitById(cmd.slice(5));
      if(!item.id || (closet && !s.home.wardrobe.owned.includes(item.id))) return;
      if(!closet) selected=item;
      preview=tryPiece(preview,part,item.id);
    } else if(cmd==='turn' || cmd==='walk') {
      if(cmd==='turn') dir=-dir;
      else walk=!walk;
      render('',focus);
      return;
    } else if(cmd==='buy' && !closet && purchaseFashion(s,selected.id)) {
      review=true;
      render('','cancel');
      return;
    } else if(review && cmd==='pay-'+selected.id) {
      if(saveFashion(s,purchaseFashion(s,selected.id),write)) {
        note=selected.name+' 已入櫃，現在可以穿上';
        focus='wear';
        onSuccess();
      } else note='購買失敗，未扣券。請檢查存檔。';
    } else if(cmd==='wear' && !review) {
      if(saveFashion(s,changeLook(s,preview),write)) {
        note='已換上'+lookName(preview);
        onSuccess();
      } else note='未能儲存，已保留原穿搭。';
    } else if(cmd==='cancel') focus='buy';
    else return;
    review=false;
    render(note,focus);
  }
  render();
  return {act,draw};
}
