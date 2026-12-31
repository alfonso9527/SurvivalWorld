import { artGlyph } from '../assets/interface-icons.js';
import { assassinArts, assassinKit, assassinReason, assassinSchools, assassinSP, assassinTree, intentLimit } from './assassin-data.js';
import { skillTier, tierFrame } from './skill-tiers.js';
import { summonLevel } from './summon-data.js';

export function assassinSummary(p) {
  return '<div class="bladeRoutes"><div><b>殺意 '+p.assassin.intent+' / '+intentLimit(p)+'　·　擊殺刷新攻擊技</b>'+
    '<span>命中 +1、暴擊額外 +2、背刺額外 +3、擊殺 +10。殺意提高攻速與暴擊傷害。九階學會無盡殺戮後，長按本職普攻即可追擊。</span></div>'+
    '<a class="do" target="_blank" rel="noopener" href="?training=assassin&amp;tier=9">九階試招</a></div>';
}
export function assassinTreePage(p,selected) {
  const t=skillTier(p,selected);
  const rows=t?Object.values(assassinTree).filter(d=>d.tier===t):[
    {name:'背刺',kind:'天生',desc:'從敵人背後出手必暴擊。破隱第一擊另有加成。'},
    {name:'殺戮本能',kind:'天生',desc:'命中與擊殺蓄積殺意。每次擊殺刷新刺客一般攻擊技能，死亡名單固定冷卻 30 秒。'},
    {...assassinKit.basic,kind:'普攻'},...assassinKit.arts.filter(Boolean).map(k=>assassinArts[k])];
  return tierFrame(p,t,assassinSummary(p)+'<div class="pactTree bladeTree">'+rows.map(d=>{
    const spec=assassinArts[d.key],why=t?assassinReason(p,d.key):'';
    const cost=spec?' · '+spec.seconds+' 秒'+(spec.mp?' · '+spec.mp+' MP':'')+(spec.intent?' · '+spec.intent+' 殺意':''):'';
    const action=t?'<button class="do" data-act="learn-'+d.key+'"'+(why?' disabled':'')+'>'+(p.assassin.sp[d.key]?'已學習':d.cost+' SP 學習')+'</button>':'';
    return '<section class="entry"><div><b>'+artGlyph(d.key??'basic',d.name,d.color??'#86dfd9')+'<small>'+d.kind+'</small> '+d.name+cost+'</b><span>'+d.desc+'</span>'+
      (why && !p.assassin.sp[d.key]?'<em>'+why+'</em>':'')+'</div>'+action+'</section>';
  }).join('')+'</div>',true);
}
export function assassinPromotionPanel(p,page,report,demo,why) {
  const {tier,level,max}=summonLevel(p.rank);
  if(page==='duelPause') return ['試影 · 暫停','<p>看準紅框，暗影步或隱匿能避開突襲。</p><button class="do" data-act="realm-leave">返回公會</button>','繼續戰鬥'];
  if(page==='verdict' && report==='settled') return ['轉階成功　·　'+assassinSchools[tier],'<p>已解鎖 '+tier+' 階，按 V 進入技能樹。剩餘 '+assassinSP(p)+' SP。</p>','返回轉階大廳'];
  const select=demo?'<select id="realmTier" aria-label="試煉階級">'+Array.from({length:9},(_,n)=>'<option value="'+n+'"'+(tier===n?' selected':'')+'>'+n+' 階 → '+(n+1)+' 階</option>').join('')+'</select>':'';
  const failed=page==='verdict'?(report==='failed'?'儲存失敗，原進度保留。':'試煉未通過，補給已復原。'):'';
  return ['刺客轉階 · 試影',select+'<h2>'+tier+' 階 '+assassinSchools[tier]+'　'+level+' / '+max+' 級</h2><p>'+failed+
    '五分鐘內擊敗試煉刺客。看準紅框移動或閃避，跳躍能躲過低斬。入場殺意歸零。</p>'+
    (why?'<b>'+why+'</b>':'<button class="do" data-act="realm-start">開始挑戰</button>'),'返回大廳'];
}
