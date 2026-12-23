import { courseTrial } from './course-trial.js';
import { storyScenes } from './story-data.js';
import { currentTask, performTask } from './course-drills.js';
import { fieldErrand, commitErrand } from './errand.js';
import { errandLines } from './errand-data.js';
import { saveDrill, resumeDrill, canStudy, canVisitLesson, courseFor, currentCourse, courseScene, completeLesson, pendingLesson } from './course.js';
import { guideName, guideMeet } from './guide-talk.js';
import { guideAnswer, visitTip } from './course-ui.js';
import { commitChest } from './inventory.js';
import { paintBag, setupBag } from './inventory-ui.js';
import { startCalendar } from './calendar.js';
import { beginPromotion, advancePromotion, settlePromotion } from './promotion.js';
import { promotionTrial } from './promotion-trial.js';
import { promotionPanel, refreshRealm } from './promotion-ui.js';
import { guildTarget } from './guild.js';
import { drawForgeShelf } from './haven-ui.js';
import { havenTrial, setupHavenBar } from './haven-trial.js';
import { havenAction, shopAtHero } from './haven.js';
import { settleHealth } from './game.js';
import { firstAid } from './first-aid.js';
import { refreshHealth } from './first-aid-ui.js';
import { gridPower } from './grid.js';
import { drawDevices, filterDevices } from './domestic-ui.js';
import { useDevice } from './domestic.js';
import { bagTrial, advanceEmergencyTrial, emergencyTrial, domesticTrial, studioTrial, livingTrial, setupLivingBar, furnitureTrial, happinessTrial, setupFurnitureBar } from './living-trial.js';
import { contextAction, contextTarget } from './living.js';
import { provisionAction } from './kitchen.js';
import { kitchenTrial, setupKitchenBar, survivalTrial, setupSurvivalBar } from './kitchen-trial.js';
import { drawHearth } from '../assets/hearth.js';
import { toggleTrack, trackedLesson, journeyAdvice } from './navigation.js';
import { setupFarmPreview } from './farm-ui.js';
import { farmTrial, setupFarmBar } from './farm-trial.js';
import { avatar } from '../assets/actors.js';
import { fieldTrial, resetFieldTrial } from './disaster-trial.js';
import { setupFieldBar } from './disaster-ui.js';
import { hunterTrial, trialHunterKey, resetHunterTrial } from './hunter-trial.js';
import { setupTrialBar, setupHunterBar } from './trial-ui.js';
import { readyTrial, trialStore, replaceTrial } from './contract-trial.js';
import { drawContractFaces } from './contract-ui.js';
import { learnContract, summonAction, feedSpirit, maxMana } from './contract.js';
import { beginArt, equippedArt } from './careers.js';
import { bindingKeys } from './skill-bar.js';
import { drawSpiritDemo } from '../assets/spirit-demo.js';
import { setupSpiritDemo } from './summon-ui.js';
import { lessonAvailable, markLesson, nextLesson } from './field-guide.js';
import { finishFieldStep, muteFieldTips } from './field-progress.js';
import { showLessonTip, showLessonCompletion } from './field-guide-ui.js';
import { currentStory, turnStory } from './story.js';
import { setupStory } from './story-ui.js';
import { resumePractice } from './practice.js';
import { adjustAttributes, commitAttributes, pointsLeft } from './attributes.js';
import { attributeEditor } from './attribute-ui.js';
import { JOBS } from './careers.js';
import { setupEquipment } from './equipment-ui.js';
import { EQUIP, saveGear } from './workshop.js';
import { shopSections } from './shop-data.js';
import { shopTabs, setupSupplyShop } from './shop-ui.js';
import { setupStudio } from './interior-ui.js';
import { setupFashion } from './fashion-ui.js';
import { exploring } from './progression.js';
import { previewTalent, applyTalent } from './talent-actions.js';
import { talentPages } from './talent-ui.js';
import { inside } from './physics.js';
import { newArrival, prepareRecreation } from './routes.js';
import { setupEditor } from './editor.js';
import { STEP } from './data.js';
import { start, step, successor, nearestItem } from './game.js';
import { makeView } from './view.js';
import { storage } from './save.js';
import { setupAccount } from './account-ui.js';
import { input, audio } from './controls.js';
import { panel, menuCommand, titles } from './menus.js';
import { openingGuide, guideCommand, guidedInput, guideMenu } from './guide.js';
import { hud, el, refreshCalendar } from './hud.js';

