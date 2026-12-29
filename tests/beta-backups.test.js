import assert from 'node:assert/strict';
import test from 'node:test';
import { betaBackupLabel,betaRestoreArgs } from '../src/beta-backups.js';
import { errandStories } from '../src/errand-data.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';
import { courseTrial } from '../src/course-trial.js';

const s={savedAt:'2026-12-28T23:20:10Z',revision:7,job:6,rank:100,floor:21,id:'old',valid:true};
test('備份摘要採台灣時間及實際階級，支援未選職、請神使與異常資料',()=>{
  assert.match(betaBackupLabel(s),/29.*07:20:10.*21 樓.*刀客.*1 階 1 級/);
  assert.match(betaBackupLabel({...s,job:11}),/請神使.*固定等級/);
  assert.match(betaBackupLabel({...s,job:null,dead:true}),/未選職.*已死亡/);
  assert.match(betaBackupLabel({...s,valid:false}),/資料格式異常/);
  assert.match(betaBackupLabel({}),/尚未同步/);
});
test('還原須完整輸入相符帳號，限定較舊且有差異的版本，不傳送其他個資',()=>{
  const target={uid:'player',id:'ticket',account:'abc',discord:'123'},current={revision:9};
  assert.deepEqual(betaRestoreArgs(target,current,s,'abc'),{uid:'player',id:'ticket',account:'abc',confirm:'abc',backupId:'old',revision:9});
  for(const value of ['ABC','abc ','','abc1']) assert.equal(betaRestoreArgs(target,current,s,value),null);
  for(const bad of [{revision:9},{revision:10},{id:''},{valid:false},{same:true}]){
    assert.equal(betaRestoreArgs(target,current,{...s,...bad},'abc'),null);
  }
});
test('首層教學與回顧說明備份只供異常救援',()=>{
  const step=floorCourses[0].steps[0];
  for(const line of [step.text,errandStories[1].ask,noteAction(courseTrial(1),step).line]){
    assert.match(line,/雲端備份.*異常救援.*永久死亡/);
  }
});
