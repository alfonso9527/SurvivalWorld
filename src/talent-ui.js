import { talentGlyph, uiGlyph } from '../assets/interface-icons.js';
import { collapseRemaining } from './world.js';
import { luckOf } from './attributes.js';
import { talentArts } from './skill-bar.js';
import { ART } from './careers.js';
import { firstTrip } from './progression.js';
import { GENES, GRADES, GLOW, FUSIONS, heldLabel, geneLabel, effectText } from './talent-data.js';
import { changePlan, drawReason, fusionOptions, openPool, sacrificeCost } from './talents.js';
import { trialOpen, canJoin } from './talent-events.js';

export const talentPages={talents:'持有',fusion:'融合',trials:'活動',journal:'通知'};
const button=(cmd,name,disabled=false,extra='')=>'<button type="button" class="do '+extra+'" data-act="'+cmd+'"'+(disabled?' disabled':'')+'>'+name+'</button>';
const review=(cmd,name,disabled=false,style='')=>button('review-'+cmd,name,disabled,style);
const jump=(page,name)=>button('tab-'+page,name);
const cap=title=>'<h2>'+title+'</h2>';
const block=(title,detail,actions='')=>'<div class="giftBlock"><div><strong>'+title+'</strong><small>'+detail+'</small></div>'+actions+'</div>';
const mark=r=>'<b class="gradeMark">'+GRADES[r]+'</b>';
function giftCard(p,id,manage) {
  const g=GENES[id],t=p.talent,r=t.grades[id];
  const source=g.weight===0?(FUSIONS.some(f=>f.out===id)?'融合':'變異'):p.career.bonus.includes(id)?'成長':'出生';
  const tools=[];
  if(manage) {
    if(r<6 && (!firstTrip(p) || t.cards || t.passes)) {
      tools.push(review('cards-'+id,'進化至 '+GRADES[r+1],!t.cards));
      if(t.passes) tools.push(review('passes-'+id,'試煉進化'));
    }
    if(t.choice && changePlan(p,id,false)) tools.push(review('change-'+id,'預覽變異',false,'mutate'));
    if(id===14 || id===15) {
      const kind=id===14?'daily':'blood',reason=drawReason(p,kind);
      tools.push(review(kind,reason||(id===14?'每日抽取':'獻祭 '+sacrificeCost(p)+' 上限抽兩次'),!!reason,id===15?'warn':''));
    }
  }
  const detail=g.extra?'已觸發，重抽不再追加':r===6?'最高階':'起始下限 '+GRADES[g.min];
  return '<article class="giftCard" style="--glint:'+GLOW[r]+'"><div class="geneSeal">'+talentGlyph(id)+mark(r)+'</div><div><strong>'+g.name+
    '</strong><small>'+source+'</small><div>'+effectText(id,r)+'</div>'+
    (manage?'<small class="geneGrade">'+detail+'</small>':'')+
    (talentArts[id]?'<small>主動技能 · '+ART[talentArts[id]].name+'</small>':'')+
    (tools.length?'<div class="giftTools">'+tools.join('')+'</div>':'')+'</div></article>';
}
export function talentCards(p,manage=false) {
  return '<div class="talents">'+p.traits.map(i=>giftCard(p,i,manage)).join('')+'</div>';
}
function giftList(p) {
  const t=p.talent,reason=drawReason(p,'crystal');
  return (!t.started?block(uiGlyph('inventory')+'試玩補給','每名角色一次 · 2 枚結晶、1 張進化卡',review('supply','領取補給',false,'prize')):'')+
    block(uiGlyph('talents')+'天賦結晶 × '+t.crystals,'可抽 '+openPool(p).length+' 種 · 本層首個補給箱可取得結晶',
      review('crystal',reason||'抽取天賦',!!reason,'prize'))+
    (t.choice?block('診所變異機會','選擇下方任一天賦預覽，確認後永久生效。',review('decline','拒絕變異')):'')+
    cap('全部生效 · '+p.traits.length+' 項　進化卡 '+t.cards+'　試煉進化 '+t.passes)+
    talentCards(p,true)+'<p>守衛寶庫可取得進化卡。每張必升一階，最高 SSS。所有天賦與道具跟隨本角色，陣亡後消失。</p>';
}
function recipeList(p,options) {
  return '<p>符合條件時自動揭露。融合消耗兩個原始天賦，成功率 100%。材料最高階加一，至少達到新天賦的最低階，最高 SSS。</p>'+
    (options.map(({a,b,out,grade})=>'<div class="recipe" style="--glint:'+GLOW[grade]+'"><small>'+
      talentGlyph(a)+heldLabel(p,a)+' ＋ '+talentGlyph(b)+heldLabel(p,b)+'</small>'+
      block('→ '+talentGlyph(out)+geneLabel(out,grade),effectText(out,grade),review('fuse-'+a+'-'+b+'-'+out,'預覽融合'))+'</div>').join('')||
      block('目前沒有可融合的組合','用結晶、分支首獎或特殊天賦取得更多天賦。'))+
    '<p>融合限定天賦不能抽取，還可繼續參與融合。已觸發過的一次性天賦即使重新取得也不會再次觸發。</p>';
}
function trialsPage(s) {
  const f=s.floor,t=s.hero.talent,g=f.gifts;
  const active=g.trial==='active',done=g.trial==='done';
  const count=f.rooms[0]?.enemies.filter(o=>o.trial).length;
  const status=done?'已通關':active?'已擊倒 '+(2-count)+' / 2':!trialOpen(f)?'奇數樓開放':
    collapseRemaining(f)<=45?'報名已結束':!canJoin(s)?'回電梯報名':'參加試煉';
  return '<div class="trialBanner"><b>進化試煉　·　地下診所</b><small>奇數樓限定　／　每層一次</small></div>'+
    block('擊倒兩名試煉守衛','報名後往右打破第一道路障，在約 69 m 進入地下診所。擊倒兩名紫色標記的守衛，取得一次免卡進化。換樓會結束本次挑戰。',
      review('join',status,!canJoin(s),'prize'))+
    block('已取得 '+t.passes+' 次試煉進化','可留到之後的樓層使用。',jump('talents','查看天賦'))+
    cap('本層探索')+block('首個補給箱 · '+(g.cache?'已領結晶':'天賦結晶 × 1'),'進入地下診所後往右找補給箱。擊倒最遠端的晶冠守衛再開守衛寶庫，另得進化卡。')+
    block('診所變異 · '+(t.choice?'等待選擇':g.clinic?'已探索':'未探索'),'進入診所可選擇變異。尚未使用的機會會保留，不累積。')+
    block('注意污染箱','隱藏密室的補給箱有污染，開啟會強制替換最後取得的天賦，可能降低能力。靠近時請先查看提示。');
}
export function talentPage(s,page,escape) {
  const p=s.hero,t=p.talent,options=fusionOptions(p);
  const short=firstTrip(p);
  const pages=short?['talents','journal']:Object.keys(talentPages);
  if(!pages.includes(page)) page='talents';
  const bar=page==='talents'?'<div class="talentNav">'+jump('journal',uiGlyph('mail')+'通知')+
    (short?'':jump('fusion',uiGlyph('pair')+'融合'+(options.length?' ×'+options.length:''))+jump('trials',uiGlyph('target')+'活動'))+
    '</div><div class="luckLine">'+uiGlyph('echo')+'幸運 '+luckOf(p)+'　提升抽取高階天賦的機率</div>':'';
  if(short && page==='talents') return bar+cap('已生效的天賦')+talentCards(p,true)+
    (t.crystals?block('天賦結晶 × '+t.crystals,'消耗 1 枚結晶',review('crystal','抽取天賦',!!drawReason(p,'crystal'))):'')+
    (t.choice?block('診所變異機會','可在天賦旁預覽，也能拒絕。',review('decline','拒絕變異')):'');
  return bar+
    (page==='fusion'?recipeList(p,options):page==='trials'?trialsPage(s):page==='journal'?
      cap('系統通知 · 最近 80 則')+t.log.map((line,i)=>'<div class="geneLog"><b>'+String(t.seq-i).padStart(2,'0')+'</b>'+escape(line)+'</div>').join(''):
      giftList(p))+'<p>試玩設定 · 抽取權重、效果與活動內容可調整。</p>';
}
export function talentPreview(plan) {
  const r=plan.result;
  return '<div class="giftPreview"><h2>'+plan.title+'</h2><p>'+plan.detail+'</p>'+
    (r?'<article class="giftCard" style="--glint:'+GLOW[r.grade]+'">'+mark(r.grade)+'<div><strong>'+r.label+
      '</strong><div>'+r.effect+'</div></div></article>':'')+
    '<p class="'+(plan.danger?'loss':'')+'">'+plan.cost+'</p><div class="quick">'+button('back-gift','取消')+
    button('accept-gift','確認'+(plan.key.startsWith('fuse-')?'融合':plan.key.startsWith('change-')?'變異':plan.key==='blood'?'獻祭':''),
      false,plan.danger?'warn':'prize')+'</div></div>';
}
