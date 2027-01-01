import { reaperTier } from './reaper-data.js';
import { readDevice, actionDeck } from './action-deck.js';
import { gameKey } from './action-keys.js';
import { gameWindows, softWindow } from './window-desk.js';
import { releaseBuffer, strikeLevel } from './handling.js';
import { changePartner } from './partners.js';
import { provisionReason } from './kitchen.js';
import { provisions } from './provision-data.js';
import { saveGear } from './workshop.js';
import { brokerSite } from './recycling.js';
import { courtPreview } from '../assets/regal-ride.js';
import { courtOrder } from './sovereign.js';
import { adamSpec } from './adam-data.js';
import { keepSoul } from './legion.js';
import { graveField } from './legion-battle.js';
import { horizonTrial } from './horizon-trial.js';
import { createHorizon } from './horizon-ui.js';
import { advanceLodging, careAlert, careCount } from './resident-care.js';
import { knockCabin, stepCabinVisit, visitHint } from './cabin-visit.js';
import { advanceUprising, counterRebel } from './uprising.js';
import { changeLodging } from './lodging.js';
import { frontierPerson, frontierUnlocked } from './horizon.js';
import { quickNavigation, syncFrontierHud } from './quick-menu.js';
import { setupPartners } from './partner-ui.js';
import { setupBroker } from './broker-ui.js';
import { metroAwake } from './metro.js';
import { finishRevival } from './revival.js';
import { revivalPanel, revivalClock } from './revival-ui.js';
import { signalBadge } from './anomaly-ui.js';
import { signalAction } from './anomaly.js';
import { paintRadio } from '../assets/anomaly-art.js';
import { MEDIUM, prayerName } from './divine-data.js';
import { setupGodBar, maskCommand, labMask, incensePanel } from './divine-ui.js';
import { paintMasks } from '../assets/divine-art.js';
import { drawPost } from '../assets/outpost-art.js';
import { quartersRoster, lastQuarters, quartersRest, greetResident } from './quarters.js';
import { drawQuarters } from '../assets/quarters.js';
import { canVisitPost, campAction } from './outpost.js';
import { echoAction } from './echo.js';
import { fitLabSet, deployLab } from './lab-options.js';
import { setupLegion } from './reaper-controls.js';
import { reaperTrial, setupReaperTrial } from './reaper-trial.js';
import { learnReaper } from './reaper-data.js';
import { rankLife } from './talents.js';
import { shrineSoundCue } from '../assets/divine-audio.js';
import { bloodCue } from '../assets/blood-audio.js';
import { readBlood } from './blood-state.js';
import { learnBlood, bloodCap } from './blood-data.js';
import { bloodTrial, setupBloodTrial } from './blood-trial.js';
import { learnAssassin } from './assassin-data.js';
import { assassinTrial, setupAssassinTrial } from './assassin-trial.js';
import { learnBow } from './bow-data.js';
import { bowTrial, setupBowTrial } from './bow-trial.js';
import { combatLab, selectLabBuild, beginLabRun, recordLabFrame, finishLabRun } from './combat-lab.js';
import { labPanel, refreshLabClock } from './combat-lab-ui.js';
import { tierKeyboard } from './skill-tiers.js';
import { bindRoute } from './blade-combo.js';
import { timeStop } from './blade-end.js';
import { learnSword } from './sword-tree.js';
import { swordTrial } from './sword-trial.js';
import { setupSwordBar } from './sword-ui.js';
import { summonLevel } from './summon-data.js';
import { trainSword } from './sword.js';
import { noteAction, noteAnswer, notePrompt } from './quest-notes.js';
import { courseTrial } from './course-trial.js';
import { fieldErrand, commitErrand, restoreErrand, trackChapter, workTarget } from './errand.js';
import { errandStories } from './errand-data.js';
import { inspectFusion, relayX } from './quest-puzzles.js';
import { beginWalk, advanceWalk, travelButton, travelAtDoor, questInteraction } from './quest-route.js';
import { contactFor, questReply } from './quest-contact.js';
import { questContract } from './quest-field.js';
import { paintQuestFace, questTip } from './quest-ui.js';
import { courseFor } from './course-progress.js';
import { guideName } from './guide-talk.js';
import { commitChest } from './inventory.js';
import { bindItemTips } from './item-tip.js';
import { paintBag, setupBag, filterBag } from './inventory-ui.js';
import { startCalendar } from './calendar.js';
import { beginPromotion, advancePromotion, settlePromotion } from './promotion.js';
import { paintRaidPreview } from '../assets/raid-fx.js';
import { raidTier, beginRaid, advanceRaid, recordRaidVictory, settleRaid } from './raid.js';
import { raidRooms } from './raid-rooms.js';
import { changeRaidKey } from './raid-card.js';
import { raidPanel, refreshRaid } from './raid-ui.js';
import { promotionTrial, raidTrial } from './promotion-trial.js';
import { promotionPanel, refreshRealm } from './promotion-ui.js';
import { guildTarget } from './guild.js';
import { drawForgeShelf, setupCardOrder } from './haven-ui.js';
import { bindWorldFocus, sharedWorld, worldMenu } from './shared-play.js';
import { connectAdam } from './world-adam.js';
import { newPartners } from './partners.js';
import { metroRoute } from './metro.js';
import { warpMount } from './mount-travel.js';
import { setupMetro } from './metro-ui.js';
import { metroTrial } from './metro-trial.js';
import { coopLocation,saveCoopLocation } from './coop-profile.js';
import { setupCoop } from './coop.js';
import { setupFriends } from './friends.js';
import { setupPlaza } from './plaza-ui.js';
import { plazaTrial, havenTrial, setupHavenBar, bazaarTrial, setupBazaarBar, returnTrial, setupReturnBar } from './haven-trial.js';
import { havenAction, shopAtHero } from './haven.js';
import { settleHealth } from './game.js';
import { bindOrders, orderAmount } from './order-ui.js';
import { firstAid, antidoteQuote } from './first-aid.js';
import { refreshHealth } from './first-aid-ui.js';
import { gridPower } from './grid.js';
import { drawDevices, filterDevices } from './domestic-ui.js';
import { useDevice, claimClinicKit } from './domestic.js';
import { assemblyTrial, bagTrial, advanceEmergencyTrial, emergencyTrial, domesticTrial, studioTrial, livingTrial, setupLivingBar, furnitureTrial, happinessTrial, setupFurnitureBar } from './living-trial.js';
import { contextAction, contextTarget } from './living.js';
import { provisionAction } from './kitchen.js';
import { kitchenTrial, setupKitchenBar, survivalTrial, setupSurvivalBar } from './kitchen-trial.js';
import { drawHearth } from '../assets/hearth.js';
import { toggleTrack, trackedLesson, journeyAdvice } from './navigation.js';
import { widths } from './building.js';
import { setupFarmPreview } from './farm-ui.js';
import { farmTrial, setupFarmBar } from './farm-trial.js';
import { guideDrone } from '../assets/navigation.js';
import { avatar } from '../assets/actors.js';
import { riftTrial, riftControls } from './rift-trial.js';
import { setupZero } from './zero-control.js';
import { zeroTrial, fieldTrial, resetFieldTrial, outpostTrial, signalTrial } from './disaster-trial.js';
import { setupFieldBar } from './disaster-ui.js';
import { hunterTrial, trialHunterKey, resetHunterTrial } from './hunter-trial.js';
import { setupTrialBar, setupHunterBar } from './trial-ui.js';
import { readyTrial, trialStore, replaceTrial } from './contract-trial.js';
import { drawContractFaces } from './contract-ui.js';
import { learnContract, summonAction, feedSpirit, maxMana } from './contract.js';
import { beginArt, equippedArt, prayerSlot } from './careers.js';
import { bindingKeys } from './skill-bar.js';
import { drawSpiritDemo } from '../assets/spirit-demo.js';
import { setupSpiritDemo } from './summon-ui.js';
import { lessonAvailable, markLesson, nextLesson } from './field-guide.js';
import { finishFieldStep, muteFieldTips } from './field-progress.js';
import { showLessonTip, showLessonCompletion } from './field-guide-ui.js';
import { currentStory, turnStory } from './story.js';
import { setupStory } from './story-ui.js';
import { resumePractice } from './practice.js';
import { adjustAttributes } from './attributes.js';
import { attributePlan, editAllocation, saveAllocation, canAllocate, resetPrice } from './attribute-plan.js';
import { attributeEditor } from './attribute-ui.js';
import { JOBS, selectableJobs } from './careers.js';
import { setupEquipment } from './equipment-ui.js';
import { takeAssembly } from './assembly.js';
import { assemblyStart, editAssembly, bindAssemblyDrag, redrawAssembly } from './assembly-ui.js';
import { paintAssembly } from '../assets/assembly-icons.js';
import { EQUIP, RECIPES } from './workshop.js';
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
import { BASE, STEP } from './data.js';
import { start, step, successor, nearestItem, revisitFloor } from './game.js';
import { setupFirstSteps } from './first-steps.js';
import { setupAudition } from './audition.js';
import { makeView } from './view.js';
import { storage } from './save.js';
import { setupAccount } from './account-ui.js';
import { input, audio } from './controls.js';
import { panel, menuCommand, titles } from './menus.js';
import { openingGuide, guideCommand, guidedInput, guideMenu } from './guide.js';
import { hud, el, refreshCalendar } from './hud.js';
import { launchBeta, paintBetaCity } from './beta-ui.js';
import { openBetaPassword } from './beta-password.js';
import { paintVisuals } from './visual-ui.js';
import { fieldPanels } from './field-panels.js';

// 公開站與離線檔都由入口決定何時啟動。下載本體不會自行讀檔或重複註冊遊戲迴圈。
export const gameRuntime={startAdventure,paintBetaCity,openBetaPassword,
  launchBeta:(api,host,welcome,onFailure)=>launchBeta(api,host,welcome,cloud=>{
    try{startAdventure(cloud);}catch{onFailure('START');}
  })};

