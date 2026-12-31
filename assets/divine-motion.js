// 骨架關鍵格依序為重心前移、升降、軀幹傾角、前手座標、兵器角、步幅和兵器伸長。
// 以地面為原點，垂直向上為零度。蓄力、頓點與回勢只影響繪製。
const shrineRest={
  wukong:[0,0,.07,13,-16,.42,6,1],
  yang:[0,0,-.03,12,-16,.76,6,1],
  nezha:[0,-4,.1,13,-14,1.03,7,1],
  guan:[0,0,-.04,13,-15,.42,7,1],
  xing:[0,0,.1,13,-13,.63,8,1]
};
const shrineStance={
  wind:[-5,3,-.32,5,-24,-1.12,10,1],
  high:[-2,-6,-.19,8,-39,-.56,7,1.14],
  leap:[5,-13,.18,16,-33,.45,10,1.2],
  hammer:[9,6,.48,22,-8,1.75,12,1.26],
  low:[6,5,.32,19,-8,2.01,11,1.1],
  guard:[-4,2,-.06,8,-15,.11,10,1],
  coil:[-6,4,-.22,3,-14,1.22,11,1],
  pierce:[10,1,.36,27,-19,1.52,13,1.23],
  thrust:[7,-5,.18,24,-23,1.16,10,1.29],
  sweep:[10,3,.38,24,-12,1.75,13,1.45],
  up:[3,-8,-.13,19,-24,.18,8,1.2],
  offer:[-2,-4,-.12,14,-25,.03,7,1.1],
  seal:[5,-2,.22,20,-21,.96,9,1.1],
  back:[-2,1,-.18,2,-13,-1.84,10,1.06],
  bash:[7,4,.28,16,-15,.54,12,1.05],
  carry:[0,1,-.14,4,-27,-1.26,8,1]
};
const shrinePaths={
  down:[[0,'wind'],[.16,'high'],[.38,'hammer'],[.56,'low'],[1,'rest']],
  rise:[[0,'low'],[.18,'sweep'],[.43,'up'],[.58,'high'],[1,'rest']],
  poke:[[0,'coil'],[.21,'pierce'],[.42,'pierce'],[.67,'guard'],[1,'rest']],
  lift:[[0,'guard'],[.25,'thrust'],[.45,'up'],[1,'rest']],
  double:[[0,'coil'],[.16,'thrust'],[.35,'guard'],[.56,'pierce'],[.7,'pierce'],[1,'rest']],
  crush:[[0,'high'],[.29,'hammer'],[.53,'hammer'],[.85,'guard'],[1,'rest']],
  cut:[[0,'wind'],[.22,'sweep'],[.52,'low'],[.84,'back'],[1,'rest']],
  rush:[[0,'coil'],[.21,'pierce'],[.64,'sweep'],[1,'rest']],
  bash:[[0,'guard'],[.26,'bash'],[.51,'wind'],[.72,'sweep'],[1,'rest']],
  chant:[[0,'guard'],[.24,'offer'],[.42,'offer'],[.55,'seal'],[.79,'seal'],[1,'rest']],
  smash:[[0,'guard'],[.17,'leap'],[.34,'high'],[.45,'hammer'],[.64,'hammer'],[1,'rest']],
  rod:[[0,'wind'],[.14,'sweep'],[.24,'up'],[.55,'high'],[.68,'high'],[.76,'hammer'],[.87,'hammer'],[1,'rest']],
  beam:[[0,'guard'],[.14,'offer'],[.2,'offer'],[.27,'thrust'],[.63,'seal'],[1,'rest']],
  bloom:[[0,'guard'],[.14,'leap'],[.34,'thrust'],[.47,'up'],[.63,'high'],[.71,'hammer'],[.85,'low'],[1,'rest']],
  draw:[[0,'sweep'],[.18,'back'],[.47,'back'],[.54,'up'],[.75,'offer'],[1,'rest']]
};
const shrineJobs={wukong:['cut','rise','spin','down'],yang:['poke','lift','double'],nezha:['lift','poke','spin'],guan:['cut','rise'],xing:['crush','bash']};
const shrineArts={
  gdCloud:'spin',gdArmy:'rise',gdStop:'chant',gdChange:'chant',gdGiant:'rod',
  gdEye:'chant',gdFlash:'double',gdHound:'rush',gdBody:'lift',gdRay:'beam',
  gdRing:'lift',gdSilk:'spin',gdWheel:'rush',gdArms:'chant',gdLotus:'bloom',
  gdHorse:'rush',gdReturn:'draw',gdFear:'chant',gdDragon:'rise',gdDuel:'draw',
  gdRift:'crush',gdRam:'bash',gdCry:'chant',gdSpin:'spin',gdEnd:'smash'
};
function shrineBlend(a,b,k) {
  const f=k*k*(3-2*k);
  return a.map((x,i)=>x+(b[i]-x)*f);
}
export function shrinePose(m,id,t,lag=0) {
  const now=m.t-lag,keys=shrineJobs[id],rest=[...shrineRest[id]];
  rest[1]+=Math.sin(t*3.6)*(id==='nezha'?2.2:.65);
  rest[5]+=Math.sin(t*3.6-.6)*.055;
  // 追擊的法相略晚出手，連按普攻不會覆蓋神技的蓄勢與落點。
  const find=fn=>m.actions.findLast(v=>v.at<=now && fn(v));
  const v=find(k=>k.ultimate) || find(k=>!k.basic && now-k.at<k.life*.83) || find(k=>k.basic);
  if(!v || now>=v.at+(v.basic?v.period:v.life)) {
    return {pose:id==='guan' && m.charge?shrineBlend(rest,shrineStance.wind,Math.min(1,m.charge/.7)):rest,progress:1};
  }
  const progress=(now-v.at)/(v.basic?v.period:v.life);
  const step=shrineArts[v.key] || keys[v.combo%keys.length];
  let pose;
  if(step==='spin') {
    const u=progress*Math.PI*2,rot=v.key==='gdSpin'?5:1;
    pose=[4+4*Math.sin(u),-7*Math.sin(u*.5),.26*Math.sin(u),13+6*Math.sin(u),-20-6*Math.cos(u),rest[5]+u*rot,8+2*Math.cos(u),1.12];
  } else {
    const path=shrinePaths[step],n=path.findIndex(([q])=>q>=progress) || 1;
    const [u,a]=path[n-1],[z,b]=path[n];
    pose=shrineBlend(shrineStance[a]||rest,shrineStance[b]||rest,(progress-u)/(z-u));
  }
  // 重擊後的回彈在腳步回穩之前完成，持兵點和兵器一同回收。
  if(['crush','down','smash','cut','poke','double','bash'].includes(step)){
    const impact=step==='poke'?.21:step==='smash'?.34:step==='double'?.56:.39;
    const bounce=Math.sin(Math.PI*Math.max(0,Math.min(1,(progress-impact)/.21)));
    pose[2]-=.09*bounce;pose[3]-=4*bounce;pose[4]-=3*bounce;pose[5]-=.18*bounce;
  }
  if(v.basic && id==='wukong') pose[7]*=1+Math.min(.9,v.combo*.07);
  return {pose,v,progress,step};
}
