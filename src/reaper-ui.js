import { artGlyph } from '../assets/interface-icons.js';
import { courtPanel } from './court-ui.js';
import { adamId, adamRateText, autoPact, trialLoan } from './adam-data.js';
import { readReaper } from './legion-battle.js';
import { reaperSchools, reaperTier, reaperWeapons, reaperTransferHint, reaperHint, royalHeart, reaperTree, reaperReason, reaperSP, reaperGain, reaperMana, legionLimit } from './reaper-data.js';
import { graveEligible, soulUpkeep, soulLoad, soulCount, soulPrice, localSouls, pactRows, callChance, lastPrice } from './legion.js';
import { soulBook, soulGrade, soulSignature, soulWeight } from './soul-index.js';
import { skillTier, tierFrame } from './skill-tiers.js';
import { summonLevel } from './summon-data.js';

const ghostBtn=(key,text,disabled=false)=>'<button class="do" type="button" data-necro="'+key+'"'+(disabled?' disabled':'')+'>'+text+'</button>';
export function reaperInvite(p) {
  if(p.legion || p.career.stage!=='play') return '';
  const g=p.graveSeal;
  if(!graveEligible(p)) {
    return '<details class="skillHelp" data-skill-fold="grave"><summary>冥界的低語 · 討伐首領 '+(g?.bosses??0)+' / 3</summary>'+
      '<p>'+reaperTransferHint+'</p></details>';
  }
  const why=g.birth?'出生覺醒':g.token?'持有冥王信物':'討伐首領 3 / 3';
  const cost='原職技能、職業資源與召喚物將永久失去，保留等級、天賦、裝備與配點。';
  return '<div class="bladeRoutes"><div><b>冥界的低語　'+why+'</b><span>可轉為「死靈君王」。'+cost+'</span></div>'+
    ghostBtn('accept','接受召喚')+'</div>';
}
export function reaperSummary(p) {
  return '<div class="bladeRoutes"><div><b>'+reaperWeapons[p.legion.weapon][0]+'　·　亡靈槽 '+soulLoad(p.legion)+' / '+legionLimit(p)+'</b><span>'+reaperHint+'</span></div>'+ghostBtn('hall','亡靈殿堂')+'</div>';
}
export function reaperTreePage(p,selected) {
  const t=skillTier(p,selected);
  return tierFrame(p,t,reaperSummary(p)+'<div class="pactTree bladeTree">'+Object.values(reaperTree).filter(d=>d.tier===t).map(d=>{
    const why=reaperReason(p,d.key),learned=d.innate?reaperTier(p)>=t:p.legion.sp[d.key];
    const cost=d.mp!==undefined?' · '+d.seconds+' 秒 · '+(d.key==='nrEnd'?'全部':d.mp)+' MP':'';
    return '<section class="entry"><div><b>'+artGlyph(d.key??'basic',d.name,d.color??'#86dfd9')+'<small>'+d.kind+'</small> '+d.name+cost+'</b><span>'+d.desc+'</span>'+
      (why && !learned && !d.innate?'<em>'+why+'</em>':'')+'</div>'+(d.innate?'<small>'+(learned?'天生':'升階覺醒')+'</small>':
      '<button class="do" data-act="learn-'+d.key+'"'+(why?' disabled':'')+'>'+(learned?'已學習':d.cost+' SP 學習')+'</button>')+'</section>';
  }).join('')+'</div>',true);
}
function soulTitle(d) {
  return d.name+' · '+d.tier+' 階'+soulGrade(d)+' · '+soulWeight(d)+' 槽';
}
function spiritRow(p,r,frozen) {
  const d=r.d,id=':'+r.id,price=soulPrice(p,d,!r.hp);
  const action=!r.hp?'revive':r.out?'back':'send';
  return '<section class="graveRow"><b>'+soulTitle(d)+' × '+r.n+'</b><span>'+(r.out?'出戰':r.hp?'待命':'陣亡')+
    '　HP '+Math.ceil(r.hp)+' / '+d.max+'　攻擊 '+d.atk+'　防禦 '+d.guard+'</span><span>'+d.moves.map(v=>v.name).join('、')+(d.id===adamId?' · '+d.passives.join('、'):'')+'</span>'+
    '<div>數量 <input type="number" aria-label="操作數量" min="1" max="'+r.n+'" value="'+r.n+'">'+
    ghostBtn(action+id,r.out?'撤回':(r.hp?'出征':'復活')+' · 每隻 '+Number(price.toFixed(1))+' MP')+
    (reaperTier(p)>=9?ghostBtn('merge'+id,'移入真身',r.lock || !r.hp || frozen):'')+
    ghostBtn('lock'+id,r.lock?'已鎖定':'鎖定')+ghostBtn('free'+id,'解約',r.lock)+
    (r.out && p.legion.sp.nrShift?ghostBtn('guard'+id,p.legion.guard===r.id?'已指定':'指定置換'):'')+
    '<select aria-label="編入隊伍">'+Array.from({length:6},(_,i)=>'<option value="'+i+'"'+(r.team===i?' selected':'')+'>'+(i?'第 '+i+' 隊':'未編隊')+'</option>').join('')+
    '</select>'+ghostBtn('team'+id,'編入')+'</div></section>';
}
export function graveHall(s,tab='call',offset=0) {
  const p=s.hero,a=p.legion,awake=royalHeart(p),load=soulLoad(a),max=legionLimit(p);
  const pending=localSouls(s),limit=12;
  const intro='<div class="graveHead"><b>亡靈槽 '+load+' / '+max+'　出戰 '+soulCount(a)+' 隻</b><span>MP '+Math.floor(a.mp)+' / '+reaperMana(p)+
    '　回復 '+Number(reaperGain(p).toFixed(2))+' / 秒　維持 '+Number((soulLoad(a,true)*soulUpkeep(readReaper(p)?.b.nrWorld)).toFixed(2))+' / 秒</span></div>';
  const tabs='<nav>'+[['call','殘魂 '+pending.length],['army','亡靈庫'],...(awake?[['court','君王御座']]:[]),['weapon','武裝'],['book','圖鑑']].map(([k,t])=>ghostBtn('tab:'+k,t,k===tab)).join('')+'</nav>';
  if(tab==='court' && awake)return '<div class="graveHall">'+intro+tabs+courtPanel(s,ghostBtn,offset)+'</div>';
  let info='',rows=[],render;
  if(tab==='call') {
    rows=pending;
    info=(a.rows.some(r=>!r.out && r.hp && (!r.bound || r.bound==='core'))?ghostBtn('send','待命亡靈出征 · 自動追擊'):'')+
      '<p>「臣服吧，亡靈」　每個殘魂可呼喊三次，一般殘魂最後一次可加注 MP。亞當每次成功率依本輪個人有效傷害占最大生命的比例計算，試演可切換必定回應。換樓時普通與世界首領殘魂消散。滿槽不消耗次數，玩家槽同種首領限一隻，移入真身後可再次收服。</p>'+
      (trialLoan(s.elevator) && pending.some(v=>v.d.id===adamId)?'<p>十王滿編試玩 · 契約成功才由未鎖定、未編隊、未指定置換的赤鐵戰豬讓位。十隻副本王全部保留。</p>':'')+
      (awake && pending.length?ghostBtn('call:0','全場呼喊',!!s.duel):'')+(pending.length?'':'<p>擊倒怪物後在原地圖呼喊。正式副本首領可在返回大廳後呼喊。</p>');
    render=v=>{
      const world=v.d.id===adamId,rate=world && autoPact(s.elevator)?1:callChance(p,v),no=!!s.duel || !pactRows(s,v.d);
      return '<section class="graveRow"><b>'+soulTitle(v.d)+'</b><span>剩餘 '+(3-v.tries)+' 次 · 成功率 '+(world?adamRateText(rate):Math.floor(rate*100)+'%')+'</span><div>'+
        ghostBtn('call:'+v.id,'臣服吧，亡靈',no)+(!world && v.tries===2 && rate<1?ghostBtn('boost:'+v.id,'強化至 '+Math.floor(callChance(p,v,true)*100)+'% · '+lastPrice(v.d)+' MP',no):'')+'</div></section>';
    };
  } else if(tab==='army') {
    rows=a.rows.filter(r=>!r.bound).sort((x,y)=>Number(y.d.id===adamId)-Number(x.d.id===adamId));
    info='<p>出征後自動追擊，目標倒下就換敵，無敵人時會拆除附近路障。保留生前屬性與招式，不會成長。出征消耗 MP，魔力耗盡優先撤回普通亡靈。回復和維持費相同時，再撤回一部分即可回魔。解約無法復原。</p>'+
      '<div class="graveTools"><select aria-label="指揮隊伍" id="graveTeam"><option value="0">全軍</option>'+
      [1,2,3,4,5].map(i=>'<option value="'+i+'">第 '+i+' 隊</option>').join('')+'</select>'+
      ghostBtn('send','出征')+ghostBtn('back','撤回')+ghostBtn('revive','復活')+ghostBtn('free','解除未鎖定',!!s.duel)+'</div>'+
      (rows.length?'':'<p>尚未締結契約，先到殘魂頁呼喊。</p>');
    render=r=>spiritRow(p,r,!!s.duel);
  } else if(tab==='weapon') {
    info='<p>按 4 輪換普攻武器，技能自動使用專屬武器。七階起七武器會自主攻擊。</p>';
    rows=reaperWeapons;
    render=([name,range,scale,tempo,desc],n)=>'<section class="graveRow"><b>'+name+' · '+desc+'</b><span>射程 '+range+'　每擊 ×'+scale+'　間隔 '+tempo+' 秒</span>'+
      ghostBtn('equip:'+n,n===a.weapon?'使用中':n>reaperTier(p)?n+' 階解鎖':'換裝',n>reaperTier(p)||a.weapon===n)+'</section>';
  } else {
    const all=soulBook();
    for(const r of a.rows) if(!all.some(d=>soulSignature(d)===soulSignature(r.d))) all.push(r.d);
    rows=all.sort((l,r)=>Number(a.seen.includes(soulSignature(r)))-Number(a.seen.includes(soulSignature(l))));info='<p>已締約 '+a.seen.length+' 種。解約後仍保留圖鑑紀錄。</p>';
    render=d=>'<section class="graveRow"><b>'+(a.seen.includes(soulSignature(d))?'已締約':'未締約')+'　'+d.name+'</b><span>'+soulGrade(d)+' · '+d.moves.map(v=>v.name).join('、')+'</span></section>';
  }
  const n=Math.min(offset,Math.max(0,Math.floor((rows.length-1)/limit)));
  return '<div class="graveHall">'+intro+tabs+info+(rows.length>limit?'<nav>'+ghostBtn('page:'+(n-1),'上一頁',!n)+' '+(n+1)+' / '+Math.ceil(rows.length/limit)+' '+ghostBtn('page:'+(n+1),'下一頁',(n+1)*limit>=rows.length)+'</nav>':'')+
    rows.slice(n*limit,n*limit+limit).map(render).join('')+'</div>';
}
export function reaperPromotionPanel(p,page,report,demo,why) {
  const {tier,level,max}=summonLevel(p.rank);
  if(page==='duelPause') return ['試冥 · 暫停','<p>離開紅框，或用瞬影躲開攻擊。</p><button class="do" data-act="realm-leave">返回公會</button>','繼續戰鬥'];
  if(page==='verdict' && report==='settled') return ['轉階成功　·　'+reaperSchools[tier],'<p>已解鎖 '+tier+' 階，按 V 進入技能樹。剩餘 '+reaperSP(p)+' SP。</p>','返回轉階大廳'];
  const select=demo?'<select id="realmTier" aria-label="試煉階級">'+Array.from({length:9},(_,n)=>'<option value="'+n+'"'+(tier===n?' selected':'')+'>'+n+' 階 → '+(n+1)+' 階</option>').join('')+'</select>':'';
  const failed=page==='verdict'?(report==='failed'?'儲存失敗，原進度保留。':'試煉未通過，補給已復原。'):'';
  return ['死靈君王轉階 · 試冥',select+'<h2>'+tier+' 階 '+reaperSchools[tier]+'　'+level+' / '+max+' 級</h2><p>'+failed+
    '五分鐘內擊敗試煉死靈君王。看準紅框移動或閃避，跳躍能躲過低斬。先派出亡靈，按 4 切換武器。</p>'+
    (why?'<b>'+why+'</b>':'<button class="do" data-act="realm-start">開始挑戰</button>'),'返回大廳'];
}
