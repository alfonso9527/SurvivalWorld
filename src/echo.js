import { canVisitPost, ensurePost } from './outpost.js';
import { atHaven } from './haven-data.js';
import { GENES } from './talent-data.js';

// 只讀既有樓層種子，不抽走戰利品、幸運或下一站的亂數。連續動作只保留在場景內。
export const echoRules=[
  ['靜音月台','在光柱內落地停步 2 秒','廣播裡的孩子數到十，整條街就再沒有腳步聲。',2,'#74fce1'],
  ['逆行車站','先觸碰右側紫燈，再往左回到青燈','值班員照著倒走的時鐘，替回不來的人開了最後一班車。',0,'#c9acff'],
  ['懸空郵局','在光柱內跳起，再落回光柱','送不到的信都飄向天空。其中一封寫著你的電梯編號。',1,'#ffd680'],
  ['日蝕燈塔','背向右側燈塔，在光柱內朝左站定 2 秒','月亮遮住太陽時，海那頭亮起另一座電梯的樓層燈。',3,'#ff9aa0']
];
const echoMotion=new WeakMap();
export function floorEcho(s) {
  const f=s.floor;
  if(s.dead || s.duel || s.travel || f.n<12 || f.arena || f.tutorial || atHaven(f) || s.hero.career.stage!=='play') return null;
  const saved=s.home.outpost?.echoes.find(e=>e.n===f.n);
  if(saved) return saved;
  const roll=((f.exploration?.seed??0) + f.n*7 + f.world.region)%10;
  return {n:f.n,kind:roll===9?3:roll%3,stage:-1};
}
export function echoSpot(s,e) {
  const motion=echoMotion.get(s.floor);
  const part=motion?.stage===e.stage?motion.part:0;
  const far=e.kind===1 && e.stage!==1 && !part;
  const x=far?470:333;
  const rule=echoRules[e.kind];
  const hint=e.stage===-1?'靠近解讀回聲':e.stage===2?'回電梯 · G 領取':e.stage===1?'落地停步 1 秒':
    e.kind===1?(far?'觸碰紫燈':'向左返回青燈'):e.kind===2 && part?'落回光柱':rule[1];
  return {x,hint,part,tint:e.kind===1 && !far?'#74fce1':rule[4]};
}
export function stepEcho(s,dt,emit) {
  const f=s.floor,p=s.hero;
  if(!f.started || f.room!==-1 || p.guild) {echoMotion.delete(f);return;}
  const e=floorEcho(s);
  if(!e || e.stage>=2) return;
  const near=Math.abs(p.x-echoSpot(s,e).x)<=46;
  if(e.stage===-1) {
    if(!near) return;
    e.stage=0;ensurePost(s.home).echoes.push(e);
    emit('note',echoRules[e.kind][0]+' · '+echoRules[e.kind][1]);
  }
  let v=echoMotion.get(f);
  if(!v || v.stage!==e.stage) {
    v={stage:e.stage,part:0};echoMotion.set(f,v);
  }
  if(e.stage===1 || e.kind===0 || e.kind===3) {
    const still=near && p.grounded && Math.abs(p.vx)<1 && (e.stage===1 || !e.kind || p.dir<0);
    v.part=still?v.part+dt/(e.stage===1?1:2):0;
    if(v.part<1-1e-8) return;
  } else if(e.kind===1) {
    if(!near) return;
    if(!v.part) {v.part=.5;emit('note','逆行 · 回到左方青燈');return;}
  } else {
    if(!near) {v.part=0;return;}
    if(!p.grounded && p.vy<0) v.part=.5;
    if(!v.part || !p.grounded) return;
  }
  echoMotion.delete(f);
  e.stage=2;
  emit('note','接通回聲！空手回艙按 G，選擇救援或研究');
}
export function echoTalent(s,e) {
  const id=echoRules[e.kind][3];
  return s.hero.traits.includes(id)?GENES[id].name:'';
}
export function echoAction(s,cmd,write) {
  const e=floorEcho(s);
  if(!e || !s.floor.started) return '';
  const h=structuredClone(s.home),v=h.outpost?.echoes.find(a=>a.n===e.n);
  if(!v) return '';
  let text='';
  if(cmd==='bend' && !v.stage) {
    if(!echoTalent(s,e)) {
      if(!(h.research>0)) return '';
      h.research--;
    }
    v.stage=1;text='已改寫規則，請在光柱位置停步 1 秒。';
  } else if(canVisitPost(s) && v.stage===2 && ['help','study'].includes(cmd)) {
    const people=cmd==='help',key=people?'residents':'research',add=people?1:3;
    if(!Number.isSafeInteger((h[key]??0)+add)) return '';
    h[key]=(h[key]??0)+add;v.stage=people?3:4;
    text=people?'一位倖存者抵達星燈家園。':'已解析訊號 · 研究資料 +3';
  } else return '';
  if(!write({...s,home:h})) return '';
  s.home=h;return text;
}
