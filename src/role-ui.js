import { TALENTS } from './data.js';
import { JOBS, BRANCHES, ART, known, remaining, recharge, missionReady } from './careers.js';
import { inside } from './physics.js';
import { PATHS } from './workshop.js';

const hues={D:'#c6dfef',C:'#80e9aa',B:'#7ecbff',A:'#bf9eff',S:'#ffd36c',SS:'#ff9994',SSS:'#ff97dc'};
function talentCards(p) {
  return '<div class="talents">'+p.traits.map(i=>{
    const [rank,name,effect]=TALENTS[i];
    return '<div class="talent" style="--glint:'+hues[rank]+'"><b>'+rank+'</b><div><strong>'+name+
      (p.career.bonus.includes(i)?' · 成長':'')+'</strong><span>'+effect+'</span></div></div>';
  }).join('')+'</div>';
}
function identity(p) {
  const job=JOBS[p.career.job],spec=ART[job.skill];
  return '<div class="vocation" style="--glint:'+spec.color+'"><i>'+job.mark+'</i><div><strong>'+job.name+
    '　·　'+spec.name+'</strong><span>'+spec.desc+'</span><span>被動　'+job.passive+'</span></div></div>';
}
function choices(s,draft) {
  const p=s.hero,a=p.career;
  return '<div class="routes">'+BRANCHES.map((b,i)=>{
    const active=a.branch===i;
    return '<button data-act="route-'+i+'" aria-pressed="'+active+'"'+(!draft && !inside(p)?' disabled':'')+'>'+
      '<b>'+(active?'✓ ':'')+b.name+'</b><span>'+b.perk+'</span><em>'+b.goal+'</em></button>';
  }).join('')+'</div>';
}
export function arrivalPage(s) {
  const p=s.hero,stage=p.career.stage;
  const steps=['talent','job','route'],i=steps.indexOf(stage);
  const banner='<div class="steps">'+['出生天賦','職業抽獎','玩法分支'].map((label,k)=>
    '<span class="'+(k<=i?'lit':'')+'">'+(k<i?'✓ ':'0'+(k+1)+'　')+label+'</span>').join('')+'</div>';
  const draw='<div class="summon"><div class="sign"><i>'+(i===0?'命':'職')+'</i></div><b>'+
    (i===0?'抽取你的出生天賦':'抽取你的初始職業')+'</b><span>'+
    (i===0?'D ～ SSS　·　部分天賦會帶來更多天賦':'五種職業　·　獲得專屬技能與被動效果')+'</span></div>';
  if(i<2) return banner+(i===1?'<h2>已保留的出生天賦</h2>'+talentCards(p):'')+draw+
    '<p>每名角色免費抽取一次，結果直接生效。角色陣亡後由下一名倖存者重新抽取。</p>';
  return banner+identity(p)+'<h2>選擇玩法分支</h2>'+choices(s,true)+
    '<p>分支可在電梯內更換。每層可領一份任務獎勵，每條分支首次完成可加抽天賦。</p>'+talentCards(p);
}
export function routesPage(s) {
  const p=s.hero,a=p.career,m=s.floor.mission,b=BRANCHES[a.branch];
  const first=!a.earned.includes(a.branch),ready=missionReady(s);
  const label=m.claimed?'本層已領取':!ready?'進行中':!inside(p)?'回電梯領取':first?'抽取成長天賦':'領取進化點';
  return identity(p)+'<h2>玩法分支　·　'+(inside(p)?'可更換':'回電梯可更換')+'</h2>'+choices(s,false)+
    '<div class="entry"><div><b>'+b.goal+'　'+m.counts[a.branch]+' / '+b.quota+'</b><span>本層獎勵　進化點 +1'+
    (first?'、成長天賦 × 1':'')+'</span></div><button class="do" data-act="reward"'+
    (ready && inside(p)?'':' disabled')+'>'+label+'</button></div>'+
    '<p>只累計目前分支的目標。每層可領一次，首次完成各分支可額外抽天賦。換樓前記得領取。</p>'+
    '<h2>天賦抽獎結果　·　'+p.traits.length+' 項</h2>'+talentCards(p);
}
export function artsPage(p) {
  const a=p.career;
  return '<div class="loadout">'+a.slots.map((key,i)=>'<b style="--glint:'+ART[key].color+'"><kbd>'+
    'KL'[i]+'</kbd>'+ART[key].name+'</b>').join('')+'</div>'+
    '<p>點技能旁的 K 或 L 裝備。已上場的技能會互換位置，冷卻照常保留。五系各投入 1 點可學會對應技能。</p>'+
    Object.entries(ART).map(([key,spec])=>{
      const index=JOBS.findIndex(j=>j.skill===key),sec=Math.ceil(remaining(p,key));
      const buttons=['K','L'].map((c,n)=>'<button class="do" data-act="equip-'+n+'-'+key+'" aria-label="'+spec.name+' 裝備到 '+c+'"'+
        (a.slots[n]===key?' disabled':'')+'>'+c+(a.slots[n]===key?' ✓':'')+'</button>').join('');
      return '<div class="entry art"><div><b style="color:'+spec.color+'">'+spec.name+'</b>　'+
        (sec?'剩 '+sec+' 秒':Number(recharge(p,key).toFixed(2))+' 秒')+'<span>'+spec.desc+'</span></div>'+
        (known(p,key)?'<div class="quick">'+buttons+'</div>':'<button class="do" data-act="tab-character">'+PATHS[index][0]+' 1 階</button>')+'</div>';
    }).join('');
}
