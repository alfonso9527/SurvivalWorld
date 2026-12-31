// 骨架關鍵格依序為重心前移、升降、軀幹傾角、前手座標、兵器角、步幅和兵器伸長。
// 以地面為原點，垂直向上為零度。蓄力、頓點與回勢只影響繪製。
const shrineRest={
  wukong:[0,0,.11,17,-20,.35,7,1],
  yang:[0,0,-.06,16,-19,.61,6,1],
  nezha:[0,-7,.09,15,-19,1.1,8,1],
  guan:[0,0,-.08,16,-20,.3,8,1],
  xing:[0,0,.1,18,-17,.59,10,1]
};
const shrineStance={
  brace:[-5,2,-.26,3,-25,-1.17,10,1],
  arc:[8,1,.27,25,-17,1.45,12,1.29],
  plant:[8,3,.34,24,-13,1.69,12,1.18],
  point:[9,1,.27,29,-24,1.54,12,1.24],
  recoil:[1,0,-.08,13,-21,1.48,9,1],
  dive:[11,0,.34,26,-19,1.8,12,1.22],
  soar:[3,-16,-.18,16,-33,.15,8,1.18],
  flame:[6,-10,.26,24,-24,1.24,9,1.26],
  haft:[-4,2,-.18,5,-28,-1.36,10,1.08],
  chop:[9,3,.34,23,-13,1.69,12,1.22],
  break:[8,3,.34,23,-13,1.6,14,1.21],
  rim:[3,1,-.13,9,-26,-.56,11,1],
  lock:[-3,2,-.05,17,-18,.44,11,1],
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
};
// 普攻按實際連段取樣。重兵器在觸地後停頓，槍刺用同一條握柄軸線伸展、回抽。
const shrinePaths={
  staff:[[0,'rest'],[.19,'brace'],[.4,'arc'],[.54,'plant'],[.72,'coil'],[1,'rest']],
  flick:[[0,'rest'],[.18,'plant'],[.43,'up'],[.59,'high'],[1,'rest']],
  pound:[[0,'rest'],[.23,'high'],[.44,'plant'],[.63,'plant'],[.77,'coil'],[1,'rest']],
  lance:[[0,'rest'],[.17,'coil'],[.35,'point'],[.48,'point'],[.7,'recoil'],[1,'rest']],
  hook:[[0,'rest'],[.18,'plant'],[.33,'thrust'],[.5,'up'],[.8,'offer'],[1,'rest']],
  twins:[[0,'rest'],[.2,'thrust'],[.38,'recoil'],[.56,'point'],[.69,'point'],[1,'rest']],
  vault:[[0,'rest'],[.16,'dive'],[.41,'soar'],[.72,'flame'],[1,'rest']],
  dart:[[0,'rest'],[.23,'soar'],[.45,'dive'],[.57,'dive'],[.79,'flame'],[1,'rest']],
  cleave:[[0,'charge'],[.14,'haft'],[.38,'chop'],[.57,'plant'],[.79,'recoil'],[1,'rest']],
  returnCut:[[0,'charge'],[.15,'plant'],[.4,'thrust'],[.56,'up'],[.75,'offer'],[1,'rest']],
  quake:[[0,'rest'],[.22,'high'],[.31,'high'],[.47,'break'],[.65,'break'],[.83,'guard'],[1,'rest']],
  shield:[[0,'rest'],[.16,'lock'],[.31,'rim'],[.5,'haft'],[.72,'arc'],[1,'rest']],
  rise:[[0,'low'],[.18,'sweep'],[.43,'up'],[.58,'high'],[1,'rest']],
  lift:[[0,'guard'],[.25,'thrust'],[.45,'up'],[1,'rest']],
  double:[[0,'coil'],[.16,'thrust'],[.35,'guard'],[.56,'pierce'],[.7,'pierce'],[1,'rest']],
  crush:[[0,'high'],[.29,'hammer'],[.53,'hammer'],[.85,'guard'],[1,'rest']],
  rush:[[0,'coil'],[.21,'pierce'],[.64,'sweep'],[1,'rest']],
  bash:[[0,'guard'],[.26,'bash'],[.51,'wind'],[.72,'sweep'],[1,'rest']],
  chant:[[0,'guard'],[.24,'offer'],[.42,'offer'],[.55,'seal'],[.79,'seal'],[1,'rest']],
  smash:[[0,'guard'],[.17,'leap'],[.34,'high'],[.45,'hammer'],[.64,'hammer'],[1,'rest']],
  rod:[[0,'wind'],[.14,'sweep'],[.24,'up'],[.55,'high'],[.68,'high'],[.76,'hammer'],[.87,'hammer'],[1,'rest']],
  beam:[[0,'guard'],[.14,'offer'],[.2,'offer'],[.27,'thrust'],[.63,'seal'],[1,'rest']],
  bloom:[[0,'guard'],[.14,'leap'],[.34,'thrust'],[.47,'up'],[.63,'high'],[.71,'hammer'],[.85,'low'],[1,'rest']],
  draw:[[0,'sweep'],[.18,'back'],[.47,'back'],[.54,'up'],[.75,'offer'],[1,'rest']]
};
const shrineJobs={wukong:['staff','flick','spin','pound'],yang:['lance','hook','twins'],nezha:['vault','dart','spin'],guan:['cleave','returnCut'],xing:['quake','shield']};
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
  const find=fn=>m.actions.findLast(v=>v.at<=now && now-v.at<(v.basic?v.period:v.life) && fn(v));
  const v=find(k=>k.ultimate) || find(k=>!k.basic && now-k.at<k.life*.83) || find(k=>k.basic);
  if(!v) {
    return {pose:id==='guan' && m.charge?shrineBlend(rest,shrineStance.haft,Math.min(1,m.charge/.7)):rest,progress:1};
  }
  const progress=(now-v.at)/(v.basic?v.period:v.life);
  const step=shrineArts[v.key] || keys[(v.staffStep??v.combo)%keys.length];
  let pose;
  if(step==='spin') {
    const u=progress*Math.PI*2,rot=v.key==='gdSpin'?5:1;
    const jump=Math.sin(u*.5),lotus=id==='nezha';
    pose=[7*jump,rest[1]-(lotus?14:6)*jump,rest[2]+.23*Math.sin(u),rest[3]+8*jump,
      rest[4]-jump*7,rest[5]+rot*(u-.48*Math.sin(u)),rest[6]+jump*3,1+.18*jump];
  } else {
    const path=shrinePaths[step],n=path.findIndex(([q])=>q>=progress) || 1;
    const [u,a]=path[n-1],[z,b]=path[n];
    const from=a==='charge'?shrineBlend(rest,shrineStance.haft,Math.min(1,(v.charge||0)/.7)):shrineStance[a]||rest;
    pose=shrineBlend(from,shrineStance[b]||rest,(progress-u)/(z-u));
  }
  // 重擊後的回彈在腳步回穩之前完成，持兵點和兵器一同回收。
  if(['crush','smash','double','bash'].includes(step)){
    const impact=step==='smash'?.45:step==='double'?.56:.39;
    const bounce=Math.sin(Math.PI*Math.max(0,Math.min(1,(progress-impact)/.21)));
    pose[2]-=.09*bounce;pose[3]-=4*bounce;pose[4]-=3*bounce;pose[5]-=.18*bounce;
  }
  if(v.basic){
    const drive=Math.sin(progress*Math.PI);
    if(id==='wukong')pose[7]*=1+drive*Math.min(.82,v.combo*.07);
    if(id==='guan')pose[7]*=1+drive*Math.min(.29,(v.charge||0)*.34);
    if(step==='quake' || step==='pound' || step==='cleave'){
      const recoil=Math.max(0,Math.min(1,(progress-(step==='quake'?.47:step==='pound'?.44:.38))/.23));
      pose[1]-=2.4*Math.sin(recoil*Math.PI);
      pose[5]-=.1*Math.sin(recoil*Math.PI);
    }
  }
  return {pose,v,progress,step};
}
