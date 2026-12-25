import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP } from '../src/data.js';
import { step } from '../src/game.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { havenTrial } from '../src/haven-trial.js';
import { havenAction, shopAtHero } from '../src/haven.js';
import { guildAltitude, guildEntrance, guildDesk, guildStairs, guildRise } from '../src/guild-data.js';
import { guildTarget } from '../src/guild.js';
import { promptFor } from '../src/hud.js';
import { recall } from '../src/expedition.js';

function tick(s,input={},frames=1) {
  for(let i=0;i<frames;i++) step(s,input,STEP,()=>{},()=>.4);
}
function reload(s) {
  const file=trialStore(),db=()=>storage(()=>file,assert.fail);
  assert.ok(db().write(s));
  const result=db().read();
  assert.deepEqual(result,s);
  return result;
}
const use=s=>tick(s,{door:true});
const height=s=>guildAltitude(s.hero.guild,s.hero.x);

test('商街進塔後沿右、左兩道樓梯上樓並原路下樓，移動、讀檔與離塔不換世界',()=>{
  let s=reload(havenTrial(true));
  assert.equal(promptFor(s)[2],'進入電梯公會');
  use(s);
  assert.deepEqual(s.hero.guild,{level:1});
  assert.equal(guildTarget(s),null);
  const needs={...s.hero.needs};
  for(const [level,axis,from] of [[2,1,1],[3,-1,2],[2,-1,3],[1,1,2]]) {
    tick(s,{axis},280);
    assert.equal(guildTarget(s).to,level);
    use(s);tick(s,{jump:true,door:true,axis:-axis,next:true},44);
    assert.ok(height(s)>guildRise*(Math.min(level,from)-1) && height(s)<guildRise*(Math.max(level,from)-1));
    s=reload(s);
    tick(s,{},120);
    assert.deepEqual(s.hero.guild,{level});
    assert.equal(height(s),guildRise*(level-1));
    assert.equal(s.travel,0);
    assert.equal(s.floor.n,11);
    s=reload(s);
  }
  tick(s,{axis:-1},240);use(s);
  assert.equal(s.hero.guild,undefined);assert.equal(s.hero.x,guildEntrance.x);
  assert.deepEqual(s.hero.needs,needs);reload(s);
});
test('從平台內側下樓會先走到樓梯頂端，途中讀檔不會跳階',()=>{
  for(const r of guildStairs) {
    let s=havenTrial(true);
    s.hero.guild={level:r.lower+1};
    s.hero.x=r.top+60*Math.sign(r.foot-r.top);
    use(s);tick(s,{},10);
    assert.equal(height(s),guildRise*r.lower);
    s=reload(s);
    for(let j=0;j<140;j++) {
      const before=height(s);tick(s);
      assert.ok(height(s)<=before && height(s)>=before-4);
    }
    assert.deepEqual(s.hero.guild,{level:r.lower});assert.equal(s.hero.x,r.foot);
  }
});
test('僅一樓星野受理登記，重進與讀檔不能重領，樓上不會誤開街上商店',()=>{
  let s=havenTrial(true);
  const register=()=>havenAction(s,'register',()=>true);
  assert.equal(register(),'');assert.equal(shopAtHero(s),null);
  use(s);s.hero.x=guildDesk;
  assert.equal(shopAtHero(s),guildEntrance);
  assert.ok(register());s=reload(s);
  tick(s,{axis:-1},180);use(s);use(s);s.hero.x=guildDesk;
  assert.equal(register(),'');assert.equal(s.home.research,1);
  for(const level of [2,3]) {
    s.hero.guild={level};s.hero.x=guildDesk;
    assert.match(promptFor(s)[2],level===2?/刀客轉階試煉/:/終鐘守衛/);
    use(s);assert.equal(s.hero.guild.level,level);
    s.hero.x=790;assert.equal(shopAtHero(s),null);
    assert.equal(havenAction(s,'treat',()=>true),'');
    tick(s,{jump:true});s=reload(s);tick(s,{},100);
  }
});
test('搬運、跳躍中不能入塔，錯誤樓層與跨層跳接拒絕存檔，回程信標清除爬梯狀態',()=>{
  const s=havenTrial(true);
  s.hero.carry={type:'box',x:270};use(s);assert.equal(s.hero.guild,undefined);
  s.hero.carry=null;tick(s,{jump:true});use(s);assert.equal(s.hero.guild,undefined);
  tick(s,{},100);use(s);
  for(const g of [{level:0},{level:4},{level:1,to:3},{level:1,to:2},{level:1,approach:true}]) {
    const bad=structuredClone(s);bad.hero.guild=g;
    assert.equal(storage(()=>trialStore(),()=>{}).write(bad),false);
  }
  s.hero.x=guildStairs[0].foot;use(s);tick(s,{},22);
  assert.equal(s.hero.guild.to,2);
  s.elevator.items=[{type:'generator',x:55},{type:'beacon',x:121}];
  assert.ok(recall(s));assert.equal(s.hero.guild,undefined);assert.equal(s.hero.x,140);
});
