import { BASE } from '../src/data.js';
import { dronePost, practicePost } from '../src/errand.js';
import { rect, line, textAt, glow } from './paint.js';
import { guideDrone } from './navigation.js';

// 氣泡與名稱使用世界座標，離開視野時只留小地圖指向，不改變碰撞。
export function paintErrand(c,q,cam,w,t) {
  const working=q.phase==='work',report=q.phase==='report'||q.phase==='finish';
  const color=report?'#80ffe2':'#ffda69';
  const plaque=(x,y,name)=>{
    rect(c,x-19,y-7,38,14,'#0a1728eb');
    textAt(c,name,x,y+1,10,'#fff0cc');
  };
  c.save();
  if(dronePost>=cam-16 && dronePost<=cam+w+16) {
    guideDrone(c,dronePost,dronePost,BASE-66,cam,w,t,false,null);
    plaque(dronePost,BASE-44,'小叮');
  }
  if(working) {
    const x=practicePost;
    rect(c,x-6,BASE-48,12,46,'#23394e');
    rect(c,x-17,BASE-5,34,5,'#102034');
    rect(c,x-19,BASE-69,38,28,'#0f1c33');
    rect(c,x-17,BASE-67,34,23,'#86efd9');
    rect(c,x-16,BASE-66,32,21,'#0c414e');
    line(c,x-7,BASE-56,x-3,BASE-52,'#afffe8',2);
    line(c,x-3,BASE-52,x+6,BASE-61,'#afffe8',2);
    plaque(x,BASE-33,'操作台');
  }
  const x=q.x,y=BASE-98+Math.round(Math.sin(3*t)*2);
  glow(c,x,y,22,color+'80');
  rect(c,x-9,y-11,18,22,'#122034');
  rect(c,x-11,y-9,22,18,'#122034');
  rect(c,x-8,y-10,16,20,color);
  rect(c,x-10,y-8,20,16,color);
  for(let i=0;i<5;i++) rect(c,x-4+i,y+10+i,9-i*2,1,color);
  textAt(c,report?'?':working?'↓':'!',x,y+1,17,'#102137');
  c.restore();
}
