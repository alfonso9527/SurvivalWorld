import assert from 'node:assert/strict';
import test from 'node:test';
import { GATE, LENGTH, STEP, floorState } from '../src/data.js';
import { start, step } from '../src/game.js';
import { mapRandom, travelWorlds } from '../src/destinations.js';
import { cityAnnex, cityBuildings, validCity } from '../src/outbreak.js';
import { fieldPoints, signalPositions, disasterProfiles } from '../src/disaster-data.js';
import { fieldSites } from '../src/disaster.js';
import { surveyPanel, fieldGuideText } from '../src/disaster-ui.js';
import { fieldTrial } from '../src/disaster-trial.js';
import { fieldCoach } from '../src/field-coach.js';
import { portal, exitWarning, passageClosed } from '../src/expedition.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';

const seeds=Array.from({length:10},(_,i)=>17+i);
const rng=()=>.53;
const frame=(s,input={})=>step(s,input,STEP,()=>{},rng);
const chartOf=s=>surveyPanel(s,{row:(a,b)=>a+' '+b+'\n',intro:t=>t,sectionTitle:t=>t,action:()=>''});
function reload(s) {
  const store=trialStore(),db=()=>storage(()=>store,assert.fail);
  assert.ok(db().write(s));
  const result=db().read();
  assert.deepEqual(result,s);
  return result;
}
function walk(s,x,breakWalls=false) {
  for(let i=0;i<6000 && !s.dead;i++) {
    const dx=x-s.hero.x;
    if(Math.abs(dx)<8) return;
    const blocked=breakWalls && s.floor.blocks.some(b=>b.hp && b.x>s.hero.x && b.x-s.hero.x<50);
    frame(s,{axis:Math.sign(dx),attack:blocked});
  }
  assert.fail('未抵達 '+x+'，停在 '+s.hero.x);
}
function openCity(seed) {
  const s=fieldTrial('outbreak',seed);
  frame(s,{door:true});
  for(let i=0;i<22;i++) frame(s);
  return s;
}

test('十組都市種子覆蓋六類近路，里程、方向、訊號及互動位置一致',()=>{
  const layouts=new Set(),types=new Set();
  for(const seed of seeds) {
    const s=openCity(seed),f=s.floor,room=cityAnnex(f),points=signalPositions(f);
    assert.ok(validCity(f));
    const same=fieldTrial('outbreak',seed).floor;
    assert.deepEqual(f.disaster.city,same.disaster.city);
    assert.deepEqual(f.rooms,same.rooms);
    types.add(room.building);
    layouts.add(points.join(','));
    assert.deepEqual(new Set(f.rooms.filter(r=>!r.secret && r.building).map(r=>r.building)),new Set(Object.keys(cityBuildings)));
    assert.ok(points[0]<room.center && room.center<f.blocks[0].x);
    const route=chartOf(s);
    assert.ok(route.includes('快速撤回') && route.includes('繞路搜索 '+room.name+' · 主街 '+Math.ceil((room.center-GATE)/10)+' m'));
    const mark=new Set([...points,...f.sites.map(o=>o.x)]);
    assert.equal(mark.size,points.length+f.sites.length);
    for(const x of mark) {
      for(const b of f.blocks) assert.ok(Math.abs(x-b.x)>42+b.w/2+9);
      for(const y of mark) if(x!==y) assert.ok(Math.abs(y-x)>84);
    }
    s.hero.food=1;
    for(const [i,x] of points.entries()) {
      const site=fieldSites(f)[0];
      assert.equal(site.index,i);
      assert.equal(site.x,x);
      for(const offset of [-55,55]) {
        s.hero.x=x+offset;
        const arrow=offset>0?'←':'→';
        assert.ok(chartOf(s).includes(site.name+' · 主街 '+Math.ceil((x-GATE)/10)+' m · '+arrow+' 6 m'));
        assert.ok(fieldGuideText(s).includes(arrow+' '+site.name+' 6 m'));
        if(!i) assert.equal(fieldCoach(s).text,arrow+' '+site.name+' 6 m');
      }
      s.hero.x=x;
      assert.equal(portal(s).index,i);
      frame(s,{door:true});
    }
    assert.equal(f.disaster.boss,'awake');
    assert.ok(f.enemies.some(m=>m.duel && m.x>points[2]));
    reload(s);
  }
  assert.equal(layouts.size,seeds.length);
  assert.deepEqual(types,new Set(Object.keys(cityBuildings)));
});

