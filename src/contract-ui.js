import { artGlyph } from '../assets/interface-icons.js';
import { saddleTraits } from './cavalry.js';
import { reaperTreePage } from './reaper-ui.js';
import { bloodTreePage } from './blood-ui.js';
import { assassinTreePage } from './assassin-ui.js';
import { bowTreePage } from './bow-ui.js';
import { heroAttackPower } from './attack-power.js';
import { skillTier, tierFrame } from './skill-tiers.js';
import { swordTreePage } from './sword-tree-ui.js';
import { manaRateText } from './vitals.js';
import { soulCapacity, contractTree, spiritList, learned, elements, phoenixForms, awakeningEffects } from './contract-data.js';
import { activeUnits, maxMana, entryCost, unitDrain, spiritStats, soulBurstStats, spLeft, learnReason, offerings } from './contract.js';
import { gearItems } from './equipment.js';
import { summonLevel, summonRoster, awaitingTrial } from './summon-data.js';
import { drawSpiritFrame, spiritTexture } from '../assets/spirit-atlas.js';

function pactButton(cmd,label,off=false,style='') {
  return '<button class="do '+style+'" data-act="'+cmd+'"'+(off?' disabled':'')+'>'+label+'</button>';
}
export function manaLine(p) {
  return 'MP '+Math.floor(p.pack.mp)+' / '+maxMana(p)+'　'+manaRateText(p);
}
function burstPreview(p) {
  if(!learned(p,'soulBurst')) return '';
  const {members,souls,power}=soulBurstStats(p);
  const value=members.length && souls?'基礎傷害 '+Math.round(power).toLocaleString('zh-TW'):members.length?'靈魂不足':'尚無夥伴出戰';
  return '<b>靈魂爆發 · '+members.length+' 隻 · '+value+'</b>';
}
export function packSummary(p) {
  const a=p.pack,{tier,level,max}=summonLevel(p.rank);
  return '<div class="pactTop"><div><strong>'+tier+' 轉 · '+level+' / '+max+' 級</strong><b>'+activeUnits(p).length+' / '+a.units.length+' 出戰</b><b>'+(p.raidForm?'九階體驗':spLeft(p)+' SP')+'</b></div>'+
    '<div class="pactGauge"><i style="width:'+100*a.mp/maxMana(p)+'%"></i></div><div><b>'+manaLine(p)+'</b>'+
    (a.possession?'<b>萬靈附生 '+Math.ceil(p.career.timers.possession)+' 秒 · '+a.possession.ids.length+' 隻提供加成</b><b>'+(a.active||a.avatar?'同步主攻 ':'主人主攻 ')+heroAttackPower(p).toFixed(1)+'</b><b>攻擊 +'+a.possession.attack.toFixed(1)+'</b><b>生命上限 +'+a.possession.life+'</b>':'')+
    (learned(p,'reservoir')?'<b>靈魂 '+a.souls+' / '+soulCapacity+'</b>':'')+(a.element>=0?'<b>'+elements[a.element]+'屬性</b>':'')+
    burstPreview(p)+(a.buff.poison?'<b>中毒 · 回魔降低</b>':'')+(a.shield?'<b>護盾 '+Math.ceil(a.shield)+'</b>':'')+'</div></div>';
}
export function skillTreePage(p,selected) {
  if(p.legion) return reaperTreePage(p,selected);
  if(p.blood) return bloodTreePage(p,selected);
  if(p.assassin) return assassinTreePage(p,selected);
  if(p.bow) return bowTreePage(p,selected);
  if(p.swordplay) return swordTreePage(p,selected);
  const t=skillTier(p,selected);
  const rows=Object.values(contractTree).filter(d=>d.tier===t);
  const progress=rows.filter(d=>!t||learned(p,d.key)).length+' / '+rows.length+' 已習得';
  return tierFrame(p,t,'<div class="pactTree"><div class="skillProgress"><b>契約技能</b><span>'+progress+'</span></div>'+
    rows.map(d=>{
      const n=t?learned(p,d.key):1,reason=learnReason(p,d.key);
      const prior=contractTree[d.requires];
      return '<section class="entry"><div><b>'+artGlyph(d.key??'basic',d.name,d.color??'#86dfd9')+'<small>'+d.kind+'</small> '+d.name+'　'+n+'/'+d.max+'</b><span>'+d.desc+
        (d.mp?'　'+d.mp+' MP'+(d.kind==='開關'?'/秒':''):'')+(d.seconds && d.key!=='possession'?' · '+d.seconds+' 秒':'')+'</span>'+
        (prior&&!learned(p,d.requires)?'<em>前置 · '+prior.tier+' 階 '+prior.name+'</em>':'')+'</div>'+
        (t?pactButton('learn-'+d.key,n===d.max?'已滿級':d.cost+' SP '+(n?'升級':'學習'),!!reason):'')+'</section>';
    }).join('')+'</div>'+
    (awaitingTrial(p)?'<p>本階已滿級 · 已累積 '+p.xp+' 經驗。到星燈商街電梯公會二樓挑戰轉階。</p>':'')+
    '<p>每升 1 級獲得 1 SP。學習後可在技能配置換入主動招式，進化沿用原按鍵與冷卻。投入後無法退還。數值暫定。</p>'+packSummary(p),true);
}
function pactCard(p,u,select) {
  const a=p.pack,d=spiritList[u.id],st=spiritStats(p,u),cost=entryCost(p,u),rest=u.egg||a.buff['legacy'+u.id];
  const label=a.possession && u.out?'出戰 · 同步中':rest?'恢復中 '+Math.ceil(rest)+' 秒':!u.hp?'陣亡':u.out?'出戰':'待命';
  const name=u.awake?d.awake:d.name;
  const extra=u.id===9?' · '+phoenixForms[u.lives]:u.id===8?' · 吞噬 '+a.devour:u.id===4?' · '+elements[Math.floor(a.cycle/5)]:'';
  const cmd=select?pactButton('choose-'+u.id,'選擇',!u.hp||select!=='avatar'&&!u.out):
    u.out?pactButton('off-'+u.id,'收回'):pactButton((u.hp?'on-':'revive-')+u.id,(u.hp?'召喚 ':'復甦 ')+cost+' MP',rest||a.mp<cost||p.carry,u.hp?'':'warn');
  return '<article class="pactCard'+(u.out?' deployed':'')+'"><div><canvas width="168" height="168" data-face="'+u.id+'" aria-label="'+name+'"></canvas>'+
    '<section><strong>'+name+'</strong><small>'+label+extra+'</small><span>生命 '+Math.ceil(u.hp)+' / '+st.max+'　耗魔 '+unitDrain(p,u).toFixed(1)+'/秒</span></section>'+cmd+'</div>'+
    (select?'':'<div class="pactRide"><small>'+saddleTraits[u.id]+'</small>'+
      pactButton('saddle-'+u.id,a.riding && (a.saddle??4)===u.id?'下騎':a.saddle===u.id?'騎乘 · 5':'騎乘',!u.out || !!p.carry)+'</div>')+
    '<details><summary>能力與招式</summary><p>物攻 '+st.physical.toFixed(1)+' · 魔攻 '+st.magic.toFixed(1)+' · 物防 '+st.armor.toFixed(2)+' · 魔防 '+st.resist.toFixed(2)+
    '<br>攻速 '+(st.rate/.9).toFixed(2)+' · 移速 '+Math.round(st.speed)+' · 暴擊 '+Math.round(st.critical*100)+'% ×'+st.multiplier.toFixed(2)+' · 冷卻恢復 ×'+st.recovery.toFixed(2)+
    '<br>主動　'+d.skills.map((s,i)=>s+(u[['skill','second','third'][i]]?' '+Math.ceil(u[['skill','second','third'][i]])+'秒':'')).join('、')+
    (d.passives?'<br>被動　'+d.passives:'')+'<br>覺醒　'+d.awake+'（'+awakeningEffects[u.id]+'）<br>共生　'+d.bonus+'</p>'+
    (select?'':pactButton('priority-'+u.id,'優先收回',a.order[0]===u.id))+'</details></article>';
}
export function contractPage(p,selection='') {
  const a=p.pack;
  if(!a) return '';
  if(selection==='imbue') return packSummary(p)+'<h2>選擇附魔元素</h2><div class="pactOptions">'+
    elements.map((v,i)=>pactButton('choose-'+i,v+' · '+['灼燒','破甲','連鎖','加速','回血','衰弱','淨化護盾'][i])).join('')+'</div>';
  const idle=a.units.filter(u=>!u.out&&u.hp),all=idle.reduce((n,v)=>n+entryCost(p,v),0);
  return packSummary(p)+(selection?'<h2>'+contractTree[selection].name+' · 選擇目標</h2>':
    '<div class="pactOptions">'+pactButton('allOn','全部召喚 · '+all+' MP',!idle.length||p.carry||a.mp<all)+pactButton('allOff','全部收回',!a.active&&!a.avatar)+
    (a.units[8]?.out?pactButton('tab-feeding','餵食土螻'):'')+'</div><p>選騎乘可記住夥伴，按 5 上下騎。飛行時按住跳躍上升、方向下下降。全部召喚只含存活成員。復甦基礎耗魔為召喚的 5 倍。魔力不足時先關閉持續技能，再依序收回。</p>')+
    '<div class="pactGrid">'+a.units.map(u=>pactCard(p,u,selection)).join('')+'</div>'+
    (selection?'':'<p>收回順序　'+a.order.map(id=>spiritList[id].name).join(' → ')+'</p>');
}
export function drawContractFaces(root) {
  root.querySelectorAll('canvas[data-face]').forEach(canvas=>{
    const id=Number(canvas.dataset.face),shape=id<2?(id?'frost':'night'):summonRoster[id-1].members[0].shape;
    const image=spiritTexture(shape);
    const paint=()=>{
      const c=canvas.getContext('2d');c.save();c.translate(84,141);c.scale(2,2);
      drawSpiritFrame(c,shape,0,1,false,'#ffffff');c.restore();
    };
    if(image?.complete) paint();else image?.addEventListener('load',paint,{once:true});
  });
}
export function feedingPage(p) {
  const a=p.pack,labels={life:'生命',power:'物攻',guard:'防禦',magic:'魔攻',regen:'回血',bonus:'增傷'};
  const item=(k,n,stat)=>'<div class="entry"><b>'+n+'<span>'+labels[stat]+'成長 +'+(gearItems[k]?4:1)+'</span></b><details><summary>餵食</summary>'+
    pactButton('feed-'+k,'確認消耗一件',false,'warn')+'</details></div>';
  return '<h2>永久成長 · 僅限本角色</h2><p>'+Object.entries(labels).map(([k,n])=>n+' '+a.food[k]).join('　')+
    '</p><p>只列出隨身材料與未穿戴裝備。確認後永久消耗，無法取回。</p>'+
    Object.entries(offerings).filter(([k])=>p[k]).map(([k,[n,stat]])=>item(k,n+' × '+p[k],stat)).join('')+
    Object.entries(gearItems).filter(([k])=>p.owned[k]&&!p.wear[k]).map(([k,v])=>item(k,v.name,v.slot==='weapon'?'power':['ring','charm'].includes(v.slot)?'bonus':'guard')).join('');
}
