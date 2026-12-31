import { artGlyph } from '../assets/interface-icons.js';
import { bloodArts, bloodKit, bloodReason, bloodSchools, bloodSP, bloodTree } from './blood-data.js';
import { bloodLimit, bloodPower, bloodAmount, bloodFee } from './blood-state.js';
import { skillTier, tierFrame } from './skill-tiers.js';
import { summonLevel } from './summon-data.js';

export function bloodSummary(p) {
  return '<div class="bladeRoutes"><div><b>血池 '+Math.floor(bloodAmount(p))+' / '+bloodLimit(p)+'　·　攻擊力 '+Math.floor(bloodPower(p))+'</b>'+
    '<span>按住 1 獻血、2 回流。先以出手前的血池加算攻擊力，再扣血。命中回復攻擊力的 1%，生命滿後存入血池。倍率與消耗暫供試玩。</span></div>'+
    '<a class="do" target="_blank" rel="noopener" href="?training=blood&amp;tier=9">九階試招</a></div>';
}
export function bloodTreePage(p,selected) {
  const t=skillTier(p,selected);
  const rows=t?Object.values(bloodTree).filter(d=>d.tier===t):[
    {name:'噬血',kind:'天生',desc:'每段命中怪物恢復出手前攻擊力的 1%，暴擊不加成。瀕死又空池時緩慢恢復至能獻血。'},
    {name:'血液支配',kind:'天生',desc:'無 MP，血池等量提高攻擊力。吸血超過生命上限會自動存入血池。'},
    {name:'異變體質',kind:'天生',desc:'免疫感冒與骨折，仍會受傷、感染及中毒。'},
    {...bloodKit.basic,kind:'普攻'},...bloodKit.arts.filter(Boolean).map(k=>bloodArts[k])];
  return tierFrame(p,t,bloodSummary(p)+'<div class="pactTree bladeTree">'+rows.map(d=>{
    const spec=bloodArts[d.key],why=t?bloodReason(p,d.key):'';
    const cost=spec?' · '+spec.seconds+' 秒'+(spec.price<0?' · 全部血池':spec.price?' · '+bloodFee(p,spec.price)+' 血池':''):'';
    const action=t?'<button class="do" data-act="learn-'+d.key+'"'+(why?' disabled':'')+'>'+(p.blood.sp[d.key]?'已學習':d.cost+' SP 學習')+'</button>':'';
    return '<section class="entry"><div><b>'+artGlyph(d.key??'basic',d.name,d.color??'#86dfd9')+'<small>'+d.kind+'</small> '+d.name+cost+'</b><span>'+d.desc+'</span>'+
      (why && !p.blood.sp[d.key]?'<em>'+why+'</em>':'')+'</div>'+action+'</section>';
  }).join('')+'</div>',true);
}
export function bloodPromotionPanel(p,page,report,demo,why) {
  const {tier,level,max}=summonLevel(p.rank);
  if(page==='duelPause') return ['試血 · 暫停','<p>離開紅框，或用血影步躲開攻擊。</p><button class="do" data-act="realm-leave">返回公會</button>','繼續戰鬥'];
  if(page==='verdict' && report==='settled') return ['轉階成功　·　'+bloodSchools[tier],'<p>已解鎖 '+tier+' 階，按 V 進入技能樹。剩餘 '+bloodSP(p)+' SP。</p>','返回轉階大廳'];
  const select=demo?'<select id="realmTier" aria-label="試煉階級">'+Array.from({length:9},(_,n)=>'<option value="'+n+'"'+(tier===n?' selected':'')+'>'+n+' 階 → '+(n+1)+' 階</option>').join('')+'</select>':'';
  const failed=page==='verdict'?(report==='failed'?'儲存失敗，原進度保留。':'試煉未通過，補給已復原。'):'';
  return ['噬血者轉階 · 試血',select+'<h2>'+tier+' 階 '+bloodSchools[tier]+'　'+level+' / '+max+' 級</h2><p>'+failed+
    '五分鐘內擊敗試煉噬血者。看準紅框移動或閃避，跳躍能躲過低斬。按住 1 獻血，2 回流。</p>'+
    (why?'<b>'+why+'</b>':'<button class="do" data-act="realm-start">開始挑戰</button>'),'返回大廳'];
}
