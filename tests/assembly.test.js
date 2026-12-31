import test from 'node:test';
import assert from 'node:assert/strict';
import { assemblyKeys, assemblyLayout, assemblyMatch, takeAssembly } from '../src/assembly.js';
import { assemblyStart, editAssembly, assemblyPanel } from '../src/assembly-ui.js';
import { cabinLinks } from '../src/cabin-ui.js';
import { assemblyTrial } from '../src/living-trial.js';
import { courseTrial } from '../src/course-trial.js';
import { trialStore } from '../src/contract-trial.js';
import { RECIPES, craft, quote } from '../src/workshop.js';
import { arrange } from '../src/building.js';
import { storage } from '../src/save.js';
import { questHas } from '../src/quest-record.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';

const accept=()=>true;
function withBench(){
  const s=assemblyTrial();
  assert.ok(takeAssembly(s,assemblyLayout('bench'),'bench',accept));
  assert.ok(arrange(s,'hand',0,80,0));
  return s;
}

test('工坊所有實物配方各有唯一排法，用量、裝備穿戴與成品均沿用工坊結算',()=>{
  const items=Object.keys(RECIPES).filter(k=>!['tier','store','armor'].includes(k));
  assert.deepEqual([...assemblyKeys].sort(),items.sort());
  for(const id of items){
    const grid=assemblyLayout(id);
    assert.equal(assemblyMatch(grid),id);
    const counts={};
    for(const part of grid)if(part)counts[part]=(counts[part]??0)+1;
    assert.deepEqual(counts,RECIPES[id][2],id);
    const actual=RECIPES[id][3]?withBench():assemblyTrial(),expected=structuredClone(actual);
    assert.ok(craft(expected,id),id);
    assert.ok(takeAssembly(actual,grid,id,accept),id);
    assert.deepEqual(actual,expected,id);
  }
});

test('已有工作台和發電機時優先預覽能做的物品，外出只可查閱',()=>{
  const s=withBench();
  s.elevator.items.push({type:'generator',id:'試演電機',x:160});
  const id=assemblyMatch(assemblyStart(s).grid);
  assert.ok(id);assert.equal(quote(s,id).reason,'');
  s.hero.x=600;
  const html=assemblyPanel(s);
  assert.match(html,/回電梯製作/);assert.doesNotMatch(html,/可製作|class="formula ready"/);
});

test('同料異形、平移、內部空格與無效輸入',()=>{
  const w='wood',g='gear';
  assert.equal(assemblyMatch(['','','','',w,w,'',g,g]),'bench');
  assert.equal(assemblyMatch([g,g,'',w,w,'','','','']),'stove');
  assert.equal(assemblyMatch([w,'',w,'',g,'','','','']),'');
  assert.equal(assemblyMatch([w,w,g,g,'','','','','']),'');
  for(const v of [null,{},Array(9),[],Array(9).fill('gold'),Array(10).fill(''),assemblyLayout('tier')])
    assert.equal(assemblyMatch(v),'');
});

test('配方簿、點選與拖曳共用九格，替換、交換、清空、預覽皆不扣料',()=>{
  const s=assemblyTrial(),before=structuredClone(s),m=assemblyStart(s);
  const edit=cmd=>assert.ok(editAssembly(m,cmd),cmd);
  for(const cmd of ['empty','part-wood','cell-3','drop-wood-4'])edit(cmd);
  assert.equal(assemblyMatch(m.grid),'box');
  edit('cell-4');assert.equal(assemblyMatch(m.grid),'');
  for(const cmd of ['drop-wood-4','part-gear','cell-6','cell-7'])edit(cmd);
  assert.equal(assemblyMatch(m.grid),'bench');
  edit('drop-3-6');assert.equal(assemblyMatch(m.grid),'');
  edit('drop-4-7');assert.equal(assemblyMatch(m.grid),'stove');
  for(const cmd of ['part-food','cell-9','drop-9-0','make-tier','group-未知'])assert.equal(editAssembly(m,cmd),false);
  edit('group-裝備');edit('make-blade');
  assert.match(assemblyPanel(s,m),/data-product="blade" disabled/);
  edit('empty');assert.equal(assemblyMatch(m.grid),'');
  assert.deepEqual(s,before);
});

