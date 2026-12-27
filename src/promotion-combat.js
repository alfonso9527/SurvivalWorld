import { shareDamage } from './pack-defense.js';
import { gearBonus } from './equipment.js';
import { talentStat } from './talent-data.js';
import { fashionStat } from './fashion-power.js';
import { maxMana, summonAction } from './contract.js';
import { known, remaining } from './careers.js';
import { STEP } from './data.js';

// 神域普通命中走遞減曲線。比例段保留結界、護盾與契約分攤，跳過倍率及餘數池。
export function realmDamage(attacker,d,emit) {
  return (m,amount,cue,source,critical,authority)=>{
    if(m.hp<=0 || m.career.ward) return;
    const fixed=authority==='percent';
    let hit=amount;
    if(!fixed) {
      const guard=gearBonus(m,'guard')+talentStat(m,'guard')+fashionStat(m,'guard');
      // 保留小額命中的餘數，避免連擊因每次進位而放大。高階同時抑制治療循環。
      const scaled=Math.max(1,amount-guard)/(3+.52*d.tier*d.tier);
      m.remainder=(m.remainder||0)+scaled;
      hit=m.remainder>=(d.tier>=6?7:1)?Math.floor(m.remainder):0;
      m.remainder-=hit;
    }
    if(!hit) return;
    const loss=shareDamage(m,hit,attacker.id===0?emit:()=>{},attacker,false,fixed);
    if(!loss) return;
    m.hp=Math.max(0,m.hp-loss);m.hurt=.12;
    const hurt=attacker.id===0;
    emit(hurt?'hurt':critical?'critical':'hit','',m.x,m.y-18,cue,
      {amount:loss,source:hurt?'hurt':source,critical});
  };
}
export function rivalInput(r,p,d) {
  const dx=p.x-r.x,dir=Math.sign(dx)||r.dir,gap=Math.abs(dx),a=r.pack;
  const input={axis:gap>108?dir:gap<55?-dir:0,attack:gap<=128,face:dir};
  if(r.ice) input.axis=0;
  r.dir=dir;
  d.decision-=STEP;
  if(d.decision>0 || gap>230) return input;
  d.decision=1.8;
  if(!r.ice && p.y<r.y-56) input.jump=true;
  if(!a.active && a.mp>maxMana(r)*.6) summonAction(r,'allOn');
  const choices=[];
  if(r.hp<r.max*.55) choices.push('immortal','purify','balance','mendPack');
  if(a.units.some(u=>!u.hp)) choices.push('revive');
  if(a.mp<maxMana(r)*.2 && r.hp>r.max*.5) choices.push('sacrifice');
  if(p.seal>=5) choices.push('explode');
  if(a.souls>8) choices.push('soulBurst');
  if(a.mp>maxMana(r)*.7 && !a.infuse) choices.push('infuse');
  choices.push('focusPack','unite','resonate','rage','rallyPack','bind','sanctum','pullBack');
  const key=choices.find(k=>known(r,k) && !remaining(r,k));
  if(key) {r.career.slots[2]=key;input.third=true;}
  return input;
}
