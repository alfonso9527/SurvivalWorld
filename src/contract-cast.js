import { startPossession, balancePackLife } from './possession.js';
import { learned } from './contract-data.js';
import { activeUnits, maxMana, maxSpirit, deploy, entryCost, hasUnit, soulBurstStats, fallSpirits } from './contract.js';
export const selectionCasts=['imbue','awaken','nourish','avatar'];
export function contractHeal(p,target,amount) {
  if(target.hp>0) target.hp=Math.min(target===p?p.max:maxSpirit(p,target),
    target.hp+amount*(target.recoveryScale??1)*(1+.1*learned(p,'well')));
}
export function awakenTime(p) {return 8+2*learned(p,'lineage');}
export function castContract(p,key,spec,ctx={},targets=[]) {
  const a=p.pack,b=a.buff,list=activeUnits(p),lvl=learned(p,key),id=ctx.id,u=a.units[id];
  if(key==='possession') return startPossession(p);
  const burst=key==='soulBurst'?soulBurstStats(p):null;
  if(burst && !burst.members.length) return '請先召喚夥伴';
  const dead=a.units.filter(v=>!v.hp&&!v.egg&&!b['legacy'+v.id]);
  const mp=spec.kind==='開關'?0:spec.mp||0;
  if(spec.kind==='開關'&&!a[key]&&a.mp<spec.mp) return '魔力不足';
  const heal=(target,n)=>contractHeal(p,target,n);
  if(spec.kind==='開關' && a[key]) {a[key]=false;return '';}
  if(a.mp<mp) return '魔力不足';
  const freeCall=key==='rallyPack'&&learned(p,'liberate')&&a.units.some(v=>v.hp);
  if(!freeCall && ['focusPack','rallyPack','pullBack','rage','resonate','unite','balance'].includes(key)&&!list.length) return '請先召喚夥伴';
  if(['nourish','awaken','avatar'].includes(key) && (!u?.hp || key!=='avatar'&&!u.out)) return '請選取可用夥伴';
  if(['revive','remake'].includes(key)&&!dead.length) return '沒有待復甦成員';
  if(key==='mendPack' && !(learned(p,'renewPack')&&p.hp<p.max) && !list.some(v=>v.hp<maxSpirit(p,v))) return '無需治療';
  const soulCost={convert:10,nourish:10,remake:30}[key]||0;
  if(a.souls<soulCost || burst&&!burst.souls) return '靈魂不足';
  if(key==='convert'&&a.mp>=maxMana(p)) return '魔力已滿';
  if(key==='ride' && (p.carry || !hasUnit(p,a.saddle??4))) return '請先放下家具並召喚指定夥伴';
  if(key==='imbue' && (!Number.isInteger(id)||id<0||id>=7)) return '請指定元素';
  const foes=ctx.foes||[];
  // 範圍傷害可拆柱。共振必須有夥伴在範圍內，引爆必須有鄰近的怪物印記。
  const barriers=(ctx.barriers||[]).filter(target=>{
    if(key==='resonate') return list.some(v=>Math.abs(p.x+v.dx-target.x)<115);
    if(key==='explode') return foes.some(m=>m.seal && Math.abs(m.x-target.x)<92);
    return key==='unite'||key==='soulBurst';
  });
  const hasTarget=barriers.length || (burst?foes.some(m=>m.hp>0):foes.length);
  if(!hasTarget && ['bind','focusPack','soulBurst','unite','resonate'].includes(key)) return '附近沒有目標';
  if(key==='explode'&&!foes.some(m=>m.seal)) return '沒有靈魂印記';
  if(key==='blink'&&(!ctx.destination||Math.abs(ctx.destination-p.x)<5)) return '前方被阻擋';
  if(key==='sacrifice') {
    if(learned(p,'soulOffer')&&a.souls>=5) a.souls-=5;
    else if(p.hp<=Math.ceil(p.max*.2)) return '生命不足';
    else p.hp-=Math.ceil(p.max*.2);
    a.mp=Math.min(maxMana(p),a.mp+maxMana(p)*(.2+lvl*.05));
    b.sacrifice=6+lvl;
  }
  if(key==='revive') {
    let count=0;
    for(const v of dead) {
      const cost=Math.ceil(entryCost(p,v)*(.8-.1*lvl));
      if(a.mp>=cost) {a.mp-=cost;deploy(p,v);count++;}
    }
    if(!count) return '復甦魔力不足';
  }
  a.mp-=mp;a.souls-=soulCost;
  if(spec.kind==='開關') a[key]=true;
  if(key==='focusPack') {
    for(const m of foes) m.marked=false;
    const marked=foes.reduce((top,m)=>m.hp>top.hp?m:top);
    marked.marked=true;a.focus=5;targets.push({x:marked.x,y:marked.y-24});
  }
  if(key==='rallyPack') {
    a.rally=6;
    if(learned(p,'liberate')) {
      b.free=6;
      for(const v of a.units) if(v.hp && !v.out) deploy(p,v);
    }
    if(learned(p,'awakenAll')) for(const v of activeUnits(p)) v.awake=Math.max(v.awake,awakenTime(p));
  }
  if(key==='mendPack') {
    for(const v of list) heal(v,10);
    if(learned(p,'renewPack')) {heal(p,10);b.regen=6;}
  }
  if(key==='pullBack'||key==='blink') {
    if(key==='blink') p.x=ctx.destination;
    for(const v of list) {v.dx=v.aim=v.flash=0;if(key==='pullBack') {v.shield=10*lvl;v.guard=5;}}
  }
  if(key==='imbue') a.element=id;
  if(key==='ride'){a.riding=!a.riding;if(a.riding)a.units[a.saddle??4].dx=0;}
  if(key==='balance') {
    balancePackLife(p,list);
    a.shield=Math.max(a.shield,5*lvl);
  }
  if(key==='remake') for(const v of dead) deploy(p,v);
  if(key==='nourish') u.fed=8+lvl*2;
  if(key==='awaken') u.awake=awakenTime(p)+lvl;
  if(key==='avatar') {
    a.avatar={...u,out:true,hp:maxSpirit(p,u),dx:0,aim:0,flash:0};
    b.avatar=8+2*lvl;
  }
  if(key==='convert') a.mp=Math.min(maxMana(p),a.mp+maxMana(p)*(.2+lvl*.1));
  if(['rage','purify','overload','immortal','sanctum'].includes(key)) b[key]=(key==='immortal'?2:7)+lvl;
  if(['soulBurst','resonate','unite','explode','bind'].includes(key)) {
    // 先一次扣清，結算中取得的靈魂留給下次施放，所有目標共用同一份基礎傷害。
    if(burst) a.souls=0;
    for(const target of barriers) {
      targets.push({x:target.x,y:target.y});ctx.hitBarrier(target);
    }
    const marks=foes.filter(m=>m.seal).map(m=>({x:m.x,n:m.seal}));
    for(const m of foes) {
      if(key==='bind') {targets.push({x:m.x,y:m.y-24});m.ice=Math.max(m.ice||0,(1+lvl)*(.1*learned(p,'control')+1));continue;}
      let power=0;
      if(key==='explode') {
        power=marks.reduce((n,v)=>n+(Math.abs(v.x-m.x)<92?v.n:0),0)*lvl*2;m.seal=0;
      }
      if(burst) power=burst.power;
      if(key==='resonate') power=list.filter(v=>Math.abs(p.x+v.dx-m.x)<115).length*lvl*4;
      if(key==='unite') power=list.reduce((n,v)=>n+4+v.id,0)*(1+lvl);
      if(power && m.hp>0) {
        targets.push({x:m.x,y:m.y-24});
        ctx.hit(m,power*(1+.1*learned(p,'symbiosis')*Number(hasUnit(p,9))));
      }
    }
    // 所有命中完成才獻祭，避免後面的目標失去鳳凰等共生效果。不滅契約只抵擋受傷。
    if(burst) fallSpirits(p,burst.members);
  }
  return '';
}
