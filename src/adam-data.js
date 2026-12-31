import { raidLife } from './raid-data.js';

// 敵我共用招式、階段、判定和原始面板。以下血量、招式與槽位為暫定試玩值。
export const adamId='originAdam',adamName='原初感染者・亞當',adamHP=raidLife(9)*100;
export const adamTargetHint='共鬥時亞當追擊本輪在場累積傷害最高的玩家。寄生孢子、感染爆裂隨機點名其他人，脊刺穿心、巨臂處決瞄準最遠的人。紅區出現後可移動閃避。';
export const adamExperienceHint='亞當倒下時，每 1 點個人有效傷害獲得 1 EXP。溢傷不計，排名與尾刀不影響經驗。';
export const adamFee=20000;
export const adamPactHint='死靈君王須由本人或軍團尾刀，預留 20,000 槽，原地按 1 呼喊，最多三次，玩家槽同種限一隻，移入真身後可再收服。每次成功率等於本輪個人有效傷害占亞當最大生命的比例，含軍團，最高 100%。';
// 殘魂只記有效傷害。舊版尚未消散且無法還原戰報的殘魂沿用當時的機率。
export function adamRate(soul){
  if(soul.adamContribution===undefined)return .001;
  return Math.min(1,Math.max(0,soul.adamContribution/adamHP));
}
export function adamRateText(rate){
  if(rate>0 && rate<.0001)return '＜0.01%';
  if(rate<1 && rate>.9999)return '＞99.99%';
  return Number((rate*100).toFixed(2))+'%';
}
export function recoverAdamContribution(p,damage){
  if(!Number.isFinite(damage) || damage<=0)return;
  const soul=p.legion?.souls.find(v=>v.d.id===adamId);
  if(soul)soul.adamContribution??=damage;
}
export const adamWaitMinutes=10,adamWait=adamWaitMinutes*60000;

// 擊殺時 last 正是最後一擊的現實時間。舊版等待中的紀錄沿用原起點，不從更新時重算。
export function adjustAdamWait(b) {
  if(b?.until && b.until-b.last===72*3600000) b.until=b.last+adamWait;
}
export const adamForms=['人形獵殺','肢體異變','感染母巢','巨體崩毀','病毒原點'];
export const adamMoves=[
  ['裂爪',340,1.18,'claw',98,'退開'],
  ['追獵突襲',510,1.26,'dash',66,'跳過衝刺'],
  ['脊刺穿心',1260,1.55,'spike',64,'離開紅區'],
  ['骨刃橫掃',890,1.4,'sweep',210,'跳過骨刃'],
  ['觸鬚絞殺',1430,1.5,'fang',54,'避開三連刺'],
  ['寄生孢子',730,1.28,'seed',70,'離開孢子'],
  ['召集屍群',520,1.7,'swarm',95,'散開，清理感染者'],
  ['瘟疫波',1160,1.46,'wave',370,'跳過衝擊波'],
  ['感染爆裂',1780,1.68,'blast',102,'遠離光圈'],
  ['震碎地基',1860,1.8,'quake',880,'跳起避震'],
  ['巨臂處決',2800,1.72,'crush',90,'離開落點'],
  ['腐蝕雨',1490,1.65,'rain',50,'站進空隙'],
  ['原點歸零',18000,2.6,'zero',61,'進入藍色避難區']
].map(([name,hit,wind,shape,r,hint])=>({name,hit,wind,shape,r,hint}));
export const adamPhase=hp=>hp>adamHP*.8?0:hp>adamHP*.6?1:hp>adamHP*.4?2:hp>adamHP*.2?3:4;
export const adamFury=hp=>hp<=adamHP*.1;
export const adamSpeed=110;
export const adamSpec=()=>({id:adamId,name:adamName,grade:5,tier:9,max:adamHP,atk:adamMoves[0].hit,
  guard:0,speed:adamSpeed,moves:adamMoves.map(m=>({...m})),passives:['五段異變','極危狂暴','脫戰再生']});
export function validAdamSpec(d) {
  const ref=adamSpec();
  return ['id','name','grade','tier','max','atk','guard','speed'].every(k=>d[k]===ref[k]) &&
    JSON.stringify(d.moves)===JSON.stringify(ref.moves) && JSON.stringify(d.passives)===JSON.stringify(ref.passives);
}
const adamDecks=[[0,1,2],[3,4,5,1],[6,7,8,4],[9,10,4,6],[12,11,9,10,6,8]];
export function adamCast(hp,turn,x,target,lo,hi) {
  const stage=adamPhase(hp),deck=adamDecks[stage],index=deck[turn%deck.length],move=adamMoves[index];
  const fury=adamFury(hp),aim=Math.min(hi-25,Math.max(lo+25,target));
  const safe=Math.min(hi-72,Math.max(lo+72,aim+(aim>(lo+hi)/2?-122:122)));
  const wind=move.wind*(fury?.74:1);
  return {index,wind,left:wind,origin:x,aim,safe,stage,fury};
}
// [左端、右端、高度] 同時供打擊與警戒線使用。零點以外側兩段標出危險區。
export function adamZones(c,lo,hi) {
  const {shape,r}=adamMoves[c.index],{origin:x,aim,safe}=c;
  if(shape==='zero') return [[lo,safe-r,245],[safe+r,hi,245]];
  if(shape==='dash') return [[Math.min(x,aim)-32,Math.max(x,aim)+32,48]];
  if(['sweep','wave','quake'].includes(shape)) return [[x-r,x+r,42]];
  const center=shape==='claw'?x:aim;
  const offsets=shape==='rain'?[-570,-380,-190,0,190,380,570]:shape==='fang'?[-165,0,165]:[0];
  return offsets.map(n=>[center+n-r,center+n+r,shape==='claw'?70:242]);
}
export const adamHits=(cast,target,lo,hi)=>adamZones(cast,lo,hi).some(([l,r,h])=>target.x>=l && target.x<=r && target.y>264-h);
export const adamDamage=cast=>adamMoves[cast.index].hit*(cast.fury?1.6:1);
export const adamRecovery=hp=>adamFury(hp)?.45:1.05;
export const adamHeal=(hp,seconds)=>Math.min(adamHP,hp+seconds*adamHP*.001/60);

// 試演的必定回應只跟著該次記憶體實例，不進存檔，也不改正式亂數。
const rehearsalPacts=new WeakMap();
export const practicePact=(c,sure,loan=false)=>rehearsalPacts.set(c,{sure,loan});
export const autoPact=c=>!!rehearsalPacts.get(c)?.sure;
export const trialLoan=c=>!!rehearsalPacts.get(c)?.loan;