test('十組種子全程步行，快速折返及繞路開箱均可回艙，讀檔不重置已領物資',()=>{
  for(const seed of seeds) {
    const times=[];
    for(const detour of [false,true]) {
      let s=openCity(seed);
      const f=s.floor,r=cityAnnex(f);
      walk(s,signalPositions(f)[0]);
      frame(s,{door:true});
      assert.ok(s.hero.salvage);
      if(detour) {
        walk(s,r.center);
        frame(s,{door:true});
        assert.equal(f.room,f.disaster.city.annex);
        assert.equal(fieldSites(f).length,0);
        assert.ok(chartOf(s).includes('回主街後'));
        const box=r.sites.find(o=>o.type==='cache');
        walk(s,box.x);
        frame(s,{door:true});
        assert.ok(box.done);
        s=reload(s);
        assert.ok(cityAnnex(s.floor).sites.find(o=>o.type==='cache').done);
        walk(s,r.center);
        frame(s,{door:true});
        assert.equal(s.floor.room,-1);
        assert.ok(Math.abs(s.hero.x-r.center)<8);
      }
      walk(s,140);
      assert.equal(s.home.samples.outbreak,1);
      assert.equal(s.home.research,1);
      assert.equal(s.hero.salvage,undefined);
      assert.equal(cityAnnex(s.floor).visited,detour);
      assert.equal(s.floor.blocks[0].hp,s.floor.blocks[0].max);
      times.push(s.floor.elapsed);
      frame(s,{door:true});
      for(let i=0;i<22;i++) frame(s);
      frame(s,{next:true});
      assert.equal(s.travel,0);
      for(let i=0;i<1900 && s.floor.stay.elapsed<s.floor.stay.required;i++) frame(s);
      frame(s,{next:true});
      assert.ok(s.travel);
    }
    assert.ok(times[1]>times[0]);
  }
});

test('十組種子逐一拆障，每個入口都可進出，密室仍需解封，寶庫保持末站',()=>{
  for(const seed of seeds) {
    const s=openCity(seed),f=s.floor;
    // 隔離戰鬥，保留主街碰撞、普攻拆柱、開門、轉場與室內出口。
    f.enemies=[];f.events=[];
    for(const r of f.rooms) r.enemies=[];
    const doors=f.sites.filter(o=>o.type==='enter');
    assert.equal(doors.length,10);
    for(const d of doors) {
      const r=f.rooms[d.to];
      if(r.secret) {
        const first=s.hero.x;
        s.hero.x=d.x;
        assert.equal(portal(s),undefined);
        s.hero.x=first;
      }
      walk(s,d.x,true);
      assert.equal(portal(s).to,d.to);
      frame(s,{door:true});
      assert.equal(f.room,d.to);
      assert.equal(portal(s).type,'exit');
      frame(s,{door:true});
      assert.equal(f.room,-1);
      assert.ok(r.visited);
    }
    assert.equal(f.sites.at(-1).type,'vault');
    assert.ok(f.blocks.find(b=>b.secret).hp===0);
  }
});

test('舊都市與舊版運行途中維持固定訊號，新行程讀檔沿用出發種子，其他世界不變',()=>{
  const s=start(rng);
  Object.assign(s.floor,{started:true,elapsed:31,open:false,aperture:0});
  s.floor.stay.elapsed=30;
  s.hero.career.stage='loaded';
  const random=()=>(travelWorlds.findIndex(w=>w.id==='outbreak')+.1)/travelWorlds.length;
  step(s,{next:true},STEP,undefined,random);
  assert.equal(s.destination.cityVersion,1);
  const loaded=reload(s),old=reload(s);
  delete old.destination.cityVersion;
  const legacy=reload(old);
  for(const game of [s,loaded,legacy]) for(let i=0;i<78;i++) frame(game);
  assert.deepEqual(loaded,s);
  assert.ok(s.floor.disaster.city);
  assert.equal(s.floor.world.id,'outbreak');
  assert.equal(legacy.floor.disaster.city,undefined);
  assert.deepEqual(signalPositions(reload(legacy).floor),fieldPoints);
  assert.equal(legacy.floor.rooms.length,9);
  for(const w of disasterProfiles.slice(1)) assert.deepEqual(signalPositions(fieldTrial(w.id).floor),fieldPoints);
  assert.ok(!floorState(2,mapRandom(17),{tutorial:true,destination:s.floor.world}).disaster);
});

test('都市支線出口被吞沒後不可使用，完全崩塌艙內自撤、室內永久死亡',()=>{
  for(const outside of [false,true]) {
    const s=openCity(17),f=s.floor,r=cityAnnex(f);
    if(outside) {
      s.hero.x=r.center;
      frame(s,{door:true});
      f.elapsed=f.limit-(r.center-1)/LENGTH*f.world.collapse.inner;
      assert.ok(passageClosed(f,portal(s)));
      assert.match(exitWarning(s),/出口已崩塌/);
      assert.doesNotMatch(chartOf(s),/繞路搜索|下一個訊號/);
    }
    f.elapsed=f.limit-STEP/2;
    frame(s);
    assert.equal(!!s.dead,outside);
    if(outside) assert.match(s.dead,/完全崩塌/);
    assert.equal(s.floor.n,3);
    reload(s);
  }
});

test('拒絕衝突的訊號、錯置的出口與未知建築，保留原存檔',()=>{
  for(const damage of [f=>f.disaster.city.points[0]=704,f=>cityAnnex(f).sites[0].x++,
    f=>cityAnnex(f).building='?',f=>f.sites[0].x=GATE,f=>f.disaster.city.version=2]) {
    const store=trialStore(),db=storage(()=>store,()=>{}),s=fieldTrial('outbreak');
    assert.ok(db.write(s));
    damage(s.floor);
    assert.equal(db.write(s),false);
    assert.deepEqual(storage(()=>store,assert.fail).read(),fieldTrial('outbreak'));
  }
});
