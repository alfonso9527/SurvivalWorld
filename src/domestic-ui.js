import { clinicEligible, clinicUsed } from './clinic-kit.js';
import { applianceCost } from './grid.js';
import { aidPanel, deviceTag } from './first-aid-ui.js';
import { ailmentText } from './health.js';
import { GOODS } from './data.js';
import { prop } from '../assets/props.js';
import { lifeRules, homeDevices } from './domestic-data.js';
import { cabinStatus } from './wellness.js';
import { careOptions, domesticLock } from './domestic.js';
import { pantryText } from './pantry.js';

export function careSummary(s) {
  const n=s.hero.condition;
  return '疲勞 '+n.fatigue+'　壓力 '+n.stress+'　身體 '+n.body+'　衣物 '+n.clothes+'　'+ailmentText(s.hero);
}
function conditionPanel(s,status) {
  const p=s.hero,n=p.condition,h=s.home;
  const stat=(label,value,bad)=>'<div'+(bad?' class="strained"':'')+'>'+label+' <b>'+value+'</b><i style="--value:'+value+'%"></i></div>';
  return '<section class="conditionPanel"><div><strong>'+(n.ill?'生病中 · 感冒 · 疲勞加倍':p.health.poison || p.health.infection || p.health.fracture?'需要治療':'健康')+'</strong>　生命 '+Math.ceil(p.hp)+' / '+p.max+'　心情 '+p.needs.mood+'　水分 '+p.needs.drink+'</div>'+
    '<div class="conditionBars">'+stat('疲勞',n.fatigue,n.fatigue>40)+stat('壓力',n.stress,n.stress>40)+
    stat('身體清潔',n.body,n.body<60)+stat('衣物清潔',n.clothes,n.clothes<60)+'</div>'+
    '<div class="utilityStats"><b>艙溫 '+status.temp+'°C</b><b>家電可用電力 '+status.power+'</b><b>水箱 '+status.tank+'</b>'+
    '<span>庫存　木材 '+h.wood+'　水 '+h.water+'　藥草 '+h.herb+'</span></div></section>';
}
const deviceGroups={energy:['水電與溫度','generator','battery','cooler','climate'],
  rest:['休息與飲食','bed','sofa','tv','microwave','fridge'],health:['清潔與治療','washer','shower','medicine']};
