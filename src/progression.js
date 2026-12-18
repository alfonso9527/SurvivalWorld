// 首趟搬運屬於這一名倖存者。永久家園的樓層、家具數量都不代表新人已完成搬運。
export const firstTrip=p=>p.career.stage==='haul' || p.career.stage==='loaded';
export const exploring=p=>firstTrip(p) || p.career.stage==='play';
export const inProfession=p=>p.career.stage==='play' && p.career.job!==null;

// 只有真正抵達下一層才開放職業自選。
export function arriveForJob(p) {
  if(p.career.stage==='loaded') p.career.stage='job';
}
