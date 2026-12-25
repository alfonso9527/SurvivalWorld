import test from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../src/game.js';
import { newArrival, prepareRecreation } from '../src/routes.js';
import { openingGuide } from '../src/guide.js';
import { currentStory, turnStory, validStory } from '../src/story.js';
import { storage } from '../src/save.js';
import { storyScenes } from '../src/story-data.js';

const rng=()=>.51;
const current=s=>currentStory(s,openingGuide(s));
function complete(s) {
  const id=current(s)?.id;
  while(current(s)?.id===id && id) assert.ok(turnStory(s.hero,current(s),1));
  return id;
}
test('角色劇情按當前狀態觸發，逐句確認且不更動玩法',()=>{
  const s=start(rng,true);
  const before=structuredClone(s);
  assert.equal(current(s).id,'wake');
  assert.equal(turnStory(s.hero,current(s),-1),false);
  assert.ok(turnStory(s.hero,current(s),1));
  assert.equal(current(s).index,1);
  assert.ok(turnStory(s.hero,current(s),-1));
  assert.equal(complete(s),'wake');
  assert.equal(current(s),null);
  const {story,...hero}=s.hero;
  assert.deepEqual({...s,hero},before);
  assert.ok(newArrival(s,'birth',rng));
  assert.equal(complete(s),'awakened');
  assert.ok(newArrival(s,'start'));
  assert.equal(complete(s),'gate');
  assert.equal(current(s),null);
  assert.equal(s.floor.started,false);
});
test('依前進、搬運、攻擊、關門與換樓的真實引導節點選取劇情',()=>{
  const s=start(rng);
  const select=step=>currentStory(s,{step})?.id;
  assert.equal(select(2),'search');assert.equal(select(3),'returnCargo');
  assert.equal(select(4),undefined);assert.equal(select(6),undefined);
  s.hero.career.stage='loaded';
  assert.equal(select(4),'combat');assert.equal(select(5),'seal');assert.equal(select(6),'depart');
  s.hero.career.stage='job';assert.equal(complete(s),'profession');
  assert.ok(newArrival(s,'job-6'));
  assert.equal(complete(s),'route');
  assert.ok(newArrival(s,'route-1'));assert.ok(newArrival(s,'start'));
  assert.equal(complete(s),'freedom');assert.equal(current(s),null);
  const next=prepareRecreation(s,rng);
  assert.equal(current(next).id,'wake');assert.equal(next.hero.story,undefined);
});
test('第 12 版舊檔與逐句存檔相容，讀檔不重播已讀內容',()=>{
  let raw=null;
  const db=()=>storage(()=>({getItem:()=>raw,setItem:(_,v)=>{raw=v;}}),assert.fail);
  let s=start(rng,true);
  assert.ok(db().write(s));s=db().read();
  assert.equal(s.hero.story,undefined);assert.equal(current(s).id,'wake');
  assert.ok(turnStory(s.hero,current(s),1));
  const store=db();store.read();assert.ok(store.write(s));
  s=db().read();assert.equal(current(s).index,1);
  complete(s);const store2=db();store2.read();assert.ok(store2.write(s));assert.equal(current(db().read()),null);
});
test('異常劇情資料不合法，舊已就職角色不被強制重跑，危險優先',()=>{
  const s=start(rng);
  assert.ok(validStory(s.hero));
  for(const story of [null,[],{unknown:1},{wake:-1},{wake:storyScenes.wake.lines.length+1},{wake:1.3}]) {
    s.hero.story=story;assert.equal(validStory(s.hero),false);
  }
  delete s.hero.story;
  assert.equal(currentStory(s,{step:0}),null);
  s.dead=true;assert.equal(current(s),null);s.dead=false;s.travel=1;assert.equal(current(s),null);s.travel=0;
  s.hero.career.stage='play';assert.equal(current(s),null);
});

test('對話介面先揭示全文、再逐句推進；空白鍵不傳至遊戲且限制長按',async()=>{
  const {setupStory}=await import('../src/story-ui.js');
  const priorDocument=globalThis.document,priorWindow=globalThis.window;
  const nodes=new Map();
  const node=id=>{
    if(!nodes.has(id)) nodes.set(id,{
      open:false,textContent:'',disabled:false,events:{},setAttribute(){},focus(){},
      addEventListener(key,fn){this.events[key]=fn;},
      showModal(){this.open=true;},close(){this.open=false;}
    });
    return nodes.get(id);
  };
  globalThis.document={getElementById:node};
  globalThis.window={matchMedia:()=>({matches:false})};
  try {
    const s=start(rng,true);
    let opened=0,closed=0;
    const ui=setupStory(s,()=>{const scene=current(s);scene?ui.show(scene):ui.close();},()=>opened++,()=>closed++);
    ui.show(current(s));
    assert.ok(ui.open);assert.equal(opened,1);assert.equal(node('storyCount').textContent,'1 / 2');
    node('storyNext').onclick();assert.equal(node('storyText').textContent,storyScenes.wake.lines[0]);
    assert.equal(current(s).index,0);
    let stopped=false,prevented=false;
    const event={code:'Space',target:node('storyNext'),repeat:true,stopPropagation(){stopped=true;},preventDefault(){prevented=true;}};
    node('storyDialog').events.keydown(event);
    assert.ok(stopped&&prevented);assert.equal(current(s).index,0);
    event.repeat=false;node('storyDialog').events.keydown(event);
    assert.equal(current(s).index,1);assert.equal(opened,1);
    node('storyBack').onclick();assert.equal(current(s).index,0);
    for(let i=0;i<4;i++) node('storyNext').onclick();
    assert.equal(current(s),null);assert.equal(ui.open,false);assert.equal(closed,1);
    assert.equal(s.floor.started,false);
  } finally {
    if(priorDocument===undefined) delete globalThis.document;else globalThis.document=priorDocument;
    if(priorWindow===undefined) delete globalThis.window;else globalThis.window=priorWindow;
  }
});
