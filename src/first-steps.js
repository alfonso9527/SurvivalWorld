import { lessonThreat } from './lesson-route.js';
import { needRules, provisions } from './provision-data.js';
import { questHas } from './quest-record.js';
import { cabinHappiness } from './happiness.js';
import { fieldUrgent } from './field-coach.js';
import { bindingInputs, bindingKeys } from './skill-bar.js';

// 顯示偏好獨立於角色成長，試演不改正式偏好。所有進度均讀取現有任務。
const lessonPrefKey='sw-arrival-view-v1';
const lessonModes={focus:'小叮帶路',full:'完整介面',skip:'略過教學'};
export function introFloor(s){
  if(s.dead || s.travel || s.duel || s.floor.arena || s.hero.guild)return 0;
  if(s.floor.tutorial)return 1;
  return s.floor.n<=3?s.floor.n:0;
}
export function firstTask(s,q){
  if(!q)return null;
  const p=s.hero;
  if(lessonThreat(s,q))return ['attack','長按反擊'];
  if(q.step===0 || q.phase==='wall' || q.phase==='exit' || q.phase==='back')return null;
  if(q.step){
    const k=q.control;
    if(!k || k==='down' || k==='inventory' || q.preview)return null;
    if(k==='left'||k==='right')return [k,q.step===3?'把家具帶回電梯':q.text.replace(/^← |向右 → /,'')];
    return [k,q.action?.[2]??q.text];
  }
  if(![1,2,3].includes(q.n))return null;
  if(p.carry)return ['moveItem','先放下家具'];
  if(q.control==='down')return ['down','回到底層'];
  if(q.phase==='gate')return ['door','開門找'+['','小叮','岑鋒','小禾'][q.n]];
  if(q.phase==='work' && q.id==='parcel')return ['inventory','打包給小禾'];
  if(q.phase==='hunt'||q.phase==='skill'){
    const key=q.focus;
    if(!key)return null;
    if(q.phase==='hunt' && Math.abs(p.x-q.x)>100 && !p.bow && !p.pack && !p.divine && key==='attack')
      return [p.x<q.x?'right':'left','靠近紅記獵物'];
    const cmd=bindingKeys[bindingInputs.indexOf(key)];
    return [key,q.label.replace('技能已成功，','').replace('長按 J','長按普攻').replace('按 '+cmd+' ','').replace(cmd+' ','')];
  }
  if(!q.interactive)return null;
  if(q.close)return ['door',q.label];
  return [q.control,(q.phase==='take'?'靠近':'去找')+q.destination];
}
const introKeys={left:'A',right:'D',door:'E',down:'S',moveItem:'F',attack:'J',next:'R',inventory:'B',arts:'V'};
const introTouch={left:'◀',right:'▶',down:'▼',door:'互動',moveItem:'搬放',attack:'普攻',next:'換樓',inventory:'背包',arts:'技能'};
export function setupFirstSteps(s,enabled,trial){
  const get=id=>document.getElementById(id),game=get('game'),bar=get('introOptions'),more=get('introMore');
  let mode='focus',expanded=false,previous='',score=null,stage=null,progress='',timer;
  if(enabled && !trial)try{
    const pref=localStorage.getItem(lessonPrefKey);
    if(Object.hasOwn(lessonModes,pref))mode=pref;
  }catch{}
  const touch=matchMedia('(pointer:coarse),(max-width:760px),(max-height:480px)');
  const tier=()=>enabled?introFloor(s):0;
  const focused=()=>mode==='focus' && tier()>0;
  const skip=()=>mode==='skip' && tier()>0;
  const redraw=()=>{
    game.dataset.lesson=focused()?String(tier()):'';
    game.classList.toggle('showExtras',expanded);
    more.setAttribute('aria-expanded',String(expanded));
    more.textContent=expanded?'收合':'更多';
    for(const b of bar.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    get('introModeNote').textContent=mode==='skip'?'略過首趟帶路和故事，仍可接任務。搬回家具、擊倒練習怪並換樓才能選職。':
      mode==='full'?'顯示所有已開放的功能與故事。':'先看當前操作，其餘收在「更多」。可從暫停選單切換。';
  };
  bar.innerHTML='<div role="group" aria-label="教學模式">'+Object.keys(lessonModes).map(k=>
    '<button type="button" data-mode="'+k+'">'+lessonModes[k]+'</button>').join('')+'</div><small id="introModeNote"></small>';
  bar.onclick=e=>{
    const k=e.target.dataset.mode;
    if(!Object.hasOwn(lessonModes,k))return;
    expanded=false;mode=k;
    if(!trial)try{localStorage.setItem(lessonPrefKey,k);}catch{}
    redraw();
  };
  more.onclick=()=>{expanded=!expanded;redraw();};
  function toast(text){
    const node=get('introWin');
    clearTimeout(timer);node.textContent='✓　'+text;node.hidden=false;
    timer=setTimeout(()=>{node.hidden=true;},1850);
  }
  function panel(page){
    bar.hidden=!tier() || !(page==='pause' || page==='arrival' && s.hero.career.stage==='talent');
    if(!bar.hidden)redraw();
    if(!focused())return;
    const root=get('content');
    if(page==='inventory' && s.hero.commission===3){
      const pack=root.querySelector('[data-act="quest-work-3-parcel"]');
      if(pack){
        pack.classList.add('lessonPulse');
        if(get('featureTip').dataset.quest)get('featureTip').hidden=true;
      }
    }
    if(page==='provisions'){
      if(tier()===3 && Math.min(s.hero.needs.full,s.hero.needs.drink)>needRules.low){
        const demo=document.createElement('section');
        demo.className='mealTry';
        demo.innerHTML='<b>試吃練習　·　不消耗物資</b>';
        for(const [id,kind,label,verb] of [['food','full','飽足','吃罐頭'],['water','drink','水分','喝水']]){
          const btn=document.createElement('button'),gain=provisions[id][kind];
          btn.type='button';btn.dataset.taste=id;
          btn.append(get('introBag').querySelector('[data-mark="'+id+'"] svg').cloneNode(true));
          btn.insertAdjacentHTML('beforeend','<span>'+verb+'</span><i><em></em></i><strong></strong>');
          let amount=40;
          const fill=()=>{
            btn.querySelector('em').style.width=amount/needRules.max*100+'%';
            btn.querySelector('strong').textContent=label+' '+amount;
            btn.querySelector('span').textContent=amount===needRules.max?'重試':verb+' +'+Math.min(gain,needRules.max-amount);
          };
          btn.onclick=()=>{amount=amount===needRules.max?40:Math.min(needRules.max,amount+gain);fill();};
          fill();demo.append(btn);
        }
        demo.insertAdjacentHTML('beforeend','<small>下方是你的隨身口糧，與小禾的任務袋分開。</small>');
        root.prepend(demo);
      }
      const b=root.querySelector('.supplyPlan.urgent [data-act^="meal-use-"]')??root.querySelector('[data-act="meal-pack"]');
      if(!root.querySelector('.mealTry'))b?.classList.add('lessonPulse');
    }
  }
  function update(q,blocked){
    const n=tier(),p=s.hero,active=focused();
    if(game.dataset.lesson!==(active?String(n):'')){expanded=false;redraw();}
    more.hidden=!active || n===1 || blocked || p.career.stage!=='play';
    const danger=active && fieldUrgent(s);
    game.classList.toggle('lessonDanger',!!danger);
    const low=active && n>1 && !danger && !blocked && Math.min(p.needs.full,p.needs.drink)<=needRules.low;
    get('needs').classList.toggle('lessonPulse',low);
    const card=get('introCue');
    const tip=active && !blocked && !danger && !get('tasks').hidden?firstTask(s,q):null;
    game.classList.toggle('defendNow',active && !danger && lessonThreat(s,q));
    card.hidden=!tip;
    if(tip){
      const [k,message]=tip;
      const code=(touch.matches?introTouch[k]:introKeys[k])??bindingKeys[bindingInputs.indexOf(k)]??'›';
      const id=code+message;
      if(previous!==id){
        card.querySelector('kbd').textContent=code;card.querySelector('span').textContent=message;previous=id;
      }
    }
    const marks=p.quests?.[n]?.marks??[],done=p.quests?.[n]?.done;
    game.classList.toggle('skillLearned',n===2 && (marks.includes('skill') || !!done));
    const seq=n+'-'+marks.length+'-'+!!done;
    if(active && stage==='haul' && p.career.stage==='loaded'){
      const gain=cabinHappiness(s.elevator).score-score;
      toast('家具入艙'+(gain>0?'　幸福度 +'+gain:''));
    }else if(active && progress.startsWith(n+'-') && seq!==progress){
      const what=done?'交付完成':({skill:'技能施放成功',kill:'紅記獵物已擊倒',food:'拿到罐頭',water:'拿到飲用水',parcel:'補給袋已裝好'})[marks.at(-1)];
      if(what)toast(what);
    }
    if(active && p.career.stage==='haul' && (stage!=='haul' || score===null))score=cabinHappiness(s.elevator).score;
    if(!active)get('introWin').hidden=true;
    progress=seq;stage=p.career.stage;
    const bag=get('introBag');
    bag.hidden=!(active && n===3 && p.commission===3 && !blocked && !danger && !get('tasks').hidden);
    get('introEat').hidden=!(active && n===3 && !danger && !blocked && !get('tasks').hidden &&
      (done || marks.includes('parcel') || low));
    if(!bag.hidden)for(const b of bag.children)b.classList.toggle('hasSupply',questHas(p,b.dataset.mark));
  }
  redraw();
  return {focused,skip,panel,update,quiet:()=>tier()>0 && mode!=='full'};
}
