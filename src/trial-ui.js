import { lastTrialTier, trialSkills } from './contract-trial.js';
import { summonRoster } from './summon-data.js';
import { equippedArt, equipArt, artTitle } from './careers.js';

// 工具列只在獨立試演頁建立，不占用正式遊戲的快捷鍵及觸控空間。
export function setupTrialBar(state,restart,notify) {
  const bar=document.createElement('section');
  bar.id='trialBar';
  bar.setAttribute('aria-label','召喚師實戰試演');
  bar.innerHTML='<strong>試演<small>不存檔</small></strong>'+
    '<button aria-label="上一轉">◀</button><select aria-label="試演轉數"></select><button aria-label="下一轉">▶</button>'+
    '<label>U<select aria-label="試用技能，裝備到 U"></select></label><button>重試</button>'+
    '<span>切轉會重開試演　E 開門 · K 契約 · V 配置</span>';
  const [tier,skill]=bar.querySelectorAll('select'),[prev,next,reset]=bar.querySelectorAll('button');
  const title=document.title;
  summonRoster.forEach((g,i)=>tier.add(new Option(i+' 轉 · '+g.name,i)));
  let current=-1,hero=null,slot;
  function sync() {
    const p=state.hero,t=p.pack?.tier,k=equippedArt(p,2);
    if(hero===p && slot===k && (t===undefined||current===t)) return;
    hero=p;slot=k;
    if(t!==undefined) current=t;
    tier.value=String(current);
    prev.disabled=current===0;next.disabled=current===lastTrialTier;
    document.title=current+' 轉試演 · '+title;
    skill.replaceChildren();
    if(!p.pack) {skill.add(new Option('重試以還原',''));skill.disabled=true;return;}
    const choices=trialSkills(p);
    if(!choices.some(d=>d.key===k)) skill.add(new Option(k?artTitle(p,k):'空位',''));
    for(const d of choices) {
      const option=new Option(d.tier+'轉 '+artTitle(p,d.key),d.key);
      option.title=d.desc;
      skill.add(option);
    }
    skill.value=k||'';
    if(skill.selectedIndex<0) skill.selectedIndex=0;
    skill.disabled=!choices.length;
    skill.title=skill.disabled?'0 轉請試 J、K、L、I、O':skill.selectedOptions[0]?.title||'挑選 U 鍵技能';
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
  skill.onchange=()=>{
    const p=state.hero;
    if(skill.value && equipArt(p,2,skill.value)) notify('U · '+artTitle(p,skill.value));
    sync();focus();
  };
  bar.addEventListener('keydown',e=>e.stopPropagation());
  document.body.prepend(bar);
  sync();
  return {sync,retry:()=>choose(current)};
}
