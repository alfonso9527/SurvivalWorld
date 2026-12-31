import { traitBook } from './divine-traits.js';
import { traitRead } from './divine-chain.js';
import { godScene, refreshGod, lightIncense } from './divine-combat.js';
import { sageBook, sageFocus } from './wukong-data.js';
import { masks, godById, godOf, godForms, godPrice, godDrain, godRest, incenseRate, prayerName, restHint, divineArts } from './divine-data.js';
import { restQuote, spendIncense, prayerQuote, pray } from './divine-rest.js';
import { maskTrials, godOfferings, changeWeapon, giveOffering, godSwitch } from './divine-state.js';

const godButton=(cmd,text,on=false,off=false)=>'<button type="button" data-act="god-'+cmd+'" aria-pressed="'+on+'"'+(off?' disabled':'')+'>'+text+'</button>';
export function incensePanel(p) {
  const a=p.divine;
  if(!a?.rest || !a.recast) return '';
  const {due,limit}=restQuote(a);
  const choice=(arg,n,label)=>'<button type="button" data-act="god-cut-'+arg+'"'+(limit<n?' disabled':'')+'>'+
    label+'<small>'+n*incenseRate+' 香火</small></button>';
  const all=limit===due;
  const prayer=a.form?'':'<button type="button" data-act="god-pray" data-tip="'+prayerName+' · 0" data-info="清除五神共用的請神冷卻。"'+
    (all?'':' disabled')+'>'+prayerName+'<small>'+prayerQuote(a).cost+' 香火</small></button>';
  const caution=limit && a.incense-limit*incenseRate<godPrice?'若抵 '+limit+' 秒，剩餘香火將不足以再次請神。':'';
  return '<section class="incensePanel" aria-label="香火抵扣"><div><b>'+godForms[a.recast.peak]+'冷卻　'+due+' 秒</b><span>持有 '+a.incense+' 香火</span></div>'+
    '<progress max="'+godRest[a.recast.peak]+'" value="'+a.rest+'" aria-label="剩餘冷卻"></progress>'+
    '<div class="incenseChoices">'+(due>1?choice(1,1,'減 1 秒'):'')+(due>10 && limit!==10?choice(10,10,'減 10 秒'):'')+
    (all?(prayer || choice('max',due,'清除冷卻')):(limit>1?choice('max',limit,'減 '+limit+' 秒'):'')+prayer)+'</div>'+
    '<p>'+(limit?'每秒 '+incenseRate+' 香火，未滿 1 秒以 1 秒計。'+caution:'香火不足，擊殺敵人或在萬神錄供奉祭品。')+'</p></section>';
}
export function maskSelector(p,lab=false) {
  const a=p.divine,g=godOf(p);
  const cards=masks.map(d=>{
    const owned=a.owned.includes(d.id);
    return '<button type="button" data-act="god-pick-'+d.id+'" style="--gem:'+d.color+'" aria-pressed="'+(d===g)+'"'+
      (owned && (lab || !a.form)?'':' disabled')+'><canvas aria-hidden="true" data-mask="'+d.id+'" width="56" height="50"></canvas><span>'+d.name+'</span></button>';
  }).join('');
  const costs=lab?'試打專用 · 自由換神':(a.rest?'':'香火 '+a.incense+'　')+'每次請神 '+godPrice+' 香火';
  const tabs=godForms.map((name,n)=>godButton('form-'+n,(n===0 && a.form && !lab?'送神':name)+(n?'<small>'+(lab?'×'+godDrain[n]:'冷卻'+godRest[n]+'秒')+'</small>':''),n===a.form)).join('');
  return '<section class="godPanel" style="--gem:'+g.color+'"><div class="godName"><b>萬神錄　'+g.title+'</b><span>'+costs+'</span></div>'+
    '<div class="godMasks">'+cards+'</div><div class="godForms">'+tabs+'</div>'+
    '<p><b>'+godForms[a.form]+'</b>　'+(a.form?g.forms[a.form-1]+' · 可維持 '+Math.ceil(a.left/godDrain[a.form])+' 秒':'神兵 · '+godById[a.weapon].basic.name+'，可自由混搭借招')+'</p>'+
    (lab?'':incensePanel(p))+
    '<details data-skill-fold="god"><summary>'+g.name+' · 技能與權柄</summary><p>庇佑　'+g.blessing+'</p><p>神降　'+g.passive+'</p><p>權柄　'+g.law+'</p>'+
    (g.id==='wukong'?sageBook(a):traitBook(g.id,a.form))+
    '<p>J　'+g.basic.name+' · '+g.basic.desc+'</p>'+g.arts.map((k,i)=>'<p><b>'+'KLUIO'[i]+'　'+divineArts[k].name+'</b>　'+divineArts[k].desc+'</p>').join('')+'</details></section>';
}
export function maskBook(p) {
  const a=p.divine,g=godOf(p);
  const items=Object.entries(godOfferings).map(([k,[name,amount]])=>godButton('gift-'+k,name+' ×1　+'+amount,false,!p[k])).join('');
  const list=masks.map(d=>{
    const [key,n,title,rank]=maskTrials[d.id],owned=a.owned.includes(d.id);
    return '<p><b style="color:'+d.color+'">'+d.name+'</b>　'+(owned?'已收錄 · '+d.blessing:rank+' · '+title+' '+Math.min(n,a.trials[key])+' / '+n)+'</p>';
  }).join('');
  return maskSelector(p)+'<div class="godInfo">'+(a.form?'降神中使用整套神技，送神會恢復原配置。':
    '<div class="godForms">'+godButton('weapon-'+g.id,'借用'+g.basic.name,a.weapon===g.id)+godButton('kit-'+g.id,'套用前四招及神兵')+'</div>')+
    '<details data-skill-fold="incense"><summary>供奉背包祭品 · 每次一份</summary><div class="godForms">'+items+'</div>擊殺一般怪物、精英、首領各得 5、15、50 香火。</details>'+
    '<details data-skill-fold="tests"><summary>面具試煉與永久庇佑　'+a.owned.length+' / '+masks.length+'</summary>'+list+'</details>'+
    '<p>首張隨機，完成試煉自動收錄。0 階 1 級固定。'+restHint+'降神時間池 180 秒，三境每秒消耗 1、2、6 秒。按 6、7、8 切境界，9 送神。</p></div>';
}
export function labMask(p,id,form) {
  if(!p.divine || !Object.hasOwn(godById,id)) return false;
  const prior=p.divine.god;
  if(godSwitch(p,id,form,true)) return false;
  if(!form && prior!==id) changeWeapon(p,id,true);
  refreshGod(p);
  return true;
}
// 正式角色變動先驗證完整快照。星門只回寫本人的請神資源，試打不接觸正式帳號。
export function maskCommand(s,cmd,lab,write,battle=null) {
  const p=battle?.hero??s.hero;
  if(!p.divine || p.career.stage!=='play' || s.dead || s.travel || battle?.duel?.result) return '目前無法請神';
  const [op,arg]=cmd.split('-'),a=p.divine;
  if(op==='cut' || op==='pray') {
    if(lab || !/^(pray|cut-(1|10|max))$/.test(cmd) || (battle && (!battle.duel?.raid || a!==s.hero.divine)))return '目前無法抵扣';
  }
  if(!['form','pick','kit','weapon','gift','cut','pray'].includes(op)) return '無效操作';
  const id=op==='pick'?arg:a.god,form=op==='form'?Number(arg):a.form;
  if(lab && ['form','pick'].includes(op)) return labMask(p,id,form)?'':'無法切換';
  const hero=structuredClone(s.hero);
  if(op==='cut' || op==='pray') {
    const error=op==='pray'?pray(hero.divine):spendIncense(hero.divine,arg);
    if(error) return error;
  } else if(op==='form' || op==='pick') {
    const error=godSwitch(hero,id,form);
    if(error) return error;
  } else if(battle || (op==='gift'?!giveOffering(hero,arg):!changeWeapon(hero,arg,op==='kit'))) return '操作未完成';
  if(!write({...s,hero})) return '儲存失敗，未扣除物資或香火';
  if(battle) Object.assign(a,hero.divine);
  else {
    Object.assign(a,hero.divine);
    Object.assign(s.hero,hero,{divine:a});
  }
  if(op==='pray') lightIncense(p,battle?.floor??s.floor);
  if(op==='pick' || op==='form') refreshGod(p);
  return '';
}
export function setupGodBar(bar,active,blocked,lab,command) {
  let stamp='',priceTag='';
  window.addEventListener('keydown',e=>{
    if(e.repeat || e.altKey || e.metaKey || e.ctrlKey || e.target?.closest?.('input,textarea,[contenteditable=true]') || !/^Digit[0-9]$/.test(e.code) || blocked() || !active().hero.divine) return;
    const n=Number(e.code.slice(5));
    if(n===0){
      if(lab || active().hero.divine.form)return;
      e.preventDefault();e.stopImmediatePropagation();command('pray');return;
    }
    if(n<6 && (!lab || !masks[n-1])) return;
    e.preventDefault();e.stopImmediatePropagation();
    command(n<6?'pick-'+masks[n-1].id:'form-'+(n===9?0:n-5));
  },true);
  bar.addEventListener('change',e=>{command('pick-'+e.target.value);e.target.blur();});
  bar.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(b && !b.disabled && !blocked() && e.detail<=1) {command(b.value==='pray'?'pray':'form-'+b.value);b.blur();}
  });
  return ()=>{
    const p=active().hero,a=p.divine;
    bar.hidden=!a || blocked();
    if(bar.hidden) return;
    const g=godOf(p),tag=a.owned.join()+':'+a.form+':'+g.id;
    if(stamp!==tag) {
      stamp=tag;priceTag='';
      bar.style.setProperty('--gem',g.color);
      bar.innerHTML='<span class="godRead"></span><span class="godKeys"><select aria-label="切換神明"'+(!lab && a.form?' disabled':'')+'>'+
        masks.filter(o=>a.owned.includes(o.id)).map(d=>'<option value="'+d.id+'"'+(d===g?' selected':'')+'>'+d.name+'</option>').join('')+
        '</select>'+[1,2,3,0].map(n=>!n && !lab && !a.form?
          '<button type="button" class="godPray" value="pray">'+prayerName+'</button>':'<button type="button" value="'+n+'" aria-pressed="'+(n===a.form)+'">'+(n?godForms[n]:'送神')+'</button>').join('')+'</span>';
    }
    const prayer=!lab && !a.form?prayerQuote(a):null;
    if(prayer && priceTag!==prayer.cost+'-'+a.incense){
      const b=bar.querySelector('.godPray');
      priceTag=prayer.cost+'-'+a.incense;
      b.disabled=!!prayer.reason;
      b.title=prayerName+' (0) · '+(prayer.reason || '消耗 '+prayer.cost+' 香火，清除請神冷卻');
      b.setAttribute('aria-label',b.title);
    }
    const extra=!a.form?'':g.id==='wukong'?'分身'+(a.wu?.count??0)+' 鬥戰'+sageFocus(a):traitRead(a,godScene(p));
    const line=a.form?godForms[a.form]+' '+Math.ceil(a.left/godDrain[a.form])+'秒 '+extra+
      (!lab && a.rest?' 冷卻'+Math.ceil(a.rest)+'秒':''):lab?'凡人 · 試打 · 自由切換':a.rest?
      '香火 '+a.incense+' · '+prayer.due+' 秒 · 需 '+prayer.cost:'凡人 · 香火 '+a.incense+(a.incense>=godPrice?' · 可請神':'');
    if(bar.firstChild.textContent!==line) bar.firstChild.textContent=line;
  };
}
