import { soulSpec } from './soul-index.js';

// 施放時鎖定目標，延遲命中只追蹤原場景仍存活的個體，避免換房重複結算。
export function invokeMove(ctx,k) {
  const {p,a,m,b,form,first,targets,mark,strike,moveTo,pull,trace,smash,wave}=ctx;
  const all=targets(),near=targets(200),start=p.x;
  const each=(list,scale)=>list.forEach(o=>strike(o,scale));
  const still=(list,t)=>list.forEach(o=>{o.ice=Math.max(o.ice||0,t);});
  const dash=(distance,ram=false)=>{
    const goal=first && Math.abs(first.x-p.x)<distance?first.x+p.dir*36:p.x+p.dir*distance;
    moveTo(goal,ram);
    return all.filter(o=>o.x>=Math.min(start,p.x)-22 && o.x<=Math.max(start,p.x)+22);
  };
  if(!first && ['gdChange','gdHound','gdFlash','gdDuel'].includes(k)) return '附近沒有目標';
  const ultimate=['gdLotus','gdDuel','gdGiant','gdEnd','gdRay'].includes(k);
  const action=trace(k,first,ultimate?1.18:k==='gdSpin'?1.7:.72,start,{ultimate});
  switch(k) {
    case 'gdCloud': each(dash(220),3.5);p.vy=-120;p.grounded=false;break;
    case 'gdArmy':
      for(let i=0;i<3 && m.copies.length<8;i++) m.copies.push(m.t+8);
      each(near,2);break;
    case 'gdStop': still(all,3);break;
    case 'gdChange': {
      const d=ctx.s.duel,spec=soulSpec(first,d?.tier??0,!!d?.raid);
      b.copy=7;m.copy={...first};m.borrow=spec;m.borrowIndex=0;
      ctx.emit('note','七十二變 · '+spec.name+' · '+spec.moves[0].name);
      each(near,4);break;
    }
    case 'gdGiant':
      b.giant=8;wave(3,.22,i=>{each(all,(i===2?12:4)*(1+(form===3?m.copies.length*.35:0)));smash(Infinity);});break;
    case 'gdEye': for(const o of all) mark(o).eye=m.t+8;each(all,1.5);break;
    case 'gdFlash':
      moveTo(first.x+Math.sign(first.x-p.x||p.dir)*30);p.dir=Math.sign(first.x-p.x)||-p.dir;
      wave(4,.065,()=>strike(first,1.4));break;
    case 'gdHound': still([first],2);b.hound=2;wave(3,.17,()=>strike(first,2.4,'spirit'));break;
    case 'gdBody': b.body=7;each(near,2);break;
    case 'gdRay':
      for(const o of all) {
        const locked=mark(o).eye>m.t || form===3;
        if(o!==first) trace('gdRay',o,.87);
        wave(locked?5:2,.105,()=>strike(o,5.5),.25);
      }
      break;
    case 'gdRing': if(first) wave(6,.09,i=>{
      const o=all[i%all.length];strike(o,1.15);trace('gdRing',o,.21);
    });break;
    case 'gdSilk': pull(all);still(all,1.7);each(all,2.5);break;
    case 'gdWheel': {
      const path=dash(250);wave(4,.09,()=>each(path,1.7));break;
    }
    case 'gdArms': b.arms=6;wave(6,.075,()=>each(near,.7));break;
    case 'gdLotus': wave(10,.09,i=>each(all,i===9?16:1.7));break;
    case 'gdHorse': a.force=Math.min(100,a.force+45);b.horse=2;each(dash(260),4);break;
    case 'gdReturn': a.force=Math.min(100,a.force+30);wave(1,0,()=>each(near,9),.42);break;
    case 'gdFear': still(all,2.4);for(const o of all) mark(o).weak=m.t+7;break;
    case 'gdDragon': b.dragon=7;each(near,3);break;
    case 'gdDuel': {
      const force=a.force;
      moveTo(first.x+p.dir*60);
      wave(1,0,()=>{
        strike(first,10+force*.34);
        if(a.form!==3) a.force=Math.max(0,a.force-force);
      },.62);break;
    }
    case 'gdRift': wave(4,.09,()=>each(all.filter(o=>Math.abs(o.x-start)<390),1.5));smash(390);break;
    case 'gdRam': {const path=dash(200,true);pull(path);each(path,4);break;}
    case 'gdCry': pull(all);a.will+=all.length*6;each(all,1);break;
    case 'gdSpin': wave(12,.14,()=>{pull(near);each(near,1.2);smash(160);});break;
    case 'gdEnd': {
      const range=245+a.will*6;
      wave(1,0,()=>{each(targets(range),18+a.will*.24);smash(range);},.5);break;
    }
  }
  action.end=p.x;
}
