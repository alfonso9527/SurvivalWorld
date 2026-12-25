import { dojoTarget } from './sword-action.js';
import { swordTree, swordLearnReason, learnSword } from './sword-tree.js';
import { equipArt } from './careers.js';
import { start } from './game.js';
import { newArrival } from './routes.js';
import { floorState, monster, GATE } from './data.js';
import { SWORDSMAN } from './sword-data.js';
import { summonTierEnd } from './summon-data.js';

// 以正式就職流程建立隔離角色。供選職畫面、街頭練習、公會及副本使用。
export function swordTrial(raw,selection=false,full=false,dojo=false) {
  const tier=/^[0-9]$/.test(String(raw))?Number(raw):0;
  const random=()=>.31,s=start(random),p=s.hero;
  s.floor=floorState(2,random);
  p.career.stage='job';
  if(selection) return s;
  p.rank=summonTierEnd(tier);
  for(const cmd of ['job-'+SWORDSMAN,'route-0','start']) newArrival(s,cmd,random);
  if(full && tier) {
    for(const d of Object.values(swordTree)) if(d.tier<=tier) {
      while(!swordLearnReason(p,d.key)) learnSword(p,d.key);
    }
    const choices=Object.values(swordTree).filter(d=>d.tier===tier && d.art);
    for(const [i,d] of choices.entries()) equipArt(p,[1,2,4][i],d.key);
    p.swordplay.focus=100;
  }
  p.keep.food=p.food=5;
  s.floor.blocks=s.floor.blocks.filter(b=>b.x>GATE+470);
  const hp=full?48+12*tier:48;
  s.floor.enemies=[110,178,312].map(dx=>({...monster(GATE+dx),hp,max:hp}));
  if(dojo) {
    // 僅在獨立試演擺好練習對手，不改正式角色或公會副本。
    p.x=410;p.dir=1;
    Object.assign(s.floor,{open:true,started:true,aperture:1,ledges:[],blocks:[],objects:[],loot:[],limit:null,
      enemies:[55,129,203].map(dx=>dojoTarget({...monster(p.x+dx),hp:350,max:350}))});
    s.floor.world.collapse={kind:'none',inner:0,outer:0};
    if(full && tier===9) {
      ['drawCut','worldCut','cragCut','flyingBlade','edgeDomain'].forEach((key,i)=>equipArt(p,i,key));
    }
  }
  return s;
}
