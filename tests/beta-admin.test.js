import test from 'node:test';
import assert from 'node:assert/strict';
import { betaRemovalArgs, betaCodeText } from '../src/beta-admin-actions.js';
import { betaRosterGroups } from '../src/beta-admin.js';

const admin={uid:'admin'};
const player={id:'ticket',account:'survivor',uid:'first',used:true};
test('管理名冊分出未使用、玩家與紀錄，排除管理碼及已刪帳號',()=>{
  const free={id:'free',used:false},revoked={id:'void',revoked:true},gone={used:true,uid:null};
  const group=betaRosterGroups([free,revoked,player,gone,{manager:true}]);
  assert.deepEqual(group.available,[free]);
  assert.deepEqual(group.players,[player]);
  assert.deepEqual(group.history,[revoked,player,gone]);
});
test('刪除須輸入完整且完全相同的帳號，並保留 UID 與原紀錄識別',()=>{
  for(const text of ['','surv','Survivor','survivor ','first'])assert.equal(betaRemovalArgs(player,admin,text),null);
  assert.deepEqual(betaRemovalArgs(player,admin,'survivor'),{id:player.id,uid:player.uid,account:player.account});
});
test('自己、管理員、已刪除及尚未使用的碼不能作為刪除目標',()=>{
  for(const override of [{uid:'admin'},{manager:true},{uid:null},{id:null},{used:false},{revoked:true}]){
    assert.equal(betaRemovalArgs({...player,...override},admin,'survivor'),null);
  }
});
test('複製邀請碼時每行一組，空清單或不完整內容不能當作有效邀請碼',()=>{
  const fake='SW'+'0123'.repeat(5);
  assert.equal(betaCodeText([fake,fake]),['SW'+'-0123'.repeat(5),'SW'+'-0123'.repeat(5)].join('\n'));
  assert.equal(betaCodeText([]),'');
  assert.throws(()=>betaCodeText(['1234']),/格式錯誤/);
});
