import test from 'node:test';
import assert from 'node:assert/strict';
import { betaCredentials, cleanAccount, cleanInvitation } from '../src/beta-client.js';
import { betaStore,betaDraftKey,betaCheckpoints } from '../src/beta-save.js';
import { storage,gameSaveKey } from '../src/save.js';
import { courseTrial } from '../src/course-trial.js';
import { errandStories } from '../src/errand-data.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';

const cacheStore=()=>{const m=new Map();return {
  getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)
};};
const fresh={result:'ok',revision:0,data:null};
const good=async(k,v)=>({result:'ok',revision:v.revision+1});
function sample(cache=cacheStore(),send=good,remote=fresh,uid='a'){
  const updates=[];
  const q=betaStore(uid,remote,cache,send,s=>updates.push(s));
  const saves=storage(()=>q.store,assert.fail);
  const state=saves.read() || courseTrial(3);
  return {q,saves,state,updates};
}
test('內測帳號不分大小寫，註冊另須完整邀請碼，登入不需再次輸入',()=>{
  const code='sw-0123-4567-89ab-cdef-1234',password='Test123!';
  assert.equal(cleanAccount(' My_Hero '),'my_hero');
  assert.equal(cleanInvitation(code),'SW0123456789ABCDEF1234');
  assert.equal(betaCredentials(' My_Hero ',password,code),'');
  assert.equal(betaCredentials('my_hero',password),'');
  for(const name of ['ab','2abc','a@bc','A'.repeat(21),'abc d'])assert.ok(betaCredentials(name,password));
  for(const value of ['','SW-1234','SW-'+'G'.repeat(20)])assert.ok(betaCredentials('ab12',password,value));
  for(const value of ['short','中'.repeat(25),' '.repeat(12)])assert.ok(betaCredentials('ab12',value));
});
test('帳號只讀自己的暫存，不碰公用單機存檔',async()=>{
  const cache=cacheStore();cache.setItem(gameSaveKey,'單機角色');
  const {q,saves,state}=sample(cache);
  assert.ok(saves.write(state));
  assert.ok(q.pending);
  assert.deepEqual(sample(cache).state,state);
  assert.equal(sample(cache,good,fresh,'b').q.store.getItem(gameSaveKey),null);
  assert.equal(await q.flush(),true);
  assert.equal(cache.getItem(betaDraftKey('a')),null);
  assert.equal(cache.getItem(gameSaveKey),'單機角色');
});
test('重送沿用批次，離線資料留存，恢復後依序提交後續修改',async()=>{
  const events=[];
  const {q,saves,state}=sample(cacheStore(),async(k,v)=>{
    events.push(v);
    if(events.length===1) throw Error('網路斷線');
    return good(k,v);
  });
  assert.ok(saves.write(state));
  assert.equal(await q.flush(),false);
  state.home.wood++;assert.ok(saves.write(state));
  assert.ok(await q.flush(true));
  assert.equal(events[0].operation,events[1].operation);
  assert.equal(events[2].revision,1);assert.equal(q.revision,2);
  assert.deepEqual(JSON.parse(events[2].data).state,state);
});
test('上傳中出現新進度，並行同步只發出一筆相同請求',async()=>{
  const events=[];let release;
  const {q,saves,state}=sample(cacheStore(),async(k,v)=>{
    events.push(v);if(!v.revision)await new Promise(r=>{release=r;});return good(k,v);
  });
  saves.write(state);
  const a=q.flush(true),b=q.flush(true);
  state.home.gear++;saves.write(state);release();
  assert.deepEqual(await Promise.all([a,b]),[true,true]);assert.equal(events.length,2);
  assert.deepEqual(JSON.parse(events[1].data).state,state);
});
test('已被停權或其他裝置更新時停止，絕不自動覆蓋',async()=>{
  for(const result of ['denied','conflict','replaced']){
    const cache=cacheStore();
    const {q,saves,state}=sample(cache,async()=>({result}));
    saves.write(state);assert.equal(await q.flush(),false);
    assert.equal(q.halted,result);
    const valid=q.store.getItem(gameSaveKey);
    assert.throws(()=>sample(cache,good,{result:'ok',revision:1,data:valid}),/conflict/);
  }
});
test('遠端損壞或較新格式不進入創角，已成功但未收到回應可重開',async()=>{
  for(const data of ['{}','{',null,'','{"version":99,"state":{}}']){
    assert.throws(()=>sample(cacheStore(),good,{result:'ok',revision:2,data}),/invalid/);
  }
  let saved;
  const cache=cacheStore(),{q,saves,state}=sample(cache,async(k,v)=>{saved=v;throw Error('回應逾時');});
  saves.write(state);await q.flush();
  const recovered=sample(cache,good,{...saved,result:'ok',revision:1});
  assert.equal(recovered.q.pending,false);assert.deepEqual(recovered.state,state);
});
test('首層引導與日誌交代邀請帳號和單機的保存方式',()=>{
  const step=floorCourses[0].steps[0];
  assert.match(errandStories[1].ask,/雲端帳號/);
  assert.match(step.text,/一次性邀請碼/);
  assert.match(step.text,/帳號至少 3 字.*密碼至少 6 字/);
  assert.match(noteAction(courseTrial(1),step).line,/半形英文、數字和符號/);
  assert.match(noteAction(courseTrial(1),step).line,/同步並登出/);
});

test('同樓更新不觸發雲端寫入，抵達、回訪、死亡與重建各同步一次',()=>{
  const s=courseTrial(3),log=[];
  const watch=betaCheckpoints(s,()=>log.push(s.floor.n));
  for(let i=0;i<3600;i++){s.hero.x++;watch(s);}
  assert.deepEqual(log,[]);
  s.floor.n++;watch(s);watch(s);
  s.floor.n--;watch(s);watch(s);
  s.dead='倒下';watch(s);watch(s);
  s.dead=false;s.hero.id++;watch(s);watch(s);
  assert.deepEqual(log,[4,3,3,3]);
});
test('重新整理可接回草稿，換機後同版號的舊分頁草稿不得自動回寫',()=>{
  const cache=cacheStore(),remote={...fresh,generation:'first'};
  const {saves,state}=sample(cache,good,remote);
  saves.write(state);
  assert.deepEqual(sample(cache,good,remote).state,state);
  assert.throws(()=>sample(cache,good,{...remote,generation:'second'}),/conflict/);
  assert.ok(cache.getItem(betaDraftKey('a')));
});
test('首層教學說明換機、換樓與無法連線時的存檔範圍',()=>{
  assert.match(floorCourses[0].steps[0].text,/換樓.*一台登入.*離線/);
  assert.match(errandStories[1].ask,/換樓/);
});

test('前一筆仍在傳送時抵達下一樓，第二次要求須涵蓋最新樓層',async()=>{
  const sent=[];let done;
  const {q,saves,state}=sample(cacheStore(),async(k,v)=>{
    sent.push(JSON.parse(v.data).state.floor.n);
    if(!v.revision) await new Promise(resolve=>{done=resolve;});
    return good(k,v);
  });
  saves.write(state);
  const first=q.flush();
  state.floor.n++;saves.write(state);
  const next=q.flush();done();
  await first;assert.equal(await next,true);
  assert.deepEqual(sent,[3,4]);
});
