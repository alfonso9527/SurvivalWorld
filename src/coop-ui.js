import { coopRights } from './coop-world.js';
import { raidRooms } from './raid-rooms.js';

export function coopPanel(s,command,clear){
  const el=document.createElement('aside');
  el.id='coopPanel';el.hidden=true;el.setAttribute('aria-label','好友共闖');
  el.innerHTML='<div class="teamLine"><button data-co="panel">共闖</button><button data-co="search">搜索</button><button data-co="rescue">救援</button></div><div class="teamAlert" role="status"></div><div class="teamList"></div><section hidden><div class="teamLine"><strong>電梯同行</strong><button data-co="panel">收合 ×</button></div><div class="teamOps"></div></section>';
  document.getElementById('game').append(el);
  const q=k=>el.querySelector(k),panel=q('section'),ops=q('.teamOps');
  let detail=0,last='',rows='',status='',seen=false,lastVote=false;
  function toggle(force){
    panel.hidden=force===undefined?!panel.hidden:!force;
    last='';clear();
  }
  function btn(id,title,active=false){
    const b=document.createElement('button');b.dataset.co=id;b.textContent=title;
    if(active)b.classList.add('teamOn');
    ops.append(b);
  }
  function line(text){const p=document.createElement('p');p.textContent=text;ops.append(p);}
  function sync(meta,w,me,message){
    el.hidden=false;
    const list=meta?.roster??[],vote=meta?.vote,isHost=!!w;
    if(!seen){seen=true;document.getElementById('game').classList.add('inCoop');}
    const boss=(w?.raid?.scene??meta?.scene)?.duel?.raid;
    const parent=document.getElementById(boss?'game':'radar');
    if(el.parentElement!==parent){
      if(boss)parent.append(el);
      else parent.querySelector('nav').after(el);
    }
    const danger=list.find(a=>a.down);
    const text=message || (danger?danger.label+' · '+Math.max(0,Math.ceil((danger.down-Date.now())/1000))+' 秒內救援':vote?'等待確認 '+vote.yes.length+' / '+list.length:!meta?'正在連線…':'');
    if(text!==status){q('.teamAlert').textContent=status=text;}
    const tags=list.map(a=>a.label+'　'+(a.down?'倒地':a.where)+'　'+a.hp+'/'+a.max);
    const next=tags.join('|');
    if(next!==rows){
      rows=next;q('.teamList').replaceChildren();
      tags.forEach((t,i)=>{
        const row=document.createElement('div');row.textContent=(i?'':'♛ ')+t;
        row.style.setProperty('--hp',(list[i].down?0:Math.min(100,100*list[i].hp/list[i].max))+'%');
        q('.teamList').append(row);
      });
      q('[data-co=panel]').textContent='共闖 '+list.length+'/4';
      q('[data-co=rescue]').hidden=!danger;
      q('[data-co=search]').hidden=!!boss;
    }
    if(!!vote!==lastVote){lastVote=!!vote;toggle(!!vote);}
    if(w?.select){w.select=false;toggle(true);}
    if(panel.hidden)return;
    const sig=JSON.stringify([meta?.options,meta?.raid,meta?.drive,vote,detail,boss,list.map(a=>a.id),s.coopRights]);
    if(last===sig)return;
    last=sig;ops.replaceChildren();
    if(vote){
      line(vote.tier+' 階 · '+raidRooms[vote.tier].name);
      if(!vote.yes.includes(me))btn('join','確認參戰',true);
      else line('已準備');
      btn('cancel','取消出戰');return;
    }
    if(isHost){
      btn('return','呼叫全員返回');
      for(const a of list.slice(1)){
        btn('rights:'+a.id,'⚙ '+a.label,detail===a.id);
        if(detail===a.id){
          const actor=w.team.find(b=>b.id===a.id);
          if(actor)for(const [k,title] of Object.entries(coopRights)){
            const enabled=actor.rights[k];
            btn('allow:'+a.id+':'+k,(enabled?'✓ ':'○ ')+title,enabled);
          }
          btn('kick:'+a.id,'送回自己的電梯');
        }
      }
      if(list.length===1)line('已開放共闖，請好友在好友欄點「一起闖關」。');
    }
    if(meta?.raid && !boss){
      line('全員站到公會三樓中央星門。');
      if(isHost)for(const [i,o] of raidRooms.entries())btn('raid:'+i,i+'階 '+o.name);
    }
    if(meta?.drive && !boss)btn('next','全員換樓');
    if(meta?.options?.length){
      line('電梯操作');
      for(const [key,label] of meta.options)btn(key,label);
    }
    if(!boss)line('B 背包 · C 角色 · V 技能 · Esc 多人選單');
    line('E 開門／救援 · F 搬運 · X 互動');
    line('倒地 30 秒內救回 30% 生命。全隊倒地立即死亡，主人死亡會結束共闖。');
    btn('exit',isHost?'結束共闖':'回自己電梯');
  }
  el.onclick=e=>{
    const k=e.target.closest('[data-co]')?.dataset.co;if(!k)return;
    if(k==='panel')return toggle();
    if(k.startsWith('rights:')){const id=Number(k.slice(7));detail=detail===id?0:id;return;}
    command(k);
  };
  function hide(){
    el.hidden=true;panel.hidden=true;seen=false;detail=0;lastVote=false;rows=last=status='';
    q('.teamList').replaceChildren();q('.teamAlert').textContent='';
    document.getElementById('game').classList.remove('inCoop');
  }
  return {sync,toggle,hide,get open(){return !panel.hidden;}};
}