test('確認時重新檢查成品、庫存、工作台、地點、搬運狀態及存檔，失敗時不扣料',()=>{
  for(const setup of [s=>{s.home.wood=1;},s=>{s.hero.x=600;},s=>{s.floor.room=0;},
    s=>{s.dead=true;},s=>{s.travel=true;},s=>{s.hero.carry={type:'box'};}]){
    const s=assemblyTrial();setup(s);
    const before=structuredClone(s);
    assert.equal(takeAssembly(s,assemblyLayout('bench'),'bench',assert.fail),false);
    assert.deepEqual(s,before);
  }
  const s=assemblyTrial(),before=structuredClone(s);
  assert.equal(takeAssembly(s,assemblyLayout('blade'),'blade',assert.fail),false);
  assert.equal(takeAssembly(s,assemblyLayout('bench'),'stove',assert.fail),false);
  assert.equal(takeAssembly(s,assemblyLayout('bench'),'bench',()=>false),false);
  assert.deepEqual(s,before);
  s.home.wood=0;
  const html=assemblyPanel(s);
  assert.match(html,/缺木材2/);assert.match(html,/缺料怎麼找/);
  assert.equal(html.match(/class="filled missing"/g).length,2);
});

test('電梯建設、日常、探索保留入口，第三、四、九層筆記連回合成操作',()=>{
  const s=assemblyTrial(),html=cabinLinks(s);
  assert.equal(html.match(/data-act="tab-/g).length,12);
  for(const label of ['建設','日常','探索','tab-craft','tab-inventory','tab-build'])assert.ok(html.includes(label));
  const steps=floorCourses.flatMap(c=>c.steps),find=id=>steps.find(t=>t.id===id);
  assert.match(find('pack').text,/製作/);assert.match(find('cabin').text,/建設/);
  assert.match(find('gear').text,/查看配方/);
  assert.match(find('bench').text,/3×3/);
  assert.equal(noteAction(s,find('bench')).target,'[data-act="make-bench"]');
  assert.equal(noteAction(withBench(),find('bench')).target,'[data-act="make-generator"]');
});

test('第 4、6 層任務包可預排，不提前標記，確認後跨存讀檔只供料一次',()=>{
  for(const n of [4,6]){
    const s=courseTrial(n),mem=trialStore(),save=storage(()=>mem,assert.fail);
    Object.assign(s.floor,{started:true,open:true,aperture:1});
    Object.assign(s.hero,{x:140,commission:n,quests:{[n]:{done:false,marks:[n===4?'parts':'crop']}}});
    s.home.wood=0;s.home.gear=0;
    assert.equal(quote(s,'bench').sponsor,'bench');
    const m=assemblyStart(s);
    assert.match(assemblyPanel(s,m),/委託供料/);
    assert.equal(takeAssembly(s,m.grid,'bench',()=>false),false);
    assert.equal(questHas(s.hero,'bench'),false);
    assert.ok(takeAssembly(s,m.grid,'bench',save.write));
    const loaded=save.read();
    assert.equal(loaded.hero.carry.type,'bench');
    assert.ok(questHas(loaded.hero,'bench'));
    assert.equal(loaded.home.wood+loaded.home.gear,0);
    assert.equal(quote(loaded,'bench').sponsor,null);
    assert.equal(takeAssembly(loaded,m.grid,'bench',assert.fail),false);
  }
});

test('已穿戴裝備不可重造，製作隨身藥包後可正常讀回且草稿不入檔',()=>{
  const s=withBench(),mem=trialStore(),save=storage(()=>mem,assert.fail);
  assert.ok(takeAssembly(s,assemblyLayout('blade'),'blade',save.write));
  assert.equal(takeAssembly(s,assemblyLayout('blade'),'blade',assert.fail),false);
  const kits=s.hero.kits;
  assert.ok(takeAssembly(s,assemblyLayout('kits'),'kits',save.write));
  const loaded=save.read();
  assert.equal(loaded.hero.kits,kits+1);
  assert.equal(loaded.home.herb,6);assert.equal(loaded.hero.owned.blade,true);
  assert.equal(loaded.assembly,undefined);
});
