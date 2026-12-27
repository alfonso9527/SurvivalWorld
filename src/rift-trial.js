import { addRift, riftThemes } from './rift.js';
import { monster } from './data.js';
import { fieldTrial } from './disaster-trial.js';
import { raidTrial } from './promotion-trial.js';
import { openFloor, interact, portal } from './expedition.js';
import { bloodCap } from './blood-data.js';
import { MEDIUM, masks } from './divine-data.js';

// 試演以同階星門的角色出發，保留職業技能快捷與數值，只移除公會位置。
const riftJobs={blade:'刀客',summoner:'召喚師',archer:'弓箭手',assassin:'刺客',blood:'噬血者',reaper:'死靈君王',medium:'請神使'};
function riftSelection(params) {
  const role=params.get('job'),k=params.get('zone'),t=params.get('tier');
  return {role:Object.hasOwn(riftJobs,role)?role:'blade',family:/^[012]$/.test(k)?Number(k):0,tier:/^[0-9]$/.test(t)?Number(t):0};
}
export function riftTrial(params) {
  const {role,family,tier}=riftSelection(params);
  const s=fieldTrial('market',17+family,tier,false,MEDIUM);
  if(role!=='medium') {
    const job=role==='blade'?true:role==='summoner'?false:role;
    s.hero=raidTrial(tier,null,job,true).hero;
    delete s.hero.guild;
    if(s.hero.blood) s.hero.blood.pool=bloodCap(s.hero);
  }
  // 隔離試演提供足夠香火，沿用正式請神的消耗與倒數。
  if(role==='medium' && params.get('start')==='incense') {
    s.hero.divine.owned=masks.map(g=>g.id);
    s.hero.divine.incense=3000;
  }
  const f=s.floor;
  f.n=12;f.open=true;f.aperture=1;
  addRift(f,monster,family);
  openFloor(s,()=>.99);f.started=true;
  s.hero.x=424;
  interact(s,portal(s),()=>{});
  return s;
}
export function riftControls(root,params) {
  const {role,family,tier}=riftSelection(params);
  const options=(list,id)=>Object.entries(list).map(([k,n])=>'<option value="'+k+'"'+(String(id)===k?' selected':'')+'>'+n+'</option>').join('');
  root.insertAdjacentHTML('afterbegin','<section class="riftPick"><b>雙塔裂隙　／　獨立試演</b><div>'+
    '<select id="riftJob" aria-label="職業">'+options(riftJobs,role)+'</select>'+
    '<select id="riftTier" aria-label="獵場階級">'+options(Array.from({length:10},(_,i)=>i+' 階'),tier)+'</select>'+
    '<select id="riftZone" aria-label="場地">'+options(riftThemes.map(o=>o.name),family)+'</select></div>'+
    '<p id="riftAdvice"></p>'+
    '<p>往右跳上兩座高台，按 E 點燈，消滅精英。星門右上還藏著一顆星。帶著隱星擊倒首領，寶匣會升為傳說。</p>'+
    '<p>A、D 移動，空白鍵長跳或短跳，按 S 穿台，J 普攻。手機可點頭頂提示。</p>'+
    '<button id="riftNew">套用選擇並重新試演</button></section>');
  const picker=document.getElementById('riftJob');
  picker.onchange=()=>{
    const tips={medium:'請神使可在神明列請神，保留凡人等級。',blood:'噬血者開場滿血池，按住 1 獻血補充。',archer:'弓箭手從遠處鎖定敵人，配合箭雨與跳躍。',summoner:'召喚師已攜帶契約獸出戰。',blade:'刀客可先按住 J 累積劍心，再銜接刀技。',reaper:'死靈君王能呼喚新精英和首領，加入亡靈軍團。',assassin:'刺客利用潛行近身，擊殺後接續追擊。'};
    document.getElementById('riftAdvice').textContent=tips[picker.value];
  };
  picker.onchange();
  document.getElementById('riftNew').onclick=()=>{
    const url=new URL(location.href);
    for(const key of ['Job','Zone','Tier']) url.searchParams.set(key.toLowerCase(),document.getElementById('rift'+key).value);
    url.searchParams.set('go','1');
    location.assign(url);
  };
}
