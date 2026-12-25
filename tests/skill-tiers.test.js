import test from 'node:test';
import assert from 'node:assert/strict';
import { skillTreePage } from '../src/contract-ui.js';
import { artsPage } from '../src/role-ui.js';
import { contractTrial } from '../src/contract-trial.js';
import { swordTrial } from '../src/sword-trial.js';
import { contractTree, contractArts } from '../src/contract-data.js';
import { swordTree, advancedSwordArts, learnSword } from '../src/sword-tree.js';
import { jobCombat } from '../src/job-combat.js';
import { equipArt } from '../src/careers.js';
import { makeLook } from '../src/fashion.js';
import { employed } from './role-fixture.js';
import { start } from '../src/game.js';

function checkTabs(html,t) {
  assert.equal(html.match(/role="tab"/g).length,10);
  assert.equal(html.match(/aria-selected="true"/g).length,1);
  assert.ok(html.includes('id="skillTab'+t+'" data-act="skillTier-'+t+'" aria-controls="skillTierPanel" aria-selected="true"'));
  assert.equal(html.match(/role="tabpanel"/g).length,1);
  assert.ok(html.includes('aria-labelledby="skillTab'+t+'" data-tier="'+t+'"'));
  assert.doesNotMatch(html,/undefined|NaN/);
}
for(const blade of [true,false]) {
  test((blade?'刀客':'召喚師')+'配置與技能樹各只列出選定階級，跨階不變更按鍵、配點或角色',()=>{
    const p=(blade?swordTrial(9,false,true,true):contractTrial(9)).hero;
    const snapshot=structuredClone(p),tree=blade?swordTree:contractTree;
    const active=Object.keys(blade?advancedSwordArts:contractArts);
    const initial=jobCombat[p.career.job].arts.filter(Boolean);
    const slots=artsPage(p).split('class="loadout">')[1].split('</div>')[0];
    assert.equal(slots.match(/<kbd>/g).length,6);
    for(let t=0;t<10;t++) {
      const a=artsPage(p,t),b=skillTreePage(p,t);
      checkTabs(a,t);checkTabs(b,t);
      assert.ok(a.includes(slots));
      const shown=[...a.matchAll(/data-act="equip-0-([^"]+)"/g)].map(m=>m[1]);
      assert.deepEqual(shown,t?active.filter(k=>tree[k].tier===t):initial);
      for(const d of Object.values(tree))
        assert.equal(b.includes('data-act="learn-'+d.key+'"'),t>0 && d.tier===t,d.key);
      if(!blade) assert.match(a,new RegExp('value="'+t+'" selected'));
    }
    assert.deepEqual(p,snapshot);
  });
}
test('選頁只允許 0～9 整數，未解鎖可讀、不可套招或學習，已解鎖仍須先學再配置',()=>{
  const p=swordTrial(2).hero;
  for(const invalid of [null,undefined,-1,10,2.5,'1',NaN]) checkTabs(artsPage(p,invalid),2);
  const preview=artsPage(p,9);
  assert.match(preview,/預覽中.*終焉/);
  assert.doesNotMatch(preview,/equip-\d-bladeEnd|routeBlade-9/);
  assert.match(skillTreePage(p,9),/data-act="learn-firstScroll"[^>]* disabled/);
  assert.doesNotMatch(artsPage(p,1),/equip-0-swiftPierce/);
  assert.ok(learnSword(p,'swiftPierce'));
  assert.ok(equipArt(p,0,'swiftPierce'));
  assert.match(artsPage(p,1),/equip-0-swiftPierce"[^>]* disabled/);
  assert.match(artsPage(p,2),/卸下 K 的疾風連斬/);
  const q=contractTrial(0).hero;
  assert.match(skillTreePage(q,1),/data-act="learn-pullBack" disabled/);
  assert.doesNotMatch(artsPage(q,1),/equip-\d-pullBack/);
});
test('天賦與套裝共用技能跨階可取用，無轉階技能樹的職業保留原配置',()=>{
  const p=swordTrial(4).hero;
  p.traits=[0,11];p.look=makeLook('fox');
  for(const t of [0,4,9]) {
    const shared=artsPage(p,t).split('data-skill-fold="shared"')[1];
    for(const k of ['sprint','echo','foxfire']) assert.ok(shared.includes('equip-0-'+k),k);
  }
  const html=artsPage(employed(start(()=>.3)).hero,9);
  assert.doesNotMatch(html,/skillTabs|skillTierPanel/);
  assert.match(html,/套用本職預設.*class="loadout"/);
});
