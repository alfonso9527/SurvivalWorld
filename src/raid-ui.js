import { STEP } from './data.js';
import { summonLevel } from './summon-data.js';
import { raidXP } from './raid.js';
import { raidMoves, raidLife, raidPhaseTitle } from './raid-data.js';
import { nearbyGear } from './ground-gear.js';
import { raidItems, raidSets, raidStats, setValue, raidItemText } from './raid-gear.js';

export function raidWardrobe(p) {
  const {counts,power,life,cool,speed}=raidStats(p);
  const effects=Object.entries(raidSets).map(([id,set])=>{
    const n=counts[id]||0;
    const thresholds=set.steps.map((v,i)=>{
      const count=2+2*i;
      return '<span class="'+(n>=count?'lit':'')+'">'+count+'件 '+setValue(set,v)+'</span>';
    }).join('');
    return '<div style="--tint:'+set.color+'"><b>'+set.name+' '+n+'/6</b> '+set.label+thresholds+'</div>';
  }).join('');
  const stats=life?'傷害 +'+power+'%　生命 +'+life+(speed?'　攻速 +'+speed+'%':'')+(cool?'　冷卻 −'+cool+'%':''):'公會三樓 · 挑戰終鐘守衛';
  return '<section class="raidSets"><strong>'+stats+'</strong>'+effects+
    '<small>0～9 階可混搭，同套取最高件數效果。傷害、攻速與冷卻也作用於契約獸。</small></section>';
}

function elapsedRaid(ticks) {
  const n=Math.floor(ticks*STEP);
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
}
export function refreshRaid(match) {
  const {duel:d,floor,hero:p}=match.battle,m=floor.enemies[0];
  const update=(id,value)=>{
    const el=document.getElementById(id);
    if(el.textContent!==value) el.textContent=value;
  };
  update('realmTime',elapsedRaid(d.ticks));
  const hud=document.getElementById('realmHUD');
  const waiting=d.result==='loot';
  hud.dataset.loot=waiting?'on':'off';
  if(waiting) {
    const o=floor.loot[0];
    hud.dataset.warn='off';
    update('realmName',d.tier+'階 終鐘守衛已倒下');
    update('realmCast',o.toss?'裝備掉落中…':nearbyGear(match.battle)?'按 Z 或點「撿取」取得裝備':o.x>p.x?'向右走近裝備 →':'← 向左走近裝備');
    return;
  }
  update('realmName',d.tier+'階 終鐘守衛 · '+raidPhaseTitle[d.phase-1]+'　'+Math.ceil(100*m.hp/m.max)+'%');
  update('realmSupply','補給 × '+(p.food+p.kits));
  const move=d.mark && raidMoves[d.mark.key];
  const hint=d.mark?.key==='wave' && d.wind<=.6?'現在跳！':move?.hint;
  update('realmCast',d.wind?move.name+' · '+hint+'　'+(Math.ceil(d.wind*10)/10).toFixed(1)+' 秒':
    d.open?'破甲 · 傷害 +50%　'+Math.ceil(d.open)+' 秒':'閃避 '+d.charge+' / 3　·　趁隙反擊');
  const bar=document.getElementById('realmLife');
  bar.style.width=100*m.hp/m.max+'%';
  bar.title=Math.ceil(m.hp)+' / '+m.max;
  document.getElementById('realmHUD').dataset.warn=d.wind?'on':'off';
}
function demoRaidChoices(tier,set) {
  const options=(values,selected)=>values.map(([id,name])=>'<option value="'+id+'"'+(id===selected?' selected':'')+'>'+name+'</option>').join('');
  return '<div class="raidDemo"><b>獨立試演 · 不存檔</b><label>滿等 <select id="raidTier">'+
    options(Array.from({length:10},(_,n)=>[n,n+' 階']),tier)+'</select></label>'+
    '<label>試穿 <select id="raidSet">'+options([['','基本裝備'],...Object.entries(raidSets).map(([k,v])=>[k,v.name])],set)+'</select></label></div>';
}
export function raidPanel(s,page,report,demo,set) {
  const p=s.hero,{tier,level,max}=summonLevel(p.rank);
  const button=(key,text)=>'<button class="do" type="button" data-act="raid-'+key+'">'+text+'</button>';
  const back='返回大廳';
  const hint='<p>震鐘時跳起，墜錘與回音要離開紅框，擺刃時換邊避免被推開。十二點報時要站進綠柱。閃過三招讓鐘甲破裂，趁機猛攻！</p>';
  if(p.raidDrop && (page==='raid' || page==='duelPause')) {
    const item=raidItems[p.raidDrop.id],paused=page==='duelPause';
    const keep=demo?'試演重新整理後會重置。':'先離開也可以，回公會三樓的星門就能繼續撿。';
    return ['午夜鐘塔 · 尚有裝備待撿','<div class="raidPrize"><small>已獲得經驗 +'+p.raidDrop.xp+'</small>'+
      '<b style="color:'+raidSets[item.set].color+'">'+item.name+'</b><span>走近裝備，按 Z 或點「撿取」。</span><small>'+keep+'</small></div>'+
      (paused?button('leave','先回大廳'):button('start','回鐘塔撿取')),paused?'繼續撿取':back];
  }
  if(page==='duelPause') return ['終鐘守衛 · 暫停',hint+
    '<p>按 Q 補血，按鍵盤 Esc 或下方按鈕繼續。放棄或重新整理會回到公會，沒有戰利品。</p>'+
    button('leave','放棄挑戰'),'繼續戰鬥'];
  if(page==='raidResult') {
    const {ticks,hits,dodges,loot,result}=report;
    const score='<p>用時 '+elapsedRaid(ticks)+'　閃過 '+dodges+' 招　被擊中 '+hits+' 次</p>';
    if(result==='failed') return ['戰利品未儲存',score+'<p>寫入失敗，請確認儲存空間或其他分頁的進度。'+(p.raidDrop?'可重新載入後從三樓星門返回鐘塔撿取。':'原存檔保留。')+'</p>',back];
    if(!loot) return ['鐘聲未歇',score+hint+button('start','再次挑戰'),back];
    const {item,message,xp}=loot;
    return ['已撿取戰利品',score+'<div class="raidPrize"><small>'+(demo?'試演限定 · ':'')+'經驗 +'+xp+'</small>'+
      '<b style="color:'+raidSets[item.set].color+'">'+item.name+'</b><span>'+raidItemText(item)+'</span><small>'+message+'</small></div>'+
      '<div class="quick">'+button('gear','查看裝備')+button('start','再次挑戰')+'</div>',back];
  }
  return ['公會三樓 · 午夜鐘塔',(demo?demoRaidChoices(tier,set):'')+
    '<div class="raidIntro"><small>'+tier+' 階　'+level+' / '+max+' 級　·　單一首領</small><h2>終鐘守衛</h2>'+
    '<b>生命 '+raidLife(tier).toLocaleString('zh-TW')+'　·　滿級約 5～10 分鐘，強裝約 3 分鐘</b>'+
    '<p>經驗 +'+raidXP(p,tier)+'　·　掉落 1 件 '+tier+' 階裝備，優先補齊缺件。走近後按 Z 或點「撿取」。</p>'+
    button('start','進入鐘塔')+'</div>'+hint+
    '<p>公會分身帶入裝備、技能與出戰名單，入場回滿，補給會歸還。失敗可重試，離場不保留戰況。角色原有疾病倒數仍會繼續。</p>'+
    raidWardrobe(p)+'<p>套裝加成、掉落及鐘甲的連擊減傷均為試玩值。</p>',back];
}
