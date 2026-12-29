import test from 'node:test';
import assert from 'node:assert/strict';
import { betaHandoffView } from '../src/beta-handoff.js';

test('在線先等待交接，倒數結束仍需伺服器開放接管',()=>{
  const waiting=betaHandoffView({waitSeconds:13,revision:0});
  assert.equal(waiting.title,'正在換裝置');
  assert.equal(waiting.seconds,13);
  assert.equal(waiting.ready,false);
  assert.equal(betaHandoffView({waitSeconds:0}).ready,false);
});
test('舊裝置離線且無雲端存檔，直接顯示接管並提醒未同步進度風險',()=>{
  const r=betaHandoffView({reason:'offline',revision:0,canTakeover:true});
  assert.equal(r.title,'舊裝置已離線');
  assert.equal(r.ready,true);
  assert.equal(r.seconds,0);
  assert.equal(r.button,'接管帳號並登入');
  assert.match(r.detail,/尚無雲端存檔/);
  assert.match(r.confirmText,/未同步.*無法帶入/);
});
test('未回應與同步逾時分開提示，接管前顯示儲存時間',()=>{
  for(const [reason,title] of [['unreachable','舊裝置未回應'],['timeout','同步尚未完成']]){
    const r=betaHandoffView({reason,revision:3,savedAt:123,canTakeover:true},t=>'時間'+t);
    assert.equal(r.title,title);
    assert.equal(r.button,'使用上次雲端進度');
    assert.match(r.detail,/時間123/);
    assert.match(r.confirmText,/未上傳.*無法帶入/);
  }
});