export function filterDevices(root,group) {
  const types=Object.hasOwn(deviceGroups,group)?deviceGroups[group]:null;
  for(const button of root.querySelectorAll('[data-group]')) button.setAttribute('aria-pressed',String(button.dataset.group===(types?group:'all')));
  for(const el of root.querySelectorAll('.deviceCard')) el.hidden=!!types && !types.includes(el.querySelector('canvas').dataset.device);
}
function deviceCard(s,type,status,ops,action) {
  const installed=status.installed.has(type),u=s.elevator.utilities,r=lifeRules;
  const list=ops.filter(o=>o.type===type);
  const button=o=>action('care-'+o.cmd,o.label+(o.reason?' · '+o.reason:''),!!o.reason);
  const energy={generator:u.supply+' / '+r.buffer,battery:u.battery+' / '+r.capacity,cooler:u.tank+' / '+r.tank,
    climate:status.temp+'°C'};
  let controls=list.map(button).join('');
  if(type==='microwave' && installed) controls=list.length?
    '<details><summary>加熱並吃下 · 電 '+applianceCost(s.elevator,type)+'</summary>'+controls+'</details>':'<small>先準備食物或熟食</small>';
  if(type==='fridge' && installed) controls='<small>'+pantryText(s)+'</small>'+action('tab-kitchen','查看食材');
  const hint=['bed','fridge','generator','battery','climate','shower'].includes(type)?'可在工坊製作':'可在探索時搬回';
  return '<article class="deviceCard'+(installed?'':' absent')+'"><div><canvas width="72" height="82" data-device="'+type+'" aria-hidden="true"></canvas>'+
    '<div><b>'+GOODS[type].name+'</b> <small>'+deviceTag(s.elevator,type)+'</small> <strong>'+(energy[type]??'')+'</strong><small>'+homeDevices[type]+'</small></div></div>'+
    (installed?controls:deviceTag(s.elevator,type)?'<small>故障 · 請至急救與維護修理</small>':'<small>未安置 · '+hint+'</small>')+'</article>';
}
// 這裡和下方家電卡使用同一批操作，清潔度與費用不另做一套判定。
function clinicPanel(s,ops,action) {
  const kit=s.home.clinicKit;
  if(clinicEligible(s)) return '<section class="questLog clinic"><b>白露的清潔設備</b><p>你接過我的委託。洗衣機和淋浴間還留著，帶回家吧。</p>'+
    action('clinic-claim','補領兩台設備',!!domesticLock(s))+'</section>';
  if(!kit || !kit.body && !kit.clothes && s.hero.commission!==5) return '';
  const available=kit.body || kit.clothes;
  const buttons=[];
  let needsSpace=false;
  for(const [key,type] of [['clothes','washer'],['body','shower']]) {
    if(!kit[key]) continue;
    const o=ops.find(v=>v.cmd===key);
    if(o) buttons.push(action('care-'+key,o.label+(o.reason?' · '+o.reason:''),!!o.reason));
    else if(s.home.packed.some(item=>item.type===type)) needsSpace=true;
    else buttons.push('<span>'+GOODS[type].name+'未安置或待維修</span>');
  }
  if(needsSpace) buttons.push(action('tab-build','從收納擺放設備'));
  const tip=available?'衣物髒了用洗衣機，身體髒了用淋浴間。各送一次水電，已清潔可留到下次。':'兩次補給已用完。以後各用水 1，洗衣另需家電用電，缺電可用木材發電。';
  const done=s.hero.commission===5 && s.hero.quests?.[5]?.marks.includes('mix');
  return '<section class="questLog clinic"><b>白露的衛生課 · '+clinicUsed(kit)+' / 2</b>'+
    '<p>'+tip+'</p><div class="quick">'+buttons.join('')+'</div>'+
    (done?'<p>藥已封好，可隨時回街上交給白露。</p>'+action('clinic-return','回到任務'):'')+'</section>';
}
export function domesticPanel(s,action,onlyType) {
  const status=cabinStatus(s),ops=careOptions(s,status);
  const card=type=>deviceCard(s,type,status,ops,action);
  const header=conditionPanel(s,status);
  if(onlyType) return header+card(onlyType)+'<div class="quick">'+action('tab-domestic','電梯生活')+'</div>';
  const comfort=ops.find(o=>o.cmd==='comfort');
  const types=Object.keys(homeDevices);
  return header+clinicPanel(s,ops,action)+aidPanel(s,action)+'<div class="comfortLine"><span>'+(domesticLock(s)||'每層一次 · '+(comfort.reason||'身心舒適'))+'</span>'+
    action('care-comfort',comfort.label,!!comfort.reason)+'</div>'+
    '<details class="careHelp"><summary>生活指南 · 供水、供電與舒適條件</summary>'+
    '<p>出艙每 30 秒累積疲勞和壓力，降低清潔度。疲勞達 60 後壓力加快。任一清潔度降到 30 或以下會生病，先清洗再使用醫藥櫃。</p>'+
    '<p>出艙累積一輪後，回艙保持健康、疲勞與壓力各不超過 40、兩種清潔度都達 60，艙溫 20～28°C，可增加心情。</p>'+
    '<p>用木材發電，再轉存到蓄電池。先用發電機再用備用電力。洗衣、淋浴先用水箱再用電梯箱飲用水。收起設備會保留存量，重新安置才能使用。</p></details>'+
    '<div class="deviceTabs"><button type="button" data-group="all" aria-pressed="true">全部</button>'+
    Object.entries(deviceGroups).map(([k,[name]])=>'<button type="button" data-group="'+k+'" aria-pressed="false">'+name+'</button>').join('')+'</div>'+
    '<div class="deviceGrid">'+types.filter(t=>deviceTag(s.elevator,t)).map(card).join('')+'</div>'+
    '<div class="quick">'+action('tab-craft','製作工坊')+action('tab-home','電梯管理')+action('tab-provisions','飲食補給')+'</div>'+
    '<div class="deviceGrid">'+types.filter(t=>!deviceTag(s.elevator,t)).map(card).join('')+'</div>';
}
export function drawDevices(root) {
  for(const canvas of root.querySelectorAll('canvas[data-device]')) {
    const type=canvas.dataset.device;
    prop(canvas.getContext('2d'),type,36,41+GOODS[type].h/2,true);
  }
}
