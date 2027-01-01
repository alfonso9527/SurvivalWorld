import { survivingResidents, unfitResident } from './resident-care.js';
import { frontierRealms, frontierJobs, frontierStories, frontierTech, frontierEffects, frontierPerks } from './horizon-data.js';
import { frontierSite, horizonOf, frontierPerson, frontierYield, frontierAction, frontierPrice, frontierReward, frontierDeal, frontierUnlocked } from './horizon.js';
import { horizonCanvas } from '../assets/horizon.js';
import { canVisitPost } from './outpost.js';
import { coinBalance } from './coins.js';
import { quote } from './workshop.js';
import { canRevisit, nextFloorNumber } from './floor-log.js';
import { departureReason } from './elevator.js';
import { validLayout, widths, BAY, DECK } from './building.js';
import { inCabin } from './survival.js';

const hzButton=(cmd,label,disabled=false,css='')=>'<button type="button" class="'+css+'" data-hz="'+cmd+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
const hzTitle=(label,hint)=>'<div class="hzLine"><strong>'+label+'</strong><small>'+hint+'</small></div>';
const hzCanvas=(k,tour=false)=>'<canvas width="600" height="126" class="hzArt" data-realm="'+k+'" '+(tour?'data-tour="1" aria-label="電梯參觀，可點選位置移動"':'aria-hidden="true"')+'></canvas>';
const hzCargo=(k,n)=>'<span style="--ore:'+frontierRealms[k].tint+'">'+frontierRealms[k].cargo+' <b>'+n+'</b></span>';
const hzTabs=['探索','建設','研究','航誌','商隊','商會','參觀'];
const hzRooms=['藥草','零件','晶石'];
function hzScout(s,v){
  const site=frontierSite(s);
  if(!site)return hzTitle('這座舊樓層沒有跨界訊號','前往 11F 以上的樓層');
  const {k,id,stage,special,marks,ready,log}=site,r=frontierRealms[k];
  const [title,line]=frontierStories[id],person=frontierJobs[id%10];
  const condition=s.floor.room!==-1?'先回到主街':s.hero.carry?'先放下家具':!s.floor.started?'打開電梯門，向右探索':
    ready?'已鎖定訊號，可選一項回應':(site.x<s.hero.x?'往左':'向右')+'至第 '+(stage+1)+' 座光柱 · 約 '+Math.ceil(Math.abs(site.x-s.hero.x)/10)+' m'+(site.pulse?' · '+site.pulse:'');
  const aid=frontierReward(site,v,true),sample=frontierReward(site,v,false);
  const duty=v.staff.filter(m=>m.deck<=s.elevator.decks.length);
  const locked=!ready || s.floor.room!==-1 || !!s.hero.carry;
  const current=log?'<p>'+(log.person?'已接回 '+frontierPerson(s.home,log.person).name:'已留下採樣站')+' · '+
    (log.done?'後續已完成':v.turn-log.at>=2?'收到回訊':'再探索 '+(2-v.turn+log.at)+' 個新樓層收到回訊')+'</p>'+
    hzButton('tab-3','查看航誌')+hzButton('tab-1','安排工作',false,'hzGold'):
    '<p>'+line+'</p><div class="hzTrack">'+marks.map((_,i)=>'<i class="'+(i<stage?'lit':'')+'"></i>').join('')+'</div>'+
    '<p class="hzHint">'+condition+'</p><div class="hzGrid">'+
    hzButton('aid-'+id+'-'+s.floor.n,'接回'+person[1]+'・'+person[0]+'<small>'+r.cargo+' +'+aid+'　研究 +1<br>'+frontierPerks[id%10]+'</small>',locked,'hzGold')+
    hzButton('sample-'+id+'-'+s.floor.n,'留下採樣站<small>'+r.cargo+' +'+sample+'　研究 +2</small>',locked)+'</div>';
  return '<div class="hzScout"><article>'+hzCanvas(k)+hzTitle(s.floor.n+'F　'+(special?r.feature:r.name),special?'特殊層 · 三段連線':'異界訊號')+
    '<h2>'+title+'</h2>'+current+'</article><aside>'+
    hzTitle('下一站',nextFloorNumber(s)+'F')+'<p>'+(!log && !ready?'沿主街尋找光柱，特殊層依柱上提示操作。':!v.staff.length?'空手回到電梯，讓一位居民接手生產。':'主動前往新樓層，值班居民會自動生產。')+'</p>'+
    (v.logs.some(l=>!l.done && v.turn-l.at>=2)?hzButton('tab-3','有回訊可處理　›',false,'hzMint'):'<p>下一個特殊層　'+(Math.ceil(nextFloorNumber(s)/5)*5)+'F</p>')+
    hzButton('tab-1','值班樓層　'+duty.length+' / '+(s.elevator.decks.length+1))+
    hzButton('tab-2','完成研究　'+v.tech.reduce((a,b)=>a+b,0)+' / 15')+
    hzButton('tab-3','已知事件　'+new Set(v.logs.map(a=>a.id)).size+' / 30')+
    hzButton('go-stops','回訪舊世界　›')+hzButton('resume','返回探索',false,'hzMint')+'</aside></div>';
}
function dutyNote(h,r,turn){
  const p=frontierPerson(h,r.person);
  if(p.kind>=0 && p.kind!==r.kind)return '<br>改派到'+frontierRealms[p.kind].room+'可啟用專長';
  const cycle=p.index===9?1:p.index<3?3:2;
  return '<br>'+p.job+' · '+frontierPerks[p.index]+'（再 '+(cycle-turn%cycle)+' 站）';
}
function hzHabitat(s,v,m,away){
  const h=s.home,plan=widths(s.elevator),n=h.residents??0;
  m.deck=Math.min(m.deck,plan.length-1);
  const deck=m.deck,current=v.staff.find(r=>r.deck===deck),q=quote(s,'tier');
  const inactive=v.staff.filter(r=>r.deck>=plan.length);
  const people=[];
  const start=Math.min(Math.max(0,n-1),m.first);
  for(let id=start+1;id<=Math.min(start+24,n);id++){
    if(unfitResident(h,id))continue;
    const p=frontierPerson(h,id),busy=h.outpost?.crew.some(r=>r.id===id);
    const seat=v.staff.find(r=>r.person===id);
    people.push('<option value="'+id+'" '+(busy?'disabled':'')+(id===(m.person||current?.person)?' selected':'')+'>'+p.name+'　'+p.job+
      ' · '+(busy?'家園值班':seat?(seat.deck+1)+'F':p.kind<0?'全能':frontierRealms[p.kind].room)+'　'+frontierPerks[p.index]+'</option>');
  }
  const first=Math.max(0,Math.min(plan.length-7,deck-3));
  const list=plan.slice(first,first+7).map((w,i)=>{
    const d=i+first,worker=v.staff.find(r=>r.deck===d);
    return hzButton('deck-'+d,(d+1)+'F　'+(worker?frontierRealms[worker.kind].room:'待配置')+'<small>'+w+' 間　'+(worker?frontierPerson(h,worker.person).name:'無人值班')+'</small>',false,d===deck?'hzMint':'');
  }).reverse().join('');
  return '<div class="hzScout"><aside>'+hzTitle('電梯樓板',plan.length+' 層')+
    (plan.length>7?hzButton('deck-'+(plan.length-1),'頂樓 ↑'):'')+list+(plan.length>7?hzButton('deck-0','底層 ↓'):'')+
    (n?hzButton('go-quarters','居民生活艙　›',away,'hzMint'):'')+hzButton('go-build','自由建造　›',away)+hzButton('go-home','電梯管理　›')+'</aside><article>'+
    hzTitle((deck+1)+'F · '+(current?frontierRealms[current.kind].room:'樓層用途'),survivingResidents(h)+' 位居民')+
    hzCanvas(current?.kind??deck%3)+
    (current?'<p>'+frontierPerson(h,current.person).name+' 值班，每個新站產出 '+hzCargo(current.kind,frontierYield(h,current))+dutyNote(h,current,v.turn)+'</p>':'')+
    (n?'<div class="hzRow">'+hzButton('people-'+Math.max(0,start-24),'‹',!start)+'<select id="hzPerson" aria-label="選擇居民">'+people.join('')+'</select>'+hzButton('people-'+(start+24),'›',start+24>=n)+'</div>'+
    '<p>換班會讓原本的值班者休息。專長相符多產 1 份並觸發加成，商隊長適用各艙。</p><div class="hzRow">'+
    frontierRealms.map((r,i)=>hzButton('work-'+i,r.room+'<small>'+r.cargo+'</small>',away)).join('')+'</div>':
    '<p>沿光柱找到居民，選「接回」後就能安排值班。</p>'+hzButton('tab-0','追蹤訊號'))+
    (current?hzButton('rest-'+deck,'解除值班',away):'')+hzButton('go-outpost','星燈家園　›',away)+
    inactive.map(a=>hzButton('rest-'+a.deck,'解除已拆樓層 '+(a.deck+1)+'F 值班',away)).join('')+
    '<hr>'+hzTitle('向上加蓋',q.sponsor?'委託供料':'木材 × '+q.cost.wood+'　零件 × '+q.cost.gear)+
    hzButton('upper',q.reason||'加蓋第 '+(plan.length+1)+' 層',away||!!q.reason,'hzGold')+hzButton('go-inventory','整理物資')+'</article></div>';
}
function hzResearch(s,v,away){
  return '<div class="hzGrid three">'+frontierRealms.map((r,k)=>{
    const n=v.tech[k],cost=frontierPrice(n),j=(k+1)%3;
    return '<article>'+hzCanvas(k)+hzTitle(r.room,'Lv. '+n+' / 5')+frontierTech.map((row,i)=>
      '<div class="hzNode '+(n>i?'hzDone':n===i?'hzNow':'')+'">'+(n>i?'✓ ':i+1+'　')+row[k]+
      '<small>'+frontierEffects[i]+(i===2?hzRooms[k]+'（倉滿暫停）':'')+'</small></div>').join('')+
      (n===5?'<p>研究完成</p>':'<p>研究 '+cost.research+'　'+hzCargo(k,cost.own)+(cost.other?'　'+hzCargo(j,cost.other):'')+'</p>'+
      hzButton('study-'+k+'-'+n,'研究 '+frontierTech[n][k],away || (s.home.research??0)<cost.research || v.goods[k]<cost.own || v.goods[j]<cost.other,'hzGold'))+'</article>';
  }).join('')+'</div>';
}
function hzLog(s,v,m,away){
  const logs=v.logs;
  const start=m.history;
  const rows=logs.slice(start,start+8).map(l=>{
    const wait=l.at+2-v.turn,story=frontierStories[l.id],k=Math.floor(l.id/10);
    const local=s.floor.n===l.n,exists=canRevisit(s,l.n);
    const reason=departureReason(s,inCabin(s));
    return '<article>'+hzTitle(l.n+'F　'+story[0],l.person?'接回 '+frontierPerson(s.home,l.person).name:'採樣站')+
      (wait>0?'<p>再探索 '+wait+' 個新站後收到回訊。</p>':'<p>'+story[l.person?2:3]+'</p>'+
      (l.done?'<small>已處理</small>':'<p>'+hzCargo((k+1)%3,local?8:4)+'　研究 +'+(l.person?3:1)+(l.person?'':'　'+hzCargo(k,3))+'</p>'+
      (local?'':exists?hzButton('visitfloor-'+l.n,'親訪可得 8 份',!!reason)+(reason?'<small>'+reason+'</small>':''):'<small>原樓層已消失，可遠端派隊。</small>')+
      hzButton('reply-'+l.n,local?'收下回禮':'派隊 · 10 電梯幣',away || !local && coinBalance(s.home)<10,'hzGold')))+ '</article>';
  }).join('');
  return hzTitle('跨界回訊','新站才推進，回訪不重置')+
    (logs.length?'<div class="hzGrid">'+rows+'</div>'+hzButton('logs-'+Math.max(0,start-8),'上一頁',!start)+hzButton('logs-'+(start+8),'下一頁',start+8>=logs.length):
      '<p>完成一次訊號事件，兩次新站後回來查收。</p>'+hzButton('tab-0','前往當層訊號'));
}
function hzTraders(s,v,away){
  return hzTitle('流浪商隊','本航段委託 '+v.orders+' / 3')+
    '<p>材料可以直接研究。商隊會為當期急需的貨物加價。每份委託消耗 3 份材料，另得研究資料 1。</p>'+
    '<div class="hzGrid three">'+frontierRealms.map((r,k)=>{
      const {premium,sell,buy}=frontierDeal(s,k);
      return '<article>'+hzCanvas(k)+hzTitle(r.cargo+' × '+v.goods[k],premium?'急需':'常駐')+
      hzButton('buy-'+k,'買入 1 · '+buy+' 幣',away || coinBalance(s.home)<buy)+hzButton('sell-'+k,'賣出 1 · '+sell+' 幣',away || !v.goods[k])+
      hzButton('order-'+k+'-'+v.orders,'交貨 3 · '+(sell*3)+' 幣',away || v.goods[k]<3 || v.orders>=3,'hzGold')+'</article>';
    }).join('')+'</div>';
}
function hzMarket(s,m,away,online){
  const d=m.board;
  if(!online)return hzTitle('玩家商會','僅限多人內測')+'<p>進入內測後，讓居民生產密封貨箱，再自訂價格掛賣或收購。單機進度與商會分開。</p>'+hzButton('tab-4','與本地商隊交易');
  if(!d)return hzButton('load','連線商會',away,'hzMint');
  const stock=d.stock.map((n,k)=>'<article>'+hzTitle(frontierRealms[k].cargo+'箱',n+' 箱')+
    hzButton('net-produce-'+k,'出貨 +3',away||!!d.wait||!s.home.frontier?.staff.some(r=>r.kind===k && r.deck<=s.elevator.decks.length))+
    hzButton('net-open-'+k,'拆 1 箱',away||!n)+hzButton('net-cash-'+k,'換 3 票',away||!n)+'</article>').join('');
  const order=d.orders.slice(0,20).map(o=>{
    const taking=o.buying?'交貨':'購買';
    return '<div class="hzOrder"><span>#'+o.station+' '+(o.buying?'收購':'出售')+' '+frontierRealms[o.kind].cargo+'箱 × '+o.qty+
      '<small>每箱 '+o.price+' 票 · 共 '+o.price*o.qty+' 票</small></span>'+
      hzButton('net-'+(o.mine?'cancel':'take')+'-'+o.id,o.mine?'撤單':taking,away)+'</div>';
  }).join('');
  return hzTitle('商會 #'+d.station+'　·　'+d.coins+' 商票',d.wait?'下批約 '+Math.ceil(d.wait/60)+' 分鐘':'可以出貨')+
    '<p>全艙共用出貨額度。每 15 分鐘可選一個值班產線領 3 箱。每箱可換 3 商票或拆成 3 份研究材料，拆後不可重新封箱。</p>'+
    '<div class="hzGrid three">'+stock+'</div><article class="hzPost">'+
    hzTitle('刊登訂單','最多 8 筆 · 成交前保管貨款或貨箱')+
    '<div class="hzRow"><select id="hzKind" aria-label="貨箱">'+frontierRealms.map((r,k)=>'<option value="'+k+'">'+r.cargo+'箱</option>').join('')+
    '</select><label>箱數 <input id="hzQty" type="number" min="1" max="50" value="1"></label><label>每箱 <input id="hzPrice" type="number" min="1" max="999" value="5"></label>'+
    hzButton('net-sell','掛賣',away,'hzMint')+hzButton('net-buy','收購',away)+'</div></article>'+
    hzButton('load','重新整理')+hzButton('mine',m.mine?'顯示全部':'我的訂單')+(m.before?hzButton('first','最新一頁'):'')+
    (d.orders.length>20?hzButton('older','較早訂單'):'')+(order||'<p>目前沒有訂單。</p>');
}
function hzVisit(s,m,away,online){
  const cabin=m.cabin,d=m.board;
  if(cabin){
    const plan=widths(cabin),deck=m.deck;
    return hzTitle(m.guest?'參觀 #'+m.guest:'我的電梯',plan[deck]+' 間艙房 · '+(deck+1)+'F')+
      hzCanvas(2,true)+'<div class="hzRow">'+hzButton('up','上一層',deck>=plan.length-1)+hzButton('down','下一層',!deck)+
      hzButton('west','往左走')+hzButton('east','往右走')+hzButton('exit','離開參觀')+'</div><p>點選畫面移動。這是唯讀的電梯配置，離開後會回到原本的位置。</p>';
  }
  return hzTitle('電梯開放日','僅分享樓板與家具位置')+
    '<p>公開後，其他內測玩家可參觀這次的配置。更動家具後可重新公開。隨時可以撤下。</p>'+
    hzButton('preview','預覽自己的電梯',false,'hzMint')+
    (!online?'<p>多人參觀僅限內測。</p>':!d?hzButton('load','查看開放名單',away):
      hzButton('net-publish',d.shared?'更新公開配置':'公開我的電梯',away)+
      (d.shared?hzButton('net-hide','停止公開'):'')+hzButton('load','重新整理')+
      '<hr>'+hzTitle('最近開放','你的編號 #'+d.station)+d.visits.map(id=>hzButton('net-visit-'+id,'參觀 #'+id)).join('')+
      '<div class="hzRow"><input id="hzStation" aria-label="電梯編號" type="number" min="1" placeholder="輸入電梯編號">'+hzButton('net-visit','依編號參觀')+'</div>');
}
const hzErrors={busy:'請先完成同步並回到電梯。',crew:'請先在這類樓層安排居民。',missing:'訂單已結束或配置已撤下。',changed:'商會資料已更新，請重新整理。',short:'商票或密封貨箱不足。',full:'訂單已滿或配置過大。',conflict:'雲端進度有變更，請重新登入。',uncertain:'連線中斷，請重新登入確認開箱。',waiting:'下一批貨物尚未備妥。',offline:'同步失敗，請確認網路。'};
export function createHorizon(s,cloud,root,write,nav){
  const m={tab:0,deck:0,person:0,history:0,first:0,board:null,mine:false,before:null};
  const visible=()=>nav.active() && frontierUnlocked(s);
  const button=hzButton;
  function enter(cabin,guest=0){
    if(!Number.isSafeInteger(cabin?.tier) || !Array.isArray(cabin.decks) || !Array.isArray(cabin.items) || !validLayout(widths(cabin),cabin.tier+1) ||
      !cabin.items.every(o=>o && typeof o.type==='string' && Number.isFinite(o.x) && Number.isFinite(o.rise??0)))throw Error('配置無法讀取');
    m.cabin=cabin;m.deck=0;m.guest=guest;
    m.walk={x:90,dir:-1,goal:90,last:0};
  }
  function paint(note='',keep=false){
    if(!visible())return;
    const v=horizonOf(s.home),away=!canVisitPost(s),scroll=root.scrollTop;
    const due=v.logs.filter(o=>!o.done && v.turn-o.at>=2).length;
    const tabs=hzTabs.map((title,i)=>button('tab-'+i,title+(i===3 && due?' '+due:''),false,m.tab===i?'hzMint':'')).join('');
    const screen=[()=>hzScout(s,v),()=>hzHabitat(s,v,m,away),()=>hzResearch(s,v,away),()=>hzLog(s,v,m,away),
      ()=>hzTraders(s,v,away),()=>hzMarket(s,m,away,!!cloud),()=>hzVisit(s,m,away,!!cloud)];
    root.innerHTML='<div class="hzPage"><div class="hzTop"><div class="hzTabs">'+tabs+'</div>'+
      '<div class="hzBalance">'+v.goods.map((n,k)=>hzCargo(k,n)).join('')+'<span>研究 '+(s.home.research??0)+'</span><span>電梯幣 '+coinBalance(s.home)+'</span></div></div>'+
      (away && m.tab && !m.cabin?'<p class="hzHint">空手回到電梯後才能操作。</p>':'')+
      (m.confirm?'<article class="hzReview">'+hzTitle('確認操作',m.confirm.text)+button('reject','取消')+button('ok','確定',false,'hzGold')+'</article>':screen[m.tab]())+'</div>';
    nav.say(note);
    root.scrollTop=keep?scroll:0;
    const canvas=root.querySelector('.hzArt[data-tour]');
    if(canvas)canvas.onclick=e=>{
      const r=canvas.getBoundingClientRect(),wide=widths(m.cabin)[m.deck]*BAY;
      const cam=wide<568?170-wide-(600-wide)/2:Math.max(154-wide,Math.min(m.walk.x-300,-414));
      m.walk.goal=Math.max(187-wide,Math.min(151,cam+(e.clientX-r.left)*600/r.width));
    };
  }
  async function request(op,args){
    if(m.busy || !cloud || !visible())return;
    m.busy=true;nav.say('正在同步商會…');
    const stamp=m.board?.stamp;
    try{
      let msg='';
      if(op!=='board'){
        const r=await cloud.exchange(op,{...args,stamp});
        if(r.result!=='ok')msg=hzErrors[r.result]??'操作失敗，請核對訂單與進度。';
        else if(op==='visit'){enter(r.tour,args.id);paint();return;}
        else msg=({take:'交易完成',open:'拆箱完成 · 材料 +3',cash:'商票 +3',produce:'已領取 3 箱',publish:'已公開配置',hide:'已停止公開',cancel:'已撤單並退回保管物資'})[op]??'訂單已刊登';
      }
      const r=await cloud.exchange('board',{mine:m.mine?'yes':'no',before:m.before});
      m.board=r.result==='ok'?r:null;
      paint(msg||(!m.board?hzErrors[r.result]??'無法讀取商會':''));
    }catch{m.board=null;paint('連線中斷，請重新讀取商會核對結果。');}
    finally{m.busy=false;}
  }
  function local(cmd){
    const msg=frontierAction(s,cmd,write);
    if(msg){
      nav.sound();
      if(cmd==='upper')m.deck=s.elevator.decks.length;
      m.person=0;
    }
    paint(msg||'操作未完成，請確認所在位置、材料、值班與存檔。',true);
  }
  function click(e){
    const hit=e.target.closest('[data-hz]');
    if(!hit || hit.disabled || !visible() || e.detail>1 || m.busy)return;
    const cmd=hit.dataset.hz,[op,a,b]=cmd.split('-'),n=Number(a);
    const select=id=>Number(root.querySelector('#hz'+id)?.value);
    if(op==='ok' || op==='reject'){
      const pending=m.confirm;m.confirm=null;
      if(op==='reject')return paint();
      if(pending)return pending.run();
      return;
    }
    if(op==='tab'){
      m.confirm=null;
      m.tab=n;m.cabin=null;m.deck=0;m.person=0;m.first=0;m.history=0;
      paint();
      if(n>=5 && cloud && !m.board && canVisitPost(s))void request('board');
      return;
    }
    if(op==='go')return nav.open(a);
    if(op==='resume')return nav.close();
    if(op==='visitfloor')return nav.revisit(n);
    if(op==='preview'){enter(s.elevator);return paint();}
    if(op==='exit'){m.cabin=null;m.deck=0;return paint();}
    if(op==='west' || op==='east'){
      const left=187-widths(m.cabin)[m.deck]*BAY;
      m.walk.goal=Math.max(left,Math.min(151,m.walk.x+(op==='east'?230:-230)));return;
    }
    if(op==='up'||op==='down'){m.deck+=op==='up'?1:-1;m.walk.x=m.walk.goal=90;return paint();}
    if(op==='people'){m.first=n;m.person=0;return paint('',true);}
    if(op==='logs'){m.history=n;return paint();}
    if(op==='deck'){m.deck=n;m.person=0;return paint('',true);}
    if(op==='work'){
      const id=select('Person');
      if(!id)return nav.say('選一位可值班的居民，或先從星燈家園解除值班。');
      return local('work-'+m.deck+'-'+id+'-'+n);
    }
    if(['mine','older','first','load'].includes(op)){
      if(op==='mine')m.mine=!m.mine;
      m.before=op==='older'?m.board.orders[19].id:null;return void request('board');
    }
    if(op==='net'){
      const args={};
      let text=hit.textContent;
      if(['sell','buy'].includes(a)){
        Object.assign(args,{kind:select('Kind'),qty:select('Qty'),price:select('Price')});
        if(!Number.isInteger(args.qty) || args.qty<1 || args.qty>50 || !Number.isInteger(args.price) || args.price<1 || args.price>999)
          return nav.say('箱數限 1～50，每箱 1～999 商票，請輸入整數。');
        text+=' '+frontierRealms[args.kind].cargo+'箱 × '+args.qty+'，合計 '+args.qty*args.price+' 商票';
      }else if(a==='visit'){
        args.id=b?Number(b):select('Station');
        if(!Number.isSafeInteger(args.id)||args.id<1)return nav.say('請輸入正確編號。');
        return void request(a,args);
      }else if(a==='take'||a==='cancel'){
        args.id=Number(b);text+=' · '+hit.parentNode.querySelector('span').textContent;
      }else if(b){args.kind=Number(b);text=frontierRealms[args.kind].cargo+' · '+text;}
      else if(a==='publish')text+=' · 其他內測玩家可查看樓板和家具位置';
      m.confirm={text,run:()=>request(a,args)};return paint();
    }
    if(['aid','sample','upper','study','reply'].includes(op)){
      m.confirm={text:hit.textContent+(op==='aid'||op==='sample'?'（此層只能選一次）':''),run:()=>local(cmd)};return paint();
    }
    local(cmd);
  }
  return {click,get busy(){return m.busy;},show(resume){
    m.confirm=null;
    if(resume)return paint();
    m.cabin=null;m.deck=0;m.tab=0;m.history=0;m.before=null;m.mine=false;m.board=null;
    paint();
  },draw(t){
    if(!visible())return;
    for(const cv of root.querySelectorAll('.hzArt'))horizonCanvas(cv,m,t);
  }};
}
