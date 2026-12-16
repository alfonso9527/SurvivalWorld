import { ARMOR, VERSION, GOODS, TALENTS, level, GATE } from './data.js';
import { inside, near } from './physics.js';
import { canDoor, nearestItem, healing, canUpgrade } from './game.js';
import { avatar } from '../assets/actors.js';

export const el=id=>document.getElementById(id);
function put(id,value) {
  const node=el(id);
  if(node.textContent!==String(value)) node.textContent=value;
}
function promptFor(s) {
  const p=s.hero,f=s.floor;
  if(s.dead || s.travel || !p.grounded) return null;
  if(p.carry) return ['F','moveItem','放下'+GOODS[p.carry.type].name];
  if(canDoor(s) && !s.home.door && !f.repair) return ['E','door','修復電梯門'];
  if(f.enemies.some(m=>near(p,m,75) && (f.open || inside(p)===inside(m)))) return ['J','attack','攻擊'];
  const item=nearestItem(s);
  if(item) return ['F','moveItem','搬起'+GOODS[item.type].name];
  if(canDoor(s)) {
    if(!s.home.door) return null;
    if(!f.open && f.started && !f.aperture && inside(p)) return ['R','next','前往下一層'];
    return ['E','door',f.open?'關閉電梯門':'開啟電梯門'];
  }
  if(f.blocks.some(b=>b.hp && near(p,b,86))) return ['J','attack','擊破路障'];
  return null;
}
function goal(s) {
  const p=s.hero,f=s.floor;
  if(s.dead) return '';
  if(s.travel) return '電梯運行中…';
  if(!s.home.door) return f.repair?'門板損壞  ·  冷卻 '+Math.ceil(f.repair)+' 秒':'回電梯修復門板';
  if(f.limit-f.elapsed<=45) return inside(p)?'樓層崩塌中，準備撤離':'樓層崩塌中！快往左跑';
  if(p.carry) return inside(p)?'找塊空地放下家具':'帶著'+GOODS[p.carry.type].name+'往左回電梯';
  if(f.enemies.some(inside)) return '有怪物闖入電梯！';
  if(inside(p) && f.started && !f.open) return '可重新開門，或換樓離開';
  if(inside(p) && f.banked) return '物資已入庫  ·  關門後可換樓';
  if(f.seen>GATE && p.food+p.gear>0 && !inside(p)) return '帶回電梯自動入庫  ·  ← '+Math.max(1,Math.ceil((p.x-GATE)/10))+' m';
  return f.theme===1?'警戒  ·  巨獸能撞開電梯門':f.theme===2?'低重力  ·  探索高處的貨架':'探索超市，帶回物資';
}
export function hud() {
  avatar(el('face').getContext('2d'));
  let last='', until=0;
  function note(text) {
    if(!text) return;
    put('notice',text);until=performance.now()+1450;
  }
  function update(s,point) {
    const p=s.hero,f=s.floor;
    put('player','倖存者 '+String(p.id).padStart(2,'0'));
    put('trait',TALENTS[p.traits[0]].slice(0,2).join(' '));
    put('life',p.hp+' / '+p.max);
    el('health').style.width=100*p.hp/p.max+'%';
    put('food',p.food);put('gear',p.gear);
    put('number',String(f.n).padStart(2,'0')+'F');put('place',level(f.n).name);
    const left=Math.ceil(f.limit-f.elapsed);
    put('clock',f.started?'◷  '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+'  ·  '+level(f.n).rule:'◆  等待開門');
    el('clock').classList.toggle('danger',left<=45);
    if(performance.now()>until) put('notice','');
    put('objective',goal(s));
    const hint=el('hint'), action=promptFor(s);
    if(action?.[2]!==last) {
      last=action?.[2];
      hint.hidden=!action;
      if(action) {
        hint.innerHTML='<kbd>'+action[0]+'</kbd>'+action[2];
        hint.dataset.action=action[1];
      }
    }
    if(action) {
      const half=hint.offsetWidth/2+6;
      hint.style.left='clamp('+half+'px,'+point.x+'%,100% - '+half+'px)';
      hint.style.top=point.y+'%';
    }
    const label=(key,str)=>{
      const item=document.querySelector('#pad [data-key="'+key+'"]');
      if(item.textContent!==str) item.textContent=str;
    };
    label('door',!s.home.door?'修門':f.open?'關門':'開門');
    label('moveItem',p.carry?'放下':'搬起');
  }
  return {note,update};
}
function row(name,v) { return '<div class="row"><span>'+name+'</span><b>'+v+'</b></div>'; }
export function panel(s,page) {
  const p=s.hero, h=s.home, f=s.floor;
  const death=page==='dead', bag=page==='inventory';
  put('edition','SURVIVALWORLD   /   V'+VERSION+'  試玩版');
  put('heading',death?'倖存者 '+p.id+' 已陣亡':bag?'背包與電梯倉庫':'已暫停');
  const inventory=row('隨身物資','罐頭 '+p.food+'　零件 '+p.gear)
    +row('永久倉庫','罐頭 '+h.food+'　零件 '+h.gear)
    +row('電梯家具',h.items.map(o=>GOODS[o.type].name).join('、') || '尚無家具')
    +row('門板耐久',h.door+'%　強化 '+h.armor+' / '+ARMOR.max);
  el('upgrade').hidden=!bag;
  el('upgrade').disabled=!canUpgrade(s);
  put('upgrade',h.armor===ARMOR.max?'門板已升滿':!inside(p)?'回電梯可強化門板':'花費 '+ARMOR.cost+' 零件強化門板');
  if(death) {
    el('content').innerHTML='<p></p>'+row('最後樓層',f.n+'F · '+level(f.n).name)+row('擊倒',p.kills)+inventory+
      '<p>隨身物資和天賦隨角色消失。下一位倖存者會繼承電梯與倉庫，在下一層重新出發。</p>';
    el('content').firstChild.textContent=s.dead;
  } else if(bag) {
    el('content').innerHTML=inventory+'<p>走進電梯自動入庫。在電梯內可以吃庫存罐頭。每罐回復 '+healing(s)+' 點生命，安置冰箱後提高至 50。每次強化門板可少受 '+ARMOR.reduction+' 點撞擊傷害。</p>'+
      p.traits.map(n=>row(TALENTS[n][0]+' · '+TALENTS[n][1],TALENTS[n][2])).join('')+row('本角色擊倒',p.kills);
  } else {
    el('content').innerHTML='<p>'+level(f.n).tip+' 最後 45 秒從右側崩塌。死亡會失去此角色，電梯與倉庫保留。</p>'+
      row('移動、跳躍、穿下平台','A D　空白鍵　S')+row('連續攻擊、拆路障','按住 J')+
      row('開關門、修門','電梯旁 E')+row('搬起或擺放家具','地面 F')+row('用罐頭補血','Q')+
      row('關門後換樓','電梯內 R')+row('背包、音效、暫停','B　M　Esc')+
      '<p>靠近物資自動拾取，回電梯自動入庫。搬運時無法攻擊。點頭像可查看天賦與存量。</p>';
  }
  el('secondary').hidden=death;
  put('secondary',bag?'操作說明':'背包與倉庫');put('confirm',death?'建立新角色':'繼續遊戲');
  el('content').parentElement.scrollTop=0;
}
