import { scarBoost } from './blade-dimension.js';
import { echoContact } from './blade-echo.js';
import { bladeMotion, readMotion, manaOnHit, gainFocus } from './sword-focus.js';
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
// 同一刀的多個目標共用段落。試煉和副本各段仍經過自己的受擊規則。
export function stageBlade(a,spec,target,amount,critical,cast) {
  const m=bladeMotion(a);
  const add=(delay,damage,finish=false)=>{
    let cut=m.cuts.find(c=>c.cast===cast && c.delay===delay);
    if(!cut) {
      cut={cast,delay,finish,targets:[]};
      m.cuts.push(cut);
    }
    cut.targets.push({target,damage,critical});
  };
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
export function resolveBlades(s,dt,receive,impact,emit,dimension) {
  const p=s.hero,m=readMotion(p.swordplay);
  if(!m?.cuts.length) return;
  const f=area(s.floor);
  m.cuts=m.cuts.filter(cut=>{
    const {cast,finish,targets}=cut;
    if(cast.field!==f) return false;
    cut.delay-=dt;
    if(cut.delay>1e-9) return true;
    let landed=false;
    for(const {target,damage,critical} of targets) {
      if(target.hp<=0 || !f.enemies.includes(target)) continue;
      if(!s.duel && sealed(s) && inside(p)!==inside(target)) continue;
      const powered=damage*scarBoost(dimension?.d,target);
      if(receive) {
        const hp=target.hp;
        receive(target,powered,null,'hero',critical);
        if(target.hp>=hp) continue;
      } else impact(target,powered,critical);
      echoContact(dimension,cut,target,damage,critical,cast.book);
      manaOnHit(p);
      landed=true;
    }
    // 同一段命中多敵只蓄一次劍心，滿心的 MP 獎勵仍逐敵計算。
    if(landed && finish) {
      swordContact(p,cast.key,cast.gain);
      emit('note','寂滅 · 收刀');
    } else if(landed) gainFocus(p.swordplay,cast.gain);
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
