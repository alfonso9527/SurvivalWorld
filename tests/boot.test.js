import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { bootAsset, bootDownload, isBetaEntry } from '../src/boot.js';
import { betaLibrary, betaIntegrity } from '../src/beta-client.js';
import { VERSION } from '../src/data.js';

test('只有網頁內測入口連線，試演與離線檔保持隔離',()=>{
  const enter=(search,protocol='https:')=>isBetaEntry({search,protocol});
  assert.equal(enter('?beta=1&v=1'),true);
  for(const q of ['','?beta=0','?beta=1&training=adam','?training=&beta=1'])assert.equal(enter(q),false);
  assert.equal(enter('?beta=1','file:'),false);
});

test('公開版只有一個遊戲程式檔，樣式、程式與登入元件都可驗證',()=>{
  const html=readFileSync('index.html','utf8');
  const entry=JSON.parse(html.match(/bootGame\((\{"version":.*\})\);/)[1]);
  assert.equal(entry.version,VERSION);
  assert.doesNotMatch(html,/type="(?:importmap|module)"/);
  assert.match(html,/<main hidden id="game"/);
  assert.match(html,/id="betaLogin"/);
  assert.equal(entry.game.url.split('?')[0],'assets/play.js');
  for(const {url,integrity} of [entry.game,entry.css,{url:betaLibrary,integrity:betaIntegrity}]){
    const bytes=readFileSync(url.split('?')[0]);
    assert.equal(integrity,'sha384-'+createHash('sha384').update(bytes).digest('base64'));
  }
});

const spec={code:'GAME',url:'play.js?v=123',title:'遊戲',integrity:'sha384-test'};
function capture(t){
  const tags=[];
  const original=globalThis.document;
  t.after(()=>{if(original===undefined)delete globalThis.document;else globalThis.document=original;});
  globalThis.document={createElement:name=>({name,remove(){this.removed=true;}}),head:{append:tag=>tags.push(tag)}};
  return tags;
}

test('下載逾時會移除舊標籤，遲到的程式不會啟動或污染重試',async t=>{
  const tags=capture(t),messages=[];
  let starts=0;
  const runtime={startAdventure(){starts++;}};
  const ready=bootDownload(spec,msg=>messages.push(msg),(asset,retry)=>{
    const promise=bootAsset(asset,retry,50);
    if(retry){
      assert.equal(tags[0].removed,true);
      assert.equal(tags[0].onload,null);
      tags[1].gameRuntime=runtime;
      tags[1].onload();
    }
    return promise;
  });
  assert.equal(await ready,runtime);
  assert.equal(tags.length,2);
  assert.equal(tags[0].src,spec.url);
  assert.match(tags[1].src,/&retry=\d+$/);
  assert.equal(tags[1].integrity,spec.integrity);
  assert.equal(messages.length,1);
  assert.equal(starts,0);
});

test('載入錯誤的腳本與無法連線的樣式表各只重試一次',async t=>{
  const tags=capture(t);
  for(const code of ['GAME','CSS']){
    tags.length=0;
    const pending=bootDownload({...spec,code},()=>{},(asset,retry)=>{
      const promise=bootAsset(asset,retry);
      const tag=tags.at(-1);
      if(code==='GAME')tag.onload();
      else tag.onerror();
      return promise;
    });
    await assert.rejects(pending,{message:code});
    assert.equal(tags.length,2);
    assert.ok(tags.every(tag=>tag.removed));
    if(code==='CSS')assert.equal(tags[1].rel,'stylesheet');
  }
});
