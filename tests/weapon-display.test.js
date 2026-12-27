import test from 'node:test';
import assert from 'node:assert/strict';
import { combatLab, selectLabBuild } from '../src/combat-lab.js';
import { labMask } from '../src/divine-ui.js';
import { gearBonus } from '../src/equipment.js';
import { bladeHint, errandStories } from '../src/errand-data.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';

// 記錄角色圖層實際使用的筆色與弧線。頭像等離屏快取各自使用獨立畫布。
const noop=()=>{};
function brush() {
  const colors=new Set();
  return new Proxy({canvas:{},colors,arcs:0,arc(){this.arcs++;},
    createRadialGradient:()=>({addColorStop:noop}),
    fill(){colors.add(this.fillStyle);},fillRect(){colors.add(this.fillStyle);}
  },{get:(o,k)=>o[k]??noop});
}
async function renderer(t) {
  const before=globalThis.document;
  globalThis.document={createElement:()=>({getContext:brush})};
  t.after(()=>{if(before===undefined) delete globalThis.document;else globalThis.document=before;});
  const {hero}=await import('../assets/actors.js');
  return (p,swing)=>{
    const c=brush();
    hero(c,{...p,swing},1,false);
    return {colors:c.colors,arcs:c.arcs};
  };
}
function variants(p) {
  const base={...p,wear:{...p.wear,blade:false},raidGear:{owned:['r9fangweapon'],wear:{}}};
  const blade={...base,owned:{...p.owned,blade:true},wear:{...base.wear,blade:true}};
  const raid={...base,raidGear:{...base.raidGear,wear:{weapon:'r9fangweapon'}}};
  return [base,blade,raid];
}
test('請神使凡人揮動神兵時，空欄、鋼鋒短劍及副本長刃都不會再畫通用劍和斬光',async t=>{
  const draw=await renderer(t),lab=combatLab();
  selectLabBuild(lab,'divine');
  const p=lab.state.hero;
  assert.ok(labMask(p,'wukong',0));
  assert.equal(p.divine.form,0);
  for(const actor of variants(p)) for(const swing of [0,.32,.21,.08]) {
    const {colors,arcs}=draw(actor,swing);
    assert.ok(!colors.has('#97b2d2') && !colors.has('#3cfbff'));
    assert.equal(arcs,0);
  }
});
test('召喚師待機與施法保留契書，不在手上或背後畫裝備劍，穿戴加成及自選時裝仍有效',async t=>{
  const draw=await renderer(t);
  const [bare,blade,raid]=variants(combatLab(true).state.hero);
  for(const actor of [blade,raid]) {
    const before=structuredClone(actor);
    for(const swing of [0,.34,.24,.14,.01]) {
      const trace=draw(actor,swing);
      assert.deepEqual(trace,draw(bare,swing));
      assert.ok(trace.colors.has('#ae724d'));
      assert.ok(!trace.colors.has('#97b2d2'));
    }
    assert.notDeepEqual(draw({...actor,look:{...actor.look,weapon:'fox'}},0),draw(actor,0));
    assert.equal(gearBonus(actor,'hit'),gearBonus(bare,'hit')+1);
    assert.deepEqual(actor,before);
  }
});
test('刀客仍會顯示鋼鋒短劍和副本武器，第九層教學與回顧說明短劍加成',async t=>{
  const draw=await renderer(t),state=combatLab().state;
  const [,blade,raid]=variants(state.hero);
  for(const p of [blade,raid]) for(const swing of [0,.27]) assert.ok(draw(p,swing).colors.has('#97b2d2'));
  const gear=floorCourses[8].steps.find(o=>o.id==='gear');
  const note=noteAction({...state,hero:blade},gear);
  for(const line of [errandStories[9].goal,gear.text,note.line]) assert.ok(line.includes(bladeHint));
});
