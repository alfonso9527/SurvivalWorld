import { reaperPromotionPanel } from './reaper-ui.js';
import { bloodPromotionPanel } from './blood-ui.js';
import { assassinPromotionPanel } from './assassin-ui.js';
import { bowPromotionPanel } from './bow-ui.js';
import { swordPromotionPanel } from './sword-ui.js';
import { bindingKeys } from './skill-bar.js';
import { promotionReason, timeRemaining } from './promotion.js';
import { pactChapters } from './promotion-data.js';
import { contractTree } from './contract-data.js';
import { summonLevel, summonRoster } from './summon-data.js';
import { activeUnits } from './contract.js';
import { artTitle, equippedArt } from './careers.js';

export function trialClock(d) {
  const n=timeRemaining(d);
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
}
export function refreshRealm(match) {
  const p=match.battle.hero,r=match.opponent.hero,d=match.battle.duel;
  const set=(id,v)=>{
    const el=document.getElementById(id);
    if(el.textContent!==v) el.textContent=v;
  };
  set('realmTime',trialClock(d));
  set('realmName',d.tier+(p.legion?' 階試煉君王　':p.blood?' 階試煉噬血者　':p.assassin?' 階試煉刺客　':p.bow?' 階試煉弓手　':p.swordplay?' 階試煉刀客　':' 階試煉師 · '+activeUnits(r).length+' 隻　')+Math.ceil(r.hp)+' / '+Math.ceil(r.max));
  set('realmSupply','補給 × '+(p.food+p.kits));
  set('realmCast',p.legion || p.blood || p.assassin?(d.mark?artTitle(r,d.mark.key)+(d.mark.high?' · 離開紅框':' · 低斬')+' · '+d.decision.toFixed(1)+' 秒':p.legion?'注意冥刃':p.blood?'注意血刃':'看準影子'):p.bow?(d.mark?(d.mark.rain?'箭雨':'平射')+' · '+d.decision.toFixed(1)+' 秒':'看準落點'):p.swordplay?(d.mark?artTitle(r,d.mark.key)+' · '+d.decision.toFixed(1)+' 秒':'看準刀痕'):d.cast?artTitle(r,d.cast):'萬靈契約');
  document.getElementById('realmLife').style.width=100*r.hp/r.max+'%';
}
function pactPortrait(tier,success=false) {
  return '<div class="realmPortrait'+(success?' ascend':'')+'"><canvas data-face="'+(tier+1)+
    '" width="168" height="168" aria-label="'+summonRoster[tier].name+'"></canvas></div>';
}
export function promotionPanel(s,page,report,demo) {
  const p=s.hero,{tier,level,max}=summonLevel(p.rank);
  if(p.legion) return reaperPromotionPanel(p,page,report,demo,promotionReason(s));
  if(p.blood) return bloodPromotionPanel(p,page,report,demo,promotionReason(s));
  if(p.assassin) return assassinPromotionPanel(p,page,report,demo,promotionReason(s));
  if(p.bow) return bowPromotionPanel(p,page,report,demo,promotionReason(s));
  if(p.swordplay) return swordPromotionPanel(p,page,report,demo,promotionReason(s));
  const button=(key,label)=>'<button type="button" class="do" data-act="realm-'+key+'">'+label+'</button>';
  const retry=button('start','再次挑戰');
  if(page==='duelPause') return ['萬靈神域 · 暫停',
    '<p>擊倒試煉師即可進階。時間耗盡或生命歸零可重新挑戰。暫停和選擇契約期間不計時。</p>'+
    '<p>按 Q 使用罐頭或藥包。試煉結束後，所有隨身物品都會歸還。</p>'+
    button('leave','放棄試煉，返回公會'),'繼續戰鬥'];
  if(page==='verdict') {
    if(report==='failed') return ['轉階尚未儲存','<p>無法寫入存檔，原階級與物品均保留。請確認儲存空間與其他分頁的進度後再載入。</p>','返回大廳'];
    if(report!=='settled') return [report==='timeout'?'時間已到':'挑戰失敗',
      '<p>星野　「契約還在。換個出手時機，再試一次吧。」</p><p>角色、夥伴及消耗品已恢復到入場前的狀態。</p>'+retry,'返回大廳'];
    const skills=Object.values(contractTree).filter(d=>d.tier===tier);
    return ['轉階成功　·　'+tier+' 階召喚師',
      '<div class="realmCard">'+pactPortrait(tier,true)+'<div><small>新契約</small><h2>'+summonRoster[tier].name+
      '</h2><p>'+pactChapters[tier]+'</p></div></div><p>累積經驗已結算，目前 '+tier+' 階 '+level+' 級。'+
      (level===max && tier<9?'已滿級，可再次挑戰。':'')+'</p><h2>新技能　·　按 V 分配 SP</h2>'+
      skills.map(d=>'<div class="entry"><div><b>'+d.name+'　·　'+d.kind+'</b><span>'+d.desc+'</span></div></div>').join(''),'返回轉階大廳'];
  }
  const target=tier+1,why=promotionReason(s);
  const slot=bindingKeys.findIndex((_,i)=>equippedArt(p,i)==='summon');
  const pact=slot<0?'請於入場前在技能頁裝上萬靈契約，或先派出夥伴。':'按 '+bindingKeys[slot]+' 管理契約。';
  const select=demo?'<label>獨立試演 · 不存檔　<select id="realmTier">'+summonRoster.slice(0,9).map((_,n)=>
    '<option value="'+n+'"'+(n===report?' selected':'')+'>'+n+' 階 → '+(n+1)+' 階</option>').join('')+'</select></label>':'';
  if(tier===9) return ['召喚師 · 萬靈神域',select+'<p>你已達到最高階，應龍與你同在。</p>','返回大廳'];
  return ['召喚師轉階試煉　·　萬靈神域',select+
    '<div class="realmCard">'+pactPortrait(target)+'<div><small>試煉師　·　'+target+' 階 1 級</small><h2>'+summonRoster[target].name+
    '　與 '+(target+1)+' 名夥伴</h2><p>開場全召喚，無裝備與天賦。對手已精通該階所有技能。</p></div></div>'+
    '<p>你的進度　'+tier+' 階 '+level+' / '+max+' 級　·　累積經驗 '+p.xp+'</p>'+
    '<p>在 5 分鐘內擊倒試煉師。入場回滿生命與魔力、重置冷卻。可用隨身補給，結束後歸還。失敗可立即重試。</p>'+
    '<p>目前出戰 '+activeUnits(p).length+' 隻。'+pact+'按 Q 補血。試煉內雙方傷害與回復倍率為暫定試玩值。</p>'+
    (why?'<b>'+why+'</b>':button('start','開始挑戰　·　5:00')),'返回大廳'];
}
