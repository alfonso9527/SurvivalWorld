import { exploring, firstTrip } from './progression.js';
import { heldLabel, geneLabel, effectText } from './talent-data.js';
import {
  fusionOptions, changePlan, talentNotice, sacrificeCost, drawReason, spendDraw, fuseGenes, evolveGene, changeGene,
} from './talents.js';
import { canJoin, joinTrial } from './talent-events.js';

// 確認前只預覽，不消耗材料。提交時依角色和當前狀態重新計算。
export function previewTalent(s,key) {
  const p=s.hero,t=p.talent;
  if(typeof key!=='string' || s.dead || s.travel || !exploring(p)) return null;
  const [kind,...args]=key.split('-'),[id,b,out]=args.map(Number);
  if(firstTrip(p) && ['supply','join','fuse'].includes(kind)) return null;
  const request=(title,detail,cost,result=null,danger=false)=>({
    key,title,detail,cost,result,danger,seq:t.seq,hero:p.id,floor:s.floor.n,
  });
  if(key==='supply' && !t.started) return request('領取試玩補給','每名角色限領一次','獲得 2 枚天賦結晶和 1 張進化卡');
  if(key==='join' && canJoin(s)) return request('參加進化試煉','在地下診所擊倒兩名試煉守衛，通關後可免費進化一次。','會在本層診所加入兩名守衛，換樓前須完成。');
  if(key==='decline' && t.choice) return request('拒絕這次變異','保留所有天賦。','放棄目前的診所變異機會');
  if(!args.length && !drawReason(p,key)) {
    if(key==='blood') return request('命運賭徒 · 追加兩抽','本角色的生命上限將永久減少 '+sacrificeCost(p)+'，失去此天賦也不會歸還。',
      '獻祭後生命上限 '+p.max+' → '+(p.max-sacrificeCost(p)),null,true);
    return key==='daily'?request('天道眷顧','抽取一個未持有的天賦','消耗今日免費次數'):
      request('以結晶抽取天賦','抽取一個未持有的天賦，可能觸發連鎖。','消耗 1 枚天賦結晶');
  }
  if(!p.traits.includes(id) || args.some(v=>!/^\d+$/.test(v))) return null;
  const rank=t.grades[id],label=heldLabel(p,id),describe=(i,grade)=>({
    label:geneLabel(i,grade),grade,effect:effectText(i,grade),
  });
  if(kind==='fuse' && args.length===3) {
    const r=fusionOptions(p).find(o=>o.a===id && o.b===b && o.out===out);
    if(r) return request('確認融合',label+' ＋ '+heldLabel(p,b),'成功率 100% · 兩個原始天賦及其效果都會消失',describe(out,r.grade),true);
  }
  if(args.length!==1) return null;
  if(kind==='change' && t.choice) {
    const r=changePlan(p,id,false);
    if(r) return request('接受永久變異',label+'　'+effectText(id,rank),'原始天賦將被替換，無法復原。',describe(r.out,r.grade),true);
  }
  if((kind==='cards'||kind==='passes') && rank<6 && t[kind]>0) {
    return request('天賦進化',label+'　'+effectText(id,rank),
      '成功率 100% · '+(kind==='cards'?'消耗 1 張進化卡':'使用 1 次試煉通關獎勵，不扣卡'),describe(id,rank+1));
  }
  return null;
}
export function applyTalent(s,plan,random=Math.random) {
  if(!plan) return '';
  const current=previewTalent(s,plan.key);
  if(!current || current.seq!==plan.seq || current.hero!==plan.hero || current.floor!==plan.floor ||
    current.detail!==plan.detail || current.cost!==plan.cost || current.result?.label!==plan.result?.label) return '';
  const p=s.hero,t=p.talent;
  const [kind,...args]=plan.key.split('-'),[id,b,out]=args.map(Number);
  switch(kind) {
    case 'supply':
      t.started=true;t.cards++;t.crystals+=2;
      return talentNotice(p,'試玩補給 · 天賦結晶 +2，進化卡 +1');
    case 'join': return joinTrial(s);
    case 'decline':
      t.choice=false;
      return talentNotice(p,'已拒絕診所變異，原有天賦保持不變');
    case 'fuse': return fuseGenes(p,id,b,out);
    case 'cards':
    case 'passes': return evolveGene(p,id,kind);
    case 'change': return changeGene(p,id);
    default: return spendDraw(p,kind,random);
  }
}
