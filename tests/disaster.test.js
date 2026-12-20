import { promptFor } from '../src/hud.js';
import { input } from '../src/controls.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { start,step,successor,interactionEnabled } from '../src/game.js';
import { STEP,BASE,LENGTH } from '../src/data.js';
import { storage } from '../src/save.js';
import { fieldTrial,resetFieldTrial } from '../src/disaster-trial.js';
import { disasterProfiles,fieldRule,signalPositions } from '../src/disaster-data.js';
import { fieldSites,fieldTick,hazardRate } from '../src/disaster.js';
import { trialStore } from '../src/contract-trial.js';
import { menuCommand } from '../src/menus.js';
import { prepareRecreation } from '../src/routes.js';
import { drawDestination,travelWorlds } from '../src/destinations.js';
import { portal,interact,recall } from '../src/expedition.js';
import { openingGuide } from '../src/guide.js';
import { fieldGuideText,hazardLabel } from '../src/disaster-ui.js';
const quiet=()=>{},rng=()=>.53;
const frame=(s,i={},r=rng)=>step(s,i,STEP,quiet,r);
const frames=(s,count)=>{for(let i=0;i<count;i++) frame(s);};
function reload(s) {
  const store=trialStore(),db=()=>storage(()=>store,assert.fail);
  assert.ok(db().write(s));
  const a=db().read();
  assert.deepEqual(a,s);
  return a;
}
function stop(id='outbreak',seed=17) {
  const s=fieldTrial(id,seed);
  s.floor.enemies=[];
  frame(s,{door:true});frames(s,24);
  return s;
}
const visit=(s,index)=>{s.hero.x=signalPositions(s.floor)[index];frame(s,{door:true});};
const back=s=>{s.hero.x=140;frame(s);};
function ready(s) {
  Object.assign(s.floor,{started:true,elapsed:31,open:false,aperture:0});
  s.floor.stay.elapsed=30;
}
test('首趟完成才抽末日世界，五世界都能由正式電梯抵達並保存地圖種子',()=>{
  for(const w of disasterProfiles) {
    const s=start(rng),r=()=>(travelWorlds.indexOf(w)+.1)/travelWorlds.length;
    assert.notEqual(drawDestination({hero:s.hero,random:r}).id,w.id);
    ready(s);s.hero.career.stage='loaded';
    frame(s,{next:true},r);
    assert.equal(s.destination.id,w.id);
    const copy=reload(s);
    frames(s,78);frames(copy,78);
    assert.deepEqual(copy,s);assert.equal(s.hero.career.stage,'job');
    assert.equal(s.floor.limit,w.limit);assert.ok(s.floor.disaster);
    assert.equal(s.floor.world.id,w.id);assert.equal(s.floor.stay.elapsed,0);reload(s);
  }
});
test('整備不耗時，開關門、讀檔及變動規則不改最低停留，滿時仍可探索',()=>{
  let s=fieldTrial('flood');
  frames(s,120);assert.equal(s.floor.elapsed,0);assert.equal(s.floor.disaster.dose,0);
  for(const action of ['door','door','next','door']) {frame(s,{[action]:true});frames(s,30);}
  assert.equal(s.travel,0);
  s=reload(s);
  const f=s.floor;
  assert.ok(f.stay.elapsed>2);assert.equal(fieldRule(f),null);
  frames(s,1700);assert.equal(f.stay.elapsed,30);assert.ok(!s.travel && f.open);
  const a=fieldRule(f);assert.ok(a);f.elapsed=75;assert.notEqual(fieldRule(f),a);
  f.elapsed=120;assert.equal(fieldRule(f),null);reload(s);
});
test('五種危害有不同避險方式，室內及電梯安全，防護只消耗在街上',()=>{
  for(const w of disasterProfiles) {
    const s=stop(w.id),d=s.floor.disaster,p=s.hero;
    d.shield=4;frames(s,5);assert.equal(d.shield,4);
    p.x=315;p.vx=80;
    fieldTick(s,1,quiet);assert.equal(d.shield,3);assert.equal(d.dose,0);
    d.shield=0;const moving=hazardRate(s);
    assert.ok(moving>0);p.vx=0;
    if(w.id==='frost') assert.ok(hazardRate(s)>moving);
    if(w.id==='outbreak') assert.ok(hazardRate(s)<0);
    if(w.id==='dunes') {p.x=456;assert.ok(hazardRate(s)<0);p.x=315;}
    if(w.id==='flood') {p.y=BASE-81;assert.ok(hazardRate(s)<0);p.y=BASE;}
    d.dose=99.99;p.vx=80;
    const hp=p.hp;fieldTick(s,STEP,quiet);
    if(w.id==='outbreak') assert.ok(s.floor.enemies.some(m=>m.undead && m.alert));
    else assert.equal(p.hp,hp-12);
    s.floor.room=0;assert.ok(hazardRate(s)<0);assert.deepEqual(fieldSites(s.floor),[]);
    assert.match(hazardLabel(s.floor),new RegExp(w.meter));reload(s);
  }
});
test('補給站、居民僅結算一次，回艙入庫後可研究、建造，換角保留家園',()=>{
  let s=stop();
  assert.equal(openingGuide(s),null);assert.match(fieldGuideText(s),/防疫站/);
  visit(s,0);assert.equal(s.home.samples,undefined);assert.equal(s.hero.salvage.samples,1);
  visit(s,0);s=reload(s);visit(s,1);visit(s,1);
  assert.equal(menuCommand(s,'research'),'');
  back(s);back(s);assert.equal(s.home.residents,1);
  assert.equal(s.home.research,1);assert.equal(s.home.samples.outbreak,1);
  assert.ok(menuCommand(s,'research'));assert.equal(menuCommand(s,'research'),'');
  assert.ok(menuCommand(s,'project-outbreak'));assert.equal(menuCommand(s,'project-outbreak'),'');
  s=reload(s);const next=prepareRecreation(s,rng);
  assert.equal(next.elevator.radar,1);assert.equal(next.home.residents,1);
  assert.deepEqual(next.home.projects,['outbreak']);assert.equal(next.hero.salvage,undefined);reload(next);
});
test('流浪商人先驗證隨身罐頭，舊互動與重複輸入不重複付款',()=>{
  const s=stop('dunes',18);
  visit(s,0);s.hero.x=signalPositions(s.floor)[1];
  const o=portal(s);interact(s,o,quiet);assert.equal(s.floor.disaster.met,false);
  s.hero.food=s.hero.keep.food=1;
  interact(s,o,quiet);interact(s,o,quiet);
  assert.equal(s.hero.food,0);assert.equal(s.hero.keep.food,0);
  assert.equal(s.hero.salvage.samples,3);reload(s);
});
test('取得研究、指定重訪，提前出發不耗電，讀檔及抵達不重扣電力',()=>{
  let s=stop('fallout',19);
  visit(s,0);visit(s,1);back(s);
  assert.ok(menuCommand(s,'research'));assert.ok(menuCommand(s,'research'));
  assert.equal(menuCommand(s,'course-frost'),'');assert.ok(menuCommand(s,'course-fallout'));
  frame(s,{next:true});assert.equal(s.elevator.power,3);
  ready(s);frame(s,{next:true});
  assert.equal(s.elevator.power,2);assert.equal(s.destination.id,'fallout');assert.equal(s.destination.region,2);
  s=reload(s);frames(s,80);assert.equal(s.floor.world.region,2);assert.equal(s.elevator.power,2);
  s.floor.world.region=3;assert.equal(menuCommand(s,'course-fallout'),'');
  s.home.gear=2;assert.ok(menuCommand(s,'charge'));assert.equal(s.home.gear,0);reload(s);
});
test('崩塌強制改道不耗電，外出者永久死亡並丟失未入庫成果，艙內自動撤走',()=>{
  for(const outside of [true,false]) {
    let s=stop('dunes');
    Object.assign(s.elevator,{radar:2,power:1});
    menuCommand(s,'course-dunes');
    visit(s,0);s.hero.survivalArt=true;
    if(!outside) back(s);
    s.floor.elapsed=s.floor.limit-STEP/2;frame(s,{next:true});
    assert.equal(!!s.dead,outside);assert.notEqual(s.floor.world.id,'dunes');assert.equal(s.elevator.power,1);
    assert.equal(s.elevator.target,undefined);assert.equal(s.hero.salvage,undefined);
    assert.equal(s.home.samples?.dunes,outside?undefined:1);
    s=reload(s);
    if(outside) {successor(s,rng);assert.equal(s.hero.survivalArt,undefined);reload(s);}
  }
});
test('回程信標即時安置樣本，防護與家園設施不重複領取',()=>{
  const s=stop('flood');
  visit(s,0);
  s.elevator.items=[{type:'beacon',x:60,id:'b'},{type:'generator',x:128,id:'g'}];
  assert.ok(recall(s));assert.equal(s.home.samples.flood,1);
  assert.ok(menuCommand(s,'project-flood'));assert.ok(menuCommand(s,'filter'));
  assert.equal(menuCommand(s,'filter'),'');assert.equal(s.floor.disaster.shield,45);reload(s);
});
test('自主觸發晶冠王，擊倒後才學會荒野求生，技能不傳給下一個角色',()=>{
  let s=stop('frost');visit(s,0);visit(s,1);visit(s,2);visit(s,2);
  assert.equal(s.floor.enemies.length,1);s=reload(s);
  const m=s.floor.enemies[0];m.x=s.hero.x+40;m.hp=1;
  frame(s,{attack:true});assert.equal(s.floor.disaster.boss,'won');assert.ok(s.hero.survivalArt);
  assert.equal(s.hero.salvage.samples,3);
  assert.equal(prepareRecreation(s,rng).hero.survivalArt,undefined);reload(s);
});
test('環境致死也走永久死亡流程，試玩切換不繼承死亡、物資或舊地圖',()=>{
  const s=stop('fallout');visit(s,0);s.hero.hp=1;
  Object.assign(s.floor.disaster,{shield:0,dose:99.999});frame(s);
  assert.ok(s.dead);assert.equal(s.hero.salvage,undefined);reload(s);
  resetFieldTrial(s,{id:'frost',seed:18});
  assert.equal(s.dead,false);assert.equal(s.floor.world.id,'frost');reload(s);
});
test('舊快照不補抽，異常訊號、偽造導航、負樣本、重複設施拒寫並保留舊檔',()=>{
  const old=start(rng);assert.deepEqual(reload(old),old);
  for(const change of [s=>s.floor.disaster.signal=5,s=>s.floor.disaster.dose=-1,s=>s.elevator.target='frost',
    s=>s.home.samples={frost:-1},s=>s.home.projects=['frost','frost'],s=>s.hero.salvage={id:'x'}]) {
    const store=trialStore(),db=storage(()=>store,quiet);
    assert.ok(db.write(old));const s=fieldTrial();change(s);
    assert.equal(db.write(s),false);assert.deepEqual(storage(()=>store,quiet).read(),old);
  }
});
test('核污染世界挑戰提前崩塌但不改最低停留，已在崩塌時不會跳過邊界',()=>{
  for(const late of [false,true]) {
    const s=stop('fallout');
    visit(s,0);visit(s,1);
    if(late) s.floor.elapsed=150;
    const before=s.floor.limit,elapsed=s.floor.stay.elapsed;
    if(!late) assert.match(fieldSites(s.floor)[0].action,/時限/);
    visit(s,2);
    assert.equal(s.floor.limit,before-(late?0:30));
    assert.equal(s.floor.stay.elapsed,elapsed+STEP);reload(s);
  }
});
test('主動換樓時家園只生產一次，運行中讀檔也一致',()=>{
  const s=stop('dunes');ready(s);
  Object.assign(s.home,{residents:2,projects:['outbreak','frost','dunes','fallout']});
  Object.assign(s.elevator,{radar:2,power:0});
  frame(s,{next:true});const loaded=reload(s);
  frames(s,100);frames(loaded,100);
  assert.deepEqual(s,loaded);
  assert.equal(s.home.gear,1);assert.equal(s.home.food,3);assert.equal(s.hero.kits,4);
  assert.equal(s.elevator.power,1);reload(s);
});
test('五世界補給站兩側相距 42 可啟動，超過邊界只顯示方向',()=>{
  for(const w of disasterProfiles) for(const side of [-1,1]) {
    const s=stop(w.id);
    for(const dx of [48,47,43,42.01,42,41]) {
      s.hero.x=signalPositions(s.floor)[0]+side*dx;
      const allowed=dx<=42;
      assert.equal(fieldGuideText(s).includes('啟動補給站'),allowed,w.id+' 距離 '+dx);
      assert.equal(portal(s)?.type==='field',allowed);
      assert.equal(interactionEnabled(s),allowed);
      assert.equal(promptFor(s)?.[1]==='door',allowed);
      if(!allowed) {
        assert.ok(fieldGuideText(s).startsWith(side<0?'→':'←'));
        frame(s,{door:true});
        assert.equal(s.hero.salvage,undefined);assert.ok(s.floor.open);
      }
    }
    s.hero.x=signalPositions(s.floor)[0]+42*side;
    frame(s,{door:true});
    assert.equal(s.hero.salvage.samples,1);
  }
});
test('近站時空中、站在平台或搬運都不能啟動，落地放下後恢復',()=>{
  const s=stop();s.hero.x=signalPositions(s.floor)[0];
  const stale=portal(s);
  for(const [grounded,y,carry] of [[false,BASE,null],[false,BASE-1,null],[true,BASE-81,null],[true,BASE,s.floor.objects[0]]]) {
    Object.assign(s.hero,{grounded,y,carry});
    assert.ok(!portal(s));
    assert.equal(interactionEnabled(s),false);
    assert.notEqual(promptFor(s)?.[1],'door');
    assert.doesNotMatch(fieldGuideText(s),/啟動補給站/);
    if(!carry) assert.match(fieldGuideText(s),/落到地面/);
    interact(s,stale,quiet);frame(s,{door:true});
    assert.ok(!s.floor.disaster.linked && s.floor.open);
  }
  Object.assign(s.hero,{grounded:true,y:BASE,carry:null});
  assert.equal(portal(s).action,'啟動防疫站');
});
test('已用或被紅線吞沒的補給站不可重觸，舊提示也不能啟動下一個事件',()=>{
  for(const lost of [false,true]) {
    let s=stop();s.hero.x=signalPositions(s.floor)[0]-10;
    const old=portal(s);
    if(lost) {
      const f=s.floor;
      f.elapsed=f.limit-f.world.collapse.inner*(signalPositions(s.floor)[0]-4)/LENGTH;
    } else {
      frame(s,{door:true});s=reload(s);
    }
    assert.ok(!portal(s));assert.doesNotMatch(fieldGuideText(s),/啟動補給站/);
    assert.equal(interactionEnabled(s),false);
    assert.notEqual(promptFor(s)?.[1],'door');
    interact(s,old,quiet);frame(s,{door:true});
    assert.equal(s.hero.salvage?.samples,lost?undefined:1);
    assert.equal(s.hero.salvage?.research,lost?undefined:1);
    assert.ok(s.floor.open && !s.dead && s.floor.room===-1);
    if(!lost) {
      s.hero.x=signalPositions(s.floor)[1];
      interact(s,old,quiet);
      assert.equal(s.floor.disaster.met,false);
    }
  }
});
test('鍵盤、頭頂與觸控在同一邊界啟動，連按不重領也不開關門',t=>{
  const handlers={},button={dataset:{key:'door'},addEventListener:(name,fn)=>handlers[name]=fn,
    classList:{add(){},remove(){}},setPointerCapture(){}};
  globalThis.document={querySelectorAll:()=>[button]};
  globalThis.window={addEventListener:(name,fn)=>handlers[name]=fn};
  t.after(()=>{delete globalThis.window;delete globalThis.document;});
  const controls=input(assert.fail,()=>true,{unlock(){}});
  for(const method of ['鍵盤','頭頂','觸控']) for(const side of [-1,1]) {
    const s=stop();
    const send=()=>{
      button.disabled=!interactionEnabled(s);
      if(method==='鍵盤') handlers.keydown({code:'KeyE',preventDefault(){}});
      if(method==='頭頂' && promptFor(s)?.[1]==='door') controls.tap('door');
      if(method==='觸控') handlers.pointerdown({button:0,pointerId:1,preventDefault(){}});
      const i=controls.poll();
      if(method==='觸控' && button.disabled) assert.ok(!i.door);
      frame(s,i);
      handlers.keyup({code:'KeyE'});handlers.pointerup({pointerId:1});
    };
    s.hero.x=signalPositions(s.floor)[0]+43*side;send();assert.ok(!s.hero.salvage);
    s.hero.x=signalPositions(s.floor)[0]+42*side;
    assert.deepEqual(promptFor(s),['E','door','啟動防疫站']);
    send();send();
    assert.equal(s.hero.salvage.samples,1);assert.equal(s.hero.salvage.research,1);
    assert.ok(s.floor.open && !s.floor.disaster.met);
    back(s);assert.ok(interactionEnabled(s));send();assert.ok(!s.floor.open);
  }
});