const ui=hud(avatar);
const view=makeView(el('screen'));
const sound=audio(el('sound'),el('waves'));
const params=new URLSearchParams(location.search);
const training=params.get('training');
const courseDemo=training==='course';
const practiceKind=training==='monsters'?trialHunterKey(params.get('foe')):null;
const promotionDemo=training==='promotion';
const havenDemo=training==='haven';
const livingDemo=training==='living',haulDemo=livingDemo && params.get('start')==='haul';
const bagDemo=livingDemo && params.get('start')==='bag';
const emergencyDemo=livingDemo && params.get('start')==='emergency';
const domesticDemo=emergencyDemo || livingDemo && params.get('start')==='domestic';
const studioDemo=livingDemo && params.get('start')==='studio';
const tastingDemo=livingDemo && params.get('start')==='mood';
const happinessDemo=livingDemo && params.get('start')==='happiness';
const furnitureDemo=livingDemo && params.get('start')==='furniture';
const survivalDemo=training==='survival',kitchenDemo=training==='kitchen';
const worldDemo=training==='worlds',farmDemo=training==='farm';
const trial=courseDemo || promotionDemo || havenDemo || livingDemo || survivalDemo || kitchenDemo || farmDemo || worldDemo || practiceKind || training==='summoner'?trialStore():null;
const save=storage(()=>trial??localStorage,msg=>{
  el('storage').hidden=false;
  el('storage').textContent=msg;
});
const state=courseDemo?courseTrial(params.get('floor')):promotionDemo?promotionTrial(params.get('tier')):havenDemo?havenTrial(params.get('start')==='guild',params.get('start')==='forge'):bagDemo?bagTrial():emergencyDemo?emergencyTrial():domesticDemo?domesticTrial():studioDemo?studioTrial():happinessDemo?happinessTrial():furnitureDemo?furnitureTrial():livingDemo?livingTrial(haulDemo,tastingDemo):survivalDemo?survivalTrial():kitchenDemo?kitchenTrial():farmDemo?farmTrial():worldDemo?fieldTrial(params.get('world')):practiceKind?hunterTrial(practiceKind):trial?readyTrial(params.get('tier')):save.read() || start(Math.random,true);
startCalendar(state);
resumePractice(state);
const modal=el('modal');
if(trial) {
  el('clearAccount').disabled=true;
  el('normalGame').href=location.href.split(/[?#]/)[0];
  el('normalGame').hidden=false;
}
else setupAccount(state,save);
let match=null,verdict='';
const demoTier=state.hero.pack?.tier;
const activeState=()=>match?.battle??state;
let page='', tick=0, time=0, prev=0, dirty=true;
const controls=input(toggleMenu,key=>{
  if(page || story.open || state.dead || state.travel) return false;
  const guide=playerGuide();
  return !guide || key===guide.control;
},sound);
function persist() { save.write(state);dirty=false; }
const courseEnabled=!trial || courseDemo;
const study={unit:null,step:null,feedback:'',lab:null,phase:'',preview:null};
function playerGuide() {
  const first=openingGuide(state);
  if(!courseEnabled || match || !el('storage').hidden) return first;
  return fieldErrand(state,first)??first;
}
const story=setupStory(state,()=>{
  persist();
  syncStory();
},()=>{
  controls.clear();tick=0;sound.play('pickup');
},()=>{controls.clear();tick=0;});
const asides=new Set(['gate','search','returnCargo','combat','seal','depart']);
function syncStory() {
  if(match || save.retired || el('accountDialog').open || (page && page!=='arrival') || (!page && !exploring(state.hero))) return false;
  const guide=playerGuide();
  const scene=currentStory(state,guide);
  const aside=el('guideAside'),inline=scene && asides.has(scene.id);
  if(!scene && guide?.phase==='work') {
    story.close();
    aside.hidden=false;
    if(aside.dataset.scene!==guide.lesson.id) {
      aside.dataset.scene=guide.lesson.id;
      aside.textContent=guideName+'　'+guideMeet[guide.lesson.id][0];
    }
    return false;
  }
  aside.hidden=!inline;
  if(inline) {
    story.close();
    if(aside.dataset.scene!==scene.id) {
      aside.dataset.scene=scene.id;
      aside.textContent=guideName+'　'+scene.lines.slice(scene.index).join('');
    }
    return false;
  }
  if(scene) {story.show(scene);return true;}
  story.close();
  return false;
}
let farmPreview=null,spiritDemo=null,contractRequest='';
let supplyAction=null,allocation=null,reviewPlan=null,fitting=null,gearPanel=null;
// 只記本次選單的來源與捲動位置，不寫進角色存檔。
const parents=[];
let bagSize='one';
function moveBag(cmd,size) {
  if(studyVisit() || page!=='inventory' || match || openingGuide(state) || save.retired || checkDeadline()) return;
  const root=el('content'),scroll=root.scrollTop;
  const suffix=cmd.startsWith('bag-') || size==='one'?'':'-'+size;
  const message=commitChest(state,cmd+suffix,save.write);
  if(message) sound.play('bank');
  refreshPanel(page,message || '無法轉移，物資仍在原處。');
  root.scrollTop=scroll;
  root.querySelector('[data-act="'+cmd+'"]:enabled')?.focus({preventScroll:true});
}
setupBag(el('content'),moveBag);
function refreshPanel(...args) {
  const special=['promotion','duelPause','verdict'].includes(page);
  panel(page==='course' && study.preview?study.preview:activeState(),special?'pause':args[0],args[1],page==='course'?study:args[2]);
  if(courseDemo) el('editionText').textContent+=' · 教學試演，不存檔';
  if(emergencyDemo && ['aid','domestic'].includes(page)) {
    el('content').insertAdjacentHTML('afterbegin','<div class="quick drillControls"><b>試演專用</b><button class="do" data-act="drill-hour">快轉 1 小時（遊戲 1 天）</button><button class="do" data-act="drill-three">快轉 3 小時（遊戲 3 天）</button><button class="do" data-act="drill-haven">模擬抵達安全層</button></div>');
  }
  if(page==='domestic' || page==='inspect') drawDevices(el('content'));
  if(page==='inventory') paintBag(el('content'),bagSize);
  if(page==='inspect') drawForgeShelf(el('content'));
  if(special) {
    const [heading,body,ok]=promotionPanel(state,page,page==='promotion'?demoTier:verdict,promotionDemo);
    el('heading').textContent=heading;el('content').innerHTML=body;
    el('confirm').textContent=ok;
    modal.dataset.page=page;
    drawContractFaces(el('content'));
  }
  if(special || match) {
    el('clearAccount').hidden=el('secondary').hidden=el('featureTip').hidden=true;
    if(match) el('content').querySelectorAll('[data-act^="tab-"]').forEach(b=>b.remove());
  }
  farmPreview=page==='farm'?setupFarmPreview(el('content'),state.home,view.farmLayout):null;
  const tabs=el('shopTabs');
  tabs.hidden=!Object.hasOwn(shopSections,page);
  tabs.innerHTML=tabs.hidden?'':shopTabs(page);
  if(trial) {
    if(page==='pause') el('content').querySelector('.hunterLink')?.remove();
    if(page==='arts') el('content').querySelector('.pactOptions a')?.remove();
    el('clearAccount').hidden=true;
    if(page==='dead') el('confirm').textContent='重新試演';
  }
  if(page==='contract') drawContractFaces(el('content'));
  spiritDemo=page==='arts'?setupSpiritDemo(el('content'),drawSpiritDemo):null;
  if(!special && !match && page!=='course') showLessonTip(state,page,parents.at(-1)?.page==='help');
  if(parents.length && !['arrival','dead','review','recreate'].includes(page)) {
    el('secondary').hidden=false;
    const parent=parents.at(-1).page;
    el('secondary').textContent=parent==='pause'?'返回暫停選單':'返回'+titles[parent];
  }
  if(page==='pause' && playerGuide()?.phase) el('secondary').hidden=true;
  if(page==='course') {
    el('featureTip').hidden=true;
    el('heading').textContent=study.unit.n+'F · '+(study.phase?errandLines[study.unit.n][0]:study.unit.title)+(study.preview?'（預習不計進度）':courseDemo?'（試演不存檔）':'');

    el('secondary').hidden=!parents.length;
    el('confirm').hidden=study.phase?['offer','finish'].includes(study.phase):!study.step;
    if(study.phase) el('confirm').textContent='回到關卡';
    const root=el('content');
    root.scrollTop=0;
    root.querySelector('.studyGo,.studyChoices button')?.focus({preventScroll:true});
  }
}
function studyVisit() {
  return !!study.lab && parents.at(-1)?.page==='course' && study.step?.page===page;
}
function launchCourse(n) {
  const unit=courseFor(n);
  if(!unit || !canStudy(state) || match || story.open || openingGuide(state)) return;
  study.phase='';
  // 提前翻閱後續樓層可以操作，進度留在當次預習，不會代替日後的現場委託。
  study.preview=n>state.floor.n?structuredClone(state):null;
  study.lab=null;
  study.unit=unit;
  study.step=pendingLesson(state.hero,unit)??unit.steps[0];
  study.feedback='';
  if(page==='help') openSubpage('course');
  else display('course');
}
// 關卡內的交談和操作共用 E。靠近後才取用功能頁，互動不會同時開門。
function meetErrand() {
  const q=playerGuide();
  if(page || story.open || !q?.phase || !q.close || save.retired || checkDeadline()) return;
  Object.assign(study,{unit:q.unit,step:q.lesson,phase:q.phase,lab:null,feedback:'',preview:null});
  tick=0;
  if(q.phase==='work') {
    study.lab=resumeDrill(state,q.lesson.id);
    parents.push({page:'course',scroll:0});
    if(!modal.open) modal.showModal();
    display(q.lesson.page);
    return;
  }
  display('course');
}
// 點角色時只代為按住方向鍵，走進互動範圍後再交談，保留碰撞及安全判定。
const approachButton=el('approach');
let walkingTo=null;
approachButton.onclick=()=>{
  const q=playerGuide();
  if(page || story.open || !q?.phase || save.retired) return;
  if(q.close) return meetErrand();
  walkingTo=q;
  el('screen').focus();
};
el('resumeCourse').onclick=()=>{
  if(!page && !playerGuide() && currentCourse(state)) launchCourse(state.floor.n);
};
// 練習頁只讓教學指令生效。所有面板與預覽都使用練習副本。
function showPractice() {
  const {unit,step,lab}=study,copy=lab.s,root=el('content');
  const ignore=()=>false;
  panel(copy,page);
  if(page==='inventory') paintBag(root,'one');
  if(page==='domestic') drawDevices(root);
  if(page==='farm') farmPreview=setupFarmPreview(root,copy.home,view.farmLayout);
  if(page==='shop') setupSupplyShop(copy,page,root,ignore,ignore);
  if(page==='studio') setupStudio(copy,root,ignore,ignore);
  if(page==='fashion') fitting=setupFashion(copy,ignore,ignore);
  if(page==='gear') setupEquipment(copy,ignore,ignore);
  if(page==='build') setupEditor(copy,ignore,view.farmLayout);
  el('editionText').textContent='模擬操作 · 不扣個人物資';
  el('clearAccount').hidden=!!trial;
  el('shopTabs').hidden=true;
  el('secondary').hidden=false;
  el('secondary').textContent='再跟小叮聊聊';
  el('confirm').hidden=true;
  visitTip(root,el('featureTip'),unit,step,lab);
}
function studyCommand(cmd) {
  if(match || save.retired || checkDeadline()) return;
  if(study.phase && (page==='course' || studyVisit())) {
    if(cmd==='study-later') return display('');
    const q=playerGuide();
    if(!q?.close || q.phase!==study.phase || q.unit!==study.unit || q.lesson!==study.step) return display('');
    if(q.phase==='offer' || q.phase==='finish') {
      if(cmd!=='study-'+q.phase+'-'+q.unit.n) return;
      if(!commitErrand(state,q.unit.n,q.phase,save.write)) return studyWriteError();
      sound.play(q.phase==='offer'?'pickup':'bank');
      ui.note((q.phase==='offer'?'已接取 · ':'任務完成 · ')+errandLines[q.unit.n][0]);
      return display('');
    }
  }
  if(!canStudy(state)) return;
  const [,op,id,value,answer]=cmd.split('-');
  if(op==='unit' && page==='help') return launchCourse(Number(id));
  const {unit,step,preview}=study;
  const session=preview??state,write=preview?()=>true:save.write;
  if(!unit) return;
  let result='',choice=Number(value);
  if(page==='course') {
    if(op==='exit' && !step) return display('');
    if(op==='step' && !pendingLesson(session.hero,unit)) {
      const target=unit.steps.find(t=>t.id===id);
      if(!target) return;
      study.step=target;study.feedback='';
      return refreshPanel(page);
    }
    if(!step || step.id!==id) return;
    if(op==='visit' && canVisitLesson(state,step)) {
      const intro=courseScene(state,storyScenes);
      if(intro?.id==='brief'+unit.n) {turnStory(state.hero,intro,1);persist();}
      study.lab=resumeDrill(session,id);
      return openSubpage(step.page);
    }
    if(op!=='pick' || !step.choices || !['0','1'].includes(value)) return;
    if(choice!==step.answer) {
      guideAnswer(el('content'),step.explain);
      return;
    }
    result=step.why;
  } else {
    if(op!=='do' || !studyVisit() || id!==step.id || Number(value)!==study.lab.index) return;
    const lab=structuredClone(study.lab),task=currentTask(lab);
    if(!performTask(lab,Number(value),answer===undefined?undefined:Number(answer))) {
      if(task.choices) guideAnswer(el('featureTip'),task.explain);
      else el('feedback').textContent='這一步沒成功，先回去看看小叮的筆記。';
      return;
    }
    if(currentTask(lab)) {
      if(!saveDrill(session,unit,lab,write)) return studyWriteError();
      study.lab=lab;
      sound.play('pickup');
      return showPractice();
    }
    choice=lab;result=lab.feedback;
  }
  if(!completeLesson(session,unit.n,id,page,choice,write)) return studyWriteError();
  sound.play('pickup');
  study.feedback=result;
  study.lab=null;
  study.step=pendingLesson(session.hero,unit);
  if(study.phase==='work') {
    ui.note(result || '完成 · '+step.title);
    return display('');
  }
  if(study.phase==='report' && !study.step) study.phase='finish';
  if(page==='course') refreshPanel(page);
  else returnToParent();
}
function studyWriteError() {
  el('feedback').textContent='無法儲存這一步。可再試一次，或先返回遊戲檢查儲存狀態。';
  el('confirm').hidden=false;
  el('confirm').disabled=false;
  el('confirm').textContent='返回遊戲';
}
function openSubpage(name) {
  if(name===page || !guideMenu(openingGuide(state),name)) return;
  const index=parents.findIndex(item=>item.page===name);
  // 裝備和工坊可以互相前往，回到已開過的上層時避免循環。
  if(index>=0) {
    parents.length=index+1;
    return returnToParent();
  }
  parents.push({page,scroll:el('content').scrollTop});
  display(name);
}
function returnToParent(message='') {
  const previous=parents.pop();
  display(previous?.page??(page==='attributes'?'character':''),message);
  if(previous) el('content').scrollTop=previous.scroll;
}
function dismissPage() {
  if(state.dead || page==='arrival') return;
  if(study.phase && studyVisit()) return display('');
  if(page==='review') return display(reviewPlan.from);
  if(page==='recreate') return display('character');
  returnToParent();
}

function display(name,message='',review=null) {
  if(match && name==='pause') name='duelPause';
  if(match && name && !['duelPause','contract','provisions'].includes(name)) return;
  reviewPlan=review;
  supplyAction=null;fitting=null;gearPanel=null;spiritDemo=null;
  if(!state.dead && !exploring(state.hero) && !state.travel) name='arrival';
  if(name && !(name==='course' && study.phase) && !guideMenu(openingGuide(state),name)) return;
  if(name==='build' && !inside(state.hero)) {name='home';ui.note('回到電梯後可自由建造');}
  if(!name) {bagSize='one';study.phase='';study.preview=null;}
  walkingTo=null;page=name; controls.clear();farmPreview=null;
  el('confirm').hidden=false;
  modal.classList.toggle('practicing',studyVisit());
  if(studyVisit()) return showPractice();
  study.lab=null;
  if(page!=='contract') contractRequest='';
  if(!page || page==='arrival' || page==='dead') parents.length=0;
  allocation=page==='attributes'?state.hero.attributes:null;
  if(page) {
    if(Object.hasOwn(talentPages,page)) state.hero.talent.read=state.hero.talent.seq;
    if(page==='map' && !state.floor.tutorial && !state.floor.arena) finishFieldStep(state,'scan');
    persist();refreshPanel(page,message,review?.plan??(livingDemo && page==='farm'?2:null));
    if(!modal.open) modal.showModal();
    if(page==='shop' || page==='materials') supplyAction=setupSupplyShop(state,page,el('content'),save.write,()=>sound.play('bank'));
    if(page==='studio') supplyAction=setupStudio(state,el('content'),save.write,()=>sound.play('bank'));
    if(page==='fashion') fitting=setupFashion(state,save.write,()=>sound.play('bank'));
    if(page==='gear') gearPanel=setupEquipment(state,save.write,()=>sound.play('bank'));
    if(page==='build') setupEditor(state,persist,view.farmLayout);
    // 尚未選職業或分支時，先聚焦可選項目，避免 Enter 開啟清除帳號。
    const focus=page==='course'?el('content').querySelector('.studyGo,.studyChoices button'):page==='arrival' && el('confirm').disabled?
      el('content').querySelector('input[name="job"],[data-act^="route-"]'):el('confirm');
    focus?.focus({preventScroll:true});
  } else {
    view.sync(activeState());
    modal.close(); el('screen').focus();
  }
}
function toggleMenu(name) {
  if(save.retired || story.open || el('accountDialog').open) return;
  if(match) {
    if(name==='pause') return page?display(''):display('duelPause');
    if(!page && (name==='inventory'||name==='provisions')) return display('provisions');
    return;
  }
  if(page==='course' || studyVisit()) {
    if(name==='pause') dismissPage();
    return;
  }
  if(name==='aid' && openingGuide(state) && !gridPower(state.elevator)) {
    const msg=firstAid(state,'crank',save.write);
    return ui.note(msg || '先回到艙內手搖復電');
  }
  if(name==='inspect') {
    if(!page && guildTarget(state)) return controls.tap('door');
    if(!shopAtHero(state) && !contextTarget(state)) return;
  }
  const guide=playerGuide();
  if(guide?.phase && name!=='pause') {
    if(!page && guide.close && (name==='inspect' || name===guide.lesson?.page)) return meetErrand();
    return ui.note(guide.text);
  }
  if(!guideMenu(guide,name)) {
    ui.note('請先完成指引 · '+guide.text);
    return;
  }
  if(name==='pause' && page) return dismissPage();
  if(!state.dead && !state.travel && page!=='arrival') {
    parents.length=0;
    display(page===name?'':name);
  }
}
// 單選僅更新確認按鈕。就職前不寫入角色、技能或存檔。
modal.addEventListener('change',event=>{
  if(promotionDemo && page==='promotion' && event.target.id==='realmTier') {
    location.search='?training=promotion&tier='+event.target.value;
    return;
  }
  const choice=event.target;
  if(page!=='arrival' || state.hero.career.stage!=='job' || !choice.matches('input[name="job"]:checked')) return;
  const job=JOBS[choice.value];
  if(!job) return;
  el('confirm').textContent='確認就職 · '+job.name;
  el('confirm').disabled=false;
});
el('confirm').onclick=()=>{
  if(studyVisit()) return display('');
  if(page==='attributes') {
    if(commitAttributes(state,allocation,save.write)) return returnToParent('已分配屬性點數');
    return returnToParent('配點未儲存，已保留原屬性。請檢查儲存空間或其他分頁。');
  }
  if(page==='recreate') return display('character');
  if(page==='arrival') {
    const stage=state.hero.career.stage;
    const selection=modal.querySelector('input[name="job"]:checked');
    if(stage==='job' && !selection) return;
    const command=stage==='job'?'job-'+selection.value:stage==='talent'?'birth':'start';
    if(newArrival(state,command)) {
      sound.unlock();sound.play('arrive');persist();display(exploring(state.hero)?'':'arrival');
    }
    return;
  }
  if(state.dead && trialBar) return trialBar.retry();
  if(state.dead) {successor(state,Math.random,true);persist();ui.note('新角色已繼承電梯');}
  display('');
};
el('skipField').onclick=()=>{
  if(page || story.open || playerGuide() || !journeyAdvice(state)) return;
  muteFieldTips(state,true);
  persist();
  ui.note('引導機已休息，可在「生存嚮導」恢復');
};
modal.addEventListener('click',event=>{
  if(studyVisit() || page==='course') {
    const task=event.target.closest('button[data-act^="study-"]:enabled');
    if(task && event.detail<=1) studyCommand(task.dataset.act);
    return;
  }
  const size=event.target.closest('.bagSizes [data-size]');
  if(page==='inventory' && size) {
    bagSize=size.dataset.size;
    for(const b of size.parentElement.children) b.setAttribute('aria-pressed',String(b===size));
    return;
  }
  const group=event.target.closest('[data-group]');
  if(page==='domestic' && group) return filterDevices(el('content'),group.dataset.group);
  const button=event.target.closest('[data-act]');
  if(!button || button.disabled || state.dead) return;
  const cmd=button.dataset.act;
  if(cmd==='realm-start' && !match && (page==='promotion'||page==='verdict')) {
    match=beginPromotion(state);
    if(!match) return display('promotion');
    // 神域對戰隱藏探索頭像，將同一個補給按鈕暫時移回戰鬥量條。
    el('vitals').prepend(el('needs'));
    tick=0;el('game').classList.add('inRealm');el('realmHUD').hidden=false;
    display('');ui.note('萬靈神域　·　擊倒試煉師');sound.play('arrive');
    return;
  }
  if(match && cmd==='realm-leave' && page==='duelPause') return finishPromotion('leave');
  if(match && page==='provisions' && cmd.startsWith('meal-use-')) {
    const message=provisionAction(match.battle,cmd.slice(5),()=>true);
    return refreshPanel(page,message);
  }
  if(match && (page!=='contract' || cmd.startsWith('tab-'))) return;
  const guide=openingGuide(state);
  if(guide && (page!=='inventory' || cmd!==guideCommand(state,guide))) return;
  if(/^(bag|in|out)-/.test(cmd)) {
    if(event.detail<=1) moveBag(cmd,event.shiftKey?'all':bagSize);
    return;
  }
  if(cmd.startsWith('study-')) return studyCommand(cmd);
  if(emergencyDemo && ['aid','domestic'].includes(page) && cmd.startsWith('drill-')) {
    if(event.detail>1 || !advanceEmergencyTrial(state,cmd.slice(6))) return;
    if(!checkDeadline()) refreshPanel(page,cmd==='drill-haven'?'已抵達安全層 · 可以呼叫醫師':'已快轉日曆與病症時間');
    return;
  }
  if(['aid','domestic'].includes(page) && cmd.startsWith('aid-')) {
    if(event.detail>1) return;
    const message=firstAid(state,cmd.slice(4),save.write);
    if(message) sound.play('bank');
    refreshPanel(page,message || '操作未完成，已保留原狀。');
    return;
  }
  if(page==='help' && cmd.startsWith('track-')) {
    const host=el('content'),scroll=host.scrollTop;
    const expanded=[...host.querySelectorAll('details')].map(d=>d.open);
    toggleTrack(state,cmd.slice(6));
    refreshPanel(page);
    host.querySelectorAll('details').forEach((d,i)=>d.open=expanded[i]);
    host.scrollTop=scroll;
    host.querySelector('[data-act="'+cmd+'"]')?.focus({preventScroll:true});
    return;
  }
  if(cmd==='field-mute' || cmd==='field-resume') {
    muteFieldTips(state,cmd==='field-mute');
    persist();
    refreshPanel(page,cmd==='field-mute'?'引導機已休息，可在「生存嚮導」恢復':'已恢復引導機與實地提示');
    return;
  }
  if(cmd.startsWith('lesson-open-') && page==='help') {
    const id=cmd.slice(12);
    if(lessonAvailable(state,id)) openSubpage(id);
    return;
  }
  if(cmd.startsWith('lesson-read-')) {
    if(markLesson(state,cmd.slice(12),page)) {
      persist();showLessonCompletion(state);
      el('feedback').textContent='已完成此項功能指引。';
    }
    return;
  }
  if(cmd==='lesson-continue') {
    const next=nextLesson(state);
    parents.length=0;
    if(next) parents.push({page:'help',scroll:0});
    display(next?.id??'help');
    return;
  }
  if(['tree','contract','feeding'].includes(page) && state.hero.pack && !cmd.startsWith('tab-')) {
    if(event.detail>1) return;
    const current=activeState(),p=structuredClone(current.hero),[op,k]=cmd.split('-'),id=Number(k);
    let message='',success=false,cast;
    if(page==='tree'&&op==='learn') message=learnContract(p,k);
    if(page==='feeding'&&op==='feed') message=feedSpirit(p,k);
    if(page==='contract') {
      if(contractRequest) {
        const slot=bindingKeys.findIndex((_,n)=>equippedArt(p,n)===contractRequest);
        if(op!=='choose'||slot<0) return;
        success=!!beginArt(p,slot,(_,label,x,y,cue)=>{message=label;cast=cue;},{id});
      } else message=summonAction(p,op,id);
    }
    if(!message) return;
    const next={...current,hero:p};
    if(!match && !save.write(next)) {el('feedback').textContent='儲存失敗，操作未生效。';return;}
    // 指定夥伴或元素的技能要等存檔成功，才可播放。契約頁開著時動畫暫停。
    if(page==='contract' && !contractRequest) {
      const added=p.pack.units.filter(u=>u.out && !current.hero.pack.units[u.id].out);
      if(added.length) cast={key:'summon',x:p.x,y:p.y,xs:added.map(u=>p.x+u.dx)};
    }
    current.hero=p;
    if(match) match.opponent.floor.enemies=[p];
    if(cast) view.effect('place',undefined,undefined,cast);
    sound.play('bank');
    if(success) {display('');ui.note(message);return;}
    const box=el('content'),y=box.scrollTop;
    const expanded=[...box.querySelectorAll('[data-tier][open]')].map(d=>d.dataset.tier);
    refreshPanel(page,message,contractRequest);
    for(const d of box.querySelectorAll('[data-tier]')) d.open=expanded.includes(d.dataset.tier);
    box.scrollTop=y;
    return;
  }
  const birth=page==='arrival' && state.hero.career.stage==='talent';
  if(cmd.startsWith('attr-') && (birth || page==='attributes')) {
    const [,op,key]=cmd.split('-'),p=state.hero;
    const next=adjustAttributes(p,birth?p.attributes:allocation,key,op);
    if(!next) return;
    if(birth) {p.attributes=next;persist();}
    else {
      allocation=next;
      el('confirm').disabled=pointsLeft({...p,attributes:next})===pointsLeft(p);
    }
    const content=el('content'),top=content.scrollTop;
    content.innerHTML=attributeEditor(p,next);
    content.scrollTop=top;
    content.querySelector('[data-act="'+cmd+'"]')?.focus({preventScroll:true});
    return;
  }
  if(page==='gear' && cmd.startsWith('gear-')) {
    if(event.detail>1 && (cmd.startsWith('gear-wear-') || cmd.startsWith('gear-make-'))) return;
    return gearPanel.act(cmd.slice(5));
  }
  if(page==='craft' && cmd.startsWith('make-') && Object.hasOwn(EQUIP,cmd.slice(5))) {
    const id=cmd.slice(5);
    const ok=saveGear(state,id,true,save.write);
    if(ok) sound.play('bank');
    return refreshPanel(page,ok?EQUIP[id]+'已穿戴':'製作失敗，已保留材料與裝備。');
  }
  if(Object.hasOwn(shopSections,page) && cmd.startsWith('shop-tab-')) {
    const target=cmd.slice(9);
    if(target!==page && Object.hasOwn(shopSections,target)) {
      display(target);
      el('shopTabs').querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    }
    return;
  }
  if(supplyAction && cmd.startsWith('shop-')) {
    if(event.detail<=1) supplyAction(cmd);
    return;
  }
  if(page==='fashion' && cmd.startsWith('style-')) {
    if(event.detail>1 && (cmd.startsWith('style-pay-') || cmd==='style-wear')) return;
    return fitting.act(cmd.slice(6));
  }
  if(page==='character' && cmd==='recreate') return display('recreate');
  if(page==='recreate') {
    if(cmd!=='recreate-confirm' || event.detail>1) return;
    const next=prepareRecreation(state);
    if(!next) return display('character','目前無法重新創角，已保留原角色。');
    if(!save.write(next)) return display('character','存檔失敗，已保留原角色。請檢查儲存空間或其他分頁。');
    Object.assign(state,next);
    tick=0;
    view.sync(state);
    return display('arrival');
  }
  if(page==='arrival') {
    if(state.hero.career.stage==='route' && cmd.startsWith('route-') && newArrival(state,cmd)) {
      persist();refreshPanel(page);sound.play('pickup');
    }
    return;
  }
  if(page==='review') {
    const {plan,from}=reviewPlan;
    if(cmd==='back-gift') return display(from);
    if(cmd!=='accept-gift') return;
    const prior=state.hero.talent.seq;
    const result=applyTalent(state,plan);
    if(result) sound.play('bank');
    const last=state.hero.talent.log[0]||'';
    const note=state.hero.talent.seq>prior && last.startsWith('發現融合')?' · 有新融合可查看':'';
    if(from==='fusion' && parents.at(-1)?.page==='talents') parents.pop();
    return display(plan.key==='join'?'trials':'talents',(result||'狀態已改變，請重新選擇')+note);
  }
  if(cmd.startsWith('haven-')) {
    if(page!=='inspect' || event.detail>1) return;
    const message=havenAction(state,cmd.slice(6),save.write);
    if(message) sound.play('bank');
    return refreshPanel(page,message || '服務未完成，原有進度已保留。');
  }
  if(cmd.startsWith('care-')) {
    if(!['domestic','inspect'].includes(page) || event.detail>1) return;
    const target=page==='inspect'?contextTarget(state):null;
    if(page==='inspect' && !target?.cabin) return;
    const scroll=el('content').scrollTop;
    const tab=el('content').querySelector('[data-group][aria-pressed=true]')?.dataset.group;
    const message=useDevice(state,cmd.slice(5),save.write,target?.o.type);
    if(message) sound.play('bank');
    refreshPanel(page,message||'操作未完成，物資與狀態已保留。');
    if(tab) filterDevices(el('content'),tab);
    el('content').scrollTop=scroll;
    return;
  }
  if(cmd.startsWith('site-')) {
    if(page!=='inspect' || event.detail>1) return;
    if(cmd==='site-lift') {
      const target=contextTarget(state);
      if(!target || target.fixed || nearestItem(state)!==target.o) return;
      display('');controls.tap('moveItem');
      return;
    }
    if(cmd==='site-confirm') return refreshPanel(page,'拆解後無法還原。',true);
    const message=contextAction(state,cmd.slice(5),save.write);
    if(!message) return refreshPanel(page,'無法執行，已保留物資與進度。');
    sound.play('bank');
    if(cmd==='site-rain') return refreshPanel(page,message);
    display('');ui.note(message);
    return;
  }
  if(cmd.startsWith('meal-')) {
    if(event.detail>1 || !(page==='inventory' && cmd.startsWith('meal-use-') || ['provisions','kitchen'].includes(page)) || checkDeadline()) return;
    const message=provisionAction(state,cmd.slice(5),save.write);
    if(!message) return;
    if(!save.retired) sound.play('bank');
    const scroll=el('content').scrollTop;
    refreshPanel(page,message);
    el('content').scrollTop=scroll;
    return;
  }
  if(cmd.startsWith('farm-')) {
    if(page!=='farm' || event.detail>1) return;
    const selector=el('farmBay'),index=Number(selector?.dataset.index??1);
    if(selector && cmd.startsWith('farm-build-') && selector.valueAsNumber!==index) {
      el('feedback').textContent='請先按「定位」確認要施工的艙房。';
      return;
    }
    if(cmd==='farm-prev' || cmd==='farm-next' || cmd==='farm-go') {
      const target=cmd==='farm-go'?selector?.valueAsNumber:index+(cmd==='farm-prev'?-1:1);
      if(!Number.isSafeInteger(target) || target<1 || target>state.elevator.tier) {
        el('feedback').textContent='請輸入有效的擴建艙編號。';
        return;
      }
      return refreshPanel(page,'',target);
    }
    // 建造、投餵與收成一併存入家園，寫入失敗時沿用原庫存與進度。
    const next={...state,home:structuredClone(state.home)};
    const message=menuCommand(next,cmd);
    if(!message) return;
    if(!save.write(next)) return refreshPanel(page,'儲存失敗，已保留原有場地、物資與進度。',index);
    state.home=next.home;
    if(cmd.startsWith('farm-start-')) view.farmLayout(state.home,el('content').querySelector('.bayChoices')?.dataset.bay);
    sound.play('bank');
    return refreshPanel(page,message,index);
  }
  if(cmd.startsWith('tab-')) return openSubpage(cmd.slice(4));
  if(cmd.startsWith('review-') && Object.hasOwn(talentPages,page)) {
    const plan=previewTalent(state,cmd.slice(7));
    if(plan) display('review','',{from:page,plan});
    return;
  }
  const prior=state.hero.talent.seq;
  const message=menuCommand(state,cmd);
  if(!message) return;
  sound.play('bank');
  persist();
  if(guide || cmd==='recall') {display('');ui.note(message);}
  else refreshPanel(page,message+(state.hero.talent.seq>prior && state.hero.talent.log[0]?.startsWith('發現融合')?' · 發現天賦融合':''));
});
function finishPromotion(result) {
  verdict=result;
  if(result==='won') {
    verdict=settlePromotion(state,match,save.write)?'settled':'failed';
    if(verdict==='settled') sound.play('arrive');
  }
  match=null;tick=0;contractRequest='';
  el('portraitHUD').append(el('needs'));
  el('game').classList.remove('inRealm');el('realmHUD').hidden=true;
  view.sync(state);
  display(result==='leave'?'':'verdict');
}
el('secondary').onclick=()=>{
  if(parents.length || page==='attributes') return returnToParent();
  openSubpage(page==='pause'?'inventory':'pause');
};
modal.oncancel=e=>{
  e.preventDefault();
  dismissPage();
};
el('hint').onclick=()=>{
  const action=el('hint').dataset.action;
  if(action==='inventory' || action==='arts' || action==='inspect') toggleMenu(action);
  else controls.tap(action);
};
el('pinned').onclick=()=>{
  const topic=trackedLesson(state);
  if(topic) toggleMenu(topic.id);
};
el('fieldInstruction').onclick=()=>{
  const coach=journeyAdvice(state);
  if(!coach) return;
  if(coach.control==='door' || coach.control==='moveItem') controls.tap(coach.control);
  else toggleMenu(coach.page);
};
document.querySelectorAll('[data-menu]').forEach(b=>b.onclick=()=>toggleMenu(b.dataset.menu));
function suspend() {
  if(save.retired) return;
  walkingTo=null;controls.clear();persist();
  if(!page && !story.open && state.floor.started) display('pause');
}
window.addEventListener('blur',suspend);
window.addEventListener('pagehide',persist);
document.addEventListener('visibilitychange',()=>{if(document.hidden) suspend();});
let promotionRequested=false;
function emit(kind,message,x,y,cue,number) {
  if(kind==='promotion') {promotionRequested=true;return;}
  if(kind==='contract') {contractRequest=message;return;}
  ui.note(message);
  sound.play(kind==='critical'?'hit':kind);
  view.effect(kind,x,y,cue,number);
  if(kind!=='jump' && kind!=='swing' && kind!=='note') dirty=true;
}
function restartTrial(choice) {
  if(farmDemo) {
    const fresh=farmTrial();
    for(const key of Object.keys(state)) if(!Object.hasOwn(fresh,key)) delete state[key];
    Object.assign(state,fresh);
    view.farmLayout({});
  } else if(worldDemo) resetFieldTrial(state,choice);
  else if(practiceKind) resetHunterTrial(state,choice);
  else replaceTrial(state,choice);
  startCalendar(state);
  tick=time=0;
  display('');
  ui.note(farmDemo?'重新播種與投餵':worldDemo?'末日試玩 · 開門後前往補給站':practiceKind?'練習場已重置 · 開門迎戰':choice+' 轉已就緒 · 開門開始試演');
  persist();
}
const trialBar=courseDemo?{retry:()=>location.reload()}:promotionDemo?null:havenDemo?setupHavenBar(toggleMenu):(happinessDemo || furnitureDemo)?setupFurnitureBar(state,ui.note,happinessDemo):livingDemo?setupLivingBar(toggleMenu,studioDemo,domesticDemo):survivalDemo?setupSurvivalBar(state,toggleMenu):kitchenDemo?setupKitchenBar(toggleMenu):farmDemo?setupFarmBar(state,restartTrial,()=>toggleMenu('farm')):worldDemo?setupFieldBar(state,restartTrial):practiceKind?setupHunterBar(practiceKind,restartTrial):trial?setupTrialBar(state,restartTrial,ui.note):null;
// 即使開著選單、劇情、神域或剛從休眠恢復，也先結算現實時限。
function checkDeadline() {
  if(save.retired || !settleHealth(state,Date.now(),emit)) return false;
  if(match) {
    match=null;el('portraitHUD').append(el('needs'));
    el('game').classList.remove('inRealm');el('realmHUD').hidden=true;
  }
  story.close();
  if(el('accountDialog').open) el('accountDialog').close();
  tick=0;display('dead');
  return true;
}
document.addEventListener('click',event=>{
  if(checkDeadline()) {event.preventDefault();event.stopImmediatePropagation();}
},true);
document.addEventListener('visibilitychange',checkDeadline);
el('aidAlarm').onclick=()=>{
  if(match) return;
  if(studyVisit() || page==='course') {parents.length=0;display('aid');}
  else if(page!=='aid' && page!=='domestic') openSubpage('aid');
};
let lastSave=0;
function frame(now) {
  if(save.retired) return;
  checkDeadline();
  const dt=Math.min((now-prev)/1000,.1);prev=now;
  const talking=syncStory();
  if(!page && !talking) {
    time+=dt;tick+=dt;
    while(tick>=STEP && !state.dead) {
      const guide=playerGuide();
      const raw=controls.poll();
      if(walkingTo) {
        if(walkingTo.unit!==guide?.unit || walkingTo.phase!==guide?.phase || raw.axis || raw.down) walkingTo=null;
        else if(guide.close) raw.door=true;
        else if(guide.control==='down') raw.down=true;
        else raw.axis=guide.control==='right'?1:-1;
      }
      const inputFrame=guidedInput(guide,raw);
      if(guide?.phase && inputFrame.door) {meetErrand();break;}
      if(match) {
        const result=advancePromotion(match,inputFrame,emit);
        if(result) {finishPromotion(result);break;}
        view.advance(match.battle);
        tick-=STEP;
        if(contractRequest) {
          if(contractRequest==='summon') contractRequest='';
          tick=0;display('contract','',{plan:contractRequest});break;
        }
        continue;
      }
      if(inputFrame.door && shopAtHero(state)) {
        tick=0;display('inspect');break;
      }
      step(state,inputFrame,STEP,emit);
      if(promotionRequested) {
        promotionRequested=false;tick=0;display('promotion');break;
      }
      // 試演準備期不讓高耗魔夥伴因等待而被收回。
      if(trial && !state.floor.started && state.hero.pack) state.hero.pack.mp=maxMana(state.hero);
      view.advance(state);
      tick-=STEP;
      if(contractRequest && !state.dead && !state.travel) {
        if(contractRequest==='summon') contractRequest='';
        tick=0;display('contract','',{plan:contractRequest});break;
      }
      if(syncStory()) break;
    }
    if(!match && (dirty || now-lastSave>=1200)) {persist();lastSave=now;}
    if(state.dead) {tick=0;display('dead');}
    else if(!state.travel && !exploring(state.hero)) display('arrival');
  }
  const guide=playerGuide();
  const point=view.draw(activeState(),time,page || story.open?0:dt,tick/STEP,guide);
  story.render(now);
  trialBar?.sync?.();
  ui.update(activeState(),point,guide);
  approachButton.hidden=!point.post || !!page || story.open;
  if(!approachButton.hidden) {
    approachButton.style.left=point.post.x+'%';
    approachButton.style.top=point.post.y+'%';
    const label=(guide.close?'互動 · ':'走近並互動 · ')+guide.destination;
    if(approachButton.title!==label) {
      approachButton.title=label;
      approachButton.setAttribute('aria-label',label);
    }
  }
  const unit=courseEnabled && !match && !guide && !story.open?currentCourse(state):null;
  const button=el('resumeCourse');
  button.hidden=!unit;
  if(unit && button.dataset.floor!==String(unit.n)) {
    button.dataset.floor=unit.n;
    button.textContent='和小叮聊聊 · '+unit.title+'　›';
  }
  const realNow=Date.now();
  refreshCalendar(state,el,realNow);
  refreshHealth(state,el,realNow,!!(page || story.open || match),studyVisit());
  if(match) refreshRealm(match);
  if(page==='kitchen') drawHearth(el('fireplace').getContext('2d'),!!(studyVisit()?study.lab.s:state).home.hearth,now/1000);
  farmPreview?.(now/1000);
  fitting?.draw(now/1000);
  spiritDemo?.(now);
  requestAnimationFrame(frame);
}
view.sync(state);
persist();
if(state.dead) display('dead');
else if(bagDemo) display('inventory','試演不存檔 · 試著把木材存入電梯箱，再取出飲用水。');
else if(emergencyDemo) display('domestic','獨立試演 · 先用兩劑解毒，手搖復電，修理洗衣機，再試試睡眠與治療。');
else if(promotionDemo) display('promotion');
else if(domesticDemo) display('domestic','試演不存檔 · 先用木材發電、替飲水機注水，再試試洗衣和淋浴。');
else if(studioDemo) display('studio');
else if(happinessDemo) ui.note('按 F 安置沙發，幸福度達 20 · 按 X 放鬆，按 T 擴建');
else if(furnitureDemo) ui.note('按 X 搜索沙發，按 F 搬起 · 往左回電梯或點上方回艙');
else if(tastingDemo) display('provisions','試吃看看 · 漢堡和可樂都能提升心情，試演不寫入正式存檔');
else if(haulDemo) ui.note('按 F 搬起泡麵箱，往左回電梯 · 按 B 查看補給');
else if(livingDemo) ui.note('點頭頂提示或按 X 取水 · 左側有床鋪與冰箱，開門往右可搜索');
else if(survivalDemo) display('provisions','出艙後水分只夠 8 秒。備糧或往右拾取水和三明治，補足後回艙。');
else if(kitchenDemo) display('kitchen','獨立試演 · 材料已備妥，不讀寫正式進度');
else if(!state.dead && !state.travel && !exploring(state.hero)) display('arrival');
else if(!havenDemo && state.floor.started && !state.dead && !state.travel && !syncStory()) display('pause');
requestAnimationFrame(frame);
