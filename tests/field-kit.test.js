import test from 'node:test';
import assert from 'node:assert/strict';
import { courseTrial } from '../src/course-trial.js';
import { fieldChange, kitPosition } from '../src/field-kit.js';
import { deviceProfile } from '../src/action-keys.js';
import { strikeLevel, handleKeys } from '../src/handling.js';
import { numberLayout } from '../assets/damage.js';
import { artGlyph } from '../assets/interface-icons.js';
import { floorCourses } from '../src/course-data.js';

const demo=()=>courseTrial(6,true);
test('背包及裝備套用成功保留正在運行的角色，失敗不得換裝、換招或取水',()=>{
  const s=demo(),p=s.hero,career=p.career;
  const wear={op:'wear',id:'hammer'},swap={op:'assign',id:'moonCut',slot:1},take={op:'transfer',id:'water',out:true,all:true};
  p.career.timers.moonCut=3;
  for(const cmd of [wear,swap,take]){
    const before=structuredClone(s);
    assert.equal(fieldChange(s,cmd,()=>false),'');
    assert.deepEqual(s,before);
  }
  assert.ok(fieldChange(s,wear,x=>x.hero.wear.hammer));
  assert.ok(!p.wear.blade && p.wear.hammer);
  assert.ok(fieldChange(s,swap,()=>true));
  assert.equal(s.hero,p);assert.equal(p.career,career);
  assert.deepEqual(career.slots.slice(0,2),['drawCut','moonCut']);
  assert.equal(career.timers.moonCut,3);
  assert.ok(fieldChange(s,{op:'clear',slot:1},()=>true));assert.equal(career.slots[1],null);
  assert.ok(fieldChange(s,take,()=>true));assert.equal(p.water,3);assert.equal(s.home.water,0);
  assert.ok(fieldChange(s,{op:'transfer',id:'water'},()=>true));assert.equal(p.water,2);
  p.needs.drink=50;
  assert.ok(fieldChange(s,{op:'meal',id:'water'},()=>true));assert.equal(s.hero.water,1);
});
test('切層、戰敗、過期格子、離艙及無權招式均不寫檔',()=>{
  const s=demo(),cmd={op:'transfer',out:true,id:'water'};
  const nope=()=>assert.fail('不該儲存');
  for(const diff of [{travel:1},{dead:true},{duel:{}}])assert.equal(fieldChange({...s,...diff},cmd,nope),'');
  for(const invalid of [{...cmd,index:3},{...cmd,index:-1},{op:'wear',id:'coat'},{op:'wear',id:'blade'},{op:'assign',id:'moonCut-fake',slot:0},{op:'assign',id:'deathList',slot:0}])
    assert.equal(fieldChange(s,invalid,nope),'');
  s.hero.x=900;
  assert.equal(fieldChange(s,cmd,nope),'');
});
test('小窗位置、特效偏好與舊配鍵可並存，異常資料回預設',()=>{
  const data=deviceProfile({pos:{fieldinventory:[-.5,3]},effects:{self:0,others:101,impact:false}});
  assert.deepEqual(data.effects,{self:0,others:70,impact:false});
  assert.deepEqual(data.pos.fieldinventory,[0,1]);
  assert.deepEqual(kitPosition(1366,768,320,420,data.pos.fieldinventory),[0,348]);
  assert.deepEqual(kitPosition(300,200,320,420,[1,1]),[0,0]);
  assert.deepEqual(deviceProfile().effects,{self:100,others:70,impact:true});
});
test('普攻收招前 180ms 只接一次，命中強弱僅供顯示與音效',()=>{
  const p=demo().hero,area={},press=(swing,attackStart=false)=>{
    p.swing=swing;return !!handleKeys(p,area,{attackStart},.016,true,true).i.attack;
  };
  press(.19,true);assert.ok(!press(0));
  press(.18,true);assert.ok(!press(.03));assert.ok(press(.01));assert.ok(!press(0));
  const hit={source:'hero',amount:5};
  assert.equal(strikeLevel('hit',hit),1);
  assert.equal(strikeLevel('hit',{...hit,big:true}),2);
  assert.equal(strikeLevel('critical',hit),3);
  assert.equal(strikeLevel('hit',{source:'spirit',amount:999}),0);
});
test('傷害避開 HUD；沒有可見空位時省略該筆，不動原始命中',()=>{
  const n={x:150,y:130,life:1,age:0,amount:34,count:1,source:'hero'};
  const place=(left,right)=>numberLayout([n],0,360,0,{heroX:-100,heroTop:0,avoid:[{left,right,top:0,bottom:200}]});
  const [box]=place(143,157);
  assert.ok(box.x-box.half>=157 || box.x+box.half<=143);
  assert.equal(place(0,360).length,0);assert.equal(n.x,150);
});
test('七職各有獨立招式圖案，二、三、九層能回顧新操作',()=>{
  const icons=['bladeEnd','sunShot','deathList','bnMoon','nrEnd','gdEnd','possession'].map(id=>artGlyph(id,'','#fff'));
  assert.equal(new Set(icons).size,7);
  const text=id=>floorCourses.flatMap(f=>f.steps).find(step=>step.id===id).text;
  assert.match(text('keys'),/命中頓感/);assert.match(text('pack'),/右鍵/);assert.match(text('gear'),/Esc/);
});
