import { maskSelector } from './divine-ui.js';
import { labOptions, scoreBreakdown } from './lab-options.js';
import { raidSets } from './raid-gear.js';
import { soulCount } from './legion.js';
import { abilityKeys, abilityNames, pointsLeft } from './attributes.js';
import { labBuilds, labKeys, labStats } from './combat-lab.js';
import { raidRooms } from './raid-rooms.js';
import { raidDamageHint, raidLife } from './raid-data.js';
import { jobIcons } from '../assets/job-icons.js';
import { artKeys, primarySlot } from './skill-bar.js';
import { equippedArt, artTitle } from './careers.js';
import { swordPoints } from './sword.js';

// 首幀擊倒仍有實際戰鬥時間，成績需與 DPS 的分母一致。
const labSeconds=n=>n.toFixed(n>0 && n<1?3:1);
const labNumber=n=>n.toLocaleString('zh-TW');
const labResult={won:'擊破',timed:'滿 60 秒',lost:'落敗',leave:'提前結束'};
const labKeyNames=['J',...artKeys];
function labChoice(cmd,label,on) {
  return '<button type="button" data-act="lab-'+cmd+'" aria-pressed="'+on+'">'+label+'</button>';
}
function labLoadout(keys) {
  return '<div class="labLoadout">'+keys.map((name,i)=>'<span><kbd>'+labKeyNames[i]+'</kbd>'+name+'</span>').join('')+'</div>';
}
function labPoints(spent) {
  return abilityKeys.filter(k=>spent[k]).map(k=>abilityNames[k]+' '+labNumber(spent[k])).join('　') || '未投入自由點';
}
function labScores(lab) {
  const rows=lab.scores.get(lab.limit)??[];
  const title='<div class="labRow"><strong>試打紀錄</strong><small>本頁暫存 · 點成績看明細</small></div>';
  if(!rows.length) return title+'<div class="labEmpty">完成試打或從暫停選單結束後，可在這裡比較七職輸出。</div>';
  return title+rows.map(r=>{
    const build=labBuilds[r.id];
    return '<details class="labScore"><summary><span><b>'+(r.refill?'持續練招 × '+r.rounds:build.medium?'請神使':build.reaper?'死靈君王':build.blood?'噬血者':build.assassin?'刺客':build.archer?'弓箭手':build.blade?'刀客':'召喚師')+' · '+build.name+'</b>　'+labResult[r.result]+'</span>'+
      '<strong>'+labNumber(r.dps)+' DPS</strong><span>'+labSeconds(r.seconds)+' 秒</span></summary>'+
      '<div>扣血 '+labNumber(r.damage)+'　最佳 10 秒 '+(r.peak===null?'未滿 10 秒':labNumber(r.peak))+'　副本計時 '+labSeconds(r.game)+' 秒</div>'+
      '<div>'+r.room+' 階 '+raidRooms[r.room].name+' · '+(r.deep?'深層':'一般')+' · '+raidSets[r.set].name+'　'+r.formation+'</div>'+scoreBreakdown(r)+
      '<div>自由點　'+labPoints(r.spent)+'</div>'+labLoadout(r.keys)+'</details>';
  }).join('');
}
export function labPanel(lab,pause) {
  if(pause) {
    const r=labStats(lab.run);
    return ['試打暫停','<div class="labPause"><strong>'+labNumber(r.dps)+' DPS</strong><p>試打 '+labSeconds(r.seconds)+' 秒　副本計時 '+labSeconds(r.game)+' 秒</p>'+
      '<p>已造成 '+labNumber(r.damage)+' 傷害。暫停期間不計時。</p>'+
      '<button class="do" data-act="raid-leave">結束本場並查看紀錄</button></div>','繼續試打'];
  }
  const p=lab.state.hero,blade=!!p.swordplay,job=p.divine?6:p.legion?5:p.blood?4:p.assassin?3:p.bow?2:Number(blade),info=raidRooms[lab.room];
  const choose=(isBlade,label)=>labChoice('pick-'+lab.last[Number(isBlade)],
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+jobIcons[isBlade===6?'gdCloud':isBlade===5?'nrCut':isBlade===4?'bnGive':isBlade===3?'veil':isBlade===2?'trio':isBlade?'moonCut':'summon']+'"/></svg>'+label,Number(isBlade)===job);
  const builds=Object.entries(labBuilds).filter(([,v])=>(v.medium?6:v.reaper?5:v.blood?4:v.assassin?3:v.archer?2:Number(v.blade))===job)
    .map(([id,v])=>labChoice('pick-'+id,v.name,lab.id===id)).join('');
  let tip=blade?(lab.id==='scroll'?'開場長按 J 蓄劍心，放開再按可出招。':'長按 J 普攻蓄劍心，亮起「追斬」時再按同一鍵。'):
    '召喚物會自動攻擊。長按 J 發射靈彈，增益技能需自行施放。';
  const keyOf=art=>labKeyNames.find((_,i)=>equippedArt(p,i?i-1:primarySlot)===art);
  if(lab.id==='burst') {
    const burst=keyOf('soulBurst'),link=keyOf('possession'),revive=keyOf('revive');
    tip=burst?(link?'先按 '+link+' 附生，再按 ':'按 ')+burst+' 引爆。出戰夥伴全部陣亡。'+(revive?'按 '+revive+' 復甦，鳳凰會自行涅槃。':'可在契約頁復甦。'):'已換下靈魂爆發，可按「還原預設」。';
  }
  if(lab.id==='possession') {
    const key=keyOf('possession');
    tip=key?'按 '+key+' 附生，夥伴留場同步攻擊力 30 秒。'+(equippedArt(p,primarySlot)?'卸下 J 的招式可恢復靈彈。':'長按 J 發射強化靈彈。'):'已換下萬靈附生，可按「還原預設」。';
  }
  if(p.bow) {
    const shadows=keyOf('twelveBows'),gather=keyOf('allArrows'),sun=keyOf('sunShot');
    tip=(shadows?'按 '+shadows+' 召出十二神影。':'')+(equippedArt(p,primarySlot)?'':'長按 J 疊留矢。')+
      (gather?'按 '+gather+' 補滿箭意與全場敵人的留矢。':'')+(sun?'按 '+sun+' 射日。':'按 V 配置射日。');
  }
  if(p.assassin) {
    const combo=lab.id==='swarm'?['shade12','deathPact','nightRealm','basic','shadowSwarm','deathList']:
      ['deathPact','calamity','basic','mergeShades','deathList'];
    const step=k=>k==='basic'?equippedArt(p,primarySlot)?'':'長按 J':keyOf(k)?keyOf(k)+' '+artTitle(p,k):'';
    tip=combo.map(step).filter(Boolean).join(' → ')+(keyOf('deathList')?'。':'。按 V 配置死亡名單。');
  }
  if(p.blood) tip=lab.id==='moon'?'先施放始祖真身與血源解放，再用血之國度、萬血神兵累積超額血池，最後釋放血月。':'開啟始祖真身、血神降臨與分身，長按 J，穿插萬刃風暴。';
  if(p.legion) tip='先開亡者國度，再施放萬兵歸宗與君王審判。萬界歸墟耗盡 MP，按 H 調整軍團。';
  if(p.divine) tip='戰中按 1～5 換神，6～8 切換演神、化神、成神，9 變回凡人。觸控可用生命條上方選單。試打不扣香火，境界切換保留時間與招式冷卻。';
  const note=p.divine?'五張面具全開 · 請神免冷卻':p.legion?soulCount(p.legion)+' 隻出戰':p.blood?'入場血池 '+Math.floor(p.blood.pool):p.assassin?'入場殺意 0 / 10,000':p.bow?'入場箭意 0 / 10,000':blade?'刀術剩餘 '+swordPoints(p)+' 點':p.pack.units.filter(u=>u.out).length+' 隻出戰';
  return ['七職業試打','<section class="labBoard">'+
    '<div class="labBoss"><canvas id="raidPreview" data-tier="'+lab.room+'" width="312" height="205" aria-label="'+info.name+'"></canvas><div>'+
    '<small>'+info.place+'　/　'+(p.divine?'請神使 0 階 1 級':'角色 9 階 999 級')+'</small><h2>'+info.name+'</h2><b>'+labNumber(raidLife(lab.room))+' HP</b>　'+raidSets[lab.set].name+' 6 件</div></div>'+labOptions(lab)+
    '<div class="labChoice labJobs" role="group" aria-label="選擇職業">'+choose(true,'刀客')+choose(false,'召喚師')+choose(2,'弓箭手')+choose(3,'刺客')+choose(4,'噬血者')+choose(5,'死靈君王')+choose(6,'請神使')+'</div>'+
    (p.divine?maskSelector(p,true)+
      '<div class="starChoice"><label><input id="labRefill" type="checkbox" '+(lab.refill?'checked':'')+'> 持續練招</label><span>擊破後首領立即回滿血。暫停可結束，也能選 60 秒試打。</span></div>':'<div class="labChoice" role="group" aria-label="技能預設">'+builds+'</div>')+
    '<div class="labAttributes"><div>'+labPoints(p.attributes.spent)+'<span>可用 '+labNumber(pointsLeft(p))+' 點 · 僅扣試演幣</span></div>'+
    '<button type="button" data-act="tab-attributes">屬性配點 · C</button></div>'+
    labLoadout(labKeys(p))+'<div class="labRow"><small>'+note+'　·　試打不寫入存檔</small><button data-act="lab-reset">還原預設</button></div>'+
    '<p class="labTip">' +tip+(p.assassin?' <a class="shadowLink" href="?training=assassin&amp;tier=9&amp;mode=chain" target="_blank" rel="noopener">練習連殺 ↗</a>':'')+'</p>'+
    '<div class="labChoice labLimit" role="group" aria-label="試打時間">'+labChoice('full','完整挑戰',!lab.limit)+labChoice('minute','60 秒試打',!!lab.limit)+'</div>'+
    labScores(lab)+'<details class="labHelp"><summary>操作與計時規則</summary>'+
    '<p>A、D 移動，空白鍵跳躍，Esc 暫停。手機使用畫面按鍵。'+raidDamageHint+info.guide+'</p>'+
    '<p>平均 DPS 用首領實際扣血除以試打秒數。終焉時停計入試打，副本鐘會暫停。兩種模式分開記錄，點成績可看當場按鍵、配點、最佳連續 10 秒傷害與副本計時。每套預設各自保留配點，還原預設會重置該套技能和配點。重新整理會清除成績與自訂配置。沒有經驗、掉落或死亡懲罰。</p></details></section>',
    '開始試打 · '+(p.divine?'請神使':p.legion?'死靈君王':p.blood?'噬血者':p.assassin?'刺客':p.bow?'弓箭手':blade?'刀客':'召喚師')];
}
export function refreshLabClock(lab,node) {
  const r=lab.run;
  if(r.frames && node.dataset.frame===String(Math.floor(r.frames/6))) return;
  node.dataset.frame=String(Math.floor(r.frames/6));
  const {seconds,dps}=labStats(r);
  const text=(r.refill?'練招 ×'+r.rounds+' · ':'')+(lab.limit?'剩 '+Math.ceil(lab.limit-seconds):'試打 '+Math.floor(seconds))+' 秒 · '+labNumber(dps)+' DPS';
  if(node.textContent!==text) node.textContent=text;
}
