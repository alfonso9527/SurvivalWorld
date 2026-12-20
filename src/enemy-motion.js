import { STEP } from './data.js';
import { area } from './regions.js';
import { beastKind } from './enemy-types.js';

// 一輪步伐所需的實際位移。振翅與步行分開計時，原地懸停仍會拍翅。
const strideLength={lynx:46,boar:39,toad:34,mantis:38,mole:29,ape:43,king:54};
export function makeEnemyMotion() {
  const tracks=new WeakMap();
  function track(m) {
    let a=tracks.get(m);
    if(!a) {
      a={x:m.x,phase:0,frame:-1};
      tracks.set(m,a);
    }
    return a;
  }
  function sync(s) {
    for(const m of area(s.floor).enemies) track(m).x=m.x;
  }
  function advance(s) {
    for(const m of area(s.floor).enemies) {
      const a=track(m),dx=(m.x-a.x)*m.dir;
      a.x=m.x;
      if(m.ice>0 || s.travel || s.dead) continue;
      const kind=beastKind(m);
      // 攻擊有自己的起手與命中幀。戰豬衝鋒期間加快步頻，撞擊才切回出招幀。
      const moving=dx>0 && dx<=8 && !m.hurt;
      if(m.wind || m.burst || (!moving && kind!=='bat')) {
        a.frame=-1;
        a.phase=0;
        continue;
      }
      const rate=kind==='bat'?STEP*(moving?3.8:2.7):Math.min(dx/strideLength[kind],STEP*4.5);
      a.phase=(a.phase+rate)%1;
      a.frame=Math.floor(a.phase*(m.undead?4:6));
    }
  }
  return {sync,advance,frame:m=>tracks.get(m)?.frame??-1};
}
