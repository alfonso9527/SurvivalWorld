import test from 'node:test';
import assert from 'node:assert/strict';
import { betaBytes, betaGauge, betaMonitorData, betaMonitorWarning } from '../src/beta-monitor.js';

const snapshot={
  checkedAt:'2026-12-28T18:00:00Z',started:'2026-12-29',
  players:2,managers:1,online:2,onlineManagers:1,saved:0,averageBytes:null,
  databaseBytes:12345678,monthBytes:1320,
  week:Array.from({length:7},(_,i)=>({day:'2026-12-'+(23+i),writes:i===6?0:null}))
};

test('未存檔、零流量與微量用量可分辨，省略單位不明的數據',()=>{
  assert.equal(betaBytes(null),'—');
  assert.equal(betaBytes(0),'0 B');
  assert.equal(betaBytes(12345),'12.35 KB');
  assert.equal(betaBytes(12345678),'12.35 MB');
  assert.equal(betaBytes(4000000000),'4 GB');
  assert.equal(betaGauge('monthBytes',10).label,'<0.1%');
  assert.equal(betaMonitorData(snapshot),snapshot);
  assert.equal(betaMonitorWarning(snapshot),'');
});
test('資料庫及估計流量各自警告，達到八成與超額有不同狀態',()=>{
  for(const [key,cap] of [['databaseBytes',500000000],['monthBytes',5000000000]]){
    const low=betaGauge(key,cap*.8-1);
    assert.equal(low.level,'');assert.notEqual(low.label,'80%');
    assert.equal(betaGauge(key,cap*.8).level,'warn');
    assert.equal(betaGauge(key,cap).level,'over');
    assert.equal(betaGauge(key,cap*2).width,100);
    assert.equal(betaGauge(key,cap*2).label,'200%');
  }
  assert.match(betaMonitorWarning({...snapshot,databaseBytes:400000000,monthBytes:5500000000}),/資料庫.*80%.*回傳.*110%/);
});
test('無效或不完整的監控資料不能顯示成零用量',()=>{
  for(const edit of [{players:-1},{online:4},{onlineManagers:2},{saved:1},{averageBytes:NaN},
    {databaseBytes:undefined},{monthBytes:'0'},{checkedAt:'無效日期'},{started:'<img>'},
    {week:[]},{week:[...snapshot.week.slice(1),{day:'2026-12-30',writes:null}]}]){
    assert.equal(betaMonitorData({...snapshot,...edit}),null);
  }
});
