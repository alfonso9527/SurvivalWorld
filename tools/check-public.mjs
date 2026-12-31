// 只讀取公開頁面與遊戲模組，不登入、不送出傷害、不接觸玩家存檔。
import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { adamSheets } from '../assets/adam-sprites.js';
import { deityAtlas } from '../assets/divine-sheet.js';
import { legendAtlas } from '../assets/legend-brush.js';
import { courtAtlas, garnetAtlas } from '../assets/court-sheet.js';
import { partnerSheets } from '../assets/partner-atlas.js';
import { VERSION } from '../src/data.js';

const root='https://alfonso9527.github.io/SurvivalWorld/';
const local=path=>readFileSync(path,'utf8').replaceAll('\r\n','\n');
const index=local('index.html');
const {imports}=JSON.parse(index.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
const entry=index.match(/<script type="module" src="([^"]+)"/)[1];
async function verify(url,path){
  const response=await fetch(new URL(url,root),{signal:AbortSignal.timeout(15000),cache:'no-store'});
  if(!response.ok)throw Error(path+' HTTP '+response.status);
  const body=(await response.text()).replaceAll('\r\n','\n');
  if(body!==local(path))throw Error(path+' 尚未同步');
}
for(let i=0;i<14;i++){
  try{
    const tag=encodeURIComponent(process.env.GITHUB_SHA??VERSION)+'-'+i;
    await Promise.all([verify('?beta=1&verify='+tag,'index.html'),verify('?verify='+tag,'index.html')]);
    await verify(entry,'src/main.js');
    for(const name of ['controls','careers','role-ui','shared-play','zero-control','divine-data','divine-rest','divine-ui','divine-combat','menus','warehouse','locker','inventory','item-tip','workshop','save','pantry','assembly','assembly-ui','cabin-ui','living-trial','inventory-ui','equipment-ui','plaza-ui','plaza-data','plaza-trade','plaza-deal','shop','shop-ui','partner-data','partners','pet-loot','pet-work','mount-battle','mount-travel','recycling','broker-ui','partner-ui','catalog','revival-data','revival','revival-ui','companion-ui','coins','order-ui','haven-ui','first-aid','first-aid-ui','shop-data','haven','haven-data','course-data','quest-notes','adam-data','world-adam','metro','metro-ui','metro-combat','beta-client','game','data']){
      const file='./src/'+name+'.js';
      await verify(imports[file],file);
    }
    for(const file of ['./src/navigation.js','./assets/divine-sheet.js','./assets/divine-motion.js','./assets/divine-strikes.js','./assets/wukong-art.js','./assets/legend-brush.js','./assets/legend-arts.js','./assets/skill-motion.js','./assets/blade-end.js',
      './assets/blade-dimension.js','./assets/blood-flow.js','./assets/blood-moon.js','./assets/pact-cast.js','./src/combat-feedback.js',
      './assets/reaper-aura.js','./assets/reaper-regalia.js','./assets/sword-arts.js','./assets/attack-motion.js','./assets/shadow-art.js','./assets/spirit-cast.js','./assets/sword.js','./assets/archery.js','./assets/divine-motion.js','./assets/blood-doll.js','./assets/blood-motion.js','./assets/contact.js','./src/royal-weapons.js',
      './assets/royal-arsenal.js','./assets/court-sheet.js','./assets/court-domain.js','./assets/blood-throne.js','./src/contract-data.js','./src/reaper-combat.js','./src/reaper-data.js','./src/legion-battle.js','./src/reaper-controls.js','./src/cavalry.js','./src/sovereign.js','./src/court-ui.js','./assets/regal-ride.js','./assets/contract-ride.js','./src/horizon.js','./src/horizon-data.js','./src/horizon-ui.js','./src/horizon-trial.js','./assets/horizon.js','./src/exchange.js','./src/quick-menu.js','./src/beta-ui.js','./src/beta-nickname.js','./src/beta-admin.js','./src/beta-save.js','./src/mail-ui.js','./src/mail-admin.js','./src/mail-inbox.js','./src/mail-catalog.js','./src/mail-delivery.js','./src/starport-actors.js','./src/starport-link.js',
      './src/starport-ui.js','./src/hud.js','./assets/starport.js','./assets/assembly-icons.js','./assets/warehouse-icons.js','./assets/adam.js','./assets/adam-sprites.js','./assets/reaper-art.js','./assets/partner-art.js','./assets/partner-atlas.js','./assets/partner-fallback.js','./assets/partner-motion.js','./src/view.js','./src/motion.js','./assets/actors.js','./assets/rider-pose.js','./assets/blood-art.js','./assets/divine-doll.js','./assets/companion-icons.js','./assets/divine-art.js','./supabase/functions/shared/nickname.js']){
      await verify(imports[file],file);
    }
    for(const url of [deityAtlas,legendAtlas,courtAtlas,garnetAtlas,...Object.values(partnerSheets),...adamSheets]){
      const path=url.split('?')[0];
      const response=await fetch(new URL(url,root),{signal:AbortSignal.timeout(15000),cache:'no-store'});
      if(!response.ok || !readFileSync(path).equals(new Uint8Array(await response.arrayBuffer())))throw Error(path+' 尚未同步');
    }
    await verify(index.match(/href="(style\.css\?v=[a-f0-9]+)"/)[1],'style.css');
    console.log('公開站 v'+VERSION+' 內測與單機入口、主程式、樣式、夥伴、御座、終結技與亞當圖集及相關模組內容一致');
    break;
  }catch(error){
    if(i===13)throw error;
    console.log('等待 Pages 更新',error.message);
    await wait(6500);
  }
}
