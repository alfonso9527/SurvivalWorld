import { bladeMotion, readMotion, manaOnHit } from './sword-focus.js';
import { swordContact } from './sword-combat.js';
import { edges, inside, sealed, bound } from './physics.js';
import { area } from './regions.js';
import { GATE, BASE } from './data.js';
import { DECK, deckLeft, footDeck } from './building.js';

// 練習靶只存在隔離試演。存檔或一般樓層的怪物無法透過欄位變成練習靶。
const dojoTargets=new WeakSet();
export function dojoTarget(m) {
  dojoTargets.add(m);
  return m;
}
export const isDojoTarget=m=>dojoTargets.has(m);

// 出刀時只標記當下確實能命中的目標，後續每段沿用原暴擊與傷害倍率。
// 不複製擊殺、回血或劍心判定。試煉和副本各段仍經過自己的受擊規則。
export function stageBlade(a,spec,target,amount,critical,cast) {
  const m=bladeMotion(a);
  const add=(delay,damage,finish=false)=>m.cuts.push({target,delay,damage,critical,finish,cast});
  if(spec.finish) {
    add(.6,amount,true);
    return 0;
  }
  const count=spec.strikes||1;
  for(let i=1;i<count;i++) add(.055*i,amount/count);
  if(spec.afterimage || spec.echo) add(.18,amount*((spec.echo?.35:0)+(spec.afterimage?.25:0)));
  if(spec.doubleEdge) add(.29,amount*.5);
  return amount/count;
}
export function resolveBlades(s,dt,receive,impact,emit) {
  const p=s.hero,m=readMotion(p.swordplay);
  if(!m?.cuts.length) return;
  const f=area(s.floor);
  m.cuts=m.cuts.filter(cut=>{
    const {target,damage,critical,cast}=cut;
    if(cast.field!==f || target.hp<=0 || !f.enemies.includes(target)) return false;
    cut.delay-=dt;
    if(cut.delay>1e-9) return true;
    if(!s.duel && sealed(s) && inside(p)!==inside(target)) return false;
    const hp=target.hp;
    if(receive) receive(target,damage,null,'hero',critical,cast.book);
    else impact(target,damage,critical);
    // 一般地圖已實際扣血，練習靶被擊倒後可能立刻補滿。試煉與副本還須確認沒有免傷。
    if(receive && target.hp>=hp) return false;
    manaOnHit(p.swordplay);
    if(hp>target.hp && cut.finish && !cast.paid) {
      cast.paid=true;
      swordContact(p,cast.key);
      emit('note','寂滅 · 收刀');
    }
    return false;
  });
  if(!s.duel) f.enemies=f.enemies.filter(enemy=>enemy.hp>0);
}
// 使用出招前的實牆，包括這一擊剛拆掉的障礙。位移不越過門或上層艙壁。
export function bladeTravel(s,spec,walls,targets) {
  if(!spec.dash && !spec.echo && !spec.afterimage && !spec.strikes) return;
  const p=s.hero,m=bladeMotion(p.swordplay);
  const start=p.x,dir=p.dir;
  if(spec.dash && !p.ice && !s.duel?.room?.root) {
    const [lo,hi]=edges(s);
    let span=spec.dash;
    if(targets.length) span=Math.min(span,Math.max(...targets.map(x=>(x-start)*dir))+32);
    let end=bound(start+dir*Math.max(0,span),lo+22,hi-9);
    for(const w of walls) {
      if((w.x-start)*dir<=0) continue;
      const stop=w.x-dir*(w.w/2+9);
      end=dir>0?Math.min(stop,end):Math.max(stop,end);
    }
    if(!s.duel && s.floor.room<0 && inside(p) && p.y<=BASE-DECK)
      end=bound(end,deckLeft(s.elevator,Math.min(s.elevator.decks.length,footDeck(p)))+22,GATE-12);
    if((end-start)*dir>0) p.x=end;
    p.vx=0;
    if(targets.length && targets.every(x=>(p.x-x)*dir>0)) p.dir=-dir;
  }
  if(spec.finish) m.finale=.78;
  m.trace=spec.finish?.78:.36;
  m.from=start;m.to=p.x;m.dir=dir;m.y=p.y;m.tone=spec.color;
  m.marks=targets.slice(0,9);
}
