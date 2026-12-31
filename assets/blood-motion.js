import { bloodTier } from '../src/blood-data.js';

// 前手目標、劃弧高度、身體傾角與收招時間。所有時間只跟隨場景，暫停時不會偷跑。
export const bloodGestures={
  bnGive:[4,-16,-5,-.09,.18],bnTake:[6,-19,7,.04,.18],
  bnBite:[20,-10,9,.26,.32],bnEdge:[31,-18,-10,.14,.34],bnStep:[-14,-8,3,.32,.31],
  bnRip:[26,-22,-14,.18,.48],bnRush:[27,-12,4,.3,.3],bnDrain:[3,-14,-17,-.15,.5],
  bnLance:[34,-16,-4,.22,.43],bnStorm:[24,-35,-11,-.07,.55],bnWall:[17,-19,9,-.14,.44],
  bnBurst:[23,-24,12,.13,.33],bnChain:[9,-12,-25,-.13,.51],bnRain:[27,-39,9,-.1,.66],
  bnFlight:[-8,-5,-10,.1,.55],bnBats:[25,-25,-20,.09,.58],bnMist:[-10,-13,7,-.11,.45],
  bnSea:[16,-1,-22,.18,.56],bnSpike:[27,-33,15,-.14,.38],bnReverse:[5,-15,15,-.2,.55],
  bnSacrifice:[2,-17,-14,.21,.65],bnScythe:[34,-6,-32,.16,.6],bnFury:[-7,-12,16,.17,.4],
  bnDomain:[24,-3,5,.12,.54],bnPuppet:[29,-30,6,-.09,.48],bnGather:[3,-18,-23,-.1,.5],
  bnGod:[28,-39,19,-.17,.64],bnCopies:[33,-14,-16,0,.54],bnDisaster:[27,-43,-7,.08,.73],
  bnAncestor:[28,-27,12,-.12,.78],bnRealm:[24,-4,-29,.09,.62],bnArms:[33,-24,-18,-.07,.53],
  bnRelease:[2,-17,8,.12,.65],bnUndying:[7,-18,-8,-.13,.5],bnMoon:[30,-34,0,0,.5]
};
export function bloodEase(value) {
  const q=Math.max(0,Math.min(1,value));
  return q*q*(3-2*q);
}
export function bloodPose(p,m) {
  if(!m || p.carry) return null;
  const t=m.clock,b=m.buff,tier=bloodTier(p),moon=!!m.moon;
  const age=moon?t-m.moon.start:0,burst=moon && m.beat===13,after=burst?t-m.beatTime:0;
  const stand=moon?bloodEase((age-.09)/.44)*(1-bloodEase((after-.08)/.48)):0;
  const lift=moon?bloodEase((age-.36)/.84)*(1-bloodEase((after-.09)/.37)):0;
  const realm=b.bnRealm?bloodEase((15-b.bnRealm)/.56)*bloodEase(b.bnRealm/.38):0;
  const throne=realm*(1-stand),sit=throne*throne;
  const chin=sit*(moon?1-bloodEase(age/.16)+bloodEase((after-.41)/.22):1);
  const ascend=b.bnAncestor?bloodEase((30-b.bnAncestor)/.48)*bloodEase(b.bnAncestor/.34):0;
  const crown=tier===9?Math.max(ascend,moon?bloodEase(age/.28)*(1-bloodEase((after-.3)/.35)):0):0;
  const royal=!!(tier===9 && (b.bnAncestor || b.bnRealm || moon));
  const hover=Math.max(ascend,realm,moon?stand:0,tier>=6 && !b.bnFlight?.34:0);
  const rise=hover*(10+Math.sin(t*3)*2)+sit*8+lift*34;
  const mist=b.bnMist?.55:1-bloodEase((t-(m.veilAt??-1))/.32);
  const key=m.gesture?.key,elapsed=t-(m.gesture?.at??-1);
  const action=key==='basic'?(tier<6?[27,-13,-10,.2,.24]:[27,-20,-6,.04,.19]):bloodGestures[key];
  const [tx,ty,arc,lean,duration]=action||[0,0,0,0,1];
  const phase=Math.min(1,elapsed/duration);
  const cast=action && !moon?Math.sin(Math.PI*Math.sqrt(phase)):0;
  const raise=moon?bloodEase((age-2.9)/.58)*(1-bloodEase((after-.11)/.33)):0;
  const snap=burst?1-bloodEase(after/.23):0;
  const x=14+sit*5,y=-13+sit*2+Math.sin(t*4);
  const handX=x+(tx-x)*cast+raise*16+snap*3+(key==='basic'?cast*(6-10*phase):0);
  const handY=y+(ty-y)*cast+arc*Math.sin(phase*Math.PI*2)*cast*.65-raise*22+snap*9;
  return {t,tier,royal,hover,rise,throne,sit,chin,realm,crown,mist,handX,handY,cast,phase,key,raise,snap,
    moon,age,burst,after,lift,lean:lean*cast*(1-sit),closed:(b.bnAncestor>29.77 || moon && age<.36),
    release:b.bnRelease?1-bloodEase((15-b.bnRelease)/.9):0,heart:b.bnUndying,arms:b.bnArms};
}
