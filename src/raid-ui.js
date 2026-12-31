import { starChoice } from './star-armor.js';
import { STEP } from './data.js';
import { summonLevel } from './summon-data.js';
import { raidXP } from './raid.js';
import { raidDamageHint, raidLife, raidCardCount, raidCardPrice } from './raid-data.js';
import { raidCardKit, raidSkillLevels } from './raid-card.js';
import { JOBS, artTitle } from './careers.js';
import { bindingKeys, primarySlot } from './skill-bar.js';
import { basicAttack } from './job-combat.js';
import { raidRooms, towerRules, pianoKeys } from './raid-rooms.js';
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
  const stats=life?'傷害 +'+power+'%　生命 +'+life+(speed?'　攻速 +'+speed+'%':'')+(cool?'　冷卻 −'+cool+'%':''):'公會三樓 · 自選 0～9 階';
  return '<section class="raidSets"><strong>'+stats+'</strong>'+effects+
    '<small>0～9 階可混搭，同套取最高件數效果。傷害、攻速與冷卻也作用於契約獸。</small></section>';
}

function elapsedRaid(ticks) {
  const n=Math.floor(ticks*STEP);
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
}
// 動作提示與機關讀數分列，窄畫面也能同時看到倒數和應對方式。
export function raidReadout(d,p) {
  const r=d.room,a=d.wind && d.mark,info=raidRooms[d.tier],move=a && info.moves[a.key];
  const dir=x=>p.x<x?'→':'←',sign=n=>n>0?'＋':'−';
  let detail='',meter=null;
  let cue=move?.hint;
  if(a?.done) cue='已破解';
  else if(a?.blocked) cue='走出再進門';
  else if(a?.shape==='rail') cue=a.armed?'車擋已啟動':dir(a.pad)+' 引到車擋';
  else if(a?.shape==='bubble' && a.refilled) cue='留在氣泡內';
  else if(a?.key==='swap' && !a.swapped) cue='等待鏡面換位';
  else if(a?.shape==='pole' && !r.shield) cue='龍盾已破';
  if(a && (a.key==='wave' || a.shape==='jump' || a.shape==='rail') && d.wind<=.6) cue='現在跳！';
  switch(d.tier) {
    case 1:detail='裝甲 '+r.plates+' / 3　'+(r.rush?'巨獸衝撞':'車擋在軌道兩端');break;
    case 2:meter=r.air;detail='氧氣 '+Math.ceil(r.air)+'%　'+(Math.abs(p.x-r.bubble)<33?'氣泡內':'氣泡 '+dir(r.bubble))+(r.root?'　束縛中':'');break;
    case 3:detail=r.reverse?'左右反轉 '+Math.ceil(r.reverse)+' 秒':'幻惑 '+r.confusion+' / 3　黑影是真身';break;
    case 4:meter=r.heat;detail='爐溫 '+Math.floor(r.heat)+'　'+(r.heat>=70?'現在開閥碎甲！':'70 以上可碎甲');break;
    case 5:meter=r.noise;detail='噪音 '+Math.ceil(r.noise)+'　'+(r.hidden?'獵王潛伏中':'靜止能降噪');break;
    case 6:
      detail='自身 '+sign(r.pole)+'　'+(r.shield?'龍盾 '+sign(r.shield)+'　取 '+sign(-r.shield)+' 極碰龍':'龍盾已破');
      if(r.shield && r.swap<2 && a?.key!=='verdict') detail+='　即將換極';
      break;
    case 7:detail=a?.shape==='beat'?'琴鍵 '+r.notes.map((k,i)=>i===a.beat?'【'+pianoKeys[k]+'】':pianoKeys[k]).join(' › ')+'　命中 '+r.score:'踩亮起的琴鍵';break;
    case 8:detail=r.play?'墨影回放中 · 避開墨刃':'記錄腳步與出招'+(r.pool?' · 避開墨池':'');break;
    case 9:
      detail=a?.choices && !a.done?'← '+towerRules[a.choices[0]]+'　'+towerRules[a.choices[1]]+' →':
        r.laws.length?r.laws.map(n=>towerRules[n]).join(' · '):'已封印 '+r.sealed.length+' / 2';
      if(r.cycle>5.35) detail='重力反轉！ '+detail;
  }
  const idle=d.open?'弱點 · 傷害 +50%　'+Math.ceil(d.open)+' 秒':d.tier?info.rule:'閃避 '+d.charge+' / 3　·　趁隙反擊';
  const cast=move?move.name+' · '+cue+'　'+(Math.ceil(d.wind*10)/10).toFixed(1)+' 秒':idle;
  return {cast,detail,meter};
}
export function refreshRaid(match) {
  const {duel:d,floor,hero:p}=match.battle,m=floor.enemies[0];
  const update=(id,value)=>{
    const el=document.getElementById(id);
    if(el.textContent!==value) el.textContent=value;
  };
  update('realmTime',elapsedRaid(d.ticks));
  const hud=document.getElementById('realmHUD');
  const waiting=d.result==='loot',info=raidRooms[d.tier],readout=document.getElementById('raidRule');
  readout.hidden=waiting || !d.tier;
  hud.dataset.loot=waiting?'on':'off';
  if(waiting) {
    const o=floor.loot[0];
    hud.dataset.warn='off';
    update('realmName',d.tier+'階 '+info.name+'已倒下');
    update('realmCast',o.toss?'裝備掉落中…':nearbyGear(match.battle)?'按 Z 或點「撿取」取得裝備':o.x>p.x?'向右走近裝備 →':'← 向左走近裝備');
    return;
  }
  update('realmName',(d.deep?(d.breach>d.ticks?'破綻 · ':'深層 · '):'')+(d.useCard?'體驗 · ':'')+d.tier+'階 '+info.name+' · '+info.phases[d.phase-1]+'　'+Math.ceil(100*m.hp/m.max)+'%');
  update('realmSupply','補給 × '+(p.food+p.kits));
  const {cast,detail,meter}=raidReadout(d,p);
  update('realmCast',cast);
  update('raidRule',detail);
  readout.style.setProperty('--progress',(meter??0)+'%');
  readout.style.setProperty('--accent',info.color);
  const bar=document.getElementById('realmLife');
  bar.style.width=100*m.hp/m.max+'%';
  bar.title=Math.ceil(m.hp)+' / '+m.max;
  document.getElementById('realmHUD').dataset.warn=d.wind?'on':'off';
}
function demoRaidChoices(tier,set) {
  const options=(values,selected)=>values.map(([id,name])=>'<option value="'+id+'"'+(id===selected?' selected':'')+'>'+name+'</option>').join('');
  return '<div class="raidDemo"><b>獨立試演 · 不存檔</b><label>滿等 <select id="raidTier">'+
    options(raidRooms.map((room,n)=>[n,n+' 階 '+room.name]),tier)+'</select></label>'+
    '<label>試穿 <select id="raidSet">'+options([['','基本裝備'],...Object.entries(raidSets).map(([k,v])=>[k,v.name])],set)+'</select></label></div>';
}
function raidGate(p,selected,useCard,kit) {
  const rooms=raidRooms.map((room,n)=>'<option value="'+n+'"'+(selected===n?' selected':'')+'>'+n+' 階 · '+room.name+'</option>').join('');
  const mode=(key,label,on)=>'<button type="button" data-act="raid-'+key+'" aria-pressed="'+on+'">'+label+'</button>';
  return '<section class="raidGate" aria-label="副本選關"><label>挑戰關卡<select id="raidRoom">'+rooms+'</select></label>'+
    '<div>'+mode('normal','正式挑戰',!useCard)+(kit?mode('preview','九階體驗 × '+raidCardCount(p),useCard):'')+'</div></section>';
}
function raidKeyPanel(p,kit,keys=kit.keys) {
  const sample=structuredClone(p);
  const job=sample.legion||sample.blood||sample.assassin||sample.bow||sample.swordplay||sample.pack;
  job.sp=raidSkillLevels(kit);
  const list=Object.keys(kit.arts);
  const rows=[primarySlot,0,1,2,3,4].map(i=>{
    const options=[null,...list].map(k=>'<option value="'+(k??'')+'"'+(keys[i]===k?' selected':'')+'>'+
      (k?artTitle(sample,k):i===primarySlot?basicAttack(sample).name:'空位')+'</option>').join('');
    return '<label>'+bindingKeys[i]+'<select data-raid-key="'+i+'">'+options+'</select></label>';
  });
  return '<details class="raidKeys"><summary>本場技能 · '+JOBS[p.career.job].name+'　調整按鍵</summary><div>'+
    rows.join('')+'</div><p>重複選招會交換按鍵，離場恢復原配置。'+kit.tip+'</p></details>';
}
export function raidPanel(s,page,report,demo,set,choice={}) {
  const p=s.hero,{tier,level,max}=summonLevel(p.rank);
  const options=page==='raidResult'?report:choice;
  const selected=p.raidDrop?raidItems[p.raidDrop.id].tier:options.tier??tier;
  const info=raidRooms[selected],kit=!demo && raidCardKit(p),useCard=!!(kit && options.useCard);
  const choose='<button class="do" type="button" data-act="raid-choose">重新選關</button>';
  const button=(key,text)=>'<button class="do" type="button" data-act="raid-'+key+'">'+text+'</button>';
  const back='返回大廳';
  const hint=(p.divine?'<p>請神使固定 0 階 1 級，可穿戴 0～9 階裝備，不使用九階體驗卡。香火、神降時間及請神冷卻與本人共用。凡人按 O 燒香拜佛，或按 V 分次抵扣。</p>':'')+'<p>'+info.guide+'</p>';
  if(p.raidDrop && (page==='raid' || page==='duelPause')) {
    const item=raidItems[p.raidDrop.id],paused=page==='duelPause';
    const keep=demo?'試演重新整理後會重置。':'先離開也可以，回公會三樓的星門就能繼續撿。';
    return [info.place+' · 尚有裝備待撿','<div class="raidPrize"><small>已獲得經驗 +'+p.raidDrop.xp+'</small>'+
      '<b style="color:'+raidSets[item.set].color+'">'+item.name+'</b><span>走近裝備，按 Z 或點「撿取」。</span><small>'+keep+'</small></div>'+
      (paused?button('leave','先回大廳'):button('start',selected?'回'+info.place+'撿取':'回鐘塔撿取')),paused?'繼續撿取':back];
  }
  if(page==='duelPause') return [(useCard?'九階體驗 · ':'')+info.name+' · 暫停',hint+
    (useCard?'<p>體驗通關可得完整經驗，不掉裝備。放棄或重新整理不退卡。</p>':'')+
    '<p>按 Q 補血，按鍵盤 Esc 或下方按鈕繼續。放棄或重新整理會回到公會，沒有戰利品。</p>'+
    button('leave','放棄挑戰'),'繼續戰鬥'];
  if(page==='raidResult') {
    const {ticks,hits,dodges,loot,result}=report;
    const duration=ticks>0 && ticks*STEP<1?(ticks*STEP).toFixed(3)+' 秒':elapsedRaid(ticks);
    const score='<p>用時 '+duration+'　閃過 '+dodges+' 招　被擊中 '+hits+' 次</p>';
    if(useCard) {
      const won=result==='won',failed=result==='failed';
      const reward=won?'經驗 +'+report.xp+'　·　本人 '+tier+' 階 '+level+' 級':
        failed?'經驗未寫入，請確認儲存空間或其他分頁的進度。':'未通關，沒有獲得經驗。';
      return ['九階體驗 · '+(won?'挑戰成功':failed?'經驗未儲存':'挑戰失敗'),
        '<div class="raidPrize"><b>'+selected+' 階 · '+info.name+'</b><strong>'+reward+'</strong>'+score+
        '<small>已恢復原本技能。體驗不掉裝備、不計擊殺。剩餘 '+raidCardCount(p)+' 張。</small></div>'+choose,back];
    }
    if(result==='failed') return ['戰利品未儲存',score+'<p>寫入失敗，請確認儲存空間或其他分頁的進度。'+(p.raidDrop?'可重新載入後從三樓星門返回副本撿取。':'原存檔保留。')+'</p>',back];
    if(!loot) return [info.name+' · 挑戰失敗',score+hint+'<div class="quick">'+button('start','再次挑戰')+(demo?'':choose)+'</div>',back];
    const {item,message,xp}=loot;
    return ['已撿取戰利品',score+(report.star?'<p>★ 深層首勝，已點亮本階星印。</p>':'')+'<div class="raidPrize"><small>'+(demo?'試演限定 · ':'')+'經驗 +'+xp+'</small>'+
      '<b style="color:'+raidSets[item.set].color+'">'+item.name+'</b><span>'+raidItemText(item)+'</span><small>'+message+'</small></div>'+
      '<div class="quick">'+button('gear','查看裝備')+button('start','再次挑戰')+(demo?'':choose)+'</div>',back];
  }
  const cards=raidCardCount(p);
  const reward='經驗 +'+raidXP(p,selected)+'　·　'+(useCard?'沿用本人屬性與裝備，借用本職九階技能。不掉裝備、不計擊殺，離場不退卡。':
    '掉落 1 件 '+selected+' 階裝備，優先補齊缺件。走近後按 Z 或點「撿取」。');
  const enter=useCard?(cards?button('card','使用 1 張並進場'):'<b>請到任一安全層交易市場向梨安購買，每張 '+raidCardPrice+' 電梯幣。</b>'):
    button('start','進入'+info.place);
  return ['公會三樓 · '+info.place,(demo?demoRaidChoices(tier,set):raidGate(p,selected,useCard,kit))+starChoice(choice.deep,demo)+
    '<div class="raidIntro" style="--boss:'+info.color+'"><canvas id="raidPreview" data-tier="'+selected+'" aria-label="'+info.name+' · '+info.place+'" width="312" height="205"></canvas><small>本人 '+tier+' 階　'+level+' / '+max+' 級　·　'+(useCard?'九階體驗':demo?'獨立試演':'正式挑戰')+'</small><h2>'+selected+' 階 '+info.name+'</h2><strong>'+(info.title?info.title+' · ':'')+info.rule+'</strong>'+
    '<b>生命 '+raidLife(selected).toLocaleString('zh-TW')+'</b><p>'+reward+'</p>'+enter+'</div>'+
    (useCard?raidKeyPanel(p,kit,options.keys):'')+
    '<div class="raidArts">'+Object.values(info.moves).map(o=>'<span>'+o.name+'</span>').join('')+'</div>'+hint+
    '<p>'+(useCard?'體驗只更換本場技能與職業資源，原角色不會轉階。':'公會分身帶入裝備、技能與出戰名單。')+(p.blood?'入場補滿生命，血池沿用本人存量，可按 1 獻血。':'入場回滿，')+'補給會歸還。離場不保留戰況，原有疾病倒數仍會繼續。</p>'+
    raidWardrobe(p)+'<p>'+raidDamageHint+'首領生命與套裝加成為試玩值。</p>',back];
}
