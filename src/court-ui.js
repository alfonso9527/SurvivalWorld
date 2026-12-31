import { courtSeats, courtStats, courtStages, courtRate } from './sovereign.js';
import { soulWeight } from './soul-index.js';
import { soulPrice } from './legion.js';
import { reaperTier } from './reaper-data.js';

export function courtPanel(s,button,offset){
  const p=s.hero,a=p.legion,v=courtStats(a),c=a.court,tier=reaperTier(p);
  const frozen=!!s.duel,seat=c?.seat??0;
  const name=courtStages[v.stage][1],next=courtStages[v.stage+1];
  const num=n=>n.toLocaleString('zh-TW',{maximumFractionDigits:2});
  const seats=courtSeats.map((title,i)=>button('seat:'+i,title,i===seat || i===4 && !v.load || i && !!p.carry)).join('');
  const top='<section class="royalSeat"><canvas width="356" height="256" aria-label="御座預覽"></canvas><div><small>君王御座　／　5 上下座</small><h2>'+
    (seat===4?name:courtSeats[seat])+'</h2><div class="graveTools">'+seats+'</div><p>君王空手端坐，御座代行普攻與施法。七件武器浮在身後。按 J 依序飛出迎擊，按 4 切換先鋒，下座恢復手持。</p><p>抬轎步行，戰車加速。浮座與真身按住跳躍升空，方向下下降。</p></div></section>';
  if(tier<9)return top+'<p>九階解鎖真身。投入亡靈可騰出玩家槽，真身依投入槽數成長。</p>';
  const dead=a.rows.filter(r=>r.bound==='lost'),restored=a.rows.some(r=>r.bound==='restored');
  const total=dead.reduce((n,r)=>n+soulPrice(p,r.d,true)*r.n,0);
  const plan=c?.plan?.reduce((n,x)=>n+x.n,0)||0;
  const stock=a.rows.some(r=>!r.bound && r.hp && !r.lock);
  const info='<section class="graveHead courtMeter"><b>'+ (v.load?name:'尚未融合')+'　'+num(v.load)+' 槽 · 無上限　'+num(v.count)+' 隻</b>'+
    '<progress max="'+(next?.[0]||v.load)+'" value="'+v.load+'"></progress><span>'+(next?'距「'+next[1]+'」還差 '+num(next[0]-v.load)+' 槽':'已達最終外觀，屬性可繼續累加')+'</span>'+
    '<strong>HP '+num(v.hp)+' / '+num(v.max)+'　攻擊 '+num(v.atk)+'　防禦 '+num(v.guard)+'　速度 '+num(v.speed)+'</strong>'+
    (v.spells.length?'<span>繼承招式 · '+v.spells.map(o=>o.move.name).join('、')+'</span>':'')+
    '<span>真身優先承傷，自動揮劍每次 30 MP，魔力不足仍可飛行。同名首領屬性疊加，真身各繼承一次最強招式。</span></section>';
  const tools='<p class="courtRisk">移入後不可撤銷。真身崩解時，投入的普通與精英永久消失。首領保留契約，須復活再融合。</p>'+
    (frozen?'<p>對戰中僅能切換御座和出征，返回後再融合。</p>':'')+
    '<div class="graveTools">'+button('merge','融合全部未鎖定',frozen || !stock)+button('best','優先最強一組',frozen || !stock)+
    button('record','記住配置',frozen || !v.load)+button('repeat','依配置補入'+(plan?' · '+num(plan):''),frozen || !plan)+
    button('restore','批量復活'+(total?' · 共 '+num(total)+' MP':''),frozen || !total)+button('reforge','重新融合首領',frozen || !restored)+'</div>'+
    '<p>普通 1% · 精英 5% · 首領 10% · 世界級 30%。融合亡靈可按 2 出征、3 收回。只要真身未破，陣亡就會免費復生。復活遺契依現有 MP 從高階開始。</p>';
  const rows=a.rows.filter(r=>r.bound).sort((l,r)=>Number(l.bound==='core')-Number(r.bound==='core')||r.d.grade-l.d.grade);
  const page=Math.max(0,Math.min(Math.ceil(rows.length/10)-1,offset));
  const list=rows.slice(page*10,page*10+10).map(r=>{
    const lost=r.bound==='lost',ready=r.bound==='restored';
    const op=lost?'restore':ready?'reforge':r.out?'back':'send';
    return '<section class="graveRow"><b>'+r.d.name+' × '+r.n+'　'+(lost?'待復活':ready?'待融合':r.out?'融合 · 出征':'融合 · 待命')+'</b>'+
      '<span>'+num(soulWeight(r.d)*r.n)+' 槽 · '+courtRate(r.d)+'%'+(lost?' · 每隻 '+num(soulPrice(p,r.d,true))+' MP':'')+'</span>'+
      '<div>數量 <input aria-label="素材數量" type="number" min="1" max="'+r.n+'" value="'+r.n+'">'+button(op+':'+r.id,lost?'復活':ready?'重新融合':r.out?'收回':'出征',frozen && (lost||ready))+'</div></section>';
  }).join('');
  return top+info+tools+'<h2>融合名冊</h2>'+(rows.length>10?'<nav>'+button('page:'+(page-1),'上一頁',page<=0)+button('page:'+(page+1),'下一頁',(page+1)*10>=rows.length)+'</nav>':'')+(list||'<p>先從亡靈庫選數量逐組移入，或使用上方的批量融合。</p>');
}
