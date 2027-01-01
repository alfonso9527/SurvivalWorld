import test from 'node:test';
import assert from 'node:assert/strict';
import { canTeleport, friendRoom, walkFriendRoom, friendTracks } from '../src/friend-visit.js';
import { horizonTrial } from '../src/horizon-trial.js';
import { advanceLodging } from '../src/resident-care.js';
import { changeLodging } from '../src/lodging.js';
test('訪客行走換層不覆寫本人的電梯與資源',()=>{
  const s=horizonTrial(),before=structuredClone(s);
  const w=friendRoom({tier:2,decks:[1],closed:['0:1'],items:[{type:'bed',x:88,rise:0}]});
  w.axis=-1;walkFriendRoom(w,5);assert.equal(w.x,-148);
  walkFriendRoom(w,0,1);assert.equal(w.deck,1);assert.equal(w.x,22);
  w.axis=1;walkFriendRoom(w,3,1);assert.equal(w.x,199);assert.equal(w.deck,1);
  assert.deepEqual(s,before);
  for(const c of [{...w.cabin,decks:[6]},{...w.cabin,items:[{type:'bad',rise:0,x:108}]},{...w.cabin,closed:['?']}])assert.throws(()=>friendRoom(c));
});
test('電梯內空手才可傳送，造反期間不能逃去好友家',()=>{
  const s=horizonTrial();assert.equal(canTeleport(s),true);
  s.hero.x=410;assert.equal(canTeleport(s),false);s.hero.x=90;
  for(const op of ['open-1','move-2-0'])assert.ok(changeLodging(s,op,()=>true));
  advanceLodging(s.home,7200);assert.equal(canTeleport(s),false);
});
test('訪客可在左側擴建艙、上層顯示，離開立即移除',()=>{
  const t=friendTracks(new Map(),[[1001,'同伴',[-72,94,1,1,0],[0,0]]],10);
  assert.equal(t.get(1001).to.y,94);assert.equal(t.get(1001).to.x,-72);
  assert.equal(friendTracks(t,[],20).size,0);
});
