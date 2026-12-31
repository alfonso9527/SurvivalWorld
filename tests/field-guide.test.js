import test from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../src/game.js';
import { employed } from './role-fixture.js';
import { lessons, nextLesson, markLesson, lessonAvailable, validLessons } from '../src/field-guide.js';
import { fieldGuidePage } from '../src/field-guide-ui.js';
import { storage } from '../src/save.js';
import { menuCommand } from '../src/menus.js';
import { transferAmount, transfer, deposit, capacity, stored } from '../src/workshop.js';

const rng=()=>.5;
test('首趟不開放後續指南，就職後能依序閱讀，未實際閱讀不能標記',()=>{
  const s=start(rng);
  assert.equal(nextLesson(s),null);assert.equal(markLesson(s,'arts','arts'),false);
  employed(s);assert.equal(nextLesson(s).id,'arts');
  const before=structuredClone(s);
  assert.equal(markLesson(s,'arts','map'),false);
  for(const topic of lessons) {
    assert.equal(nextLesson(s).id,topic.id);
    assert.ok(markLesson(s,topic.id,topic.id));assert.equal(markLesson(s,topic.id,topic.id),false);
  }
  assert.equal(nextLesson(s),null);assert.ok(validLessons(s.hero));
  delete s.hero.lessons;assert.deepEqual(s,before);
});
test('世界崩塌、運行、死亡優先，艙外跳過建造且不標記完成',()=>{
  const s=employed(start(rng));
  s.hero.lessons=lessons.filter(x=>x.id!=='build'&&x.id!=='craft').map(x=>x.id);
  s.hero.x=600;assert.equal(lessonAvailable(s,'build'),false);
  assert.equal(markLesson(s,'build','build'),false);assert.equal(nextLesson(s).id,'craft');
  s.hero.x=140;s.floor.room=0;assert.equal(lessonAvailable(s,'build'),false);
  s.floor.room=-1;assert.equal(nextLesson(s).id,'build');
  s.floor.started=true;s.floor.limit=300;s.floor.elapsed=299;assert.equal(nextLesson(s),null);
  s.travel=1;assert.equal(markLesson(s,'craft','craft'),false);
  s.travel=0;s.dead=true;assert.equal(lessonAvailable(s,'arts'),false);
});
test('第 12 版合法存檔不變，指南閱讀進度能讀回，拒絕未知、重複 ID',()=>{
  const s=employed(start(rng));let raw=null;
  const db=()=>storage(()=>({getItem:()=>raw,setItem:(_,v)=>raw=v}),assert.fail);
  assert.ok(db().write(s));const prior=raw;
  const read=db();const next=read.read();assert.deepEqual(next,s);assert.ok(read.write(next));assert.equal(raw,prior);
  assert.ok(markLesson(next,'arts','arts'));assert.ok(read.write(next));assert.deepEqual(db().read(),next);
  for(const bad of [null,{},['unknown'],['arts','arts']]) {next.hero.lessons=bad;assert.equal(validLessons(next.hero),false);}
});
test('生存指南提供實際入口與進度，不能建造時顯示返回電梯',()=>{
  const s=employed(start(rng));const html=fieldGuidePage(s);assert.match(html,/下一項：技能配置/);
  for(const topic of lessons) assert.ok(html.includes('lesson-open-'+topic.id));
  s.hero.x=500;assert.match(fieldGuidePage(s),/data-act="lesson-open-build" disabled>回電梯/);
  markLesson(s,'arts','arts');assert.match(fieldGuidePage(s),/生存指南 1 \/ 14/);
});
test('批量移動物資依倉庫容量、已有保留量及原有艙內限制結算',()=>{
  const s=employed(start(rng));s.home.wood=98;s.home.herb=99*11;s.hero.wood=5;s.hero.keep.wood=4;
  assert.equal(transferAmount(s,'wood',false,100),1);assert.equal(stored(s.home),capacity(s.home));
  assert.equal(s.hero.keep.wood,3);assert.equal(s.hero.wood,4);
  assert.equal(transferAmount(s,'wood',false,100),0);
  assert.equal(transferAmount(s,'wood',true,9),9);assert.equal(s.hero.keep.wood,12);
  deposit(s);assert.equal(s.hero.wood,12);assert.equal(s.home.wood,91);
  assert.ok(transfer(s,'wood',true));assert.equal(s.hero.keep.wood,13);
  s.hero.x=600;assert.equal(transferAmount(s,'wood',false,100),0);
});
test('全部取存保留首趟鎖定，不接受未知資源或非法數量',()=>{
  const s=start(rng);s.home.gear=10;
  assert.equal(menuCommand(s,'out-gear-all'),'');assert.equal(s.home.gear,10);
  employed(s);assert.equal(menuCommand(s,'out-gear-all'),'已取出零件 × 10');
  assert.equal(menuCommand(s,'in-gear-all'),'已存入零件 × 10');
  assert.equal(transferAmount(s,'other',true,10),0);assert.equal(transferAmount(s,'gear',true,-1),0);assert.equal(transferAmount(s,'gear',true,1.5),0);
});
