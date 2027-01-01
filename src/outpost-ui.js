import { survivingResidents, unfitResident } from './resident-care.js';
import { frontierPerson, frontierStationed } from './horizon.js';
import { canVisitPost, readPost, campPlans, campDuties, campHonours, atlasSpecies } from './outpost.js';
import { echoRules, floorEcho, echoSpot, echoTalent } from './echo.js';
import { soulSignature } from './soul-index.js';
import { knownWorlds } from './destinations.js';
import { raidRooms } from './raid-rooms.js';

export function echoPanel(s,{action,entry,intro}) {
  const e=floorEcho(s),book=action('tab-atlas','旅途圖鑑');
  if(!e) return entry('旅途收藏','12 樓起，留意主街上的回聲光柱。',book);
  const [name,rule,story]=echoRules[e.kind],spot=echoSpot(s,e);
  const talent=echoTalent(s,e);
  let msg=spot.hint,buttons='';
  if(e.stage<0) msg='開門往右走到主街光柱，解讀隱藏規則。';
  else if(e.stage===0) {
    msg=rule+'。也可以用天賦或資料改為停步 1 秒。';
    buttons=action('echo-bend','改寫 · '+(talent?talent+'免耗':'研究資料 × 1'),!talent && !(s.home.research>0));
  } else if(e.stage===2) {
    msg='空手返回電梯，從兩個結局中選一個。';
    buttons=['救援 · 居民 +1','解析 · 研究資料 +3'].map((v,i)=>action(i?'echo-study':'echo-help',v,!canVisitPost(s))).join('');
  } else if(e.stage>2) msg=(e.stage===3?'已救援':'已解析')+' · '+story;
  return '<section class="echoCard"><b>回聲　'+(e.stage<0?'未知訊號':name)+'</b>'+intro(msg)+
    '<div class="quick">'+buttons+book+(canVisitPost(s)?action('tab-outpost','星燈家園'):'')+'</div></section>';
}
export function outpostPanel(s,slot,{entry,intro,sectionTitle,action}) {
  if(!canVisitPost(s)) return intro('空手返回電梯即可進入星燈家園。');
  const h=s.home,o=readPost(h),lot=o.lots[slot],jobs=Object.entries(campDuties);
  const beds=o.lots.filter(k=>k==='bed').length;
  const build=lot?action('camp-store','收回'+campPlans[lot][0]):
    Object.entries(campPlans).map(([k,[name,w,g]])=>action('camp-place-'+k,name+' · '+(o.stored[k]?'已收納 × '+o.stored[k]:w+' 木 '+g+' 零件'),
      !o.stored[k] && (h.wood<w || h.gear<g || o.lots.filter(x=>x===k).length>=8))).join('');
  const list=Array.from({length:Math.min(8,h.residents??0)},(_,i)=>{
    const id=i+1,current=o.crew.find(r=>r.id===id)?.job;
    const name=frontierPerson(h,id).name;
    if(unfitResident(h,id))return '';
    if(frontierStationed(h,id))return '<div class="dutyLine"><b>'+name+' · 航站值班中</b></div>';
    return '<div class="dutyLine"><b>'+name+' · '+(current?campDuties[current][0]:'休息')+'</b><div class="quick">'+
      jobs.map(([key,[who,tool]])=>action('camp-duty-'+id+'-'+key,who,current===key || !o.lots.includes(tool) || !current && beds<=o.crew.length)).join('')+
      action('camp-duty-'+id+'-rest','休息',!current)+'</div></div>';
  }).join('');
  const prizes=campHonours(s).filter(([,n,t])=>n>=t).map(([name])=>name);
  return '<div class="campBoard"><div class="campLine"><b>星燈家園　·　'+(prizes.join('／')||'初夜')+'</b>'+
    '<span>木材 '+h.wood+'　零件 '+h.gear+'</span></div>'+
    '<canvas id="postScene" width="608" height="166" aria-label="點選家園位置或按方向鍵移動" data-slot="'+slot+'" data-awards="'+prizes.length+'"></canvas>'+
    '<div class="lotRow">'+o.lots.map((k,i)=>'<button data-act="spot-'+i+'" aria-pressed="'+(slot===i)+'">'+(i+1)+'</button>').join('')+'</div>'+
    '<div class="campLine"><b>'+(slot+1)+' 號 · '+(lot?campPlans[lot][0]:'空地')+'</b><span>點格子或按 A、D 移動</span></div>'+
    '<div class="quick lotActions">'+build+'</div>'+intro('每位值班者需要一張床。爐灶做罐頭、工具台做零件、觀測儀產出研究資料。收回設施可免費換位置。')+
    entry('待領物資　·　每種限存 60',jobs.map(([k,d])=>d[2]+' '+o.stock[k]).join('　'),action('camp-collect','全部入庫',!Object.values(o.stock).some(Boolean)))+
    sectionTitle('值班 '+o.crew.length+' / '+beds+' 床　·　居民 '+survivingResidents(h)+' 人')+
    intro(list?'每次手動前往新樓層，每人交付 1 份。最多編入前八位居民，其餘繼續原有支援。':'護送居民回艙，或在 12 樓後解讀回聲、選擇救援。')+
    list+'<div class="quick">'+(h.residents?action('tab-quarters','居民生活艙'):'')+action('tab-atlas','旅途圖鑑')+action('tab-shelter','研發與導航')+action('tab-map','查看回聲')+'</div></div>';
}
export function atlasPanel(s,{entry,intro,sectionTitle,action,row}) {
  const o=readPost(s.home),worlds=s.elevator.logbook??[],species=atlasSpecies();
  const found=new Set(o.echoes.filter(e=>e.stage>=3).map(e=>e.kind));
  const tags=items=>'<div class="atlasGrid">'+items.map(([label,ok])=>'<span class="'+(ok?'lit':'')+'">'+(ok?'◆ ':'◇ ')+label+'</span>').join('')+'</div>';
  return entry('永久收藏','達成目標可在家園點亮榮譽燈。值班榮譽取決於當前人數。',action('tab-outpost','星燈家園',!canVisitPost(s)))+
    campHonours(s).map(([name,n,t,desc])=>row((n>=t?'★ ':'☆ ')+name,desc+'　'+n+' / '+t)).join('')+
    sectionTitle('回聲殘頁　·　'+found.size+' / 4')+intro(o.observed?'已接收星圖，家園流星夜空已點亮。':'集滿四種殘頁後，用二級導航前往失落天文台。')+echoRules.map(([name,,story],i)=>intro(found.has(i)?'◆ '+name+'　'+story:'◇ 尚未解讀的殘頁 '+(i+1))).join('')+
    sectionTitle('深層星印　·　正式通關')+tags(raidRooms.map((r,i)=>[i+' 階 '+r.name,o.stars.includes(i)]))+
    sectionTitle('異世界足跡')+tags(knownWorlds.map(w=>[w.name,worlds.includes(w.id) || s.floor.world.id===w.id]))+
    sectionTitle('討伐圖鑑　·　新擊殺自動登記')+tags(species.map(d=>[d.name,o.species.includes(soulSignature(d))]))+
    sectionTitle('歷代倖存者　·　最近八位')+(o.lives.map(a=>row('第 '+a.id+' 位 · '+a.n+'F','等級 '+a.rank+' · 擊倒 '+a.kills)).join('')||intro('燈還亮著，繼續前進吧。'));
}
