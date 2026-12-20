// 晶冠王出現在獨立練習場與末日世界自選挑戰。招式與數值皆為試玩提案。
export const crownMoves={
  quake:{name:'裂地',hint:'跳過震波',color:'#ff9062',wind:1.02,reach:186,height:28,damage:22},
  blade:{name:'斬月',hint:'繞背或退開',color:'#cca1ff',wind:.81,reach:123,height:89,damage:19},
  spire:{name:'晶牢',hint:'移入金柱間隙',color:'#ffdc72',wind:1.18,reach:25,height:115,damage:24}
};
export const crownPhase=m=>m.hp<=m.max/2?2:1;
export const crownCue=m=>Object.hasOwn(crownMoves,m.target)?crownMoves[m.target]:null;
const cycles=[['quake','blade'],['spire','blade','quake']];

export function validDuel(m) {
  const move=crownCue(m);
  return m.duel===true && m.big && m.kind==='king' && (m.phase===1 || m.phase===2) &&
    Number.isInteger(m.cycle) && m.cycle>=0 && m.cycle<cycles[m.phase-1].length &&
    Number.isFinite(m.aimX) && Number.isFinite(m.burst) && m.burst>=0 && m.burst<=.28 &&
    (m.target==='' || !!move) && m.wind>=0 && m.wind<=(move?.wind??0) &&
    !(m.wind && m.burst) && (!m.burst || !!move);
}

// 同一組區間同時提供給預警和命中判定，晶牢鎖定角色原位置。
export function crownZones(m) {
  const r=crownCue(m).reach;
  if(m.target==='spire') return [-92,0,92].map(dx=>[m.aimX+dx-r,m.aimX+dx+r]);
  if(m.target==='quake') return [[m.x-r,m.x+r]];
  return m.dir>0?[[m.x,m.x+r]]:[[m.x-r,m.x]];
}

export function crownAction(m,p,dt,walls,hit) {
  const dx=p.x-m.x,blocked=x=>walls.some(w=>(w.x-m.x)*(w.x-x)<0);
  m.vx=0;
  m.burst=Math.max(0,m.burst-dt);
  if(m.wind) {
    m.wind=Math.max(0,m.wind-dt);
    if(!m.wind) {
      const move=crownCue(m);
      m.burst=.28;
      m.rest=m.phase===1?1.05:.75;
      if(!blocked(p.x) && p.y>m.y-move.height && crownZones(m).some(([a,b])=>p.x>=a && p.x<=b)) {
        hit(move.damage,m.target==='quake');
      }
    }
    return;
  }
  if(m.burst || !m.alert) return;
  m.target='';
  if(m.phase!==crownPhase(m)) {
    m.phase=2;m.cycle=0;m.rest=.68;
  }
  if(m.rest || blocked(p.x)) return;
  const sequence=cycles[m.phase-1],key=sequence[m.cycle],spec=crownMoves[key];
  m.dir=dx<0?-1:1;
  if(Math.abs(dx)>(key==='spire'?220:spec.reach-12)) {
    m.vx=m.dir*(m.phase===2?103:76);
    return;
  }
  m.aimX=p.x;
  m.target=key;
  m.wind=spec.wind;
  m.cycle=(m.cycle+1)%sequence.length;
}
