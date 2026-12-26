import { godKit, godWeapon } from './divine-data.js';
import { reaperKit, reaperBasic } from './reaper-data.js';
import { bloodKit, bloodBasic } from './blood-data.js';
import { assassinKit, assassinBasic } from './assassin-data.js';
import { bowKit, bowBasic } from './bow-data.js';
import { bladeBasic } from './sword-combat.js';
import { swordKit, swordArts } from './sword-data.js';
import { evolved } from './contract-data.js';
import { summonKit } from './summon-data.js';
// 職業戰鬥試玩資料。保留原五職 L 技能、被動及既有傷害公式。新名稱、範圍、倍率與冷卻均待試玩校準。
export const jobCombat=[
  {basic:{name:'裂刃',desc:'近身扇形斬擊，可命中多個敵人。',range:78,color:'#ff9263'},
    arts:['cleave','wave','whirl','rushCut','quake']},
  {basic:{name:'靈針',desc:'中距離單體靈力攻擊，命中回復 1 點生命。',range:102,limit:1,heal:1,color:'#86ffad'},
    arts:['thorn','heal','bloom','purge','renewal']},
  {basic:{name:'冰矢',desc:'遠距離單體冰矢，短暫凝滯敵人 0.18 秒。',range:145,limit:1,freeze:.18,color:'#94c5ff'},
    arts:['iceLance','frost','shatter','coldMist','blizzard']},
  {basic:{name:'盾擊',desc:'近距離盾擊，可命中多敵並加強擊退。',range:58,push:210,color:'#cc9bff'},
    arts:['shieldBash','ward','bulwark','repulse','sanctuary']},
  {basic:{name:'連發彈',desc:'遠距離單體機械射擊，射程最遠。',range:180,limit:1,color:'#ffce67'},
    arts:['burstShot','pull','shockMine','overdrive','railgun']},
  summonKit,swordKit,bowKit,assassinKit,bloodKit,reaperKit,godKit
];
const hit=(name,desc,seconds,color,range,scale,extra={})=>({name,desc,seconds,color,range,scale,hit:true,...extra});
const utility=(name,desc,seconds,color,extra)=>({name,desc,seconds,color,...extra});
const red='#ff9263',green='#86ffad',ice='#94c5ff',violet='#cc9bff',gold='#ffce67';
export const newJobArts={
  ...swordArts,
  cleave:hit('連斬','前方 92 範圍，造成 1.6 倍普攻傷害',3,red,92,1.6),
  whirl:hit('旋刃','周圍 105 範圍，造成 1.8 倍普攻傷害',7,red,105,1.8,{radial:true}),
  rushCut:hit('突斬','前方 130 範圍，造成 2 倍普攻傷害並強力擊退',8,red,130,2,{push:260}),
  quake:hit('裂地','周圍 155 範圍，造成 3.5 倍普攻傷害並強力擊退',18,red,155,3.5,{radial:true,push:300}),
  thorn:hit('藥刺','前方 145 範圍，造成 1.5 倍普攻傷害，命中回復 4 點生命（最多 12）',4,green,145,1.5,{heal:4,cap:12}),
  bloom:hit('靈花','周圍 95 範圍，造成 1.4 倍普攻傷害，命中回復 3 點生命（最多 9）',7,green,95,1.4,{radial:true,heal:3,cap:9}),
  purge:hit('淨化','前方 120 範圍，造成 2 倍普攻傷害並強力擊退',9,green,120,2,{push:240}),
  renewal:utility('復甦','回復 50 點生命，並在 2 秒內抵擋怪物傷害',24,green,{restore:50,guard:2}),
  iceLance:hit('冰槍','前方 205 範圍，造成 1.7 倍普攻傷害並凍結 0.6 秒',4,ice,205,1.7,{freeze:.6}),
  shatter:hit('碎冰','周圍 115 範圍，造成 2 倍普攻傷害',7,ice,115,2,{radial:true}),
  coldMist:hit('寒霧','周圍 175 範圍，造成 1 倍普攻傷害並凍結 2.5 秒',12,ice,175,1,{radial:true,freeze:2.5}),
  blizzard:hit('冰封','周圍 220 範圍，造成 3 倍普攻傷害並凍結 3 秒',22,ice,220,3,{radial:true,freeze:3}),
  shieldBash:hit('震盾','前方 85 範圍，造成 1.6 倍普攻傷害並強力擊退',4,violet,85,1.6,{push:300}),
  bulwark:utility('固守','2.5 秒內抵擋怪物傷害',9,violet,{guard:2.5}),
  repulse:hit('震退','周圍 145 範圍，造成 1.4 倍普攻傷害並強力擊退',8,violet,145,1.4,{radial:true,push:360}),
  sanctuary:utility('庇護','6 秒內抵擋怪物傷害並回復 15 點生命',24,violet,{guard:6,restore:15}),
  burstShot:hit('散射','前方 165 範圍，造成 1.6 倍普攻傷害，可命中多敵',4,gold,165,1.6),
  shockMine:hit('震爆','周圍 125 範圍，造成 2 倍普攻傷害並凝滯 0.8 秒',8,gold,125,2,{radial:true,freeze:.8}),
  overdrive:utility('超載','提升移速 5 秒，並可在搬運時使用',12,gold,{speed:5,carry:true}),
  railgun:hit('穿甲砲','前方 290 範圍，造成 3.5 倍普攻傷害，可貫穿敵人但不能穿牆',20,gold,290,3.5)
};
const starterBasic={name:'攻擊',desc:'近距離普通攻擊。',range:64,color:'#65ecfd'};
export const basicAttack=p=>p.divine?godWeapon(p).basic:p.legion?reaperBasic(p):p.blood?bloodBasic(p):p.assassin?assassinBasic(p):p.bow?bowBasic(p):p.swordplay?bladeBasic(p):p.pack?{...summonKit.basic,name:evolved(p,'basic',summonKit.basic.name),
  desc:p.pack.sp.chainBolt?'連鎖命中並回魔。'+(p.pack.sp.prismBolt?'附加元素。':'')+(p.pack.sp.echoBolt?'夥伴追擊。':'')+(p.pack.sp.thunderBolt?'追加天罰。':''):summonKit.basic.desc}:jobCombat[p.career?.job]?.basic??starterBasic;
export const jobOwns=(p,k)=>jobCombat[p.career?.job]?.arts.includes(k)??false;
// 升級舊配置時只填底層的空格，不移動既有技能或時裝覆蓋。
export function fillJobArts(p) {
  const a=p.career,defaults=jobCombat[a.job]?.arts;
  if(!defaults || a.slots.length!==5) return;
  for(let i=0;i<5;i++) {
    if(a.slots[i]!==null) continue;
    a.slots[i]=[defaults[i],...defaults].find(k=>k&&!a.slots.includes(k))??null;
  }
}
