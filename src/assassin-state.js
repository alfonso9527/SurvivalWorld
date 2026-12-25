import { assassinArts, intentLimit } from './assassin-data.js';
import { martialMana, martialRegen } from './combat-attributes.js';

// 只有配點、殺意、魔力和既有技能計時器寫入存檔。目標參照、分身與待結算招式只屬於本場。
const shadowScenes=new WeakMap();
export const readShadows=a=>shadowScenes.get(a);
export function shadowScene(p,field) {
  let m=readShadows(p.assassin);
  if(!m || m.field!==field) {
    m={field,marks:new Map(),buff:{},trails:[],clock:0,shield:0,guards:0,team:0,reserve:0,extras:0,
      hosts:[],fusion:0,queue:[],streak:0};
    shadowScenes.set(p.assassin,m);
  }
  return m;
}
export function shadowMark(m,o) {
  if(!m.marks.has(o)) m.marks.set(o,{count:0,bleed:0,curse:0});
  return m.marks.get(o);
}
export const shadeCount=m=>m?m.team+m.extras+m.hosts.length:0;
export const shadePower=a=>a.sp.shadeMaster?1:a.sp.mirrorPower?.6:.3;
export const hiddenAssassin=p=>{
  const m=readShadows(p.assassin);
  return !!(m && (m.list || m.buff.veil || m.buff.unseen || m.buff.voidVeil));
};
export function shadowEvade(p,random=Math.random) {
  const m=readShadows(p.assassin);
  return !!(m && (hiddenAssassin(p) || m.buff.dodge || m.buff.killGuard || m.buff.nightFall && random()<.35));
}
export function shadowDefense(p,amount,emit) {
  const m=readShadows(p.assassin);
  if(!m || amount<=0) return amount;
  const block=Math.min(amount,m.shield);
  m.shield-=block;
  if(amount-block>=p.hp && shadeCount(m) && p.assassin.sp.substitute) {
    if(m.extras) m.extras--;
    else if(m.hosts.length) m.hosts.pop();
    else {m.team--;if(p.assassin.sp.reborn) m.buff.returning=3;}
    m.buff.dodge=1;emit('note','暗影替死');return 0;
  }
  return amount-block;
}
export function refillIntent(p,n) {
  p.assassin.intent=Math.min(intentLimit(p),p.assassin.intent+n);
}
export function shadowKill(p,emit) {
  const a=p.assassin,m=readShadows(a),sp=a.sp;
  refillIntent(p,sp.killCycle?60:10);
  if(sp.feastKill) p.hp=Math.min(p.max,p.hp+p.max*.06);
  a.mp=Math.min(martialMana(p),a.mp+(sp.killCycle?10:0));
  // 以技能代號刷新，換鍵也一樣。防禦、位移、增益、套裝和大絕不受影響。
  for(const k of Object.keys(p.career.timers)) if(assassinArts[k]?.attack) p.career.timers[k]=0;
  if(!m) return;
  if(sp.killGuard) m.buff.killGuard=1;
  if(!m.buff.chain) m.streak=0;
  m.streak++;m.buff.chain=2;
  emit('note',m.streak+' 連殺 · 攻擊技已刷新');
}
export function shadowCost(p,k) {
  const a=p.assassin,d=assassinArts[k],m=readShadows(a);
  if(!d) return '';
  if(m?.list) return '名單中';
  if(k==='deathList' && !a.intent) return '需殺意';
  if(d.intent>a.intent) return d.intent+'殺意';
  if(d.mp>a.mp) return d.mp+'MP';
  if(k==='bloodShade' && p.hp<=p.max*.1) return '生命不足';
  if(['switchShade','mergeShades','pincer','shadowSwarm'].includes(k) && !shadeCount(m)) return '需分身';
  if(k==='sixSides' && shadeCount(m)<6) return '需六影';
  return '';
}
export function shadowCue(p) {
  const m=readShadows(p.assassin);
  if(!m) return '';
  if(m.list) return '死亡名單';
  if(m.buff.mergeShades) return '合影 ×'+m.fusion;
  if(hiddenAssassin(p)) return '隱身';
  if(m.buff.chain) return m.streak+'連殺';
  if(m.shield) return '盾 '+Math.ceil(m.shield);
  return shadeCount(m)?shadeCount(m)+'影':'';
}
export function tickShadows(p,m,dt) {
  m.clock+=dt;
  const a=p.assassin,b=m.buff;
  for(const k of Object.keys(b)) if((b[k]-=dt)<=1e-9) {
    delete b[k];
    if(k==='encircle') delete m.focus;
    if(k==='team') {
      m.team=0;
      if(a.sp.reborn && m.reserve) b.returning=3;
    }
    if(k==='returning' && m.reserve) {
      m.team=m.reserve;
      if(!b.team) b.team=20;
    }
    if(k==='bloodShade') m.extras=0;
    if(k==='calamity') m.hosts=[];
    if(k==='mergeShades') m.fusion=0;
  }
  if(m.hosts.length) m.hosts=m.hosts.filter(o=>o.hp>0 && m.field.enemies.includes(o));
  m.trails=m.trails.filter(s=>(s.left-=dt)>0);
  const heal=hiddenAssassin(p) && a.sp.refugeNight;
  if(heal) p.hp=Math.min(p.max,p.hp+dt*p.max*.03*(p.recoveryScale??1));
  a.mp=Math.min(martialMana(p),a.mp+dt*(martialRegen(p)+(heal?6:0)));
}
