import test from 'node:test';
import assert from 'node:assert/strict';
import { courseTrial } from '../src/course-trial.js';
import { courseFor } from '../src/course-progress.js';
import { questPanel } from '../src/quest-ui.js';
import { lessonRoute } from '../src/lesson-route.js';
import { auditionState } from '../src/audition.js';
import { artsPage } from '../src/role-ui.js';
import { selectableJobs } from '../src/careers.js';
import { GENES } from '../src/talent-data.js';
import { talentGlyph } from '../assets/interface-icons.js';
import { keyMap, streetChart } from '../src/visual-ui.js';
import { provisionPanel, kitchenPanel } from '../src/kitchen-ui.js';

test('十章日誌的圖示數和進度完全來自任務步驟，預覽不推進紀錄',()=>{
  const s=courseTrial(6),before=structuredClone(s);
  for(let n=1;n<=10;n++){
    const html=questPanel(s,{phase:'log',unit:courseFor(n)});
    const route=html.match(/<ol class="lessonRoute".*?<\/ol>/)[0];
    assert.equal((route.match(/class="uiGlyph"/g)||[]).length,lessonRoute(s,n).length);
    assert.doesNotMatch(html,/undefined|NaN/);
    assert.match(html,/aria-current="step"/);
  }
  assert.deepEqual(s,before);
});
test('七職各階級可檢視圖示與配鍵，不改動現有招式、資源或冷卻',()=>{
  for(const id of selectableJobs){
    const s=auditionState(id),p=s.hero,before=structuredClone(p);
    for(let n=0;n<=9;n++){
      const html=artsPage(p,n);
      assert.doesNotMatch(html,/undefined|NaN/);
      assert.match(html,/class="uiGlyph"/);
      if(!p.divine)assert.equal((html.match(/data-act="equip-/g)||[]).length%6,0);
    }
    assert.deepEqual(p,before);
  }
});
test('天賦圖案和暫停頁保留文字輔助，標示正確地圖圖例',()=>{
  for(const g of GENES)assert.match(talentGlyph(g.id),/aria-hidden="true"><path d="M/);
  for(const first of [true,false]){
    const html=keyMap(first);
    assert.doesNotMatch(html,/undefined/);
    assert.match(html,/<kbd>F<\/kbd><small>搬放鍵/);
    assert.match(html,/<kbd>R<\/kbd><small>換樓/);
  }
  for(const mark of ['自己','電梯','敵人','首領','目標'])assert.ok(streetChart().includes(mark));
});
test('餐飲與料理圖取自原物資代號，顯示補給量與既有按鈕，預覽不消耗食物',()=>{
  const s=courseTrial(6),before=structuredClone(s);
  const ui={action:(cmd,name)=>cmd+name,entry:(...v)=>v.join(''),intro:v=>v,sectionTitle:v=>v};
  const html=provisionPanel(s,ui);
  assert.match(html,/data-stamp="food".*飽足 \+30.*meal-use-food/);
  assert.match(html,/data-stamp="water".*水分 \+45.*meal-use-water/);
  assert.match(kitchenPanel(s,ui),/data-stamp="carrot".*meal-cook-soup/);
  assert.deepEqual(s,before);
});
