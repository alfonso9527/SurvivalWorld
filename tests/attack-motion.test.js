import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { attackStance, swingProgress, edgeRibbon } from '../assets/attack-motion.js';
import { courtAtlas, garnetAtlas, seatSprite } from '../assets/court-sheet.js';
import { makeContact } from '../assets/contact.js';
import { shrinePose } from '../assets/divine-motion.js';
import { swordAngle } from '../assets/sword.js';

test('高攻速起手到收招，快慢兩擊各自校正，騎乘與搬運不移動軀幹',()=>{
  for(const job of ['swordplay','assassin','pack','bow','legion']){
    const p={[job]:{},swing:.34,combo:0},start=swingProgress(p);
    p.swing=.17;const mid=swingProgress(p);
    p.swing=.01;const end=swingProgress(p);
    assert.ok(start<.1 && mid>start && mid<end && end<=1);
    p.combo=1;p.swing=.04;assert.equal(swingProgress(p),start);
    p.swing=.02;assert.equal(swingProgress(p),mid);
    assert.ok(attackStance(p,mid));
    for(const state of ['carry','seated'])assert.equal(attackStance({...p,[state]:true},mid),null);
    p.swing=0;assert.equal(swingProgress(p),1);
  }
});
test('刀客三段刀尖收回腰側，五神回勢不改技能紀錄',()=>{
  for(const chain of [1,2,3]){
    const p={swordplay:{chain},career:{}};
    assert.ok(Math.abs(swordAngle(p,1)+.75)<1e-8);
    assert.notEqual(swordAngle(p,.08),swordAngle(p,.47));
  }
  for(const id of ['yang','wukong','guan','xing','nezha']){
    const m={actions:[{combo:0,at:0,basic:true,period:.28}]};
    for(const t of [0,.08,.14,.25,.28]){
      m.t=t;const before=structuredClone(m);
      const {pose}=shrinePose(m,id,t);
      assert.ok(pose.every(Number.isFinite));assert.deepEqual(m,before);
    }
  }
});
test('七職命中特效與刀尖軌跡有界，鏡射時畫筆收回',()=>{
  for(const job of ['swordplay','assassin','pack','bow','legion','blood','divine']){
    const p={[job]:{},dir:-1,x:80,y:240},fx=makeContact();
    let depth=0,marks=0;
    const c=new Proxy({save(){depth++;},restore(){depth--;},createRadialGradient(){return {addColorStop(){}};}},
      {get:(o,k)=>o[k]??((...a)=>{assert.ok(a.every(Number.isFinite),k);marks++;})});
    fx.add('critical',140,225);fx.draw(c,p,0,320,0,.04);
    assert.ok(marks>0);
    edgeRibbon(c,q=>[10*q,20*q,1,0],'#ffeedd',5);assert.equal(depth,0);
    fx.draw(c,p,0,320,0,.2);const done=marks;fx.draw(c,p,0,320,0,.04);assert.equal(marks,done);
  }
});
test('兩組王座圖集有透明通道，無瀏覽器圖片 API 時可用備援',()=>{
  for(const [url,w,h] of [[courtAtlas,960,960],[garnetAtlas,374,400]]){
    const data=readFileSync(url.split('?')[0]);
    assert.equal(data.toString('ascii',8,16),'WEBPVP8X');
    assert.ok(data[20]&16);
    assert.equal(data.readUIntLE(24,3)+1,w);assert.equal(data.readUIntLE(27,3)+1,h);
  }
  assert.equal(seatSprite({},0,0,0,80,100),false);
});
