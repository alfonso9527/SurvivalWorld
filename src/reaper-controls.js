import { gameKey } from './action-keys.js';
import { courtOrder, courtStats } from './sovereign.js';
import { summonAction } from './contract.js';
import { spiritList } from './contract-data.js';
import { adamSessions, metroZone, metroNews } from './metro.js';
import { metroVow } from '../assets/metro.js';
import { adamId } from './adam-data.js';
import { soulLoad, graveEligible, becomeReaper, localSouls, commandSouls, legionOrder } from './legion.js';
import { graveHall } from './reaper-ui.js';
import { reaperTier, reaperWeapons } from './reaper-data.js';
import { readReaper } from './legion-battle.js';

export function setupLegion({activeState,menu,display,refresh,write,blocked,note}) {
  const bar=document.getElementById('necroBar'),box=document.getElementById('content');
  let tab='call',offset=0;
  const hot={KeyH:'hall',Digit1:'nearest',Digit2:'send',Digit3:'back',Digit4:'switch',Digit5:'royal',Numpad5:'royal'};
  const available=()=>!blocked() && !activeState().hero.mirror && !activeState().duel?.result;
  function order(str,button) {
    const s=activeState(),original=s.hero,page=menu(),scene=readReaper(original);
    if(s.travel || s.dead || s.duel?.result || scene?.end || !page && !available()) return;
    const [cmd,arg]=str.split(':'),id=Number(arg||0);
    if(cmd==='accept') {
      if(page!=='arts' || original.career.stage!=='play' || !graveEligible(original) || s.duel) return;
      const p=structuredClone(original);
      if(!becomeReaper(p)) {refresh('先放下家具並完成副本結算。');return;}
      if(!window.confirm('確定轉為死靈君王？原職技能與召喚物將永久失去，無法復原。')) return;
      if(!write({...s,hero:p})) {refresh('儲存失敗，保留原職業。');return;}
      s.hero=p;display(page,'死靈君王已覺醒');return;
    }
    if(cmd==='royal' && original.pack && !page){
      const p={...original,pack:structuredClone(original.pack)},a=p.pack;
      const target=a.saddle??(a.units[4]?.out?4:a.units.find(u=>u.out)?.id);
      if(!a.units[target]?.out)return display('contract');
      const message=summonAction(p,'saddle',target);
      if(!s.duel && !write({...s,hero:p}))return note('存檔失敗，未變更騎乘');
      Object.assign(original.pack,a);note(message);return;
    }
    if(!original.legion) return;
    if(cmd==='hall') {
      if(page==='legion') return display('');
      tab=localSouls(s).length && !s.duel?'call':'army';offset=0;display('legion');return;
    }
    if(page && page!=='legion') return;
    if(cmd==='tab' || cmd==='page') {
      if(cmd==='tab') tab=arg;
      offset=cmd==='page'?id:0;refresh('');box.scrollTop=0;return;
    }
    const shared=adamSessions.get(s),core=metroZone(s.floor);
    if(shared && core?.sector===10 && ['nearest','call','boost'].includes(cmd) && !shared.ready(core)){
      note('同步全服戰況後才能呼喊');return;
    }
    if(s.duel && ['nearest','call','boost','free'].includes(cmd)) return note('返回公會後再處理契約');
    const row=button?.closest('.graveRow'),team=row?.querySelector('select')??document.getElementById('graveTeam');
    const qty=row?.querySelector('input')?.valueAsNumber??Infinity;
    const p={...original,legion:structuredClone(original.legion)},a=p.legion;
    let message='',castStart=0;
    if(['seat','royal','merge','restore','reforge','record','repeat','best'].includes(cmd)){
      if(cmd!=='seat' && cmd!=='royal' && (s.duel || page!=='legion'))return;
      const before=a.court?.formed;
      message=courtOrder(p,cmd,id,qty);
      if(!message){
        const why='請確認階級、數量、鎖定、MP 與融合素材，騎乘前請先放下家具。';
        return page?refresh(why):note(why);
      }
      if(['merge','repeat','best'].includes(cmd)){
        const v=courtStats(a);
        const preview='融合後 HP '+Math.ceil(v.hp)+' / '+v.max+'，攻擊 '+v.atk.toFixed(2)+'，防禦 '+v.guard.toFixed(2)+'，速度 '+v.speed.toFixed(2);
        if(!window.confirm(message+'。\n'+preview+'。\n移入後不能取回。真身崩解時，投入的普通與精英永久消失，首領須復活再融合。確定移入？'))return;
      }
      if(a.court.seat===4 && original.legion.court?.seat!==4 && scene)castStart=before?.38:2.3;
    } else if(cmd==='nearest' || cmd==='call' || cmd==='boost') {
      const nearest=cmd==='nearest'?localSouls({...s,hero:p}).sort((u,v)=>Math.abs(u.x-p.x)-Math.abs(v.x-p.x))[0]?.id:id;
      message=nearest===undefined?'此處沒有殘魂':commandSouls({...s,hero:p},nearest,cmd==='boost');
    } else if(cmd==='equip'||cmd==='switch') {
      const cap=Math.min(6,reaperTier(p));
      const next=cmd==='switch'?(a.weapon+1)%(cap+1):id;
      if(next<0 || next>cap || !Number.isInteger(next)) return;
      a.weapon=next;message=(a.court?.seat?'御座武裝 · ':'武裝 · ')+reaperWeapons[next][0];
    } else {
      if(cmd==='free' && !window.confirm('永久解除'+(id?'所選數量的契約':Number(team?.value)?'這隊所有未鎖定的契約':'全部未鎖定的契約')+'？此操作無法復原。')) return;
      message=legionOrder(p,cmd,id,qty,Number(team?.value||0));
    }
    if(!message) return;
    if(cmd==='nearest' && soulLoad(a)>soulLoad(original.legion))
      message+=' · 按 2 或進亡靈殿出征';

    const boundAdam=a.rows.some(r=>!r.bound && r.d.id===adamId) && !original.legion.rows.some(r=>!r.bound && r.d.id===adamId);
    if(boundAdam) message='臣服吧，亡靈！亞當已締約 · 按 2 出征';
    const record=boundAdam && s.elevator.metropolis?structuredClone(s.elevator.metropolis):null;
    if(record) metroNews(record,'倖存者 '+p.id+' 已收服世界級亡靈 · 原初感染者亞當');
    const elevator=record?{...s.elevator,metropolis:record}:s.elevator;
    if(!s.duel && !write({...s,hero:p,elevator})) message='儲存失敗，指令未生效。';
    else {
      if(scene && a.weapon!==original.legion.weapon && a.sp.nrLink) scene.b.link=8;
      Object.assign(original.legion,a);
      if(castStart){scene.raised=scene.t;scene.riseTime=castStart;delete scene.shattered;}
      if(cmd==='merge' && tab!=='court'){tab='court';offset=0;}
      if(boundAdam) {
        if(record) s.elevator.metropolis=record;
        metroVow.set(original.legion,performance.now());
        if(page==='legion') {tab='army';offset=0;}
      }
    }
    if(page) {
      const scroll=box.scrollTop;
      refresh(message);box.scrollTop=scroll;
    } else note(message);
  }
  window.addEventListener('keydown',e=>{
    if(!hot[gameKey(e)] || e.ctrlKey || e.altKey || e.metaKey || e.isComposing || e.target?.closest?.('input,textarea,select') ||
      !(activeState().hero.legion || activeState().hero.pack && hot[gameKey(e)]==='royal') ||
      (menu()?menu()!=='legion'||gameKey(e)!=='KeyH':!available())) return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat) order(hot[gameKey(e)]);
  },true);
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-necro]');
    if(b && !b.disabled && (e.detail<=1 || b.id==='metroCall' && b.dataset.necro.startsWith('send:'))) order(b.dataset.necro,b);
  });
  return {
    render:()=>graveHall(activeState(),tab,offset),
    sync:()=>{
      const p=activeState().hero;
      const pact=document.getElementById('pactRideBar');
      if(pact){
        pact.hidden=!p.pack || !!menu() || !available();
        if(!pact.hidden){
          const id=p.pack.saddle??(p.pack.units[4]?.out?4:p.pack.units.find(u=>u.out)?.id);
          const label=p.pack.riding?'下騎':p.pack.units[id]?.out?'騎 '+spiritList[id].name:'選擇坐騎';
          if(pact.lastElementChild.textContent!==label)pact.lastElementChild.textContent=label;
        }
      }
      const hidden=!p.legion || !!menu() || !available() || !!readReaper(p)?.end;
      if(bar.hidden!==hidden) bar.hidden=hidden;
      if(hidden) return;
      const royal=bar.querySelector('[data-necro="royal"]');
      if(royal){
        royal.hidden=reaperTier(p)<7;
        const label=p.legion.court?.seat?'下座':'御座';
        if(royal.textContent!==label)royal.textContent=label;
      }
      const b=bar.children[1],count=localSouls(activeState()).length;
      const text=count?'呼喊 '+count:'呼喊';
      if(b.textContent!==text) b.textContent=text;
      const disabled=!count || !!activeState().duel;
      if(b.disabled!==disabled) b.disabled=disabled;
    }
  };
}
