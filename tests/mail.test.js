import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mailStock } from '../tools/mail-stock.mjs';
import { makeMailCatalog, mailCatalog } from '../src/mail-catalog.js';
import { applyMailPatch, mailCandidate, receiveLetter } from '../src/mail-delivery.js';
import { storage, gameSaveKey } from '../src/save.js';
import { betaStore, betaDraftKey } from '../src/beta-save.js';
import { bazaarTrial } from '../src/haven-trial.js';
import { marketCatalog } from '../src/catalog.js';
import { partnersById } from '../src/partner-data.js';
import { raidItems } from '../src/raid-gear.js';
import { pocketItems } from '../src/locker.js';

test('管理目錄與資料庫白名單一致，涵蓋商城、全夥伴、票券及各階副本掉落',()=>{
  const rows=makeMailCatalog(),catalog=mailCatalog();
  assert.equal(rows.length,catalog.size);
  for(const group of [marketCatalog,partnersById,raidItems,pocketItems]){
    for(const id of Object.keys(group))assert.ok(catalog.has(id),id);
  }
  assert.equal(rows.filter(o=>o.kind==='raid').length,240);
  assert.equal(rows.filter(o=>o.kind==='seal').length,864);
  assert.ok(readFileSync(new URL('../supabase/migrations/20261231084927_beta_mail.sql',import.meta.url),'utf8').includes(mailStock()));
});

function setup(){
  const state=bazaarTrial(),m=new Map(),cache={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
  const writes=[],send=async(_,args)=>{writes.push(args);return {result:'ok',revision:args.revision+1};};
  const queue=betaStore('player',{revision:0,result:'ok',data:null},cache,send,()=>{});
  const save=storage(()=>queue.store,assert.fail);save.read();
  return {queue,state,cache,writes,snapshot:()=>save.write(state)};
}
test('領件前先同步，收據遺失重送同一操作，接續換樓沿用領件後的版本',async()=>{
  const game=setup(),{queue,state,writes,cache}=game,profile={uid:'player'};
  state.home.elevatorCoins=11;
  const calls=[];
  const api={async rpc(op,args){
    assert.equal(args.revision,1);
    if(op==='mail_preview')return {result:'ok',patch:{home:{elevatorCoins:46}}};
    assert.equal(op,'mail_take');calls.push(args);
    if(calls.length===1)throw Error('離線');
    return {result:'ok',revision:2,pending:{}};
  }};
  assert.equal((await receiveLetter(api,profile,5,game)).result,'ok');
  assert.equal(calls.length,2);assert.deepEqual(calls[0],calls[1]);
  assert.equal(state.home.elevatorCoins,46);assert.equal(queue.pending,false);
  assert.equal(cache.getItem(betaDraftKey('player')),null);
  assert.equal(writes.length,1);assert.equal(profile.revision,2);
  state.hero.wood++;assert.ok(game.snapshot());await queue.flush(true);
  assert.equal(writes[1].revision,2);
  assert.equal(JSON.parse(writes[1].data).state.home.elevatorCoins,46);
});
test('領取失敗不改本機角色，未知結果阻止舊分頁再寫入',async()=>{
  for(const reason of ['full','invalid','lost']){
    const game=setup(),copy=structuredClone(game.state);
    const api={async rpc(op){
      if(op==='mail_preview'){
        if(reason==='full')return {result:'full'};
        return {result:'ok',patch:{home:{elevatorCoins:reason==='invalid'?-1:999}}};
      }
      throw Error();
    }};
    const r=await receiveLetter(api,{uid:'player'},7,game);
    assert.equal(r.result,reason==='lost'?'uncertain':reason);assert.deepEqual(game.state,copy);
    assert.equal(!!game.queue.halted,reason==='lost');
  }
});
test('驗證候選存檔會拒絕非法數量與錯誤欄位',()=>{
  const game=setup();game.snapshot();
  assert.throws(()=>mailCandidate(game.queue.store.getItem(gameSaveKey),{hero:{wood:-1}}));
  assert.throws(()=>applyMailPatch(game.state,{floor:{n:999}}));
  assert.throws(()=>applyMailPatch(game.state,{hero:{constructor:{}}}));
});

test('遊戲信封不重算同時未讀和待領的信，讀完仍保留領件提醒',async()=>{
  const {mailIndicator}=await import('../src/mail-inbox.js');
  assert.deepEqual(mailIndicator({unread:2,waiting:1}),{badge:'2',detail:'未讀 2 · 待領 1'});
  assert.deepEqual(mailIndicator({unread:0,waiting:1}),{badge:'領',detail:'待領 1'});
  assert.deepEqual(mailIndicator({unread:0,waiting:0}),{badge:'',detail:''});
  assert.deepEqual(mailIndicator({unread:125,waiting:0}),{badge:'99+',detail:'未讀 125'});
});
