import { itemStamp } from './visual-ui.js';
import { uiGlyph } from '../assets/interface-icons.js';
import { GOODS } from './data.js';
import { furnishings } from './furnishings.js';
import { expansionGoal, cabinHappiness, happinessPoints, happinessCap, happinessMax } from './happiness.js';

export function placementBenefit(preview) {
  if(!preview) return '';
  return preview.name+' · '+(preview.reason?preview.reason+'，幸福度不變':'安置後幸福度 +'+preview.delta+'（共 '+preview.score+'）');
}

export function happinessPanel(s) {
  const {score,groups,label,mood,bonus}=cabinHappiness(s.elevator);
  const {level,required,missing}=expansionGoal(s.elevator,score);
  const status=missing?'還差 '+missing+' 分':'已達標';
  const available=groups.filter(g=>g.score<happinessCap).flatMap(g=>g.types.filter(t=>!g.present.includes(t)));
  const hand=s.hero.carry?.type,packed=s.home.packed.find(o=>available.includes(o.type));
  const advice=available.includes(hand)?'放下手中的'+GOODS[hand].name:
    packed?'取出並安置'+GOODS[packed.type].name:
    available.length?'試著安置'+GOODS[available[0]].name:'五類都已滿分';
  const seat=s.elevator.items.find(o=>furnishings[o.type]?.relax);
  const tip=s.floor.relaxed?'本層已放鬆':seat?'靠近'+GOODS[seat.type].name+'，按 X':'安置沙發或收音機後按 X';
  const rows=groups.map(g=>'<div class="joyGroup"><div><strong>'+g.name+'</strong> '+g.score+' / '+happinessCap+'</div><div>'+
    g.types.map(t=>'<span'+(g.present.includes(t)?' class="placed">✓ ': '>')+itemStamp('prop'+t)+GOODS[t].name+'</span>').join('')+'</div></div>').join('');
  return '<section class="joyCard" aria-label="電梯幸福度"><div class="joyHead"><strong>'+uiGlyph('heart','#ffadba')+'電梯幸福度　'+score+' / '+happinessMax+
    '</strong><b>'+label+'</b></div><div class="joyMeter" aria-hidden="true"><i style="width:'+score/happinessMax*100+'%"></i></div>'+
    '<div><strong>升至 Lv.'+level+'</strong>　需幸福度 '+required+' · '+status+'</div>'+
    '<div>'+tip+' · 每層放鬆一次，心情最多 +'+mood+'（含幸福加成 +'+bonus+'）</div>'+
    '<details><summary>'+advice+(available.length?'，幸福度 +'+happinessPoints:'')+'　·　查看明細</summary>'+
    '<p>每安置一種家具加 '+happinessPoints+' 分，每類最多 '+happinessCap+' 分。同款只計一次，手持或收納期間不計分。每滿 '+happinessCap+' 分，放鬆時額外回復 1 點心情。擴建不扣分，收納後不降級。打勾代表已安置。</p>'+
    rows+'</details></section>';
}