function startAdventure(cloud=null) {
const ui=hud(avatar,cloud);
const view=makeView(el('screen'));
const sound=audio(el('sound'),el('waves'));
const params=new URLSearchParams(location.search);
const training=params.get('training');
const horizonDemo=training==='horizon';
const courseDemo=training==='course';
const practiceKind=training==='monsters'?trialHunterKey(params.get('foe')):null;
// 保留改名前分享的試演、轉階及副本網址。
const bladeAliases=['blade','swordsman'];
const swordDemo=bladeAliases.includes(training),swordGuest=bladeAliases.includes(params.get('job'));
const auraDemo=params.get('start')==='aura' && params.get('army')!=='full';
const reaperDemo=training==='reaper',reaperGuest=params.get('job')==='reaper',fullArmy=params.get('army')==='full';
const bloodDemo=training==='blood',bloodGuest=params.get('job')==='blood';
const shadowDemo=training==='assassin',shadowGuest=params.get('job')==='assassin',chainDemo=params.get('mode')==='chain';
const bowDemo=training==='archer',bowGuest=params.get('job')==='archer',bowFull=params.get('build')!=='manual';
const trialJob=reaperGuest?'reaper':bloodGuest?'blood':shadowGuest?'assassin':bowGuest?'archer':swordGuest;
const fullBlade=reaperGuest || bloodGuest || shadowGuest || bowGuest?bowFull:params.get('build')==='full';
const promotionDemo=training==='promotion';
const lab=training==='compare'?combatLab(params.get('job')==='summoner'):null;
if(lab && ['possession','burst'].includes(params.get('build'))) selectLabBuild(lab,params.get('build'));
const raidDemo=training==='raid' || !!lab;
const havenDemo=training==='haven',bazaarDemo=havenDemo && params.get('start')==='bazaar';
const portDemo=havenDemo && params.get('start')==='plaza';
const returnDemo=havenDemo && params.get('start')==='return';
const livingDemo=training==='living',haulDemo=livingDemo && params.get('start')==='haul';
const recycleDemo=livingDemo && params.get('start')==='recycle';
const assemblyDemo=recycleDemo || livingDemo && params.get('start')==='craft';
const bagDemo=livingDemo && params.get('start')==='bag';
const emergencyDemo=livingDemo && params.get('start')==='emergency';
const domesticDemo=emergencyDemo || livingDemo && params.get('start')==='domestic';
const studioDemo=livingDemo && params.get('start')==='studio';
const tastingDemo=livingDemo && params.get('start')==='mood';
const happinessDemo=livingDemo && params.get('start')==='happiness';
const furnitureDemo=livingDemo && params.get('start')==='furniture';
const survivalDemo=training==='survival',kitchenDemo=training==='kitchen';
const worldDemo=training==='worlds',farmDemo=training==='farm';
const outpostDemo=training==='outpost';
const signalDemo=training==='signals';
const zeroDemo=training==='zero';
const riftDemo=training==='rift';
const adamDemo=training==='adam';
const trial=horizonDemo || adamDemo || riftDemo || zeroDemo || signalDemo || outpostDemo || reaperDemo || bloodDemo || shadowDemo || bowDemo || swordDemo || courseDemo || raidDemo || promotionDemo || havenDemo || livingDemo || survivalDemo || kitchenDemo || farmDemo || worldDemo || practiceKind || training==='summoner'?trialStore():null;
const save=storage(()=>trial??cloud?.store??localStorage,msg=>{
  el('storage').hidden=false;
  el('storage').textContent=msg;
});
if(lab && bowGuest && (!params.has('build') || params.get('build')==='sun')) selectLabBuild(lab,'sun');
if(lab && shadowGuest) selectLabBuild(lab,params.get('build')==='swarm'?'swarm':'list');
if(lab && reaperGuest) selectLabBuild(lab,'abyss');
if(lab && ['medium','divine'].includes(params.get('job'))) {
  selectLabBuild(lab,'divine');
  lab.refill=params.get('loop')==='1';
  labMask(lab.state.hero,params.get('god')??'wukong',Number(params.get('form')??1));
}
if(lab && bloodGuest) selectLabBuild(lab,params.get('build')==='royal'?'royal':'moon');
const state=horizonDemo?horizonTrial():adamDemo?metroTrial(params):portDemo?plazaTrial(params.get('stairs')==='1'):riftDemo?riftTrial(params):zeroDemo?zeroTrial(params.get('stage'),params.get('core')):signalDemo?signalTrial(params.get('event')):outpostDemo?outpostTrial():lab?lab.state:reaperDemo?reaperTrial(params.get('tier')??9,bowFull,fullArmy,auraDemo):bloodDemo?bloodTrial(params.get('tier')??9,bowFull,params.get('start')==='job'):shadowDemo?assassinTrial(params.get('tier')??9,bowFull,params.get('start')==='job',chainDemo):bowDemo?bowTrial(params.get('tier')??9,bowFull,params.get('start')==='job'):swordDemo?swordTrial(params.get('tier'),params.get('start')==='job',fullBlade,params.get('start')==='dojo'):courseDemo?courseTrial(params.get('floor'),params.get('desk')==='1'):raidDemo?raidTrial(params.get('tier'),params.get('set'),trialJob,fullBlade):promotionDemo?promotionTrial(params.get('tier'),trialJob,fullBlade):returnDemo?returnTrial():bazaarDemo?bazaarTrial(params.get('job'),params.get('revive')==='1',Number(params.get('floor'))):havenDemo?havenTrial(params.get('start')==='guild',params.get('start')==='forge'):assemblyDemo?assemblyTrial(recycleDemo):bagDemo?bagTrial(params.get('stacks')==='1'):emergencyDemo?emergencyTrial():domesticDemo?domesticTrial():studioDemo?studioTrial():happinessDemo?happinessTrial():furnitureDemo?furnitureTrial():livingDemo?livingTrial(haulDemo,tastingDemo):survivalDemo?survivalTrial():kitchenDemo?kitchenTrial():farmDemo?farmTrial():worldDemo?fieldTrial(params.get('world'),17,params.get('tier')??0,params.get('start')==='room'):practiceKind?hunterTrial(practiceKind):trial?readyTrial(params.get('tier')):save.read() || start(Math.random,true);
const rideTrial=trial && params.has('ride') && (training==='summoner' || reaperDemo);
if(rideTrial){
  const p=state.hero,id=Number(params.get('ride'));
  Object.assign(state.floor,{open:true,started:true,aperture:1,ledges:[],blocks:[],enemies:params.get('fight')==='1'?state.floor.enemies:[]});
  p.x=410;p.dir=1;
  if(p.pack && p.pack.units[id]){
    for(const u of p.pack.units)if(u.out && u.id!==id)summonAction(p,'off',u.id);
    if(!p.pack.units[id].out)summonAction(p,'on',id);
    summonAction(p,'saddle',id);
  }else if(p.legion){
    p.legion.souls=[];
    for(const r of p.legion.rows)r.out=false;
    if(id===4 && reaperTier(p)===9){
      keepSoul(p,adamSpec());courtOrder(p,'merge');
      Object.assign(graveField(p,state.floor),{raised:0,riseTime:2.3});
    }
    courtOrder(p,'seat',id);
  }
}
const partnerDemo=!!trial && (bazaarDemo || worldDemo || havenDemo || adamDemo) && params.get('partners')==='1';
if(partnerDemo){
  Object.assign(state.home,{elevatorCoins:200000,wood:125,gear:47});
  state.hero.owned.blade=state.hero.owned.boots=true;
  state.elevator.metropolis??=metroAwake();
  state.hero.metroChart=10;
}
startCalendar(state);
resumePractice(state);
const modal=el('modal');
if(trial) {
  el('clearAccount').disabled=true;
  el('normalGame').href=location.href.split(/[?#]/)[0];
  el('normalGame').hidden=false;
}
else if(!cloud) setupAccount(state,save);
let match=null,verdict='',raidReport=null,raidChoice={deep:raidDemo && params.get('deep')==='1'};
if(lab) {
  lab.deep=raidChoice.deep;
  if(lab.state.hero.legion && fullArmy) deployLab(lab,'mix',30900);
}
const demoTier=state.hero.legion || state.hero.blood || state.hero.assassin || state.hero.bow || state.hero.swordplay?summonLevel(state.hero.rank).tier:state.hero.pack?.tier;
const activeState=()=>match?.battle??state;
const syncWorldMenu=worldMenu(document.querySelector('header [data-menu="pause"]'));
let friends=null,coop=null;
const liveWorld=()=>coop?.active?!coop.raid&&!match:sharedWorld(state,cloud,match);
const writePersonal=save.write;
save.write=next=>{
  if(!writePersonal(next))return false;
  coop?.changed(next);
  return true;
};
const here=()=>coopLocation(state,coop?.scene);
const saveHere=next=>saveCoopLocation(state,coop?.scene,next,save.write);
function menuState(name){
  if(match || !coop?.scene)return activeState();
  if(name==='inspect' && shopAtHero(here()))return here();
  if(name==='inventory' || name==='inspect' || name==='map')return {...here(),elevator:coop.scene.elevator};
  if(name==='promotion' || name==='verdict')return here();
  return state;
}
function overlayOpen(){
  return !!(page || story.open || friends?.busy || cloud?.locked || el('accountDialog').open || plaza.busy() || cityUI.busy());
}
let page='', tick=0, time=0, prev=0, dirty=true;
const controls=input(toggleMenu,key=>{
  if(coop?.active)return !overlayOpen() && !coop.down && !coop.panelOpen && !(cabinVisit && !cabinVisit.entered);
  if(page || friends?.busy || story.open || state.dead || state.travel) return false;
  const guide=playerGuide();
  return !guide || key===guide.control;
},sound,key=>{
  if(coop?.raid)return false;
  if(key!=='fifth' || !prayerSlot(activeState().hero,4))return false;
  if(!godBlocked()){
    sound.unlock();
    godCommand('pray');
  }
  return true;
});
function persist() { const ok=save.write(state);dirty=false;return ok; }
const courseEnabled=!trial || courseDemo;
const study={unit:null,phase:''};
const introView=setupFirstSteps(state,courseEnabled,!!trial);
if(courseEnabled) restoreErrand(state);
// 首趟保留單一步驟鎖定。其後只追蹤目標，戰鬥、急救、撤離都可以照常操作。
function openingLock() {
  if(coop?.active)return null;
  const first=openingGuide(state);
  // 略過教學只取消起步帶路。已接委託保留交件，緊急撤回仍優先。
  if(first?.step && introView.skip() && !(first.step===6 && state.hero.commission===1))return null;
  return first;
}
function playerGuide() {
  const first=openingLock();
  if(!first || !courseEnabled || match || !el('storage').hidden) return first;
  return fieldErrand(state,first)??first;
}
function missionCue() {
  return !coop?.active && courseEnabled && !match && !openingGuide(state) && el('storage').hidden?fieldErrand(state,null):null;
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
  if(introView.quiet()){
    el('guideAside').hidden=true;
    story.close();return false;
  }
  const guide=playerGuide();
  const scene=currentStory(state,guide);
  const aside=el('guideAside'),inline=scene && asides.has(scene.id);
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
let cabinVisit=null;
let residentsInView=[],doorRoom=0,nextCareBadge=0;
const hatchButtons=[el('quartersDoor')];
const careTrial=horizonDemo && ['quarters','care','door','thirst','lethal'].includes(params.get('panel'));
if(careTrial){
  Object.assign(state.home,{food:12,water:12});
  if(params.get('panel')!=='care'){
    changeLodging(state,'open-1',()=>true);
    const visitDemo=params.get('panel')==='door';
    changeLodging(state,visitDemo?'move-2-0':'move-1-0',()=>true);
    if(params.get('panel')==='thirst')state.home.lodging.people[1].loyalty=100;
    if(params.get('panel')==='lethal'){state.hero.hp=8;state.hero.reviveCards=0;}
    state.hero.x=visitDemo?38:-64;
  }
}
let farmPreview=null,spiritDemo=null,contractRequest='';
let partnerAction=null,partnerGroup=0,tradeAction=null;
let supplyAction=null,allocation=null,reviewPlan=null,fitting=null,gearPanel=null;
// 只記本次選單的來源與捲動位置，不寫進角色存檔。
const parents=[];
const device=readDevice(trial);
view.configure(device.profile.effects);
const canConfigure=()=>!match&&!lab&&!coop?.raid&&!coop?.down&&!coop?.panelOpen&&!state.dead&&!state.travel&&!save.retired&&
  state.hero.career.stage==='play'&&!playerGuide()&&!story.open&&!friends?.busy&&!cloud?.locked&&!plaza.busy()&&!cityUI.busy()&&!el('accountDialog').open&&
  (!page||page==='pause'||softWindow(page));
const beltReady=()=>!page&&canConfigure()&&!timeStop(activeState().hero)&&!cabinVisit;
const desk=gameWindows(device,{
  state,page:()=>page,menu:toggleMenu,close:dismissPage,pin:()=>display(''),blocked:()=>!!(match||lab||openingLock()||state.dead||state.travel||state.hero.career.stage!=='play'),
  feedback:text=>{el('feedback').textContent=text;},
  wear:id=>{
    if(page!=='inventory'||checkDeadline())return;
    const ok=saveGear(state,id,false,save.write);
    if(ok)sound.play('bank');
    refreshPanel(page,ok?'已穿戴':'未能穿戴，原裝備保留');
  },
  meal:id=>{
    if(page!=='inventory'||checkDeadline())return;
    refreshPanel(page,provisionAction(state,'use-'+id,save.write)||provisionReason(state,'use-'+id)||'未使用');
  }
});
const deck=actionDeck(device,{
  hero:()=>state.hero,available:beltReady,configurable:canConfigure,menu:toggleMenu,showPause:()=>display('pause'),act:usePocket,
  page:()=>page,close:dismissPage,clear:controls.clear,play:sound.play,refreshPosition:desk.fit
});
const fieldUI=fieldPanels(device,{
  read:()=>here(),write:saveHere,play:sound.play,note:ui.note,
  allow:()=>!page && !cabinVisit && canConfigure(),
  ready:()=>{
    if(checkDeadline()||timeStop(activeState().hero)||coop?.busy&&!coop.active)return false;
    coop?.syncHero();return true;
  },
  detail:name=>display(name),quick:usePocket,bind:deck.bindItem
});
function usePocket(id){
  if(!beltReady()||checkDeadline())return;
  if(id==='kits'||id==='door'||id==='pickup'||id==='moveItem')return controls.tap(id==='kits'?'onlyKit':id);
  if(['gear','craft','inspect','map','provisions'].includes(id))return toggleMenu(id);
  coop?.syncHero();
  const p=state.hero;
  if(id==='ride'){
    if(!p.partners?.active){partnerGroup=3;return toggleMenu('partners');}
    const msg=changePartner(state,'ride',p.partners.active,save.write);
    return ui.note(msg || '請先放下物品、離開御座或復活坐騎');
  }
  if(id==='antidotes'){
    const ill=['infection','poison'].filter(k=>p.health[k]!=null);
    if(ill.length!==1)return toggleMenu('aid');
    return ui.note(firstAid(state,ill[0],save.write)||'請確認解毒劑存量');
  }
  if(!Object.hasOwn(provisions,id))return;
  if(!p[id])return ui.note('背包沒有'+provisions[id].name+'，請先回艙提領');
  const cmd='use-'+id,msg=provisionAction(state,cmd,save.write);
  if(msg)sound.play('bank');
  ui.note(msg||provisionReason(state,cmd)||'未使用');
}
function syncDeck(now,point){
  const visible=!page&&!state.dead&&!state.travel&&!match&&!lab&&!coop?.raid&&!coop?.down&&!coop?.panelOpen&&!story.open&&!friends?.busy&&
    !cloud?.locked&&!cityUI.busy()&&!plaza.busy()&&state.hero.career.stage==='play'&&!cabinVisit;
  deck.tick(state.hero,visible,now);desk.tick(visible,now,state.hero);
  fieldUI.tick(visible,now,point.x);
}
const quick=el('quickMenu'),scrollMemory=new Map();
let resumeStation=false;
const terminal=createHorizon(state,cloud,el('content'),save.write,{
  active:()=>page==='horizon' && !match && !save.retired,
  open:openSubpage,close:()=>display(''),sound:()=>sound.play('bank'),
  say:text=>{el('feedback').textContent=text;},
  revisit(n){
    if(coop?.active){display('');coop.command('revisit:'+n);return;}
    if(!revisitFloor(state,n,save.write)){el('feedback').textContent='無法出發，請確認電力與存檔。';return;}
    display('');emit('leave','回訪 '+n+'F');
  }
});
quick.onclick=e=>{
  const key=e.target.closest('[data-quick]')?.dataset.quick;
  if(!key || key===page || quick.hidden || terminal.busy || checkDeadline())return;
  toggleMenu(key);
};
quick.onwheel=e=>{
  if(quick.scrollWidth<=quick.clientWidth || Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  e.preventDefault();quick.scrollLeft+=e.deltaY;
};
const closeItemTip=bindItemTips(modal,desk.quickUse);
let bagSize='one',bagView={},assembly=null;
function changeAssembly(cmd){
  if(page!=='craft' || save.retired || state.dead || !editAssembly(assembly,cmd))return;
  el('feedback').textContent='';
  redrawAssembly(el('content'),state,assembly,cmd);
  followNote();
}
bindAssemblyDrag(el('content'),changeAssembly);
function moveBag(cmd,size) {
  if(page!=='inventory' || match || openingGuide(state) || save.retired || checkDeadline()) return;
  const root=el('content'),scroll=root.scrollTop;
  const suffix=cmd.startsWith('bag-') || size==='one'?'':'-'+size;
  const message=commitChest(state,cmd+suffix,save.write);
  if(message) sound.play('bank');
  refreshPanel(page,message || '無法轉移，物資仍在原處。');
  root.scrollTop=scroll;
  root.querySelector('[data-act="'+cmd+'"]:enabled')?.focus({preventScroll:true});
}
setupBag(el('content'),moveBag);
modal.addEventListener('input',e=>{
  if(page!=='inventory' || !e.target.matches('#bagFilter'))return;
  closeItemTip();
  filterBag(state,el('content'),bagView,e.target.value,bagSize);
});
// 在技能配置與技能樹間共用選頁。結束選單後再開，以角色當階為準。
let selectedSkillTier=null;
let audition;
function refreshPanel(...args) {
  renderMenu(...args);
  el('edition').classList.toggle('persistent',!!(liveWorld()||trial));
  if(trial && !liveWorld() && softWindow(page))el('editionText').textContent='試演 · 不存檔';
  desk.sync();deck.legends();
}
function renderMenu(...args) {
  audition?.close();audition=null;
  closeItemTip();
  quickNavigation(quick,page,state,!!(match || lab || playerGuide() || state.reviveAt));
  if(page==='dead' && state.reviveAt)return revivalPanel(state);
  const inRaid=page==='raid' || page==='raidResult' || page==='duelPause' && match?.battle.duel.raid;
  const special=inRaid || ['promotion','duelPause','verdict'].includes(page);
  const skills=page==='arts' || page==='tree';
  const root=el('content');
  const folds=skills && args[1]?[...root.querySelectorAll('[data-skill-fold][open]')].map(d=>d.dataset.skillFold):[];
  if(page==='legion') {
    panel(activeState(),'pause',args[1]);
    el('clearAccount').hidden=el('secondary').hidden=true;
    el('heading').textContent='亡靈殿堂';root.innerHTML=legionUI.render();
    el('confirm').hidden=false;el('confirm').textContent='返回戰場';return;
  }
  if(page==='quarters'){
    cabinVisit=stepCabinVisit(state,cabinVisit);
    args[2]={...(typeof args[2]==='object'?args[2]:{room:args[2]??doorRoom}),visit:cabinVisit};
  }
  panel(menuState(page),special?'pause':args[0],args[1],skills?selectedSkillTier:page==='course'?study:page==='attributes'?allocation:page==='outpost'?postSlot:page==='signal'?signalDemo:page==='craft'?assembly:page==='inventory'?bagView:args[2]);
  el('introOptions').hidden=true;
  if(page==='arrival'){
    if(introView.skip() && root.querySelector('.tripBrief p') && state.hero.career.stage==='ready')root.querySelector('.tripBrief p').textContent='搬回家具、擊倒練習怪，關門換樓就能選職。';
    if(state.hero.career.stage==='job')audition=setupAudition(root,makeView);
    if(el('birthPortrait')){
      const face=el('birthPortrait').getContext('2d');
      face.save();face.scale(1.6,1.6);guideDrone(face,20,20,22,0,40,1,false,null);face.restore();
      el('confirm').textContent='免費抽天賦';
    }
  }
  if(liveWorld()){
    el('editionText').textContent=coop?.active?
      (coop.guest?'好友世界 · 個人選單 · 不會暫停':'好友共闖 · 不會暫停'):'多人世界 · '+(state.hero.guild?'星港持續連線':'戰鬥中仍會受傷');
    if(coop?.guest && page==='home')el('editionText').textContent='自己的電梯 · 主人電梯請按「共闖」';
    if(page==='pause'){
      el('heading').textContent='多人選單 · 不會暫停';
      el('confirm').textContent='返回遊戲';
    }
  }else if(cloud) el('editionText').textContent+=' · 雲端內測';
  else if(!trial && location.protocol!=='file:' && (page==='arrival' || page==='pause')){
    const entry=document.createElement('a');
    entry.className='betaEntry';entry.href='?beta=1';entry.textContent='內測登入';
    el('editionText').append(' ',entry);
  }
  if(page==='horizon'){
    el('featureTip').hidden=el('shopTabs').hidden=true;
    el('secondary').hidden=!parents.length;
    if(parents.length)el('secondary').textContent='返回'+titles[parents.at(-1).page];
    if(trial)el('heading').textContent+=' · 試演不存檔';
    terminal.show(resumeStation);resumeStation=false;
    return;
  }
  if(page==='zero') return zeroUI.show();
  if(riftDemo && page==='pause') {
    riftControls(root,params);
    el('confirm').textContent='進入獵場';
    const pick=root.querySelector('.riftPick');
    for(const select of pick.querySelectorAll('select')) select.addEventListener('change',()=>{
      pick.dataset.pending='1';el('confirm').textContent='套用並重新挑戰';
    });
    el('heading').textContent='裂隙獵場';
  }
  for(const id of folds) root.querySelector('[data-skill-fold="'+id+'"]')?.setAttribute('open','');
  if(courseDemo) el('editionText').textContent+=' · 教學試演，不存檔';
  if(emergencyDemo && ['aid','domestic'].includes(page)) {
    el('content').insertAdjacentHTML('afterbegin','<div class="quick drillControls"><b>試演專用</b><button class="do" data-act="drill-hour">快轉 1 小時（遊戲 1 天）</button><button class="do" data-act="drill-three">快轉 3 小時（遊戲 3 天）</button><button class="do" data-act="drill-haven">模擬抵達安全層</button></div>');
  }
  if(page==='signal') {
    el('confirm').textContent='返回場景';
    if(signalDemo) el('signalCase').onchange=()=>{
      const link=new URL(location.href);
      link.searchParams.set('event',el('signalCase').value);
      location.href=link.href;
    };
  }
  if(page==='quarters'){
    doorRoom=Number(el('quarters').dataset.room);
    residentsInView=quartersRoster(state.home,doorRoom);
    if(careTrial){
      el('quarters').insertAdjacentHTML('afterbegin','<div class="quick careTrial"><small>試演不存檔</small><button class="do" data-act="berth-day"'+(careCount(state.home) && !Object.values(state.home.lodging.people).some(p=>p.rebel)?'':' disabled')+'>快轉一天 ›</button></div>');
    }
    el('confirm').textContent=parents.length?'返回':'回電梯';
  }
  if(page==='inspect') setupCardOrder(here(),root);
  if(page==='aid' || page==='domestic')bindOrders(root,(_,n)=>antidoteQuote(state,n));
  if(page==='domestic' || page==='inspect') drawDevices(el('content'));
  if(page==='craft') paintAssembly(root);
  if(page==='inventory'){
    const field=root.querySelector('#bagFilter');
    if(field)field.value=bagView.query??'';
    paintBag(root,bagSize);
  }
  if(page==='inspect') drawForgeShelf(el('content'));
  if(special) {
    const [heading,body,ok]=lab && inRaid?labPanel(lab,!!match):inRaid?raidPanel(state,page,raidReport,raidDemo,params.get('set'),match?.battle.duel??raidChoice):promotionPanel(here(),page,page==='promotion'?demoTier:verdict,promotionDemo);
    el('heading').textContent=heading;el('content').innerHTML=body;
    if(page==='duelPause' && inRaid && !lab && !match.battle.duel.result) root.insertAdjacentHTML('afterbegin',incensePanel(match.battle.hero));
    if(page==='raid' && el('raidPreview')) paintRaidPreview(el('raidPreview'),Number(el('raidPreview').dataset.tier??raidTier(state.hero)));
    el('confirm').textContent=ok;
    modal.dataset.page=page;
    drawContractFaces(el('content'));
  }
  if(state.hero.divine) paintMasks(root);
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
  delete el('featureTip').dataset.quest;
  if(!special && !match && page!=='course') showLessonTip(state,page,parents.at(-1)?.page==='help');
  if(parents.length && !['arrival','dead','review','recreate'].includes(page)) {
    el('secondary').hidden=false;
    const parent=parents.at(-1).page;
    el('secondary').textContent=parent==='pause'?(liveWorld()?'返回多人選單':'返回暫停選單'):'返回'+titles[parent];
  }
  if(lab && !match) {
    el('featureTip').hidden=true;
    if(page==='raid') {
      el('secondary').hidden=false;
      el('secondary').textContent='調整技能 · V';
    } else if(page==='attributes') {
      el('heading').textContent='試打配點 · '+(state.hero.divine?'請神使':state.hero.legion?'死靈君王':state.hero.blood?'噬血者':state.hero.assassin?'刺客':state.hero.bow?'弓箭手':state.hero.swordplay?'刀客':'召喚師');
      el('secondary').hidden=false;
      el('secondary').textContent='返回試打';
    } else {
      el('confirm').textContent='返回試打';
      if(!parents.length) el('secondary').hidden=true;
    }
  }
  if(page==='pause' && playerGuide()?.phase) el('secondary').hidden=true;
  if(page==='course') {
    el('featureTip').hidden=true;
    const n=study.unit.n;
    el('heading').textContent=(study.phase==='log'?'任務日誌　':'')+n+'F · '+errandStories[n].title+(courseDemo?'（試玩不存檔）':'');
    el('secondary').hidden=!parents.length;
    el('confirm').hidden=study.phase!=='log';
    el('confirm').textContent='回到關卡';
    const root=el('content');
    root.scrollTop=0;
    paintQuestFace(root,n);
    if(study.note) root.querySelector('.fieldNote[open]')?.scrollIntoView({block:'nearest'});
  } else if(!special && !match) {
    questTip(el('featureTip'),missionCue(),page,state);
    followNote();
  }
  introView.panel(page);
  paintVisuals(root,menuState(page),page==='map'?missionCue():null,avatar);
}
function followNote() {
  if(study.note && parents.at(-1)?.page==='course' && noteAction(state,study.note)?.page===page)
    notePrompt(state,study.note,el('featureTip'),el('content'));
}
function journalChapter(n) {
  const unit=courseFor(n);
  if(!unit || match || playerGuide()) return;
  Object.assign(study,{unit,phase:'log',note:null});
  if(page==='help') openSubpage('course');
  else display('course');
}
function availableHost(q) {
  if(q?.step && introView.focused())return null;
  return courseEnabled && !match && el('storage').hidden?contactFor(state,q):null;
}
function meetErrand(chat=false) {
  const current=playerGuide()??missionCue(),q=chat?availableHost(current):current;
  walkingTo=null;tick=0;
  if(!q?.close || page || match || save.retired || checkDeadline()) return;
  if(q.phase==='take') {
    if(!commitErrand(state,q.n,'take',save.write,q.id)) return ui.note('未能儲存，請再試一次');
    sound.play('pickup');
    return ui.note(q.id==='amber'?'樣本齊了 · 天賦結晶 +1':q.id==='found'?'找到隊員了！帶他回電梯':q.label+' · 已記入日誌');
  }
  Object.assign(study,{unit:q.unit,phase:q.phase});
  display('course');
}
// 點擊標記只代為移動。手動方向、攻擊、離開目標和危險狀態都能中止。
const approachButton=el('approach'),hostButton=el('questHost');
let walkingTo=null;
function approachQuest(chat=false) {
  const current=playerGuide()??missionCue(),q=chat?availableHost(current):current;
  if(page || story.open || !q || save.retired || match) return;
  if(q.close) return meetErrand(chat);
  if(chat && playerGuide()) return;
  if(travelAtDoor(state,q)) return controls.tap('door');
  if(state.hero.carry) return ui.note('先放下手中的家具');
  walkingTo=beginWalk(state,q);el('screen').focus();
}
approachButton.onclick=()=>approachQuest();
hostButton.onclick=()=>approachQuest(true);
el('resumeCourse').onclick=()=>{
  if(!page && !story.open) journalChapter(missionCue()?.n??state.hero.commission??Math.min(10,state.floor.n));
};
el('questAction').onclick=()=>{
  const q=missionCue();
  if(page || story.open || !q) return;
  if(walkingTo) {walkingTo=null;return;}
  if(q.control==='pickup') return controls.tap('pickup');
  if(q.page) return toggleMenu(q.page);
  if(travelButton(state,q)) approachQuest();
};
function questCommand(cmd) {
  const [,op,raw,id,value]=cmd.split('-'),n=Number(raw);
  if(save.retired || match || checkDeadline()) return;
  if(op==='return' && page==='fusion') return display('');
  if(op==='work') {
    const q=workTarget(missionCue());
    if(!q?.page || q.n!==n || q.page!==page || q.id!==id) return;
    if(id==='bench' && page==='craft')return changeAssembly('make-bench');
    if(!commitErrand(state,n,op,save.write,id,page,value)) {
      el('feedback').textContent=id==='pin' && value!==String(relayX(state.floor))?'這裡收不到訊號，對照電梯門起算的里程再選一次。':id==='wear'?'先在武器欄裝上鋼鋒短劍。':'無法完成。請確認材料、空位與儲存狀態。';
      return;
    }
    const next=missionCue();
    sound.play('bank');
    if(id==='mix' && !state.hero.health.poison && !state.hero.health.infection)
      return display('domestic','解毒劑已封裝 · 可以先練習清洗，也能直接回去交件。');
    if(id==='read' || next?.page===page) return refreshPanel(page,'已完成 · '+q.label);
    display('');ui.note(next?.text??'任務進度已更新');
    return;
  }
  if(page!=='course') return;
  if(op==='close') return display('');
  if((op==='try' || op==='reply') && study.phase==='log' && study.unit.n===n) {
    const t=study.unit.steps.find(o=>o.id===id);
    if(!t) return;
    if(op==='reply') {
      const answer=noteAnswer(t,Number(value));
      const box=el('content').querySelector('[data-act="'+cmd+'"]')?.closest('.fieldNote');
      if(answer && box) box.querySelector('[role="status"]').textContent='小叮　'+answer;
      return;
    }
    const next=noteAction(state,t);
    if(next?.page) {study.note=t;openSubpage(next.page);}
    return;
  }
  if(op==='track' && study.phase==='log' && study.unit.n===n) {
    if(!courseEnabled) {el('feedback').textContent='此試玩模式只提供筆記回顧。';return;}
    if(!trackChapter(state,n,save.write)) return;
    display('');ui.note('追蹤委託 · '+errandStories[n].title);
    return;
  }
  if(op==='log' && study.phase==='log') return journalChapter(n);
  const reply=questReply(state,study,cmd,save.write);
  if(!reply) return;
  if(reply.error) {el('feedback').textContent=reply.error;return;}
  if(reply.clue) {study.phase='clue';return refreshPanel(page);}
  if(reply.book) return journalChapter(reply.book);
  if(reply.page) return display(reply.page);
  if(reply.bank) sound.play('bank');
  display('');ui.note(reply.note);
}
function openSubpage(name,draft=null) {
  if(name===page || !guideMenu(openingLock(),name)) return;
  const index=parents.findIndex(item=>item.page===name);
  // 裝備和工坊可以互相前往，回到已開過的上層時避免循環。
  if(index>=0) {
    parents.length=index+1;
    return returnToParent();
  }
  parents.push({page,scroll:el('content').scrollTop,skillTier:selectedSkillTier,assembly});
  display(name,'',null,draft);
}
function returnToParent(message='') {
  const previous=parents.pop();
  resumeStation=previous?.page==='horizon';
  display(previous?.page??(page==='attributes'?'character':''),message,null,previous?.assembly);
  if(previous && (previous.page!=='arts' && previous.page!=='tree' || previous.skillTier===selectedSkillTier)) el('content').scrollTop=previous.scroll;
}
function dismissPage() {
  if(page==='zero' && zeroUI.back()) return;
  if(state.dead || page==='arrival') return;
  if(page==='review') return display(reviewPlan.from);
  if(page==='recreate') return display('character');
  returnToParent();
}

function display(name,message='',review=null,draft=null) {
  if(name && !page && coop?.active && !match && !coop.raid){
    coop.syncHero();
    if(coop.panelOpen)coop.command('panel');
  }
  if(lab && !match && (!name || name==='raid')) {
    name='raid';parents.length=0;selectedSkillTier=null;
  }
  if(match && name==='pause') name='duelPause';
  if(match && name && !['duelPause','contract','provisions','legion'].includes(name)) return;
  reviewPlan=review;
  partnerAction=tradeAction=null;
  supplyAction=null;fitting=null;gearPanel=null;spiritDemo=null;
  if(!state.dead && !exploring(state.hero) && !state.travel) name='arrival';
  if(name && !(name==='course' && study.phase) && !guideMenu(openingLock(),name)) return;
  if(name==='quarters' && !canVisitPost(state))return;
  if(name==='build' && !inside(state.hero)) {name='home';ui.note('回到電梯後可自由建造');}
  if(name==='horizon' && !frontierUnlocked(state))return;
  if(!name)scrollMemory.clear();
  else if(!quick.hidden && page)scrollMemory.set(page,el('content').scrollTop);
  if(!name) {bagSize='one';bagView={};study.phase='';study.note=null;}
  if(page==='zero' && name!=='zero') zeroUI.reset();
  if(name)fieldUI.reset();
  const soft=!match && !lab && !state.dead && !state.travel && softWindow(page) && softWindow(name) && !openingLock();
  if(page!==name){
    el('featureTip').classList.remove('wantHelp');
    if(!state.dead && !state.travel && !match && (page||name))sound.play(!name?'closeUI':page?'chooseUI':'openUI');
  }
  releaseBuffer(activeState().hero);
  walkingTo=null;page=name; controls.clear(soft);farmPreview=null;
  assembly=page==='craft'?(draft??assemblyStart(state)):null;
  el('confirm').hidden=false;
  if(page!=='contract') contractRequest='';
  if(!page || page==='arrival' || page==='dead') {parents.length=0;selectedSkillTier=null;}
  allocation=page==='attributes'?attributePlan(state,!!trial):null;
  if(page) {
    if(Object.hasOwn(talentPages,page)) state.hero.talent.read=state.hero.talent.seq;
    if(page==='map' && !state.floor.tutorial && !state.floor.arena) finishFieldStep(state,'scan');
    persist();refreshPanel(page,message,review?.plan??(page==='quarters'?doorRoom:livingDemo && page==='farm'?2:null));
    if(!modal.open) modal.showModal();
    if(page==='shop' || page==='materials') supplyAction=setupSupplyShop(state,page,el('content'),save.write,()=>sound.play('bank'));
    if(page==='studio') supplyAction=setupStudio(state,el('content'),save.write,()=>sound.play('bank'));
    if(page==='fashion') fitting=setupFashion(state,save.write,()=>sound.play('bank'));
    if(page==='partners')partnerAction=setupPartners(state,el('content'),save.write,ui.note,()=>{display('');ui.note('傳送完成');},partnerGroup,here,coop?.active?(key,val)=>{
      if(key==='world'){
        if(window.confirm(worldSwitchMessage()))enterCity(val,true);
        return;
      }
      display('');coop.command('warp:'+key+':'+val);
    }:null);
    if(page==='broker')tradeAction=setupBroker(state,el('content'),save.write,ui.note,draft);
    if(page==='gear') gearPanel=setupEquipment(state,save.write,()=>sound.play('bank'));
    if(page==='build') setupEditor(state,persist,view.farmLayout,save.write);
    if(['shop','materials','studio','fashion','gear','build'].includes(page)) followNote();
    // 尚未選職業或分支時，先聚焦可選項目，避免 Enter 開啟清除帳號。
    const focus=page==='course'?el('content').querySelector('.studyGo,.studyChoices button'):page==='arrival' && el('confirm').disabled?
      el('content').querySelector('input[name="job"],[data-act^="route-"]'):el('confirm');
    if(!message && !quick.hidden && scrollMemory.has(page))el('content').scrollTop=scrollMemory.get(page);
    desk.fit();
    (modal.classList.contains('gameSheet')?el('deskClose'):focus)?.focus({preventScroll:true});
  } else {
    view.sync(activeState());
    modal.close();desk.sync();el('screen').focus();
  }
}
function toggleMenu(name) {
  if(coop?.busy && !coop.active)return;
  if(coop?.raid || coop?.down){coop.command('panel');return;}
  if(coop?.panelOpen){coop.command('panel');if(name==='pause')return;}
  if(terminal.busy || cloud?.locked || friends?.busy)return;
  if(name==='residents'){
    if(!canVisitPost(state))return ui.note('空手回電梯管理居民');
    const v=state.home.lodging;
    const urgent=v?.rooms.findIndex(r=>r.ids.some(id=>v.fallen[id] || v.people[id]?.rebel || v.people[id]?.food || v.people[id]?.water));
    if(urgent>=0)doorRoom=urgent;
    name='quarters';
  }
  if(name==='horizon' && !frontierUnlocked(state))return ui.note('11F 起開放航站，請先就職並離開戰鬥或公會');
  if(state.dead)return;
  if(timeStop(activeState().hero) && name!=='pause') return;
  if(save.retired || story.open || el('accountDialog').open) return;
  if(match) {
    if(name==='contract' && !page && activeState().hero.pack && !match.battle.duel.result)return display('contract');
    if(name==='pause' || name==='arts' && !lab && match.battle.duel.raid && match.battle.hero.divine) return page?display(''):display('duelPause');
    if(!page && match.battle.duel.result!=='loot' && (name==='inventory'||name==='provisions')) return display('provisions');
    return;
  }
  if(lab) {
    if(name==='pause') return dismissPage();
    if(name==='character' && page==='raid') return openSubpage('attributes');
    if(name==='character' && page==='attributes') return returnToParent();
    if(name==='arts') {parents.length=0;display(page==='arts'?'raid':'arts');}
    return;
  }
  if(page==='course') {
    if(name==='pause') dismissPage();
    return;
  }
  if(name==='aid' && openingGuide(state) && !gridPower(state.elevator)) {
    const msg=firstAid(state,'crank',save.write);
    return ui.note(msg || '先回到艙內手搖復電');
  }
  if(name==='inspect') {
    if(!page && guildTarget(here())) return controls.tap('door');
    if(!shopAtHero(here()) && !contextTarget(menuState('inspect'))) return;
  }
  const guide=playerGuide();
  if(guide?.phase && name!=='pause') {
    if(!page && guide.close && name==='inspect') return meetErrand();
    return ui.note(guide.text);
  }
  if(!guideMenu(guide,name)) {
    ui.note('請先完成指引 · '+guide.text);
    return;
  }
  if(name==='pause' && page) return dismissPage();
  if(!page && !guide && (name==='pause'||missionCue()?.page!==name) && fieldUI.intercept(name))return;
  if(!state.dead && !state.travel && page!=='arrival') {
    parents.length=0;
    display(page===name?'':name);
  }
}
// 單選僅更新確認按鈕。就職前不寫入角色、技能或存檔。
modal.addEventListener('change',event=>{
  if(page==='inventory' && event.target.matches('[data-jump]')){
    const input=event.target,scroll=el('content').scrollTop;
    if(input.validity.valid && Number.isSafeInteger(input.valueAsNumber))bagView[input.dataset.jump]=input.valueAsNumber-1;
    refreshPanel(page);el('content').scrollTop=scroll;return;
  }
  if(!match && page==='raid') {
    const control=event.target;
    if(lab && state.hero.divine && control.id==='labRefill') {lab.refill=control.checked;return;}
    if(control.id==='starDeep') {
      raidChoice.deep=control.checked;
      if(lab) lab.deep=control.checked;
      return;
    }
    if(lab && ['testRoom','testSet'].includes(control.id)) {
      const top=el('content').scrollTop;
      if(control.id==='testRoom' && /^[0-9]$/.test(control.value)) lab.room=Number(control.value);
      if(control.id==='testSet' && fitLabSet(state.hero,control.value)) lab.set=control.value;
      refreshPanel(page);el('content').scrollTop=top;el(control.id).focus({preventScroll:true});return;
    }
  }
  if(!raidDemo && !match && page==='raid' && !state.hero.raidDrop) {
    const field=event.target;
    if(field.id==='raidRoom' && /^[0-9]$/.test(field.value)) {
      raidChoice.tier=Number(field.value);
      refreshPanel(page);
      el('raidRoom').focus({preventScroll:true});
      return;
    }
    if(raidChoice.useCard && field.matches('[data-raid-key]')) {
      const slot=Number(field.dataset.raidKey);
      const keys=changeRaidKey(state.hero,raidChoice.keys,slot,field.value || null);
      if(!keys) return;
      raidChoice.keys=keys;
      for(const node of el('content').querySelectorAll('[data-raid-key]')) node.value=keys[node.dataset.raidKey]??'';
      return;
    }
  }
  if(raidDemo && page==='raid' && ['raidTier','raidSet'].includes(event.target.id)) {
    location.search='?training=raid&tier='+el('raidTier').value+'&set='+el('raidSet').value+(raidChoice.deep?'&deep=1':'')+(reaperGuest?'&job=reaper':bloodGuest?'&job=blood':shadowGuest?'&job=assassin':bowGuest?'&job=archer':swordGuest?'&job=blade'+(fullBlade?'&build=full':''):'');
    return;
  }
  if(promotionDemo && page==='promotion' && event.target.id==='realmTier') {
    location.search='?training=promotion&tier='+event.target.value+(reaperGuest?'&job=reaper':bloodGuest?'&job=blood':shadowGuest?'&job=assassin':bowGuest?'&job=archer':swordGuest?'&job=blade'+(fullBlade?'&build=full':''):'');
    return;
  }
  const choice=event.target;
  if(page!=='arrival' || state.hero.career.stage!=='job' || !choice.matches('input[name="job"]:checked')) return;
  const id=Number(choice.value);
  if(!selectableJobs.includes(id) || String(id)!==choice.value) return;
  const job=JOBS[id];
  audition?.choose(choice.closest('.jobOption'));
  el('confirm').textContent='確認就職 · '+job.name;
  el('confirm').disabled=false;
});
el('confirm').onclick=event=>{
  if(terminal.busy)return;
  if(state.reviveAt)return;
  if(riftDemo && page==='pause' && el('content').querySelector('.riftPick[data-pending]')) return el('riftNew').click();
  if(page==='zero' && zeroUI.back()) return;
  if(lab && !match && page==='raid') {
    if(event.detail<=1) startBattle(true);
    return;
  }
  if(page==='attributes') {
    if(saveAllocation(state,allocation,save.write)) {
      // 試打以新配點的滿池作比較。正式角色只調上限，不免費補池。
      if(lab && state.hero.blood) state.hero.blood.pool=bloodCap(state.hero);
      if(allocation.reset) sound.play('bank');
      return returnToParent(allocation.reset?'已重新配置 · 扣除 '+resetPrice+(trial?' 試演電梯幣':' 電梯幣'):'已分配屬性點數');
    }
    return returnToParent('配點未儲存，已保留原屬性與電梯幣。請檢查儲存空間或其他分頁。');
  }
  if(page==='recreate') return display('character');
  if(page==='arrival') {
    const stage=state.hero.career.stage;
    const selection=modal.querySelector('input[name="job"]:checked');
    if(stage==='job' && !selection) return;
    const command=stage==='job'?'job-'+selection.value:stage==='talent'?'birth':'start';
    if(command==='job-'+MEDIUM) {
      const next=structuredClone(state);
      if(!newArrival(next,command)) return;
      if(!save.write(next)) return refreshPanel('arrival','選職無法儲存，請檢查空間後再試。');
      Object.assign(state.hero,next.hero);
      sound.unlock();sound.play('arrive');display('arrival');
    } else if(newArrival(state,command)) {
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
let postSlot=0;
const postWalk={x:38,t:0,dir:1};
function selectPostSlot(i) {
  if(page!=='outpost' || !Number.isInteger(i) || i<0 || i>7 || i===postSlot) return;
  postSlot=i;
  const top=el('content').scrollTop;
  refreshPanel(page);el('content').scrollTop=top;
}
window.addEventListener('keydown',event=>{
  if(page!=='outpost' || event.ctrlKey || event.altKey || event.metaKey) return;
  const step=({KeyA:-1,KeyD:1,ArrowLeft:-1,ArrowRight:1})[gameKey(event)];
  if(step) {event.preventDefault();selectPostSlot(postSlot+step);}
});
modal.addEventListener('keydown',tierKeyboard);
if(lab) modal.addEventListener('toggle',event=>{
  const box=event.target;
  if(box.open && box.matches('.labScore,.labHelp')) box.scrollIntoView({block:'nearest'});
},true);
modal.addEventListener('click',event=>{
  if(page==='horizon'){
    if(!checkDeadline())terminal.click(event);
    return;
  }
  if(page==='outpost' && event.target.id==='postScene') {
    const r=event.target.getBoundingClientRect();
    return selectPostSlot(Math.floor((event.clientX-r.left)*8/r.width));
  }
  const task=event.target.closest('button[data-act^="quest-"]:enabled');
  if(task && event.detail<=1) return questCommand(task.dataset.act);
  if(page==='course' || task) return;
  const sheet=event.target.closest('[data-sheet]');
  if(page==='inventory' && sheet){
    const scroll=el('content').scrollTop;
    bagView[sheet.dataset.sheet]=Number(sheet.dataset.index);
    refreshPanel(page);
    el('content').scrollTop=scroll;
    return;
  }
  if(page==='inventory'&&!openingLock()){
    const filter=event.target.closest('[data-stock-kind],[data-stock-sort]');
    if(filter){
      if(filter.hasAttribute('data-stock-sort'))bagView.sorted=!bagView.sorted;
      else bagView.category=Number(filter.dataset.stockKind);
      bagView.pack=bagView.chest=0;
      refreshPanel(page);sound.play('chooseUI');return;
    }
    const slot=event.target.closest('.bagSlot');
    if(slot && !event.defaultPrevented){
      const choice=slot.dataset.act,size=event.shiftKey?'all':bagSize;
      if(choice?.startsWith('meal-')){
        if(event.detail)return desk.useSlot(event,slot,()=>slot.click());
      }else return desk.useSlot(event,slot,()=>{if(choice)moveBag(choice,size);});
    }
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
  if(page==='signal' && cmd.startsWith('signal-') && !match) {
    if(event.detail>1 || checkDeadline()) return;
    if(signalDemo && cmd==='signal-retry') return location.reload();
    const result=signalAction(state,cmd.slice(7),save.write);
    if(!result) return;
    if(result.resume) {display('');ui.note(result.message);return;}
    if(result.done) sound.play('bank');
    refreshPanel(page,result.done?'':result.message);
    // 手機連點可能產生兩次獨立點擊，避免餵食時誤按不可逆的確認。
    if(cmd==='signal-feed') {
      const accept=el('content').querySelector('[data-act="signal-accept"]');
      if(accept) {
        accept.disabled=true;
        window.setTimeout(()=>{accept.disabled=false;},700);
      }
    }
    el('content').scrollTop=0;
    el('confirm').focus({preventScroll:true});
    return;
  }
  if(page==='quarters' && cmd.startsWith('berth-')){
    if(event.detail>1 || checkDeadline() || !canVisitPost(state))return;
    const room=Number(el('quarters').dataset.room),[_,op,num]=cmd.split('-'),id=Number(num);
    if(op==='prev' || op==='next')return refreshPanel(page,'',Math.min(lastQuarters(state.home),Math.max(0,room+(op==='next'?1:-1))));
    if(op==='pick')return refreshPanel(page,'',{room,pick:id});
    if(op==='close')return refreshPanel(page,'',room);
    if(op==='knock'){
      const reply=knockCabin(state,room);
      if(!reply.visit)return refreshPanel(page,reply.message,room);
      cabinVisit=reply.visit;display('');ui.note(reply.message);return;
    }
    if(op==='talk'){
      if(!cabinVisit?.entered || cabinVisit.room!==room || cabinVisit.id!==id)return;
      const greeting=greetResident(residentsInView.find(p=>p.id===id));
      if(!greeting)return;
      el('berthChat').textContent=greeting;
      Object.assign(el('berthScene').dataset,{speaker:id,until:performance.now()/1000+3});
      return;
    }
    if(op==='rest')return refreshPanel(page,quartersRest(state,room,id,save.write)||'未能下班，原值班安排已保留。',room);
    const input=op==='create'?'open-'+el('berthBay')?.valueAsNumber:cmd.slice(6);
    const before=state.home;
    const result=changeLodging(state,input,save.write,careTrial);
    if(op==='day' && state.home!==before && Object.values(state.home.lodging.people).some(p=>p.rebel)){
      display('');return;
    }
    const dest=state.home!==before && input.startsWith('open-')?lastQuarters(state.home):room;
    refreshPanel(page,result || '請檢查艙號、床位與補給數量。',dest);
    if(op!=='stock')el('content').scrollTop=0;
    return;
  }
  if(page==='outpost' && cmd.startsWith('spot-')) return selectPostSlot(Number(cmd.slice(5)));
  if(!match && (page==='outpost' && cmd.startsWith('camp-') || page==='map' && cmd.startsWith('echo-'))) {
    if(event.detail>1 || checkDeadline()) return;
    const msg=page==='outpost'?campAction(state,cmd.slice(5),postSlot,save.write):echoAction(state,cmd.slice(5),save.write);
    return refreshPanel(page,msg || '操作未完成，請確認值班需求、物資或儲存狀態。');
  }
  const incenseAction=cmd.startsWith('god-cut-') || cmd==='god-pray';
  const raidCut=page==='duelPause' && match?.battle.duel.raid && !lab && incenseAction;
  if(raidCut || cmd.startsWith('god-') && !match && (page==='arts' || lab && page==='raid')) {
    if(event.detail>1 || checkDeadline()) return;
    const y=el('content').scrollTop;
    const prev=state.hero.divine?.incense;
    const message=maskCommand(state,cmd.slice(4),!!lab,save.write,match?.battle);
    const a=state.hero.divine;
    const spent=!message && incenseAction?'已用 '+(prev-a.incense)+' 香火，'+(a.rest?'剩 '+Math.ceil(a.rest)+' 秒':'請神冷卻已結束'):'萬神錄已更新';
    refreshPanel(page,message || (cmd==='god-pray'?prayerName+' · ':'')+spent);
    el('content').scrollTop=y;return;
  }
  if(lab && !match && page==='raid' && cmd.startsWith('lab-')) {
    if(cmd==='lab-minute' || cmd==='lab-full') lab.limit=cmd==='lab-minute'?60:0;
    else if(cmd.startsWith('lab-army-') || cmd==='lab-apply') {
      const custom=cmd==='lab-apply';
      if(!deployLab(lab,custom?el('testKind').value:'mix',custom?el('testCount').valueAsNumber:Number(cmd.slice(9)))) {
        el('feedback').textContent='請檢查亡靈槽及隻數，同種首領限一隻。';return;
      }
    }
    else if(cmd==='lab-reset') selectLabBuild(lab,lab.id,true);
    else if(cmd.startsWith('lab-pick-')) selectLabBuild(lab,cmd.slice(9));
    else return;
    const y=el('content').scrollTop;
    refreshPanel(page);
    el('content').scrollTop=y;
    el('content').querySelector('[data-act="'+cmd+'"]')?.focus({preventScroll:true});
    return;
  }
  if(cmd==='raid-choose' && !match && page==='raidResult') return display('raid');
  if(!raidDemo && !match && page==='raid' && !state.hero.raidDrop && (cmd==='raid-normal' || cmd==='raid-preview')) {
    raidChoice.useCard=cmd==='raid-preview';
    refreshPanel(page);
    el('content').querySelector('[data-act="'+cmd+'"]')?.focus({preventScroll:true});
    return;
  }
  if(cmd==='raid-gear' && !match && page==='raidResult') return display('gear');
  const raidStart=raidChoice.useCard?cmd==='raid-card' && page==='raid' && !raidDemo && event.detail<=1:
    cmd==='raid-start' && (page==='raid'||page==='raidResult');
  if(!match && (raidStart || cmd==='realm-start' && (page==='promotion'||page==='verdict'))) {
    return startBattle(raidStart);
  }
  if(match && (cmd==='realm-leave'||cmd==='raid-leave') && page==='duelPause') return finishBattle('leave');
  if(match && page==='provisions' && cmd.startsWith('meal-use-')) {
    const message=provisionAction(match.battle,cmd.slice(5),()=>true);
    return refreshPanel(page,message);
  }
  if(match && (page!=='contract' || cmd.startsWith('tab-'))) return;
  const guide=openingLock();
  if(guide && (page!=='inventory' || cmd!==guideCommand(state,guide))) return;
  if((page==='arts' || page==='tree') && /^skillTier-[0-9]$/.test(cmd)) {
    selectedSkillTier=Number(cmd.at(-1));
    refreshPanel(page);
    el('content').scrollTop=0;
    el('skillTab'+selectedSkillTier)?.focus({preventScroll:true});
    return;
  }
  if(page==='inventory' && !guide && cmd==='pack'){
    if(event.detail>1 || checkDeadline())return;
    const message=commitChest(state,'pack',save.write);
    if(message)sound.play('bank');
    return refreshPanel(page,message || '倉庫空間不足或存檔失敗，手中家具已保留');
  }
  if(cmd==='make-store' && page==='home'){
    if(event.detail>1 || checkDeadline())return;
    const message=commitChest(state,'bag-expand',save.write);
    if(message)sound.play('bank');
    return refreshPanel(page,message || '未擴建，材料保留');
  }
  if(/^(bag|in|out)-/.test(cmd)) {
    if(event.detail<=1) moveBag(cmd,event.shiftKey?'all':bagSize);
    return;
  }
  const work=missionCue();
  if(cmd==='upper' && page==='home' && work?.id==='expand') {
    if(event.detail>1) return;
    const next=structuredClone(state),message=menuCommand(next,cmd);
    if(!message || !save.write(next)) return refreshPanel(page,'未能加蓋，原狀保留。');
    Object.assign(state.elevator,next.elevator);Object.assign(state.hero,next.hero);state.home=next.home;
    return refreshPanel(page,message);
  }
  if(work?.page===page && work.phase==='work' &&
     ({bench:'make-bench',expand:'make-tier',plant:'farm-start-carrot',
       stove:'meal-unlock',fire:'meal-light',radar:'research'})[work.id]===cmd)
    return event.detail<=1 && questCommand('quest-work-'+work.n+'-'+work.id);
  if(cmd.startsWith('study-unit-') && page==='help') return journalChapter(Number(cmd.slice(11)));
  if(emergencyDemo && ['aid','domestic'].includes(page) && cmd.startsWith('drill-')) {
    if(event.detail>1 || !advanceEmergencyTrial(state,cmd.slice(6))) return;
    if(!checkDeadline()) refreshPanel(page,cmd==='drill-haven'?'已抵達安全層 · 可以呼叫醫師':'已快轉日曆與病症時間');
    return;
  }
  if(['aid','domestic'].includes(page) && cmd.startsWith('aid-')) {
    if(event.detail>1) return;
    if(cmd==='aid-mix' && work?.id==='mix' && page==='aid') return questCommand('quest-work-5-mix');
    const message=firstAid(state,cmd.slice(4),save.write,Date.now(),orderAmount(el('content'),cmd));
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
  if((state.hero.pack && ['tree','contract','feeding'].includes(page) || page==='tree' && (state.hero.legion || state.hero.blood || state.hero.assassin || state.hero.bow || state.hero.swordplay)) && !cmd.startsWith('tab-')) {
    if(event.detail>1) return;
    const current=activeState(),p=structuredClone(current.hero),[op,k]=cmd.split('-'),id=Number(k);
    let message='',success=false,cast;
    if(page==='tree'&&op==='learn') message=p.legion?learnReaper(p,k):p.blood?learnBlood(p,k):p.assassin?learnAssassin(p,k):p.bow?learnBow(p,k):p.swordplay?learnSword(p,k):learnContract(p,k);
    if(page==='feeding'&&op==='feed') message=feedSpirit(p,k);
    if(page==='contract') {
      if(contractRequest) {
        const slot=bindingKeys.findIndex((_,n)=>equippedArt(p,n)===contractRequest);
        if(op!=='choose'||slot<0) return;
        success=!!beginArt(p,slot,(_,label,x,y,cue)=>{message=label;cast=cue;},{id});
      } else message=summonAction(p,op,id);
    }
    if(!message) return;
    if(p.legion) rankLife(p);
    if(!match && page==='contract') questContract(current,p,success);
    const next={...current,hero:p};
    if(!match && !save.write(next)) {el('feedback').textContent='儲存失敗，操作未生效。';return;}
    // 配點成功後沿用本場的弓術動作與目標，避免開技能樹打斷射日。
    if(p.legion) {
      current.hero.legion.sp=p.legion.sp;
      p.legion=current.hero.legion;
    }
    if(p.blood) {
      current.hero.blood.sp=p.blood.sp;
      p.blood=current.hero.blood;
    }
    if(p.assassin) {
      current.hero.assassin.sp=p.assassin.sp;
      p.assassin=current.hero.assassin;
    }
    if(p.bow) {
      current.hero.bow.sp=p.bow.sp;
      p.bow=current.hero.bow;
    }
    // 指定夥伴或元素的技能要等存檔成功，才可播放。契約頁開著時動畫暫停。
    if(page==='contract' && !contractRequest) {
      const added=p.pack.units.filter(u=>u.out && !current.hero.pack.units[u.id].out);
      if(added.length) cast={key:'summon',x:p.x,y:p.y,xs:added.map(u=>p.x+u.dx)};
    }
    current.hero=p;
    if(match?.opponent) match.opponent.floor.enemies=[p];
    if(cast) view.effect('place',undefined,undefined,cast);
    sound.play('bank');
    if(success) {display('');ui.note(message);return;}
    const box=el('content'),y=box.scrollTop;
    refreshPanel(page,message,contractRequest);
    if(page==='tree') box.querySelector('[data-act="'+cmd+'"]:enabled')?.focus({preventScroll:true});
    box.scrollTop=y;
    return;
  }
  const birth=page==='arrival' && state.hero.career.stage==='talent';
  if(cmd.startsWith('attr-') && (birth || page==='attributes')) {
    const [,op,key]=cmd.split('-'),p=state.hero;
    if(birth) {
      const next=adjustAttributes(p,p.attributes,key,op);
      if(!next) return;
      p.attributes=next;persist();
    } else {
      if(!editAllocation(state,allocation,cmd)) return;
      el('confirm').disabled=!canAllocate(p,allocation);
      el('confirm').textContent=allocation.reset?'確認洗點 · '+resetPrice+' 電梯幣':'確認分配';
    }
    const content=el('content'),top=content.scrollTop;
    if(birth){
      refreshPanel(page);
      el('birthEdit').open=true;
    }else content.innerHTML=attributeEditor(p,allocation.draft,state.home,allocation);
    content.scrollTop=top;
    const focus=op==='wash'?'attr-cancel':op==='cancel'?'attr-wash':cmd;
    content.querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true});
    return;
  }
  if(partnerAction && cmd==='pal-warp-friend'){
    display('');
    if(friends)friends.open();else ui.note('好友傳送需登入多人內測');
    return;
  }
  if(partnerAction && cmd.startsWith('pal-')){if(event.detail<=1)partnerAction(cmd);return;}
  if(cmd==='salvage-parts' && ['inventory','gear'].includes(page) && brokerSite(state)==='bench')return openSubpage('broker','parts');
  if(cmd==='salvage-stock')return openSubpage('broker','furniture');
  if(tradeAction && cmd.startsWith('trade-')){if(event.detail<=1)tradeAction(cmd);return;}
  if(page==='gear' && ['gear-preview-pet','gear-preview-mount'].includes(cmd)){
    partnerGroup=cmd.endsWith('mount')?(state.hero.partners?.active?.startsWith('t')?4:3):0;
    return openSubpage('partners');
  }
  if(page==='gear' && cmd.startsWith('gear-')) {
    if(event.detail>1 && (cmd.startsWith('gear-sigil-') || cmd.startsWith('gear-wear-') || cmd.startsWith('gear-make-'))) return;
    if(cmd.startsWith('gear-make-') && Object.hasOwn(EQUIP,cmd.slice(10))){
      openSubpage('craft');
      return changeAssembly('make-'+cmd.slice(10));
    }
    gearPanel.act(cmd.slice(5));
    questTip(el('featureTip'),missionCue(),page,state);
    return followNote();
  }
  if(page==='craft' && (cmd==='empty' || /^(make|part|cell|group)-/.test(cmd)))return changeAssembly(cmd);
  if(page==='craft' && cmd==='assemble'){
    // 成功後立即關閉工坊或清空九格，避免連點重複扣料。
    if(save.retired || checkDeadline())return;
    const id=button.dataset.product;
    if(!takeAssembly(state,assembly.grid,id,save.write)){
      return refreshPanel(page,'未能製作，材料保留。請檢查製作條件和存檔狀態。');
    }
    sound.play('bank');
    const name=RECIPES[id][0];
    if(state.hero.carry){
      display('');ui.note(name+'完成 · 找空位點「放下」或按 F，也可用自由建造擺放');
      return;
    }
    editAssembly(assembly,'empty');
    return refreshPanel(page,name+(id==='kits'?'已收入背包':'已製作並穿戴'));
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
    if(coop?.active)return display('character','請先在「共闖」結算離隊，再更換角色。');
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
  if(page==='stops' && cmd.startsWith('revisit-')) {
    const n=Number(cmd.slice(8));
    if(coop?.active){display('');coop.command('revisit:'+n);return;}
    if(!revisitFloor(state,n,save.write)) return refreshPanel(page,'未能出發，請確認樓層與存檔。');
    display('');emit('leave','回訪 '+n+'F');return;
  }
  if(cmd.startsWith('haven-')) {
    if(page!=='inspect' || event.detail>1) return;
    const message=havenAction(here(),cmd.slice(6),saveHere,orderAmount(el('content'),cmd));
    if(message) sound.play('bank');
    return refreshPanel(page,message || '服務未完成，原有進度已保留。');
  }
  if(page==='domestic' && cmd==='clinic-return') return display('');
  if(page==='domestic' && cmd==='clinic-claim' && event.detail<=1) {
    const receipt=claimClinicKit(state,save.write);
    if(receipt) sound.play('bank');
    return refreshPanel(page,receipt || '請確認已回艙、有倉庫空格且能正常儲存。');
  }
  if(cmd.startsWith('care-')) {
    if(!['domestic','inspect'].includes(page) || event.detail>1) return;
    if(coop?.guest && page==='inspect'){display('');coop.command('device:'+cmd.slice(5));return;}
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
      const spot=menuState('inspect'),target=contextTarget(spot);
      if(!target || target.fixed || nearestItem(spot)!==target.o) return;
      display('');controls.tap('moveItem');
      return;
    }
    if(cmd==='site-confirm') return refreshPanel(page,'拆解後無法還原。',true);
    if(coop?.active){display('');coop.command(cmd==='site-search'?'search':'site:'+cmd.slice(5));return;}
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
    const moving=el('content').querySelector('.farmDest')?.dataset;
    const selection=i=>moving?{index:i,group:moving.group,from:moving.from}:i;
    if(cmd==='farm-cancel') return refreshPanel(page,'',index);
    if(selector && /^(farm-build|farm-pick|farm-move)-/.test(cmd) && selector.valueAsNumber!==index) {
      el('feedback').textContent='請先按「定位」確認要施工的艙房。';
      return;
    }
    if(cmd.startsWith('farm-pick-')) {
      const [,,group,from]=cmd.split('-');
      return refreshPanel(page,'',{index,group,from});
    }
    if(cmd==='farm-prev' || cmd==='farm-next' || cmd==='farm-go') {
      const target=cmd==='farm-go'?selector?.valueAsNumber:index+(cmd==='farm-prev'?-1:1);
      if(!Number.isSafeInteger(target) || target<1 || target>state.elevator.tier) {
        el('feedback').textContent='請輸入有效的擴建艙編號。';
        return;
      }
      return refreshPanel(page,'',selection(target));
    }
    if(cmd.startsWith('farm-move-')){
      if(!moving || !cmd.startsWith('farm-move-'+moving.group+'-'+moving.from+'-') || checkDeadline())return;
      const before=state.home,message=menuCommand(state,cmd,{layout:view.farmLayout(state.home),write:save.write});
      if(!message)return;
      if(state.home===before)return refreshPanel(page,message,index);
      const [level,bay]=cmd.split('-')[4].split(':').map(Number);
      el('content').scrollTop=0;
      sound.play('bank');
      return refreshPanel(page,message,widths(state.elevator).slice(0,level).reduce((n,w)=>n+w,bay));
    }
    // 建造、投餵與收成一併存入家園，寫入失敗時沿用原庫存與進度。
    const hero={...state.hero};
    if(hero.quests) hero.quests=structuredClone(hero.quests);
    const next={...state,home:structuredClone(state.home),hero};
    const selected=el('content').querySelector('.bayChoices')?.dataset.bay;
    const message=menuCommand(next,cmd,{selected});
    if(!message) return;
    if(!save.write(next)) return refreshPanel(page,'儲存失敗，已保留原有場地、物資與進度。',index);
    if(next.hero.quests) state.hero.quests=next.hero.quests;
    state.home=next.home;
    if(cmd.startsWith('farm-start-')) view.farmLayout(state.home,selected);
    sound.play('bank');
    return refreshPanel(page,message,index);
  }
  if(cmd.startsWith('tab-')) return openSubpage(cmd.slice(4));
  if(cmd.startsWith('review-') && Object.hasOwn(talentPages,page)) {
    const plan=previewTalent(state,cmd.slice(7));
    if(plan) {
      if(cmd.startsWith('review-fuse-') && missionCue()?.n===7) {
        const hero=structuredClone(state.hero);
        if(inspectFusion(hero,plan.key)) {
          if(!save.write({...state,hero})) return refreshPanel(page,'未能儲存，請重試。');
          Object.assign(state.hero,hero);
        }
      }
      display('review','',{from:page,plan});
    }
    return;
  }
  if(cmd.startsWith('routeBlade-')) {
    if(page!=='arts' || match || event.detail>1) return;
    const hero=structuredClone(state.hero);
    if(!bindRoute(hero,Number(cmd.slice(11)))) return refreshPanel(page,'請先習得這組技能');
    if(!save.write({...state,hero})) return refreshPanel(page,'寫入失敗，原配置已保留');
    Object.assign(state.hero,hero);
    return refreshPanel(page,'連招已配置，冷卻保持不變');
  }
  if(cmd.startsWith('sword-')) {
    if(page!=='arts' || match || event.detail>1) return;
    const hero=structuredClone(state.hero);
    if(!trainSword(hero,cmd.slice(6))) return;
    if(!save.write({...state,hero})) return refreshPanel(page,'寫入失敗，刀術點已保留。');
    state.hero.swordplay=hero.swordplay;
    sound.play('bank');
    return refreshPanel(page,'刀術精進');
  }
  const prior=state.hero.talent.seq;
  if(coop?.active && (cmd==='salvage' || cmd==='pack') && coop.scene?.hero.carry){display('');coop.command(cmd);return;}
  if(cmd==='recall' && coop?.active){display('');coop.command('recall');return;}
  const message=menuCommand(state,cmd);
  if(!message) return;
  sound.play('bank');
  persist();
  if(guide || cmd==='recall') {display('');ui.note(message);}
  else refreshPanel(page,message+(state.hero.talent.seq>prior && state.hero.talent.log[0]?.startsWith('發現融合')?' · 發現天賦融合':''));
});
function startBattle(raidStart) {
  match=raidStart?beginRaid(state,lab?{tier:lab.room,deep:lab.deep}:raidChoice,lab?undefined:save.write):beginPromotion(here());
  if(!match && raidStart && raidChoice.useCard) return ui.note('體驗未開始，未扣卡。請確認持有數與存檔狀態。');
  if(!match) return display('');
  if(lab) {
    beginLabRun(lab);
    el('labLive').hidden=false;
    refreshLabClock(lab,el('labLive'));
  }
  if(raidStart) refreshRaid(match);
  el('realmHUD').classList.toggle('raidHUD',raidStart);
  el('realmHUD').classList.toggle('swordHUD',!raidStart && !!state.hero.swordplay);
  el('realmHUD').setAttribute('aria-label',raidStart?raidRooms[match.battle.duel.tier].place:state.hero.legion?'試冥':state.hero.blood?'試血':state.hero.assassin?'試影':state.hero.bow?'試弓':state.hero.swordplay?'問刀試煉':'萬靈神域');
  // 神域對戰隱藏探索頭像，將同一個補給按鈕暫時移回戰鬥量條。
  el('vitals').prepend(el('needs'));
  tick=0;el('game').classList.add('inRealm');el('realmHUD').hidden=false;
  display('');ui.note(match.battle.duel.result==='loot'?'走近裝備，按 Z 或點「撿取」':raidStart?raidRooms[match.battle.duel.tier].place+' · '+raidRooms[match.battle.duel.tier].rule:state.hero.blood?'按住 1 獻血 · 跳過血刃或離開紅框':state.hero.assassin?'試影 · 離開紅框，避開突刺':state.hero.bow?'試弓 · 躲開落點，長按 J 走射':state.hero.swordplay?'問刀試煉 · 跳過刀痕或架劍反擊':'萬靈神域　·　擊倒試煉師');sound.play('arrive');
}
function finishBattle(result) {
  const d=match.battle.duel;
  verdict=result;
  if(lab) {
    finishLabRun(lab,result);
    el('labLive').hidden=true;
  } else if(d.raid) {
    if(result==='won') {
      if(!recordRaidVictory(state,match,save.write)) result='failed';
      else if(!d.useCard) {
        tick=0;contractRequest='';
        emit('break',raidRooms[d.tier].name+'倒下！經驗 +'+state.hero.raidDrop.xp,match.battle.floor.enemies[0].x,BASE-60);
        return;
      }
    }
    const loot=result==='picked'?settleRaid(state,match,save.write):null;
    if(loot) sound.play('pickup');
    if(result==='picked') result=loot?'won':'failed';
    raidReport={tier:d.tier,star:d.star,useCard:d.useCard,xp:d.xp,ticks:d.ticks,hits:d.hits,dodges:d.dodges,result,loot};
  } else if(result==='won') {
    const site=here();
    if(coop?.guest && match.origin.id===site.hero.id)match.origin=site.hero;
    verdict=settlePromotion(site,match,saveHere)?'settled':'failed';
    if(verdict==='settled') sound.play('arrive');
  }
  match=null;tick=0;contractRequest='';
  el('portraitHUD').append(el('needs'));
  el('game').classList.remove('inRealm');el('realmHUD').hidden=true;
  view.sync(state);
  display(lab?'raid':result==='leave'?'':d.raid?'raidResult':'verdict');
  if(lab) el('content').querySelector('.labScore')?.scrollIntoView({block:'nearest'});
}
el('secondary').onclick=()=>{
  if(terminal.busy)return;
  if(lab && !match && page==='raid') return display('arts');
  if(parents.length || page==='attributes') return returnToParent();
  openSubpage(page==='pause'?'inventory':'pause');
};
modal.oncancel=e=>{
  e.preventDefault();
  if(!terminal.busy)dismissPage();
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
window.addEventListener('pagehide',()=>{if(!cloud?.suspended) persist();});
let hallRequest='';
let lastImpact=-Infinity;
function emit(kind,message,x,y,cue,number) {
  if(coop?.active && document.hidden)return;
  if(kind==='inspect'){hallRequest=kind;return;}
  if(kind==='metroGate') {cityUI.gate();return;}
  if(kind==='portTrade') {plaza.trade(message,'street');return;}
  if(kind==='promotion' || kind==='raid') {
    if(kind==='raid') raidChoice={};
    hallRequest=kind;return;
  }
  if(kind==='contract') {contractRequest=message;return;}
  ui.note(message);
  const actor=activeState().hero;
  const scene=readBlood(actor.blood);
  const casting=scene?.gesture && scene.gesture.at===scene.clock && scene.gesture.key===actor.career.fx;
  sound.play(shrineSoundCue(actor,kind)??bloodCue(kind,casting?actor.career.fx:null,scene?.moon));
  if(kind==='bloodBeat') return;
  if((kind==='hit'||kind==='critical') && performance.now()-lastImpact>105){
    lastImpact=performance.now();
    const level=strikeLevel(kind,number);
    sound.play(level===3?'critUI':level===2?'heavyUI':'impactUI');
  }
  view.effect(kind==='bloodSnap'?'break':kind,x,y,cue,number);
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
  ui.note(farmDemo?'重新播種與投餵':worldDemo?(state.floor.room>=0?'支線試玩 · 中央出口返回主街':'世界試玩 · 第一道路障前找支線'):practiceKind?'練習場已重置 · 開門迎戰':choice+' 轉已就緒 · 開門開始試演');
  persist();
}
const sharedAdam=!trial && cloud?.starport?connectAdam(state,cloud.starport,emit):null;
// 全服都市由自己的帳號連線。切換前先結算好友世界，不能把街區寫進共用樓層。
let cityTransfer=null;
const worldSwitchMessage=()=>coop.guest?'進入全服都市會結算並離開好友共闖。':'進入全服都市會結算並結束共闖，隊友會回到自己的電梯。';
function enterCity(index,mount=false){
  const guest=coop.guest;
  const route=next=>{
    if(mount)return warpMount(next,'world',index,()=>true);
    if(guest)next.hero.partners??=newPartners();
    return metroRoute(next,index,Date.now(),guest);
  };
  if(!route(structuredClone(state))){ui.note('請確認是否已記錄都市座標及街區');return false;}
  const avatar=state.hero.id;
  cityTransfer=()=>{
    if(state.dead || state.hero.id!==avatar)return;
    const next=structuredClone(state);
    if(!route(next) || !save.write(next)){ui.note('傳送未完成，保留原樓層');return;}
    Object.assign(state,next);view.sync(state);ui.note('已抵達末日都市');
  };
  display('');coop.command('exit');return true;
}
const cityUI=setupMetro(state,params,adamDemo,save.write,
  ()=>!!(page || match || story.open || el('accountDialog').open || save.retired),
  ()=>{controls.clear();walkingTo=null;},message=>ui.note(message),
  {hero:()=>coop?.scene?.hero,active:()=>coop?.active,message:worldSwitchMessage,enter:enterCity});
const multiplayerAPI=trial?null:cloud?.starport;
coop=setupCoop(state,multiplayerAPI,controls,{write:writePersonal},emit,()=>{
  if(match)finishBattle('leave');
  if(page)display('');
  hallRequest=contractRequest='';
  const transfer=cityTransfer;cityTransfer=null;transfer?.();
  tick=0;walkingTo=null;el("realmHUD").hidden=true;el("game").classList.remove("inRealm");view.sync(state);
  if(state.dead)display('dead');
},()=>save.retired || !!cloud?.suspended,()=>!!match || overlayOpen());
friends=setupFriends(state,multiplayerAPI,
  ()=>!!(page || story.open || save.retired || match || state.travel || cloud?.locked || state.home.lodging?.uprising || cityUI.modal() || playerGuide()),
  ()=>{controls.clear();walkingTo=null;},msg=>ui.note(msg),coop);
const plaza=setupPlaza(state,saveHere,()=>{controls.clear();walkingTo=null;},
  ()=>!!(coop?.raid || page || friends?.busy || story.open || el('accountDialog').open || save.retired || cityUI.modal()),message=>ui.note(message),friends?{...cloud.starport,addFriend:friends.open}:cloud?.starport,here);
function godBlocked(){
  return !!(coop?.raid || coop?.down || friends?.busy || page || story.open || state.dead || state.travel || state.hero.career.stage!=='play' ||
    match?.battle.duel.result || el('accountDialog').open);
}
function godCommand(cmd){
  if(save.retired || cloud?.locked || checkDeadline())return;
  const before=state.hero.divine?.incense;
  const message=maskCommand(state,cmd,!!lab,save.write,match?.battle);
  if(message) return ui.note(message);
  if(cmd==='pray')ui.note(prayerName+' · 消耗 '+(before-state.hero.divine.incense)+' 香火，請神冷卻歸零');
  sound.play('arrive');
}
const syncGod=setupGodBar(el('godBar'),activeState,godBlocked,!!lab,godCommand);
const legionUI=setupLegion({activeState:()=>coop?.guest && !match?{...here(),hero:state.hero}:activeState(),menu:()=>page,display,refresh:text=>refreshPanel(page,text),
  write:next=>save.write(coop?.guest?{...state,hero:next.hero}:next),blocked:()=>coop?.raid || coop?.down || friends?.busy || story.open || state.dead || state.travel || !!playerGuide() || !!cloud?.locked || !!save.retired,note:text=>ui.note(text)});
const zeroUI=setupZero(state,()=>page==='zero' && !save.retired,save.write,zeroDemo,el,sound);
const trialBar=horizonDemo || adamDemo || portDemo || riftDemo || zeroDemo || signalDemo || outpostDemo?{retry:()=>location.reload()}:reaperDemo?setupReaperTrial(demoTier,fullArmy,auraDemo):bloodDemo && state.hero.blood?setupBloodTrial(state,demoTier,bowFull,sound.unlock):shadowDemo && state.hero.assassin?setupAssassinTrial(demoTier,bowFull,chainDemo):bowDemo?setupBowTrial(demoTier??0,bowFull):swordDemo && state.hero.swordplay?setupSwordBar(demoTier,fullBlade,params.get('start')==='dojo'):shadowDemo || swordDemo || courseDemo?{retry:()=>location.reload()}:promotionDemo || raidDemo?null:returnDemo?setupReturnBar(state,display,()=>!match && !state.travel && !state.dead && !state.hero.guild):bazaarDemo?setupBazaarBar(state,()=>{
  raidChoice={};display('raid');
},()=>!match && (!page || page==='inspect') && shopAtHero(state)?.id==='bazaar',params.get('revive')==='1'?()=>{
  if(state.dead || match || state.travel)return;
  state.hero.health.poison=Date.now();
  checkDeadline();
}:null):havenDemo?setupHavenBar(toggleMenu):(happinessDemo || furnitureDemo)?setupFurnitureBar(state,ui.note,happinessDemo):livingDemo?setupLivingBar(toggleMenu,studioDemo,domesticDemo):survivalDemo?setupSurvivalBar(state,toggleMenu):kitchenDemo?setupKitchenBar(toggleMenu):farmDemo?setupFarmBar(state,restartTrial,()=>toggleMenu('farm')):worldDemo?setupFieldBar(state,restartTrial):practiceKind?setupHunterBar(practiceKind,restartTrial):trial?setupTrialBar(state,restartTrial,ui.note):null;
// 即使開著選單、劇情、神域或剛從休眠恢復，也先結算現實時限。
function checkDeadline() {
  if(state.reviveAt) {
    if(save.retired || cloud?.suspended)return false;
    if(!finishRevival(state)){revivalClock(state);return false;}
    tick=0;persist();display('');cloud?.checkpoint(state);
    ui.note('已在電梯復活 · 生命回滿');
    return true;
  }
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
window.addEventListener('blur',()=>releaseBuffer(activeState().hero));
document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseBuffer(activeState().hero);controls.clear();}checkDeadline();});
el('aidAlarm').onclick=()=>{
  if(match) return;
  if(page==='course') {parents.length=0;display('aid');}
  else if(page!=='aid' && page!=='domestic') openSubpage('aid');
};
let lastSave=0;
// 選單及背景都經過原有戰鬥與死亡流程，不讀取玩家按鍵，也不把舊操作帶回遊戲。
function idleWorld(dt,background){
  if(!liveWorld())return;
  tick+=dt;
  const notify=background?()=>{dirty=true;}:emit;
  while(tick>=STEP && liveWorld()){
    const stopped=timeStop(state.hero);
    step(state,{},STEP,notify);
    if(!stopped && !background){time+=STEP;view.advance(state);}
    tick-=STEP;
  }
  if(state.dead){
    if(el('accountDialog').open)el('accountDialog').close();
    tick=0;display('dead');
  }
  else if(!liveWorld()){tick=0;persist();}
  else if(performance.now()-lastSave>=1200){persist();lastSave=performance.now();}
}
// 單人保留玩家手動開啟的選單與劇情。公會星港和病毒原點由多人流程繼續同步。
function backgroundActive(){
  if(coop?.busy)return false;
  if(state.reviveAt)return !save.retired && !cloud?.suspended;
  if(save.retired || cloud?.suspended || state.dead)return false;
  if(liveWorld())return true;
  if(cloud?.locked || friends?.busy || story.open || plaza.busy() || cityUI.busy())return false;
  return page==='zero'?zeroUI.running():!page;
}
function backgroundWorld(dt){
  if(!backgroundActive() || checkDeadline())return;
  if(page==='zero')zeroUI.frame(dt,true);
  if(liveWorld()){
    sharedAdam?.tick();
    idleWorld(dt,true);
    if(!liveWorld())sharedAdam?.tick();
  }else if(page!=='zero')runScene(dt,performance.now(),false,true);
  if(cloud?.starport)plaza.presence();
  cloud?.checkpoint(state);
}
// 兩種更新都走原本的固定步進、勝負與存檔流程。背景不讀輸入，也不累積繪圖特效。
function runScene(dt,now,live,background){
  const notify=background?(kind,...args)=>{
    if(['contract','raid','promotion','portTrade','metroGate'].includes(kind))emit(kind,...args);
    else if(kind!=='jump' && kind!=='swing' && kind!=='note')dirty=true;
  }:emit;
  const talking=syncStory();
  if(page || friends?.busy || talking || plaza.busy() || cityUI.busy() || cloud?.locked) {
    if(live)idleWorld(dt,background);
  }else{
    if(!background && !document.hidden && !state.dead && state.home.lodging && state.hero.career.stage==='play'){
      const reports=advanceLodging(state.home,dt);
      if(!match && advanceUprising(state,dt,emit))dirty=true;
      if(reports.length){
        const event=reports.find(e=>e.result.endsWith('死'))??reports.find(e=>e.result==='造反')??reports[0];
        ui.note(frontierPerson(state.home,event.id).name+' · '+event.result+'　按 T 查看生活艙');
        dirty=true;
      }
    }
    if(cabinVisit && !cabinVisit.entered && !background && !match && !state.dead){
      const first=!cabinVisit.progress;
      cabinVisit=stepCabinVisit(state,cabinVisit,dt);
      controls.clear();
      if(first && cabinVisit)view.sync(state);
      if(cabinVisit?.entered){ui.note('已進入生活艙 · 點選交談');dirty=true;}
    }
    if(!timeStop(activeState().hero)) time+=dt;
    tick+=dt;
    while(tick>=STEP && !state.dead && !plaza.busy() && !cityUI.busy()) {
      const guide=background?null:playerGuide();
      const stopped=timeStop(activeState().hero);
      const pressed=background?{}:controls.poll();
      if(!stopped && !match) trialBar?.perform?.(pressed,STEP);
      if(stopped) walkingTo=null;
      const raw=stopped?{}:pressed;
      const target=guide??((walkingTo || raw.door)?missionCue():null);
      if(walkingTo) {
        const chat=walkingTo.host;
        const move=advanceWalk(state,walkingTo,chat?availableHost(target):target,raw,STEP);
        if(move.stop) walkingTo=null;
        if(move.note) ui.note(move.note);
        if(move.meet) {meetErrand(chat);break;}
      }
      const inputFrame=guidedInput(guide,raw);
      if(inputFrame.next && introView.skip() && state.floor.tutorial && openingGuide(state)?.step!==6){
        inputFrame.next=false;ui.note(openingGuide(state)?.text??'先搬回家具、擊倒練習怪，再關門換樓');
      }
      if(inputFrame.door && !match) {
        const host=guide?null:availableHost(target);
        const primary=guide?(guide.close?guide:null):questInteraction(state,target,host);
        if(primary) {meetErrand(primary===host);break;}
      }
      if(match) {
        const result=match.battle.duel.raid?advanceRaid(match,inputFrame,notify):advancePromotion(match,inputFrame,notify);
        const timed=lab && recordLabFrame(lab,match.battle);
        const verdictNow=lab?match.battle.duel.result:result;
        if(verdictNow || timed) {finishBattle(verdictNow || 'timed');break;}
        if(!stopped && !background) view.advance(match.battle);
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
      if(inputFrame.attack && counterRebel(state,notify))dirty=true;
      step(state,inputFrame,STEP,notify);
      if(hallRequest) {
        tick=0;display(hallRequest);hallRequest='';break;
      }
      // 試演準備期不讓高耗魔夥伴因等待而被收回。
      if(trial && !state.floor.started && state.hero.pack) state.hero.pack.mp=maxMana(state.hero);
      if(!stopped && !background) view.advance(state);
      tick-=STEP;
      if(contractRequest && !state.dead && !state.travel) {
        if(contractRequest==='summon') contractRequest='';
        tick=0;display('contract','',{plan:contractRequest});break;
      }
      if(syncStory()) break;
    }
    if((!match || state.hero.divine && !lab) && (dirty && !match || now-lastSave>=1200)) {persist();lastSave=now;}
    if(state.dead) {tick=0;display('dead');}
    else if(!state.travel && !exploring(state.hero)) display('arrival');
  }
}
function syncHatches(point,lock){
  const visibleDoors=page || lock || story.open || match || walkingTo || state.home.lodging?.uprising?[]:point.doors??[];
  for(let i=0;i<Math.max(visibleDoors.length,hatchButtons.length);i++){
    const door=visibleDoors[i];
    if(!hatchButtons[i]){
      const extra=hatchButtons[0].cloneNode(false);
      extra.removeAttribute('id');el('scene').append(extra);hatchButtons.push(extra);
    }
    const hatch=hatchButtons[i];
    hatch.hidden=!door || door.x<3 || door.x>97 || door.y<8 || door.y>93;
    if(hatch.hidden)continue;
    hatch.style.left='clamp(54px,'+door.x+'%,100% - 54px)';hatch.style.top=door.y+'%';
    const guest=cabinVisit?.room===door.index;
    hatch.disabled=!!guest && !cabinVisit.entered;
    const label=guest?visitHint(state.hero,cabinVisit):door.closed?'敲門':'生活艙 '+(door.index+1)+' ›';
    if(hatch.dataset.room!==String(door.index) || hatch.textContent!==label){
      hatch.dataset.room=door.index;
      hatch.textContent=label;
      hatch.setAttribute('aria-label','生活艙 '+(door.index+1)+' · '+label);
      hatch.onclick=()=>{
        doorRoom=door.index;
        if(door.closed && !guest && !page && !terminal.busy && !cloud?.locked){
          const reply=knockCabin(state,doorRoom);
          if(reply.visit){cabinVisit=reply.visit;ui.note(reply.message);return;}
          return display('quarters',reply.message);
        }
        toggleMenu('quarters');
      };
    }
  }
}
function renderPanels(now){
  if(page==='horizon')terminal.draw(now/1000);
  if(page==='signal') paintRadio(el('signalArt'),now/1000,state.hero);
  if(page==='quarters')drawQuarters(el('berthScene'),state,residentsInView,now/1000);
  if(page==='outpost') drawPost(el('postScene'),state,now/1000,postWalk);
  if(page==='kitchen') drawHearth(el('fireplace').getContext('2d'),!!state.home.hearth,now/1000);
  farmPreview?.(now/1000);
  fitting?.draw(now/1000);
  spiritDemo?.(now);
}
function renderTogether(frameData,delta,now){
  const scene=frameData.scene;
  if(page && (coop.raid || coop.down || scene.travel))display('');
  if(match && (coop.raid || coop.down || scene.travel))finishBattle('leave');
  if(match && !page){
    tick+=delta;
    while(tick>=STEP && match){
      tick-=STEP;
      const result=advancePromotion(match,controls.poll(),emit);
      if(result){finishBattle(result);break;}
      if(contractRequest)break;
    }
  }
  if(!page && !coop.down && !coop.raid){
    if(hallRequest==='promotion' || hallRequest==='inspect'){const name=hallRequest;hallRequest='';display(name);}
    else if(contractRequest){
      if(contractRequest==='summon')contractRequest='';
      display('contract','',{plan:contractRequest});
    }
  }
  const t=match?.battle??scene;
  el('realmHUD').hidden=!t.duel;
  el('game').classList.toggle('inRealm',!!t.duel);
  if(t.duel?.raid){el('realmHUD').classList.add('raidHUD');refreshRaid({battle:t});}
  else if(match)refreshRealm(match);
  if(cabinVisit && !page && !coop.guest)cabinVisit=stepCabinVisit(state,cabinVisit,delta);
  time+=delta;view.advance(t);
  // 星港名單和共闖可能包含相同的玩家。已畫出完整角色的隊友不再畫第二個分身。
  const travelers=plaza.travelers?.size?new Map(plaza.travelers):null;
  if(travelers)for(const player of frameData.roster)travelers.delete(player.id);
  const point=view.draw(t,time,delta,1,null,null,travelers,false,cabinVisit,null,match?null:frameData.allies);
  ui.update(t,point,null,null,null,true);syncDeck(now,point);
  if(!coop.raid){
    if(page==='zero')zeroUI.frame(delta);
    if(coop.guest && scene.hero.guild?.level===4 && !scene.hero.guild.to)state.elevator.guildChat=true;
    legionUI.sync();syncGod();cityUI.sync();plaza.sync(delta);
    syncHatches(point,coop.guest);
    if(page==='legion')courtPreview(document.querySelector('.royalSeat canvas'),activeState().hero,now/1000);
    refreshCalendar(state,el,Date.now());
    refreshHealth(state,el,Date.now(),!!page,false);
    syncFrontierHud(state,el('horizonKey'),!!match);
    signalBadge(el('signalBadge'),state,page || match);
    renderPanels(now);
  }
  cloud?.checkpoint(state);
}
function frame(now) {
  if(save.retired) return;
  const live=liveWorld();
  syncWorldMenu(live);
  if(cloud?.locked)controls.clear();
  if(!coop?.raid)friends?.sync(now);
  if(cloud?.suspended || cloud?.locked && !live || backgroundBusy()) {
    prev=now;requestAnimationFrame(frame);return;
  }
  if(coop?.busy){
    const delta=Math.max(0,Math.min(.1,(now-prev)/1000));prev=now;
    try{
      const frameData=coop.frame(delta,now);
      if(frameData)renderTogether(frameData,delta,now);
    }catch(e){console.error(e);ui.note('連線異常，正在返回');coop.command('exit');}
    requestAnimationFrame(frame);return;
  }
  sharedAdam?.tick();
  checkDeadline();
  const dt=Math.max(0,Math.min((now-prev)/1000,.1));prev=now;
  if(page==='zero') zeroUI.frame(dt);
  runScene(dt,now,live,false);
  cloud?.checkpoint(state);
  const lock=playerGuide(),mission=lock?null:missionCue(),guide=lock??mission;
  const host=availableHost(guide);
  if(cabinVisit){
    cabinVisit=match?null:stepCabinVisit(state,cabinVisit);
  }
  const point=view.draw(activeState(),time,!live && (page || story.open)?0:dt,tick/STEP,guide,host,sharedAdam?.tracks??plaza.travelers,introView.focused(),cabinVisit,friends?.visitors);
  story.render(now);
  audition?.update(now);
  trialBar?.sync?.();
  legionUI.sync();
  if(page==='legion')courtPreview(document.querySelector('.royalSeat canvas'),activeState().hero,now/1000);
  syncGod();cityUI.sync();plaza.sync(dt);
  ui.update(activeState(),point,lock,mission,host,introView.skip());syncDeck(now,point);
  introView.update(guide,!!(page || story.open || match || walkingTo));
  for(const [marker,pos,q] of [[approachButton,point.post,guide],[hostButton,point.host,host]]) {
    marker.hidden=!pos || !!page || story.open;
    if(marker.hidden) continue;
    marker.style.left=pos.x+'%';marker.style.top=pos.y+'%';
    const label=(q.close?'互動 · ':'走近並互動 · ')+q.destination;
    if(marker.title!==label) {marker.title=label;marker.setAttribute('aria-label',label);}
  }
  syncHatches(point,lock);
  const button=el('resumeCourse'),action=el('questAction');
  button.hidden=!!(lock || !courseEnabled || match || story.open || state.dead || state.travel ||
    state.hero.career.stage!=='play');
  const call=walkingTo?'停止帶路':mission?.page?'前往'+titles[mission.page]+'　›':travelButton(state,mission);
  action.hidden=button.hidden || !call;
  if(!action.hidden && action.textContent!==call) action.textContent=call;
  if(now>=nextCareBadge){
    const alert=careAlert(state.home),badge=el('residentAlert');
    badge.hidden=!alert;badge.textContent=alert;nextCareBadge=now+750;
  }
  const realNow=Date.now();
  refreshCalendar(state,el,realNow);
  refreshHealth(state,el,realNow,!!(page || story.open || match),false);
  if(match?.battle.duel.raid) {
    refreshRaid(match);
    if(lab) refreshLabClock(lab,el('labLive'));
  }
  else if(match) refreshRealm(match);
  signalBadge(el('signalBadge'),state,page || story.open || match || lock);
  syncFrontierHud(state,el('horizonKey'),!!(match || lock || story.open));
  renderPanels(now);
  requestAnimationFrame(frame);
}
view.sync(state);
persist();
cloud?.attach(persist,state);
if(state.dead) display('dead');
else if(coop?.resume())display('');
// 限第六層獨立教學試演，方便直接檢查改版畫面，不改正式遊戲的初始選單。
else if(courseDemo && state.floor.n===6 && ['pause','arts','character','talents','home','map','provisions','aid','inventory','gear','craft'].includes(params.get('panel'))) display(params.get('panel'));
else if(courseDemo && state.floor.n===6 && params.get('panel')==='course') journalChapter(6);
else if(assemblyDemo) display('craft');
else if(bagDemo) display('inventory','試演不存檔 · 移到圖示或輕點查看物品');
else if(emergencyDemo) display('domestic','獨立試演 · 先用兩劑解毒，手搖復電，修理洗衣機，再試試睡眠與治療。');
else if(farmDemo && params.get('panel')==='farm') display('farm');
else if(farmDemo && params.get('panel')==='build') display('build');
else if(careTrial && params.get('panel')!=='door') display('quarters');
else if(horizonDemo && params.get('panel')==='door') ui.note('點黑色艙門敲門，獲准後自動進門');
else if(horizonDemo) display('horizon');
else if(returnDemo) display('stops');
else if(riftDemo) {
  if(state.hero.divine && params.get('start')==='incense') display('arts','試演 · 3,000 香火。關閉選單，按 8 成神、9 送神、O 燒香拜佛。');
  else display(params.get('go')==='1'?'':'pause');
}
else if(zeroDemo) display('zero');
else if(signalDemo) display('signal');
else if(outpostDemo) display(params.get('start')==='echo'?'map':'outpost','獨立試演 · 按 E 開門，往右尋找光柱。回艙按 G 選擇結局。');
else if(rideTrial || liveWorld() || adamDemo || portDemo || courseDemo && state.floor.n===11) display('');
else if(partnerDemo)display('partners');
else if(bazaarDemo) display('inspect');
else if(raidDemo || state.hero.raidDrop && guildTarget(state)?.raid) display('raid');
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
else if(!havenDemo && !reaperDemo && !bloodDemo && !shadowDemo && !bowDemo && !swordDemo && state.floor.started && !state.dead && !state.travel && !syncStory()) display('pause');
const backgroundBusy=bindWorldFocus({
  active:backgroundActive,
  release(){
    walkingTo=null;controls.clear();
    if(!save.retired && !cloud?.suspended)persist();
  },
  advance:backgroundWorld,
  resume(){
    prev=performance.now();controls.clear();
    if(save.retired || cloud?.suspended)return;
    view.sync(activeState());sharedAdam?.refresh();
  }
});
requestAnimationFrame(frame);
if(courseDemo && state.floor.n===6 && params.get('panel')==='field')requestAnimationFrame(()=>fieldUI.intercept('inventory'));
if(courseDemo && state.floor.n===6 && params.get('panel')==='keys')requestAnimationFrame(()=>deck.open());
}
