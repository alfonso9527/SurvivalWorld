import { talentCards } from './talent-ui.js';
import { artKeys, firstTalentArt, hasTalentArt } from './skill-bar.js';
import { suitArts } from './fashion-power.js';
import { JOBS, BRANCHES, ART, known, equippedArt, remaining, recharge, missionReady } from './careers.js';
import { inside } from './physics.js';
import { missionReward } from './routes.js';

function identity(p) {
  const job=JOBS[p.career.job],spec=ART[job.skill] || {name:'無主動技能',desc:'職業技能欄留空',color:'#a7c8da'};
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
    '<b>完成搬運後，下一層開放職業。</b></div>'+
    (firstTalentArt(p)?'<p>K · '+ART[firstTalentArt(p)].name+'　'+ART[firstTalentArt(p)].desc+'</p>':'<p>本次天賦沒有主動技能，K 欄留空。</p>');
  const banner='<div class="steps"><span class="lit">職業抽獎</span><span class="'+(stage==='route'?'lit':'')+'">選擇分支</span></div>';
  if(stage==='job') return banner+summonCard('職','第 '+s.floor.n+' 樓　·　職業已開放','五種職業　·　獲得專屬技能與被動效果')+
    '<p>每名倖存者可免費抽取一次。抽到的職業會和你原有的天賦一起生效。</p>'+talentCards(p);
  return banner+identity(p)+'<h2>選擇玩法分支</h2>'+choices(s,true)+
    '<p>K 放天賦主動技能，L 放職業主動技能。沒有主動技能就留空。就職後可自由配置五格。點「天賦」可領試玩補給。回電梯可換分支，每層可領一份任務獎勵。</p>'+talentCards(p);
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
  const slots=artKeys.map((_,i)=>equippedArt(p,i));
  return '<div class="loadout">'+slots.map((key,i)=>{
    const spec=ART[key];
    return '<button data-act="clearArt-'+i+'" style="--glint:'+(spec?.color||'#91aabc')+'" '+
      (spec?'aria-label="卸下 '+artKeys[i]+' 的'+spec.name+'"':'disabled')+'><kbd>'+artKeys[i]+'</kbd>'+
      (spec?spec.name+' ×':'空位')+'</button>';
  }).join('')+'</div>'+
    '<p>點技能旁的按鍵配置，點上方欄位卸下。穿齊指定套裝可用專屬技能，拆套恢復原欄位。換裝和替換都保留冷卻。</p>'+
    Object.entries(ART).filter(([key])=>known(p,key)).map(([key,spec])=>{
      const sec=Math.ceil(remaining(p,key));
      const buttons=artKeys.map((c,n)=>'<button class="do" data-act="equip-'+n+'-'+key+'" aria-label="'+spec.name+' 裝備到 '+c+'"'+
        (slots[n]===key?' disabled':'')+'>'+c+'</button>').join('');
      return '<div class="entry art"><div><b style="color:'+spec.color+'">'+(Object.hasOwn(suitArts,key)?'套裝':hasTalentArt(p,key)?'天賦':JOBS[p.career.job]?.skill===key?'職業':'已學')+' · '+spec.name+'</b>　'+
        (sec?'剩 '+sec+' 秒':Number(recharge(p,key).toFixed(2))+' 秒')+'<span>'+spec.desc+'</span></div>'+
        '<div class="quick">'+buttons+'</div></div>';
    }).join('');
}
