import { adamWaitMinutes, adamTargetHint, adamExperienceHint, adamPactHint } from './adam-data.js';

// 星港專用座標，角色與攤位共用四樓的地面與天橋。新報價和每座安全層的庫存為暫定試玩值。
export const portGate=1154;
export const portSpan=1024;
export const portDistricts=[
  {name:'迎星廣場',sign:'旅人商會',color:'#61efd9',shade:'#197984',vendor:'星棠',goods:'wood',ai:['落雨','阿柴'],job:['刀客','召喚師']},
  {name:'赤銅工坊',sign:'銅火鍛坊',color:'#ffbc70',shade:'#aa493d',vendor:'鐵燈',goods:'gear',ai:['小滿','鏽刃'],job:['刺客','刀客']},
  {name:'流螢花園',sign:'流螢藥房',color:'#b2f18e',shade:'#34754d',vendor:'青禾',goods:'herb',ai:['莓果','竹風'],job:['弓箭手','噬血者']},
  {name:'月潮碼頭',sign:'月潮商行',color:'#8ad7ff',shade:'#3657ac',vendor:'汐音',goods:'gem',ai:['白鯨','小燼'],job:['死靈君王','請神使']},
  {name:'觀星塔院',sign:'銀河貨棧',color:'#dfa7ff',shade:'#76499a',vendor:'夜衡',goods:'gem',ai:['半夏','南星'],job:['召喚師','請神使']}
];
export const portHint='內測點好友，從真人名單或輸入旅人編號送邀請。接受後可以私聊，空手回電梯可傳送至開放來訪的好友家。要同玩，主人點「開放共闖」，好友點「一起闖關」。最多四人，物資各拿一份。切換分頁不會暫停，主人要保持遊戲開啟。副本外按 B 開背包、C 看角色、V 配技能，Esc 開多人選單。操作主人電梯請點「共闖」。倒地 30 秒內靠近按 E 救援。全員空手回艙才能換樓。在公會三樓中央星門，全員確認就能一起打裝備。公會三樓右端上四樓星港市集，進場自動開啟聊天大廳。內測各安全層共用四樓。星港和病毒原點切換分頁或開選單都不會暫停，挑戰亞當時仍會受傷。真人聊天會顯示公開暱稱和固定旅人編號，可在「雲端帳號」改名，名單可查看所在區，回到電梯、單人世界、支線和副本都能聊。按 Enter 或點「＋」展開。斷線會自動重連，等顯示在線人數再發言。切到人機才可詢價，單機只開放人機。走近攤主或人機按 E，也可點聊天裡的交易，輸入「收木材 2」或「賣晶石 1」詢價。買入送到隨身背包，賣出與換物使用電梯箱。請神使可穿戴已取得的 0～9 階裝備。';
export const atPort=p=>p.guild?.level===4 && !p.guild.to;
export const portStart=i=>portGate+portSpan*i;
export const portRight=portStart(portDistricts.length)-42;
export const portIndex=x=>Math.min(portDistricts.length-1,Math.max(0,Math.floor((x-portGate+24)/portSpan)));
export const portPeople=[],portPads=[],portGates=[];
const portGoods=['wood','gear','herb','gem'];
for(const [i,d] of portDistricts.entries()) {
  const x=portStart(i);
  const pads=[
    [[484,58,140],[629,110,156],[787,110,164],[920,58,104]],
    [[492,61,132],[643,120,148],[795,120,156],[933,64,90]],
    [[476,52,124],[618,85,148],[783,138,178],[941,72,88]],
    [[495,64,144],[640,122,124],[786,96,168],[929,50,108]],
    [[480,63,116],[612,126,144],[782,126,196],[932,59,94]]
  ][i];
  for(const [dx,h,w] of pads) portPads.push({x:x+dx,h,w});
  portGates.push({x:x+410,to:(i+1)%portDistricts.length});
  const person=(id,name,job,goods,dx,h,coat,hair,ai)=>({id,name,job,goods,x:x+dx,h,coat,hair,ai,district:i,color:d.color});
  portPeople.push(person('shop'+i,d.vendor,d.sign,d.goods,217,0,d.shade,'#613e51',false),
    person('walk'+i,d.ai[0],d.job[0],d.goods,675,0,['#37649e','#b84e60','#65943e','#a77854','#7646b1'][i],'#392e54',true),
    person('roof'+i,d.ai[1],d.job[1],portGoods[(i+2)%4],pads[2][0],pads[2][1],'#954e77',['#cd9740','#574078','#3a808b','#3c5178','#b26043'][i],true));
}
export const portBots=portPeople.filter(o=>o.ai);
export function portPosition(o,t) {
  const phase=t*.53+o.district*1.63+(o.h?1.1:0),range=o.ai?(o.h?45:99):0;
  return {x:Math.round(o.x+Math.sin(phase)*range),h:o.h,face:Math.cos(phase)>0?1:-1,
    walk:range?Math.sin(t*9)*Math.min(1,Math.abs(Math.cos(phase))*1.5):0};
}
export function portTarget(p,t,base) {
  if(!atPort(p) || !p.grounded) return null;
  for(const o of portPeople) {
    const {x,h}=portPosition(o,t);
    if(p.y===base-h && Math.abs(p.x-x)<=67) return {person:o.id,x,label:(o.ai?'人機':'攤主')+' · '+o.name+'　交易',button:'交易'};
  }
  if(p.y===base) for(const gate of portGates) {
    if(Math.abs(p.x-gate.x)<=46) return {x:gate.x,ride:gate.to,label:'星軌 → '+portDistricts[gate.to].name,button:'搭乘'};
  }
  return null;
}
export const metroHint='搭電梯到殭屍都市並踏出艙門記錄座標。在安全層公會四樓開啟外界之門，右行深入末日都市。回程信標越深入越慢，受傷會中斷。死亡失去角色與個人路線。病毒原點的亞當有五階段，擊殺後現實時間 '+adamWaitMinutes+' 分鐘重生，離線也計時。雲端內測全服共用一隻，進入核心即可並肩戰鬥，點血條看貢獻榜，有效傷害可領獎。'+adamTargetHint+adamExperienceHint+'單機和試玩分開。'+adamPactHint+'獨立試玩可選十王滿編，收服亞當成功才由試玩戰豬讓位。';
