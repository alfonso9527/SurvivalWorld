import test from 'node:test';
import assert from 'node:assert/strict';
import { bloodTrial, bloodSequence } from '../src/blood-trial.js';
import { bloodScene, readBlood, bloodDefense } from '../src/blood-state.js';
import { bloodShowHint, bloodArts } from '../src/blood-data.js';
import { bloodPose, bloodGestures } from '../assets/blood-motion.js';
import { bloodFrame } from '../assets/blood-art.js';
import { bloodCue, playBloodSound } from '../assets/blood-audio.js';
import { numberLayout } from '../assets/damage.js';
import { fighterStep } from '../src/game.js';
import { STEP } from '../src/data.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';

const round=(s,input={},emit=()=>{})=>fighterStep(s,input,STEP,emit,()=>.99);
const pose=p=>bloodPose(p,readBlood(p.blood));

test('每招有自己的手勢。未成功施放、不在同一房間或搬運時不沿用舊姿勢',()=>{
  assert.deepEqual(Object.keys(bloodGestures).sort(),Object.keys(bloodArts).sort());
  assert.equal(new Set(Object.values(bloodGestures).map(v=>v.join())).size,35);
  const s=bloodTrial(9),p=s.hero;
  s.floor.enemies=[];round(s,{fifth:true});
  assert.equal(pose(p).key,undefined);
  round(s,{skill:true});
  for(let i=0;i<40;i++) round(s,{axis:1});
  assert.equal(pose(p).crown,1);assert.ok(pose(p).rise>=8);
  assert.ok(readBlood(p.blood).echoes.length<=4);
  assert.equal(bloodPose({...p,carry:{}},readBlood(p.blood)),null);
  bloodScene(p,bloodTrial(0).floor);
  assert.equal(pose(p).crown,0);assert.equal(pose(p).royal,false);
});
test('王座起落、托腮與血月響指依戰鬥時間，演出後仍依國度剩餘時間落座',()=>{
  const s=bloodTrial(9),p=s.hero;
  round(s,{second:true});
  for(let i=0;i<50;i++) round(s);
  assert.equal(pose(p).chin,1);
  round(s,{fifth:true});
  const m=readBlood(p.blood);
  for(let i=0;i<12;i++) round(s);
  assert.equal(pose(p).chin,0);assert.ok(pose(p).throne>0);
  for(let i=0;i<80;i++) round(s);
  assert.equal(pose(p).throne,0);assert.equal(pose(p).lift,1);
  for(let i=0;i<140 && m.beat!==12;i++) round(s);
  for(let i=0;i<10;i++) round(s);
  assert.equal(m.beat,12);assert.equal(pose(p).raise,1);assert.equal(pose(p).snap,0);
  for(let i=0;i<12 && m.beat!==13;i++) round(s);
  assert.equal(pose(p).snap,1);
  for(let i=0;i<42;i++) round(s);
  assert.equal(pose(p).chin,1);assert.equal(pose(p).crown,0);
  for(let i=0;i<650;i++) round(s);
  assert.equal(pose(p).throne,0);
});
test('直接血月不憑空開國度。十二下心跳及一次響指只跟隨結算事件',()=>{
  const s=bloodTrial(9),p=s.hero,cues=[];
  for(let frame=0;frame<267;frame++) {
    round(s,{fifth:frame===0},kind=>{
      if(kind==='bloodBeat' || kind==='bloodSnap') cues.push([kind,frame]);
    });
    assert.equal(pose(p).throne,0);
  }
  assert.equal(cues.length,13);
  cues.forEach(([k,n],i)=>{
    assert.equal(k,i===12?'bloodSnap':'bloodBeat');
    assert.equal(n,Math.ceil((.5+i*.26)/STEP-1e-8));
  });
  assert.equal(pose(p).moon,false);
  assert.equal(bloodCue('critical',null,true),null);
  assert.equal(bloodCue('critical',null,false),'hit');
  assert.equal(bloodCue('place','bnMoon',true),'bnMoon');
  assert.equal(bloodCue('dead',null,true),'dead');
});
test('不死之身只在代扣血池時化霧，停留與回復姿勢不回寫角色',()=>{
  const s=bloodTrial(9),p=s.hero,m=bloodScene(p,s.floor);
  m.buff.bnUndying=15;
  assert.equal(bloodDefense(p,7,assert.fail),0);
  const snapshot=structuredClone(p);
  assert.equal(pose(p).mist,1);m.clock+=.33;assert.equal(pose(p).mist,0);
  assert.deepEqual(p,snapshot);
});
test('試演依序按鍵，走正式技能冷卻，可由手動施放或換鍵中斷',()=>{
  const s=bloodTrial(9),p=s.hero,sequence=bloodSequence(),keys=[];
  for(let i=0;i<350;i++) {
    const input={},playing=sequence(p,input,STEP);
    keys.push(...Object.keys(input));round(s,input);
    if(!playing) break;
  }
  assert.deepEqual(keys,['skill','fourth','second','attack','third','fifth']);
  assert.equal(p.career.timers.bnMoon,30);
  assert.ok(readBlood(p.blood).buff.bnRealm>0);
  assert.equal(bloodSequence()(p,{attack:true},STEP),false);
  p.career.slots[1]='bnGive';
  assert.equal(bloodSequence()(p,{},STEP),false);
});
test('窄畫面飄字避開血月與抬手，直向縮放不修改戰鬥資料',()=>{
  const s=bloodTrial(9),p=s.hero;round(s,{fifth:true});
  for(let i=0;i<201;i++) round(s);
  for(const zoom of [.45,1]) {
    const frame=bloodFrame(p,p.x+16,218,zoom,0);
    const n={source:'hero',age:.2,life:.8,x:p.x+63,y:187,amount:1357800,count:1};
    const layout=numberLayout([n],frame.left,frame.width,0,frame);
    assert.ok(layout.length);
    assert.ok(layout[0].y>frame.my+52/zoom);
    assert.equal(n.y,187);
  }
});
test('第二層委託、技能筆記與回顧同步說明王座與單獨施放血月',()=>{
  const keys=floorCourses[1].steps.find(t=>t.id==='keys');
  for(const line of [errandStories[2].ask,keys.text,noteAction(bloodTrial(0),keys).line])
    assert.ok(line.includes(bloodShowHint));
});
test('心跳的聲音在下次命中前停止，留給第十二拍一段靜默',()=>{
  const stops=[],param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
  const ctx={currentTime:0,createGain:()=>({gain:param,connect(){}}),
    createOscillator:()=>({frequency:param,connect(){},start(){},stop(end){stops.push(end);}})};
  assert.ok(playBloodSound(ctx,{},'bloodBeat'));
  assert.ok(stops.length>=2 && Math.max(...stops)<.16);
  assert.equal(playBloodSound(ctx,{},'swing'),false);
});
