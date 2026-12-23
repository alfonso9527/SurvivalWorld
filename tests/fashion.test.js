import test from 'node:test';
import assert from 'node:assert/strict';
import { start, successor } from '../src/game.js';
import { prepareRecreation } from '../src/routes.js';
import { storage } from '../src/save.js';
import { employed, jobScreen } from './role-fixture.js';
import { outfits, newWardrobe, makeLook, tryPiece, purchaseFashion, changeLook, saveFashion, validFashion, lookName } from '../src/fashion.js';

const key='survivalworld:prototype:v1';
const rng=()=>.31;
const play=()=>employed(start(rng));
function database(raw=null) {
  const files=new Map([[key,raw]]),warnings=[];
  const open=()=>storage(()=>({getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)}),m=>warnings.push(m));
  return {open,files,warnings};
}

test('試穿與取消不改角色、衣櫃、物資或裝備',()=>{
  const s=play(),before=structuredClone(s);
  const trial=tryPiece(s.hero.look,'all','fox');
  assert.equal(lookName(trial),'緋狐燈祭');
  assert.equal(changeLook(s,trial),null);
  assert.equal(tryPiece(trial,'__proto__','moon'),null);
  assert.equal(tryPiece(trial,'hat','toString'),null);
  assert.equal(purchaseFashion(s,'toString'),null);
  assert.ok(purchaseFashion(s,'fox'));
  assert.deepEqual(s,before);
});

test('收齊六套恰好用完免費券，購買不自動換裝，拒絕重買與餘額不足',()=>{
  let s=play();
  for(const item of outfits) {
    const next=purchaseFashion(s,item.id);
    assert.equal(next.home.wardrobe.tickets,s.home.wardrobe.tickets-1);
    assert.deepEqual(next.hero,s.hero);
    assert.equal(purchaseFashion(next,item.id),null);
    s=next;
  }
  assert.equal(s.home.wardrobe.tickets,0);
  s.home.wardrobe.owned=[];
  assert.equal(purchaseFashion(s,'moon'),null);
});

test('開局、職業待選、換樓和死亡時無法購買或更衣',()=>{
  const s=purchaseFashion(play(),'fox');
  for(const p of [start(rng,true).hero,start(rng).hero,jobScreen(start(rng)).hero]) {
    assert.equal(purchaseFashion({...s,hero:p},'rabbit'),null);
    assert.equal(changeLook({...s,hero:p},makeLook('fox')),null);
  }
  for(const extra of [{travel:1},{dead:'陣亡'}]) {
    assert.equal(purchaseFashion({...s,...extra},'rabbit'),null);
    assert.equal(changeLook({...s,...extra},makeLook('fox')),null);
  }
});

test('整套穿脫、三部位混搭與還原只更動穿搭，保留兜帽染色和全部裝備',()=>{
  let s=play();
  s.hero.color=3;
  for(const k of ['coat','boots','focus','blade','grip','ruby']) s.hero.owned[k]=s.hero.wear[k]=true;
  for(const id of ['moon','rabbit','pilot']) s=purchaseFashion(s,id);
  const before=structuredClone(s);
  s=changeLook(s,makeLook('moon'));
  const a=tryPiece(s.hero.look,'hat','rabbit'),b=tryPiece(a,'back','pilot');
  assert.equal(lookName(b),'自由混搭');
  s=changeLook(s,b);
  assert.deepEqual(s.hero.look,{...makeLook('moon'),hat:'rabbit',suit:'moon',back:'pilot'});
  assert.equal(changeLook(s,b),null);
  assert.equal(changeLook(s,{...b,hat:'fox'}),null);
  s=changeLook(s,tryPiece(b,'suit',''));
  assert.deepEqual(s.hero.look,{...makeLook('moon'),hat:'rabbit',suit:'',back:'pilot'});
  const {open}=database();
  assert.ok(open().write(s));
  assert.deepEqual(open().read(),s);
  assert.deepEqual(changeLook(s,makeLook()),before);
});

test('重新創角與陣亡保留衣櫃、剩餘券，下一位從原裝開始',()=>{
  const s=changeLook(purchaseFashion(play(),'tide'),makeLook('tide'));
  const next=prepareRecreation(s),death=structuredClone(s);
  death.dead='陣亡';
  successor(death,rng,true);
  for(const state of [next,death]) {
    assert.deepEqual(state.home.wardrobe,{owned:['tide'],tickets:5});
    assert.deepEqual(state.hero.look,makeLook());
    const {open}=database();
    assert.ok(open().write(state));
    assert.deepEqual(open().read(),state);
  }
});

test('第六版讀檔只補齊時裝欄位且先備份舊檔，換裝後重讀不再送券',()=>{
  const old=play();
  old.hero.color=2;
  old.home.gem=19;
  delete old.hero.look;
  delete old.home.wardrobe;
  old.hero.career.slots[0]='echo';
  const previous=structuredClone(old);
  previous.hero.career.slots=previous.hero.career.slots.slice(0,2);
  const raw=JSON.stringify({version:6,state:previous});
  const {open,files}=database(raw),db=open(),s=db.read();
  old.hero.career.legacyBasics=true;
  assert.deepEqual(s,{...old,hero:{...old.hero,look:makeLook()},home:{...old.home,wardrobe:newWardrobe()}});
  assert.ok(saveFashion(s,purchaseFashion(s,'sprout'),db.write));
  assert.ok(saveFashion(s,changeLook(s,makeLook('sprout')),db.write));
  assert.equal(files.get(key+':backup-v6'),raw);
  assert.equal(JSON.parse(files.get(key)).version,20);
  assert.deepEqual(open().read(),s);
  assert.equal(s.home.wardrobe.tickets,5);
});

test('存檔空間不足或跨分頁寫入失敗時不扣券、不換裝、不覆蓋他頁',()=>{
  const s=purchaseFashion(play(),'fox'),before=structuredClone(s);
  const {open,files}=database(),db=open();
  assert.ok(db.write(s));
  files.set(key,'其他分頁先更新');
  assert.equal(saveFashion(s,purchaseFashion(s,'tide'),db.write),false);
  assert.equal(files.get(key),'其他分頁先更新');
  const full=storage(()=>({getItem:()=>null,setItem:()=>{throw Error('空間不足');}}),()=>{});
  assert.equal(saveFashion(s,changeLook(s,makeLook('fox')),full.write),false);
  assert.deepEqual(s,before);
});

test('異常衣櫃、未購買部件、未知代號及重複收藏均保留原檔',()=>{
  for(const edit of [
    s=>s.home.wardrobe.tickets=-1,s=>s.home.wardrobe.tickets=1.5,
    s=>s.home.wardrobe.owned=['moon','moon'],s=>s.home.wardrobe.owned=['constructor'],
    s=>s.hero.look.back='fox',s=>delete s.hero.look.suit,s=>s.hero.look.extra='',
    s=>delete s.home.wardrobe,s=>delete s.hero.look,
  ]) {
    const s=play();edit(s);
    assert.ok(!validFashion(s.hero,s.home));
    const raw=JSON.stringify({version:7,state:s}),{open,files}=database(raw),db=open();
    assert.equal(db.read(),null);
    assert.equal(db.write(play()),false);
    assert.equal(files.get(key),raw);
  }
});
