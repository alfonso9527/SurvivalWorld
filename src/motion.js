import { atHaven } from './haven-data.js';
import { BASE, GATE, STEP } from './data.js';
import { area } from './regions.js';
import { edges, bound } from './physics.js';

// 鏡頭跟隨與角色位置共用固定步長。只保存繪製所需的前後兩個姿勢。
const cameraFollow=1-Math.exp(-11*STEP);
function motionPose(s,width,from) {
  const p=s.hero,[lo,hi]=edges(s);
  const margin=atHaven(s.floor)?Math.min(640,width*.46):0;
  const target=s.duel?(p.x+s.floor.enemies[0].x-width)/2:p.guild?p.x-width*.46:bound(p.x-width*.43,lo,Math.max(lo,hi-width+margin));
  const camera=from && (p.guild?.level!==4 || Math.abs(from.x-p.x)<500)?from.camera+(target-from.camera)*cameraFollow:target;
  const distance=from && p.grounded && from.grounded?Math.abs(p.x-from.x):0;
  // 依實際落地位移踏步，受牆阻擋時收腳。疾行時限制擺腿頻率。
  const phase=(from?.phase??0)+Math.min(distance*.093,STEP*21);
  const stride=Math.min(1,distance/(STEP*120));
  return {actor:p,scene:p.guild??area(s.floor),width,x:p.x,y:p.y,grounded:p.grounded,camera,phase,stride};
}
export function makeMotion() {
  let previous,current;
  function matches(s,width) {
    return current && current.actor===s.hero && current.scene===(s.hero.guild??area(s.floor)) && current.width===width;
  }
  function reset(s,width) {
    previous=current=motionPose(s,width,null);
  }
  // 信標回程與重排艙房可在兩個物理步驟之間改變位置。
  function sync(s,width) {
    if(!matches(s,width) || current.x!==s.hero.x || current.y!==s.hero.y) reset(s,width);
  }
  function advance(s,width) {
    if(!matches(s,width)) return reset(s,width);
    previous=current;
    current=motionPose(s,width,previous);
  }
  function sample(s,width,alpha,shake=0) {
    sync(s,width);
    const ratio=s.dead?1:bound(alpha,0,1);
    const mix=key=>previous[key]+(current[key]-previous[key])*ratio;
    const camera=mix('camera')+shake,cam=Math.round(camera);
    // 先求螢幕相對座標再取整，避免角色和鏡頭分別跨過半畫素時左右跳動。
    const x=cam+Math.round(mix('x')-camera),y=Math.round(mix('y'));
    const lift=x<GATE && s.elevator.decks.length?Math.max(0,BASE-y-40):0;
    const stride=mix('stride');
    return {cam,lift,x,y,stride,gait:mix('phase'),walk:Math.sin(mix('phase'))*stride};
  }
  return {advance,sync,sample};
}
