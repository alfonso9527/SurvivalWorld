import { lastTrialTier, trialSkills } from './contract-trial.js';
import { summonRoster } from './summon-data.js';
import { primarySlot } from './skill-bar.js';
import { basicAttack } from './job-combat.js';
import { equippedArt, equipArt, removeArt, artTitle } from './careers.js';

// 工具列只在獨立試演頁建立，不占用正式遊戲的快捷鍵及觸控空間。
export function setupTrialBar(state,restart,notify) {
  const bar=document.createElement('section');
  bar.id='trialBar';
  bar.setAttribute('aria-label','召喚師實戰試演');
  bar.innerHTML='<strong>試演<small>不存檔</small></strong>'+
    '<button aria-label="上一轉">◀</button><select aria-label="試演轉數"></select><button aria-label="下一轉">▶</button>'+
    '<label>J<select aria-label="試用技能，裝備到 J"></select></label>'+
    '<label>U<select aria-label="試用技能，裝備到 U"></select></label><button>重試</button>'+
    '<span>切轉會重開試演　E 開門 · V 配置</span>';
  const [tier,primary,skill]=bar.querySelectorAll('select'),[prev,next,reset]=bar.querySelectorAll('button');
  const title=document.title;
  summonRoster.forEach((g,i)=>tier.add(new Option(i+' 轉 · '+g.name,i)));
  const pickers=[[primary,primarySlot,'J'],[skill,2,'U']];
  let current=-1,hero=null,oldJ,oldU;
  function sync() {
    const p=state.hero,t=p.pack?.tier,j=equippedArt(p,primarySlot),u=equippedArt(p,2);
    if(hero===p && oldJ===j && oldU===u && (t===undefined||current===t)) return;
    hero=p;oldJ=j;oldU=u;
    if(t!==undefined) current=t;
    tier.value=String(current);
    prev.disabled=current===0;next.disabled=current===lastTrialTier;
    document.title=current+' 轉試演 · '+title;
    const choices=p.pack?trialSkills(p):[];
    for(const [select,slot] of pickers) {
      const key=equippedArt(p,slot);
      select.replaceChildren();
      select.disabled=!p.pack;
      if(!p.pack) {select.add(new Option('重試以還原',''));continue;}
      select.add(new Option(slot===primarySlot?'普攻 · '+basicAttack(p).name:'空位',''));
      if(key && !choices.some(d=>d.key===key)) select.add(new Option(artTitle(p,key),key));
      for(const d of choices) {
        const option=new Option(d.tier+'轉 '+artTitle(p,d.key),d.key);
        option.title=d.desc;
        select.add(option);
      }
      select.value=key||'';
      select.title=select.selectedOptions[0].title || select.selectedOptions[0].text;
    }
  }
  const focus=()=>document.getElementById('screen').focus({preventScroll:true});
  function choose(n) {
    restart(n);sync();
    const url=new URL(location.href);
    url.searchParams.set('tier',String(current));
    if(url.protocol==='https:'||url.protocol==='http:') history.replaceState(null,'',url);
    focus();
  }
  prev.onclick=()=>choose(current-1);
  next.onclick=()=>choose(current+1);
  tier.onchange=()=>choose(Number(tier.value));
  reset.onclick=()=>choose(current);
  for(const [select,slot,label] of pickers) select.onchange=()=>{
    const p=state.hero,key=select.value;
    const changed=key?equipArt(p,slot,key):removeArt(p,slot);
    if(changed) notify(label+' · '+select.selectedOptions[0].text);
    sync();focus();
  };
  bar.addEventListener('keydown',e=>e.stopPropagation());
  document.body.prepend(bar);
  sync();
  return {sync,retry:()=>choose(current)};
}
