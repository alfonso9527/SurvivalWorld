import test from 'node:test';
import assert from 'node:assert/strict';
import { coopClock } from '../src/coop-clock.js';

function tabClock(t,hasWorker=true){
  const timers=new Set(),workers=new Set(),changes=[],steps=[];
  const doc=globalThis.document=new EventTarget(),win=globalThis.window=new EventTarget();
  const oldWorker=globalThis.Worker;
  globalThis.Worker=class {
    constructor(){if(!hasWorker)throw Error('此瀏覽器禁止背景工作');workers.add(this);}
    terminate(){workers.delete(this);}
  };
  t.after(()=>{
    delete globalThis.document;delete globalThis.window;
    if(oldWorker)globalThis.Worker=oldWorker;else delete globalThis.Worker;
  });
  let now=100;
  t.mock.method(performance,'now',()=>now);
  t.mock.method(globalThis,'setInterval',fn=>{timers.add(fn);return fn;});
  t.mock.method(globalThis,'clearInterval',fn=>timers.delete(fn));
  doc.hidden=false;
  return {changes,steps,timers,workers,win,
    start:(host=true)=>coopClock(host?dt=>steps.push(dt):null,h=>changes.push(h)),
    hide(value){doc.hidden=value;doc.dispatchEvent(new Event('visibilitychange'));},
    advance(dt){now+=dt;},
    fire(){for(const w of workers)w.onmessage();for(const fn of timers)fn();}
  };
}
test('主人切背景繼續推進，按鍵與計時器不重複計時，切回前景立即停用背景時鐘',t=>{
  const b=tabClock(t),c=b.start();
  assert.equal(b.workers.size,0);
  b.hide(true);b.hide(true);assert.equal(b.workers.size,1);
  const [worker]=b.workers;
  b.advance(110);c.pump();b.fire();b.advance(170);b.fire();
  assert.deepEqual(b.steps,[.11,.17]);
  b.hide(false);b.advance(300);worker.onmessage();c.pump();
  assert.equal(b.workers.size,0);assert.equal(b.steps.length,2);
  b.hide(true);c.close();b.hide(false);b.hide(true);
  assert.deepEqual(b.changes,[true,false,true]);assert.equal(b.workers.size,0);
});
test('背景 Worker 啟動失敗改用一般時鐘，分頁離開、休眠不追算整段時間',t=>{
  const b=tabClock(t,false);b.hide(true);b.start();
  assert.equal(b.timers.size,1);
  b.advance(62000);b.fire();assert.deepEqual(b.steps,[1]);
  b.win.dispatchEvent(new Event('pagehide'));assert.equal(b.timers.size,0);
  b.advance(5000);b.fire();assert.deepEqual(b.steps,[1]);
});
test('訪客切背景只釋放按鍵，切回要求最新畫面，不推進第二份世界',t=>{
  const b=tabClock(t);b.start(false);
  b.hide(true);b.advance(8000);b.fire();b.hide(false);
  assert.deepEqual(b.changes,[true,false]);assert.equal(b.workers.size+b.timers.size,0);
  assert.deepEqual(b.steps,[]);
});
