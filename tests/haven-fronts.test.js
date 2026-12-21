import test from 'node:test';
import assert from 'node:assert/strict';
import { havenShops } from '../src/haven-data.js';
import { havenFront, havenCar } from '../assets/haven-fronts.js';

// 檢查實體建築輪廓，略過可跨越店界的光暈。
function facadeTrace() {
  const points=[],labels=[];
  const mark=(x,y)=>points.push([x,y]);
  return {
    points,labels,beginPath(){},closePath(){},fill(){},save(){},restore(){},translate(){},scale(){},
    lineTo:mark,
    fillRect(x,y,w,h) {
      if(this.fillStyle.radial) return;
      mark(x,y);mark(x+w,y+h);
    },
    fillText(name){labels.push(name);},
    createLinearGradient(){return {addColorStop(){}};},
    createRadialGradient(){return {radial:true,addColorStop(){}};}
  };
}
test('六處招牌沿用服務名稱，建築互不重疊且電梯公會塔最高',()=>{
  const tops={};
  let right=0;
  for(const [i,s] of havenShops.entries()) {
    const c=facadeTrace();
    havenFront(c,s,i);
    assert.ok(c.labels.includes(s.name));
    const x=c.points.map(([x])=>x+s.x);
    assert.ok(Math.min(...x)>=right);
    right=Math.max(...x);
    tops[s.id]=Math.min(...c.points.map(([,y])=>y));
    assert.ok(tops[s.id]>=0);
  }
  const {guild,...rest}=tops;
  assert.ok(guild<Math.min(...Object.values(rest)));
});
test('塔樓升降動畫往返且不會蓋住底部招牌',()=>{
  const position=t=>{
    const c=facadeTrace();
    havenCar(c,t);
    const ys=c.points.map(([,y])=>y);
    assert.ok(Math.min(...ys)>0 && Math.max(...ys)<119);
    return Math.min(...ys);
  };
  const ys=Array.from({length:81},(_,i)=>position(i/10));
  assert.ok(Math.min(...ys)<ys[0] && ys.at(-1)>Math.min(...ys));
});
