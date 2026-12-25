import { raidStats } from './raid-gear.js';
import { luckOf } from './attributes.js';
import { rollRarity, useInitialGrade } from './luck.js';
import { GENES, ROLLS, FUSIONS, CHANGES, talentStat, geneLabel, heldLabel, effectText } from './talent-data.js';
import { syncTalentArts } from './skill-bar.js';
export function talentState() {
  return {grades:{},used:[],baseLife:100,debt:0,day:0,started:false,cards:0,crystals:0,
    passes:0,choice:false,log:[],seq:0,read:0};
}
export function talentNotice(p,text) {
  const t=p.talent;
  t.seq++;
  t.log.unshift(text);
  if(t.log.length>80) t.log.pop();
  return text;
}
export function heroLifeLimit(p) {
  const hasRam=p.pack?.units[8]?.out || p.pack?.possession?.ids.includes(8);
  const vitality=hasRam?10*(p.pack.sp.symbiosis||0):0;
  return Math.max(1,p.talent.baseLife+talentStat(p,'life')+vitality+raidStats(p).life+10*(p.pack?.sp.well||0)-p.talent.debt);
}
export function rankLife(p,fill=true) {
  const now=heroLifeLimit(p)+(p.pack?.possession?.life||0);
  // 新增生命時補上差額，失去加成時只截斷上限。
  p.hp=Math.min(now,p.hp+(fill?Math.max(0,now-p.max):0));
  p.max=now;
}
export const openPool=p=>GENES.filter(g=>g.weight>0 && !p.traits.includes(g.id));
function pickWeighted(items,weight,random) {
  let cursor=random()*items.reduce((n,x)=>n+weight(x),0);
  for(const item of items) {
    cursor-=weight(item);
    if(cursor<0) return item;
  }
  return items.at(-1);
}
export function drawGrade(min,random,luck=0) {
  return rollRarity(ROLLS[min],min,luck,random);
}
function addGene(p,id,grade,source,birth=false) {
  p.traits.push(id);
  p.talent.grades[id]=grade;
  if(!birth) p.career.bonus.push(id);
  rankLife(p);
  const g=GENES[id],spent=p.talent.used.includes(id);
  talentNotice(p,source+' · '+heldLabel(p,id)+'　'+(spent?'本角色已觸發過，不再追加':effectText(id,grade)));
  if(!g.extra || spent) return 0;
  p.talent.used.push(id);
  return g.extra;
}
function removeGene(p,id) {
  p.traits=p.traits.filter(n=>n!==id);
  delete p.talent.grades[id];
  p.career.bonus=p.career.bonus.filter(n=>n!==id);
}
export function fusionOptions(p) {
  const result=[];
  for(const {out,parts:[left,right]} of FUSIONS) {
    if(p.traits.includes(out)) continue;
    for(const a of left) if(p.traits.includes(a)) for(const b of right) {
      if(a===b || !p.traits.includes(b) || (a>b && left.includes(b) && right.includes(a))) continue;
      const grade=Math.min(6,Math.max(GENES[out].min,1+Math.max(p.talent.grades[a],p.talent.grades[b])));
      result.push({a,b,out,grade});
    }
  }
  return result;
}
export function notifyRecipes(p,before=[]) {
  const fresh=fusionOptions(p).filter(r=>!before.some(o=>o.a===r.a && o.b===r.b && o.out===r.out));
  if(!fresh.length) return '';
  const {a,b,out,grade}=fresh[0];
  return talentNotice(p,'發現融合 · '+GENES[a].name+' ＋ '+GENES[b].name+' → '+geneLabel(out,grade)+
    (fresh.length>1?'，另有 '+(fresh.length-1)+' 組':''));
}
// 每次只從尚未持有的普通池挑選。先入帳才處理追加，不設連鎖層數。
export function drawTalents(p,total,source,random=Math.random,birth=false) {
  const before=fusionOptions(p),ids=[],initial=total;
  while(total>0) {
    const pool=openPool(p);
    if(!pool.length) {talentNotice(p,'目前已集齊抽取池內的天賦，停止追加');break;}
    const g=pickWeighted(pool,o=>o.weight,random);
    const rolled=drawGrade(g.min,random,luckOf(p));
    const rank=birth && useInitialGrade(p)?ROLLS.length-1:rolled;
    total--;
    total+=addGene(p,g.id,rank,ids.length>=initial?'連鎖追加':source,birth);
    ids.push(g.id);
  }
  if(ids.length) notifyRecipes(p,before);
  return ids;
}
export function drawBirth(p,random=Math.random) {
  if(p.career.stage!=='talent' || p.traits.length) return false;
  drawTalents(p,1,'出生',random,true);
  p.career.stage='ready';
  return true;
}
export function evolveGene(p,id,method) {
  const t=p.talent,rank=t.grades[id];
  if(!p.traits.includes(id) || rank>=6 || !['cards','passes'].includes(method) || !t[method]) return '';
  const old=heldLabel(p,id);
  t[method]--;
  t.grades[id]++;
  rankLife(p);
  const message=old+' → '+heldLabel(p,id);
  talentNotice(p,(method==='cards'?'進化卡':'試煉進化')+' · '+message+'　'+effectText(id,rank)+' → '+effectText(id,rank+1));
  return message;
}
export function fuseGenes(p,a,b,out) {
  const before=fusionOptions(p);
  const recipe=before.find(r=>r.a===a && r.b===b && r.out===out);
  if(!recipe) return '';
  const source=heldLabel(p,a)+' ＋ '+heldLabel(p,b);
  removeGene(p,a);removeGene(p,b);
  addGene(p,out,recipe.grade,'融合 · '+source+' →');
  syncTalentArts(p);
  notifyRecipes(p,before);
  return '融合成功 · '+heldLabel(p,out);
}
export function changePlan(p,id,forced) {
  if(!p.traits.includes(id)) return null;
  const rule=CHANGES.find(r=>r.forced===forced && !p.traits.includes(r.out));
  if(!rule) return null;
  return {id,out:rule.out,grade:Math.min(6,Math.max(GENES[rule.out].min,p.talent.grades[id]+rule.delta))};
}
export function changeGene(p,id,forced=false) {
  const plan=changePlan(p,id,forced);
  if(!plan || (!forced && !p.talent.choice)) return '';
  const before=fusionOptions(p),old=heldLabel(p,id);
  if(!forced) p.talent.choice=false;
  removeGene(p,id);
  addGene(p,plan.out,plan.grade,(forced?'污染強制變異':'自主變異')+' · '+old+' →');
  syncTalentArts(p);
  notifyRecipes(p,before);
  return old+' → '+heldLabel(p,plan.out);
}
export const taipeiDay=(now=Date.now())=>Math.floor((now+28800000)/86400000);
// 借來的生命不作為永久天賦獻祭的本金。
const sacrificeLife=p=>p.max-(p.pack?.possession?.life||0);
export const sacrificeCost=p=>Math.ceil(sacrificeLife(p)/4);
export function drawReason(p,kind,day=taipeiDay()) {
  if(kind==='crystal' && !p.talent.crystals) return '缺少結晶';
  if(kind==='daily' && (!p.traits.includes(14) || p.talent.day>=day)) return '今日已抽';
  if(kind==='blood' && (!p.traits.includes(15) || sacrificeLife(p)<=sacrificeCost(p))) return '生命上限不足';
  if(!['blood','crystal','daily'].includes(kind)) return '無效來源';
  if(openPool(p).length<(kind==='blood'?2:1)) return '剩餘天賦不足';
  return '';
}
export function spendDraw(p,kind,random=Math.random,day=taipeiDay()) {
  if(drawReason(p,kind,day)) return '';
  if(kind==='crystal') p.talent.crystals--;
  if(kind==='daily') p.talent.day=day;
  if(kind==='blood') {
    const n=sacrificeCost(p);
    p.talent.debt+=n;
    rankLife(p);
    talentNotice(p,'命運賭徒 · 生命上限永久 −'+n);
  }
  const source={crystal:'天賦結晶',daily:'天道眷顧',blood:'命運賭徒'}[kind];
  const got=drawTalents(p,kind==='blood'?2:1,source,random);
  return '抽中 '+got.map(i=>heldLabel(p,i)).join('、');
}
