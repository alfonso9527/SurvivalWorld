import { talentCards } from './talent-ui.js';
import { JOBS, BRANCHES, ART, known, remaining, recharge, missionReady } from './careers.js';
import { inside } from './physics.js';
import { missionReward } from './routes.js';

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
function summonCard(seal,title,detail) {
  return '<div class="summon"><div class="sign"><i>'+seal+'</i></div><b>'+title+'</b><span>'+detail+'</span></div>';
}
export function arrivalPage(s) {
  const p=s.hero,stage=p.career.stage;
  if(stage==='talent') return summonCard('命','電梯即將開門','抽取出生天賦　·　D ～ SSS　·　可能連鎖追加')+
    '<p>電梯停在第 '+s.floor.n+' 樓。先看看你帶著什麼能力穿越過來。</p>';
  if(stage==='ready') return '<h2>已獲得 '+p.traits.length+' 項天賦，立即生效</h2>'+talentCards(p)+
    '<div class="giftPreview"><h2>第一趟　·　搬一件家具回來</h2>'+
    '<p>開門往右走，靠近木箱或其他家具，點提示搬起。回到電梯放下，沒空位就打開背包，點「收進電梯」。</p>'+
    '<b>完成搬運後，下一層開放職業。</b></div>';
  const banner='<div class="steps"><span class="lit">職業抽獎</span><span class="'+(stage==='route'?'lit':'')+'">選擇分支</span></div>';
  if(stage==='job') return banner+summonCard('職','第 '+s.floor.n+' 樓　·　職業已開放','五種職業　·　獲得專屬技能與被動效果')+
    '<p>每名倖存者可免費抽取一次。抽到的職業會和你原有的天賦一起生效。</p>'+talentCards(p);
  return banner+identity(p)+'<h2>選擇玩法分支</h2>'+choices(s,true)+
    '<p>現在可以使用技能、工坊及天賦活動。點「天賦」可領試玩補給。回電梯可換分支，每層可領一份任務獎勵。</p>'+talentCards(p);
}
export function routesPage(s) {
  const p=s.hero,a=p.career,m=s.floor.mission,b=BRANCHES[a.branch];
  const first=!a.earned.includes(a.branch),ready=missionReady(s);
  const label=m.claimed?'本層已領取':!ready?'進行中':!inside(p)?'回電梯領取':first?'抽取成長天賦':'領取經驗';
  return identity(p)+'<h2>玩法分支　·　'+(inside(p)?'可更換':'回電梯可更換')+'</h2>'+choices(s,false)+
    '<div class="entry"><div><b>'+b.goal+'　'+m.counts[a.branch]+' / '+b.quota+'</b><span>本層獎勵　'+missionReward(p)+
    (first?'、成長天賦 × 1':'')+'</span></div><button class="do" data-act="reward"'+
    (ready && inside(p)?'':' disabled')+'>'+label+'</button></div>'+
    '<p>只累計目前分支的目標。每層可領一次，首次完成各分支可額外抽天賦。換樓前記得領取。</p>'+
    '<h2>天賦抽獎結果　·　'+p.traits.length+' 項</h2>'+talentCards(p);
}
export function artsPage(p) {
  const a=p.career;
  return '<div class="loadout">'+a.slots.map((key,i)=>'<b style="--glint:'+ART[key].color+'"><kbd>'+
    'KL'[i]+'</kbd>'+ART[key].name+'</b>').join('')+'</div>'+
    '<p>點技能旁的 K 或 L 裝備。已上場的技能會互換位置，冷卻照常保留。此處只列出已習得的技能。</p>'+
    Object.entries(ART).filter(([key])=>known(p,key)).map(([key,spec])=>{
      const sec=Math.ceil(remaining(p,key));
      const buttons=['K','L'].map((c,n)=>'<button class="do" data-act="equip-'+n+'-'+key+'" aria-label="'+spec.name+' 裝備到 '+c+'"'+
        (a.slots[n]===key?' disabled':'')+'>'+c+(a.slots[n]===key?' ✓':'')+'</button>').join('');
      return '<div class="entry art"><div><b style="color:'+spec.color+'">'+spec.name+'</b>　'+
        (sec?'剩 '+sec+' 秒':Number(recharge(p,key).toFixed(2))+' 秒')+'<span>'+spec.desc+'</span></div>'+
        '<div class="quick">'+buttons+'</div></div>';
    }).join('');
}
