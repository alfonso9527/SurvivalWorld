import { BASE } from '../src/data.js';
import { errandStories, errandSites } from '../src/errand-data.js';
import { rect, line, textAt, glow } from './paint.js';
import { guideDrone } from './navigation.js';
import { townPerson } from './haven.js';

// 場景只繪製任務狀態，所有互動仍用角色的世界座標判定。
export function paintErrand(c,q,cam,w,t,s,host=null) {
  if(q.phase==='letter') return;
  const {floor:f,hero:p}=s,a=errandStories[q.n],r=p.quests?.[q.n];
  const plaque=(x,y,name,color='#fff0cc')=>{
    const width=14+name.length*10;
    rect(c,x-width/2,y-7,width,14,'#0a1728eb');
    textAt(c,name,x,y+1,10,color);
  };
  c.save();
  const person=(x,actor,walk=0)=>{
    rect(c,x-13,BASE-3,26,4,'#13233599');
    townPerson(c,x,BASE,t,actor,actor.look,0,p.x<x?-1:1,walk);
  };
  const chat=q.phase==='chat' || q.phase==='after';
  if(f.room===-1 && a.x>=cam-22 && a.x<cam+w+22) {
    if(q.n===1) guideDrone(c,a.x,a.x,BASE-66,cam,w,t,false,null);
    else person(a.x,a);
    const available=host?.n===q.n;
    plaque(a.x,BASE-(q.n===1?44:70),a.name+(available?' · 交談':''),a.color);
    if(available) {
      const y=BASE-99+Math.round(Math.sin(3*t)*2);
      glow(c,a.x,y,17,'#96f9ff55');
      rect(c,a.x-12,y-8,24,14,'#b9f7ed');rect(c,a.x-5,y+6,5,4,'#b9f7ed');
      for(const dx of [-6,0,6]) rect(c,a.x+dx-1,y-2,3,3,'#164356');
    }
  }
  if(chat) {c.restore();return;}
  if(q.n===10 && r?.escort!=null && f.room===-1) {
    person(r.escort,errandStories[2],Math.abs(p.x-r.escort)>39?Math.sin(t*10):0);
    plaque(r.escort,BASE-69,'搜救隊員');
  }
  if(q.n===8 && f.room===0 && !r?.marks.includes('photo')) {
    const x=f.rooms[0].center+errandSites.photo[0],y=BASE-23;
    glow(c,x,y,14+Math.sin(5*t)*4,'#fff3bba0');
    rect(c,x-6,y-1,12,2,'#fff3ad');rect(c,x-1,y-6,2,12,'#fff3ad');
  }
  const x=Math.round(q.x);
  if(q.phase==='take' && q.id==='found') person(x,errandStories[2]);
  else if(q.phase==='take' && q.id==='map') {
    rect(c,x-11,BASE-8,22,8,'#365168');rect(c,x-2,BASE-42,4,35,'#d4f6f4');
    for(let i=0;i<3;i++) rect(c,x-12+i*3,BASE-37+i*7,24-i*6,3,'#73e8f5');
    glow(c,x,BASE-44,16+Math.sin(t*7)*6,'#58f6ff99');rect(c,x-2,BASE-46,5,5,'#ecffff');
  } else if(q.phase==='take') {
    const color=({food:'#f09351',water:'#6fbfff',herbs:'#ff8084',violet:'#c491ff',amber:'#ffc76c',crop:'#9ded85'})[q.id]??'#ffdd8d';
    glow(c,x,BASE-18,32,color+'72');
    rect(c,x-15,BASE-24,30,24,'#122437');
    rect(c,x-13,BASE-22,26,18,'#68412b');
    rect(c,x-15,BASE-22,30,6,color);
    rect(c,x-3,BASE-17,6,8,color);
    line(c,x-11,BASE-7,x+11,BASE-7,'#ce9253',2);
  }
  if(q.control!=='pickup' && !['gate','work','skill','back','exit'].includes(q.phase)) {
    const hunt=q.phase==='hunt',finish=q.phase==='finish',offer=q.phase==='offer';
    const color=hunt?'#ff7f75':finish?'#80ffe2':'#ffda69';
    const y=BASE-99+Math.round(Math.sin(3*t)*3);
    if(!offer && !finish && q.phase!=='loot') plaque(x,y+26,q.destination,color);
    glow(c,x,y,23,color+'88');
    rect(c,x-9,y-11,18,22,'#122034');rect(c,x-11,y-9,22,18,'#122034');
    rect(c,x-8,y-10,16,20,color);rect(c,x-10,y-8,20,16,color);
    for(let i=0;i<5;i++) rect(c,x-4+i,y+10+i,9-i*2,1,color);
    textAt(c,finish?'?':offer?'!':hunt?'×':'↓',x,y+1,17,'#102137');
  }
  c.restore();
}
