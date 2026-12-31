// 只讀取公開頁面與遊戲模組，不登入、不送出傷害、不接觸玩家存檔。
import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { adamSheets } from '../assets/adam-sprites.js';
import { deityAtlas } from '../assets/divine-sheet.js';
import { legendAtlas } from '../assets/legend-brush.js';
import { courtAtlas, garnetAtlas } from '../assets/court-sheet.js';
import { partnerSheets } from '../assets/partner-atlas.js';
import { betaLibrary } from '../src/beta-client.js';
import { VERSION } from '../src/data.js';

const root='https://alfonso9527.github.io/SurvivalWorld/';
const local=path=>readFileSync(path,'utf8').replaceAll('\r\n','\n');
const index=local('index.html');
const entry=JSON.parse(index.match(/bootGame\((\{"version":.*\})\);/)[1]);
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
    await Promise.all([verify(entry.game.url,'assets/play.js'),verify(entry.css.url,'style.css'),verify(betaLibrary,betaLibrary)]);
    for(const url of [deityAtlas,legendAtlas,courtAtlas,garnetAtlas,...Object.values(partnerSheets),...adamSheets]){
      const path=url.split('?')[0];
      const response=await fetch(new URL(url,root),{signal:AbortSignal.timeout(15000),cache:'no-store'});
      if(!response.ok || !readFileSync(path).equals(new Uint8Array(await response.arrayBuffer())))throw Error(path+' 尚未同步');
    }
    console.log('公開站 v'+VERSION+' 單機與內測入口、合併程式、登入元件、樣式與圖集內容一致');
    break;
  }catch(error){
    if(i===13)throw error;
    console.log('等待 Pages 更新',error.message);
    await wait(6500);
  }
}
