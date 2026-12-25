import test from 'node:test';
import assert from 'node:assert/strict';
import { storage } from '../src/save.js';
import { start } from '../src/game.js';
import { employed } from './role-fixture.js';

const key='survivalworld:prototype:v1';
const backup=v=>key+':backup-v'+v;
const rng=()=>.44;
function fixture() {
  const data=new Map(),messages=[];
  const store={
    getItem:k=>data.get(k)??null,
    setItem:(k,v)=>data.set(k,v),
    removeItem:k=>data.delete(k),
  };
  const db=()=>storage(()=>store,m=>messages.push(m));
  const s=employed(start(rng));
  s.home.wood=7;
  s.home.wardrobe.tickets=1;
  assert.ok(db().write(s));
  for(let i=1;i<=24;i++) data.set(backup(i),'舊進度'+i);
  const active=db();
  assert.deepEqual(active.read(),s);
  return {data,db,active,store,s,messages};
}

test('清除主存檔與第 1～24 版備份，保留同來源其他資料與相似鍵',()=>{
  const {active,data,s}=fixture();
  const unrelated=new Map([['other-game','不動'],[key+':notes','不動'],[backup('1-extra'),'不動'],[backup(25),'未使用的鍵']]);
  for(const [k,v] of unrelated) data.set(k,v);
  assert.equal(active.clearAccount().ok,true);
  assert.deepEqual(data,unrelated);
  assert.ok(active.retired);
  assert.equal(active.read(),null);
  assert.equal(active.write(s),false);
  assert.equal(active.clearAccount().ok,false);
  assert.deepEqual(data,unrelated);
});

test('清除後重新開局不繼承倉庫、職業或衣櫃進度，舊分頁不能寫回或刪掉新帳號',()=>{
  const {active,db}=fixture();
  const other=db(),old=other.read();
  assert.ok(active.clearAccount().ok);
  const fresh=db();
  assert.equal(fresh.read(),null);
  const next=start(rng,true);
  assert.ok(fresh.write(next));
  assert.equal(other.write(old),false);
  assert.equal(other.clearAccount().ok,false);
  const saved=db().read();
  assert.deepEqual(saved,next);
  assert.equal(saved.hero.career.stage,'talent');
  assert.equal(saved.hero.id,1);
  assert.equal(saved.floor.n,1);
  assert.equal(saved.home.wood,0);
  assert.equal(saved.hero.career.job,null);
  assert.notEqual(saved.home.wardrobe.tickets,1);
});

test('其他分頁在確認前更新主檔，拒絕刪除任何存檔及備份',()=>{
  const {active,data,db}=fixture();
  const other=db(),current=other.read();
  current.home.wood++;
  assert.ok(other.write(current));
  const before=new Map(data);
  const result=active.clearAccount();
  assert.ok(!result.ok && result.message.includes('分頁'));
  assert.deepEqual(data,before);
  assert.equal(active.retired,false);
});

test('收到同來源主檔移除事件才停止舊分頁，備份、更新與其他儲存區不影響遊戲',()=>{
  const {active,store,s}=fixture();
  const event={key,storageArea:store,newValue:null};
  for(const change of [{key:backup(1)},{key:'其他遊戲'},{newValue:'更新'},{storageArea:{}}]) {
    assert.equal(active.removedElsewhere({...event,...change}),false);
    assert.equal(active.retired,false);
  }
  store.removeItem(key);
  assert.equal(active.removedElsewhere(event),true);
  assert.equal(active.removedElsewhere(event),false);
  assert.equal(active.write(s),false);
  assert.equal(store.getItem(key),null);
});

test('儲存區拒絕讀取、移除失敗或靜默忽略時不報成功，主檔與備份可回復',()=>{
  for(const fault of ['讀備份','刪備份','刪主檔','忽略備份','忽略主檔']) {
    const {active,store,data,s}=fixture();
    const before=new Map(data);
    const {getItem,removeItem}=store;
    store.getItem=k=>{
      if(fault==='讀備份' && k===backup(6)) throw Error('儲存受限');
      return getItem(k);
    };
    store.removeItem=k=>{
      if(k===(fault.endsWith('主檔')?key:backup(6))) {
        if(fault.startsWith('刪')) throw Error('儲存受限');
        return;
      }
      removeItem(k);
    };
    const result=active.clearAccount();
    assert.ok(!result.ok && result.message);
    assert.equal(active.retired,false);
    assert.deepEqual(data,before);
    assert.ok(active.write(s));
  }
});

test('無法讀到原檔時不准清除，格式損壞但可核對的原檔須經明確清除才移除',()=>{
  const {db,data}=fixture();
  const blocked=storage(()=>{throw Error('儲存受限');},()=>{});
  assert.equal(blocked.read(),null);
  assert.ok(!blocked.clearAccount().ok);
  assert.ok(!db().clearAccount().ok);
  data.set(key,'不是有效快照');
  const corrupt=db();
  assert.equal(corrupt.read(),null);
  assert.equal(corrupt.write(start(rng,true)),false);
  assert.equal(data.get(key),'不是有效快照');
  assert.ok(corrupt.clearAccount().ok);
  assert.equal(data.size,0);
});

test('清除過程若其他分頁已更新主檔，停止移除並保護新資料',()=>{
  const {active,store,data}=fixture();
  const remove=store.removeItem;
  store.removeItem=k=>{
    remove(k);
    if(k===backup(10)) data.set(key,'另一分頁的進度');
  };
  assert.ok(!active.clearAccount().ok);
  assert.equal(data.get(key),'另一分頁的進度');
  for(let i=1;i<=18;i++) assert.equal(data.get(backup(i)),'舊進度'+i);
});

test('回復途中不覆蓋已更新的備份，儲存空間不足會告知未能還原',()=>{
  const {active,store,data}=fixture(),primary=data.get(key);
  const remove=store.removeItem;
  store.removeItem=k=>{
    if(k===backup(5)) {
      data.set(backup(1),'新備份');
      throw Error('停止');
    }
    remove(k);
  };
  store.setItem=()=>{throw Error('空間不足');};
  const result=active.clearAccount();
  assert.ok(!result.ok && result.message.includes('備份'));
  assert.equal(data.get(backup(1)),'新備份');
  assert.equal(data.get(key),primary);
});
