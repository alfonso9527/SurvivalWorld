import { stampPartner } from './partner-atlas.js';

// 各腿從大腿或肩甲下緣分層。記錄切線高度、切線與足底的五道分界。
// 路徑避開垂尾、披風、鈴鐺和鬃毛，關節留出重疊區。玩家的鞍座不隨腿旋轉。
const partnerJoints={
  w0:[136,[78,117,168,224,273],[68,121,175,231,291]],
  w1:[147,[26,82,129,192,229],[20,82,130,194,239]],
  w2:[122,[65,114,175,233,257],[27,104,183,254,315]],
  w3:[148,[55,101,156,217,257],[39,106,160,228,302]],
  w4:[144,[88,125,166,221,253],[64,114,164,221,275]],
  w5:[153,[86,120,179,233,269],[58,119,177,266,312]],
  t0:[139,[106,136,181,210,241],[82,131,176,213,250]],
  t1:[153,[107,144,183,222,248],[99,142,183,225,274]],
  t2:[141,[125,157,200,235,251],[104,159,202,239,279]],
  t3:[144,[113,147,192,232,258],[89,148,191,244,283]]
};
const partnerLimbs=new Map();
function cutPartnerLegs(img,f,id){
  const [y,hips,feet]=partnerJoints[id];
  function layer(){
    const a=document.createElement('canvas');
    a.width=f.w;a.height=f.h;
    return a.getContext('2d');
  }
  const body=layer(),limbs=[];
  stampPartner(body,img,f);
  for(let i=0;i<4;i++){
    const leg=layer();
    const shape=(c,top)=>{
      c.beginPath();c.moveTo(hips[i],top);c.lineTo(hips[i+1],top);
      c.lineTo(feet[i+1],f.h);c.lineTo(feet[i],f.h);c.closePath();
    };
    shape(leg,y-7);leg.clip();stampPartner(leg,img,f);
    body.globalCompositeOperation='destination-out';
    shape(body,y+6);body.fill();
    limbs.push({part:leg.canvas,x:(hips[i]+hips[i+1])*.5,y,front:i%2===0});
  }
  const parts={torso:body.canvas,limbs};
  partnerLimbs.set(id,parts);
  return parts;
}
export function stridePartner(c,img,f,id,gait,stride,jump){
  if(id==='w5' || !partnerJoints[id] || (!jump && stride<.025) || typeof document==='undefined'){
    stampPartner(c,img,f);return;
  }
  const {torso,limbs}=partnerLimbs.get(id)??cutPartnerLegs(img,f,id);
  for(const front of [false,true]){
    for(let i=0;i<4;i++){
      const leg=limbs[i];
      if(leg.front!==front)continue;
      const phase=gait+(i===1 || i===2?Math.PI:0);
      const rise=jump?5:Math.max(0,Math.sin(phase))*stride*9;
      const angle=jump?(i<2?-.44:.52):Math.cos(phase)*stride*.31;
      c.save();c.translate(leg.x,leg.y-rise);c.rotate(angle);c.translate(-leg.x,-leg.y);
      c.drawImage(leg.part,0,0);c.restore();
    }
    if(!front)c.drawImage(torso,0,0);
  }
}

// 神龍離地飛行：四爪收向腹部，只有緩慢的空中擺動，不採用地面步相。
export const dragonFlightLift=t=>26+4*Math.sin(t*3);
export function soarDragon(c,img,f,t){
  if(typeof document==='undefined'){stampPartner(c,img,f);return;}
  const {torso,limbs}=partnerLimbs.get('w5')??cutPartnerLegs(img,f,'w5');
  for(const front of [false,true]){
    for(let i=0;i<4;i++){
      const leg=limbs[i];
      if(leg.front!==front)continue;
      const drift=Math.sin(t*3+i*.9);
      const rise=9+drift*1.5,angle=(i<2?-.12:.12)+drift*.025;
      c.save();c.translate(leg.x,leg.y-rise);c.rotate(angle);c.translate(-leg.x,-leg.y);
      c.drawImage(leg.part,0,0);c.restore();
    }
    if(!front)c.drawImage(torso,0,0);
  }
}

// 翅根、振幅與翼緣路徑，翅膀繞肩關節擺動，軀幹及攜帶物保持原比例。
const petWingCuts={
  p02:[73,108,.23,[0,0,88,0,78,48,67,64,80,91,68,121,39,138,0,132]],
  p04:[72,132,.18,[0,68,26,73,60,102,74,126,58,154,0,180]],
  p05:[63,113,.2,[0,54,47,58,53,81,62,111,54,132,27,137,0,124]],
  p12:[91,105,.18,[0,0,107,0,99,56,96,89,101,115,77,129,46,131,0,109]],
  p14:[61,119,.19,[0,97,23,102,46,110,60,117,56,133,0,166]],
  p23:[82,103,.21,[0,0,96,0,90,53,78,67,78,102,85,119,61,131,0,122]]
};
const wingLayers=new Map();
export function flutterPartner(c,img,f,id,t){
  const cut=petWingCuts[id];
  if(!cut || typeof document==='undefined'){stampPartner(c,img,f);return;}
  const [x,y,amplitude,edges]=cut;
  if(!wingLayers.has(id)){
    const layers=['destination-in','destination-out'].map(op=>{
      const a=document.createElement('canvas');
      a.width=f.w;a.height=f.h;
      const g=a.getContext('2d');
      stampPartner(g,img,f);
      g.globalCompositeOperation=op;g.beginPath();
      if(op==='destination-out')g.translate(-6,0);
      for(let i=0;i<edges.length;i+=2)g.lineTo(edges[i],edges[i+1]);
      g.closePath();g.fill();
      return a;
    });
    wingLayers.set(id,layers);
  }
  const [wing,body]=wingLayers.get(id);
  c.save();c.translate(x,y);c.rotate(amplitude*Math.sin(t*9));c.translate(-x,-y);
  c.drawImage(wing,0,0);c.restore();c.drawImage(body,0,0);
}
