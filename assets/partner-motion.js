import { stampPartner, partnerSeats } from './partner-atlas.js';

// 各腿從大腿或肩甲下緣分層。記錄切線高度、切線與足底的五道分界。
// 路徑避開垂尾、披風、鈴鐺和鬃毛，關節留出重疊區。玩家的鞍座不隨腿旋轉。
const partnerJoints={
  w0:[136,[78,117,168,224,273],[68,121,175,231,291]],
  w1:[147,[26,82,129,192,229],[20,82,130,194,239]],
  w2:[122,[65,114,175,233,257],[27,104,183,254,315]],
  w3:[148,[55,101,156,217,257],[39,106,160,228,302]],
  w4:[144,[88,125,166,221,253],[64,114,164,221,275]],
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

// 神龍共用一個呼吸週期。龍首領先背脊，尾根與尾穗依序跟上。
const flightPhase=t=>t*Math.PI;
export const dragonFlightLift=t=>26+4*Math.sin(flightPhase(t));
export function dragonPose(t){
  const phase=flightPhase(t);
  return {
    pitch:-.045*Math.cos(phase),
    neck:.02-.11*Math.cos(phase+.35),
    tail:.025-.24*Math.cos(phase-.72),
    plume:-.23*Math.cos(phase-1.58),
    tuck:.04+.05*Math.sin(phase-.45)
  };
}

// 在頸根、尾根與尾穗交界保留一小段重疊。頭、角、鬚和嘴一起轉動，
// 尾穗跟著尾根的座標轉動，四爪不再受同一列龍首或尾巴的位移牽引。
function cutDragon(img,f){
  function layer(){
    const canvas=document.createElement('canvas');
    canvas.width=f.w;canvas.height=f.h;
    return canvas.getContext('2d');
  }
  const body=layer();
  stampPartner(body,img,f);
  // 輪廓沿透明區走線，只把關節兩側的切線錯開，避免帶走相鄰鱗片或爪尖。
  function separate(source,outline,join,edge){
    const part=layer();
    function path(c,end){
      c.beginPath();c.moveTo(outline[0],outline[1]);
      for(const pts of [outline,end]){
        for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
      }
      c.closePath();
    }
    path(part,join);part.clip();part.drawImage(source.canvas,0,0);
    source.save();source.globalCompositeOperation='destination-out';
    path(source,edge);source.fill();source.restore();
    return part;
  }
  const neck=separate(body,[160,79,160,0,320,0,320,145,272,145,267,116,260,114,257,108],
    [255,108,222,110,204,100,199,96,190,86,183,84],
    [251,98,216,103,204,100,199,96,190,86,183,84]);
  const tail=separate(body,[106,104,107,60,0,60,0,180,67,180,76,163],
    [82,153,100,139,109,112],[76,150,94,133,103,111]);
  const plume=separate(tail,[9,135,0,133,0,60,108,60,106,104,87,121,68,125,41,134],
    [37,144,22,143,19,136],[38,136,22,135]);
  const legs=[
    [100,155,[75,163,67,197,120,200,119,158]],
    [136,156,[119,158,120,200,174,200,173,147]],
    [204,155,[172,147,173,200,244,201,244,176,233,164,221,158]],
    [246,156,[221,158,233,164,244,176,244,201,300,201,300,150,264,150]]
  ];
  const limbs=legs.map(([x,y,outline],i)=>{
    const part=separate(body,outline,[x+9,y-8,x-9,y-8],[x+9,y+3,x-9,y+3]);
    return {part:part.canvas,x,y,front:i%2===0};
  });
  return {torso:body.canvas,limbs,neck:neck.canvas,tail:tail.canvas,plume:plume.canvas};
}
let dragonParts;
export function soarDragon(c,img,f,t){
  if(typeof document==='undefined'){stampPartner(c,img,f);return;}
  const {torso,limbs,neck,tail,plume}=dragonParts??=cutDragon(img,f);
  const pose=dragonPose(t);
  function pivot(x,y,angle){
    c.translate(x,y);c.rotate(angle);c.translate(-x,-y);
  }
  function claws(front){
    for(const [i,leg] of limbs.entries()){
      if(leg.front!==front)continue;
      c.save();c.translate(0,-7);
      pivot(leg.x,leg.y,(i<2 ? .14 : .22)+pose.tuck);
      c.drawImage(leg.part,0,0);c.restore();
    }
  }
  const [seat,top]=partnerSeats.w5;
  c.save();pivot(seat,top,pose.pitch);
  claws(false);
  c.save();pivot(96,137,pose.tail);
  c.drawImage(tail,0,0);
  pivot(34,138,pose.plume);c.drawImage(plume,0,0);c.restore();
  c.save();pivot(235,105,pose.neck);c.drawImage(neck,0,0);c.restore();
  c.drawImage(torso,0,0);
  claws(true);
  c.restore();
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
