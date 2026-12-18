import { rect, line, poly, surface } from './paint.js';

// 每套共用深色、主色、亮部、反光與兩種飾色。帽子與背飾使用同一組畫素筆刷。
const threads={
  fox:    ['#8b2438','#ea4752','#fff0d6','#fffceb','#ff9943','#ffe286'],
  moon:   ['#342469','#6552af','#9c79ed','#e2c0ff','#f2a94b','#fff49a'],
  pilot:  ['#492338','#93422c','#dd7c34','#ffbc60','#20a5b8','#95ffff'],
  sprout: ['#115247','#21835e','#6cc953','#d4f881','#ff9344','#ffed8c'],
  rabbit: ['#8d5482','#dc80a7','#ffdbdc','#fff6f4','#72c8df','#c8ffff'],
  tide:   ['#132854','#215389','#39a2c1','#affafa','#ec9939','#ffe68d'],
};
export const fabrics=Object.fromEntries(Object.entries(threads).map(([id,[d,m,l,h,a,b]])=>
  [id,{k:'#0b1021',w:'#fffdfa',g:'#ffcf63',r:'#ed4259',t:'#47f9da',p:'#ff91a5',d,m,l,h,a,b}]));

function stitch(c,v,x,y,rows) {
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++) if(v[row[i]]) rect(c,x+i,y+j,1,1,v[row[i]]);
  });
}
function mirrored(c,paint) {
  paint();
  c.save();c.translate(34,0);c.scale(-1,1);paint();c.restore();
}

// 延伸原本的兜帽，保留臉、眼睛、瀏海與耳機的相對位置。共用於頭像、全身與試衣間。
export function tailorHead(id,face) {
  const c=surface(34,30),v=fabrics[id];
  const draw=(x,y,...rows)=>stitch(c,v,x,y,rows);
  c.drawImage(face,0,5,24,16,5,14,24,16);
  draw(6,9,'.......kkkkkkkkk','.....kkhhhhhhhhhkk','...kkhlllllllllllhkk','..khlllllllllllllllhk',
    '.khllllllllllllllllhlk','.kmlllmmmmmmmmmmmmllmk','kkmmmdkkkkkkkkkkkkdmmk');
  if(id==='fox') {
    mirrored(c,()=>draw(5,4,'.kk','.klkk','.khhlkk','.khmmlhk','khlrrmlhk','khmpprmlhk','khmppprmlhk','klmrrmmlhlk','kllmlllhhk','.klllhhlk'));
    draw(12,11,'..m...m...m.','.m.m.rgr.m.m','mm..mrarm..m','....mmrmm');
    draw(4,14,'..kk.kk','.krrkprk','.kmrrrmk','..krbgrrk','.krgmrrk','.krk.krk','..g...k','..a','..g','.mrm','.rpr');
  } else if(id==='moon') {
    draw(4,0,'.....kkkkkkkk','...kklllhlmlmkk','..klhmmmmmmmmmlk','.klmmddkkkmmmmlmk','klddkk..kdmmmmmlk',
      'kkk....kdmmbmmmlmk','......kdmmbbmmmlmk','.....kdmmmmbmmmmllk','....kdmmmmmmmmmmmlmk','...kddmmmmmmmmmmlmlk',
      '..kdlddddddddddddddkk','..kdaaaaaaaaaaaaaaabk','.kddgggggggggggggggddk');
    draw(0,12,'...kkkkkkkkkkkkkkkkkkkkkkk','..kllmmmmmmmmmmmmmmmmmmlllk','kklhllllllllllllllllllllhhlkkk',
      'kllllmmmmmmddddddddmmmmmmllhllkkk','.kkkddddddkkkkkkkkkkkkkkddddmmlhk','....kkkkkk..............kkkkkkkk');
    draw(7,9,'..kbk','..kbk','.kabaak','kabbwbak','.kaabak','..kak','...g','...g','..aba','...b');
    draw(3,6,'b','g','b');
  } else if(id==='pilot') {
    draw(5,6,'.........kkkkkkk','......kkkhlllllhkk','....kkhlmlmlmlmlmlkk','...kllmmmlmdmlmmmlhlk',
      '..khmmmmmlmdmlmmmmmlhk','.khmdmmmmmlmlmmmmmmmdlkk','.kmdmmdddddddddddddmmdlk','kddgggggggggggggggggggdk');
    draw(9,9,'..kkkkkk....kkkkkk','.khgggglk..khgggglk','kglkaaaalkkglkaaaalk','kgkabwaakggkabwaaaak',
      'klkaabbbklmkaabbbbak','.kmaaaadk..kmaaaadk','..kkkkkk....kkkkkk');
    draw(4,13,'..kkk','.khhlk','kllmlk','klggmk','kmmmmk','.kddk');
  } else if(id==='sprout') {
    draw(7,1,'..........kkkkkk','..........kllllhk','kkkkkk...kllhhlk','khllllkk.kmhlmk','.klhlllmkkmmmk',
      '..kmmmmmkhkkk','...kkkkkhlk','.......khlk','.......kmk');
    draw(5,9,'.........klhk','.....kkklhhlhlkk','....khllhlmllhllkk','..khlhlmmdmllmlllhkk',
      '.khlmmdmdmmllmmllmhlk','khmddkmdmmmmllmmdmmhlk','kmkkklmmdkkkmmmdkklmlk','kk..klmk.....kk...klmk','....kk.............kk');
    draw(5,12,'..kkk','.kbwbkk','kkbbbwbk','kbbaabbk','kwbabkk','.kkhbbk','..kkk');
  } else if(id==='rabbit') {
    mirrored(c,()=>draw(7,0,'..kkk','.khwhk','khwllhk','khplphk','khpmphk','khpmphk','.khpmhk','.khpmhk','.khlphk','..khphk','..khhhk','...khhk'));
    draw(6,12,'..kkhhhhhhhhhhhhhhhkk','.khwwwwwwwwwwwwwwwwwhk','khwhlhhlhhlhhlhhlhhwhk','kllmmmmmmmmmmmmmmmmllk');
    draw(4,14,'..kakk','.kabbbk','kbbabbbk','kabwbaak','.kaabak','..kkk');
  } else if(id==='tide') {
    draw(4,4,'......kkkkkkkkkkkkkk','...kkkhwwwwwwwwwwwhhkk','.kkhwwwwwwwwwwwwwwwwhhk','khwwwwwwwwwwwwwwwwwwwhk',
      'khwwwwwwwhhhhhhhhhhhlk','klhhhhlllllllllllllllk','.kklllmmmmmmmmmmmmmmk','..kmmmmmmmmmmmmmmmmmk','..kdggggggggggggggggk',
      '..kddmmmmmmmmmmmmmmdkkk','..kdddddddddddddddddddmkk','...kkkkaaaaaaaaaaaaaaaaabk','.......kkkkkkkkkkkkkkkkkk');
    draw(16,5,'..kkk','..kbk','.kabaak','..kbk','kakbkak','kbbgbbk','.kagak','..kkk');
    draw(4,9,'..kkk','.kllhk','klbbak','klagak','.kmmk','..kk');
  }
  return c.canvas;
}

// 後背先畫，再疊上身體與手臂。抬腳時背飾跟著肩膀起伏。
export function drawAccessory(c,id,t,bob,stride) {
  const v=fabrics[id],sway=Math.round(2*Math.sin(t*5)),wind=Math.round(5*stride);
  c.save();c.translate(-wind*.4,-bob);
  if(id==='fox') {
    for(const [x,y,rot] of [[-14,-13,-.25],[-17,-9,-.63]]) {
      c.save();c.translate(x,y);c.rotate(rot+.09*Math.sin(5*t));
      poly(c,[[4,1],[-8,3],[-14,1],[-19,-7],[-18,-19],[-13,-13],[-6,-10]],v.k);
      poly(c,[[2,0],[-9,1],[-15,-4],[-17,-12],[-12,-10],[-7,-9]],v.m);
      poly(c,[[-15,-5],[-17,-10],[-17,-16],[-10,-10],[-7,-9],[-11,-9],[-10,-5],[-13,-7]],v.l);
      line(c,-9,-2,-5,-3,v.a,2);c.restore();
    }
  } else if(id==='pilot') {
    rect(c,-22,-25,13,19,v.k);rect(c,-20,-24,10,15,v.m);
    for(const y of [-23,-15]) {
      rect(c,-23,y,14,6,v.d);rect(c,-21,y,10,4,v.l);rect(c,-20,y+1,8,2,v.h);
      rect(c,-24,y,3,5,v.a);rect(c,-25,y+1,3,3,v.b);
      poly(c,[[-24,y+1],[-30-wind+sway,y+2],[-24,y+4]],v.a);
    }
  } else if(id==='rabbit') {
    c.translate(-16,-18+sway);
    stitch(c,v,-12,-9,['.kkk......kkk','klhlk....klhlk','khpmkk..kkmphk','klpmmkkkkmmplk','kmmmlhwwhlmmmk',
      '.kmmhwwwwhmmk','..kkhlwwlhkk','..kmkllllkmk','.klmmkkkkmmlk','.kmmk....kmmk','kllmk....kmllk','kkkk......kkkk']);
    rect(c,-8,2,9,9,v.d);rect(c,-7,3,7,7,v.l);rect(c,-6,3,5,5,v.w);
  } else if(id==='sprout') {
    c.translate(-18,-14+sway);
    for(const [x,y] of [[-3,-13],[-9,-6],[0,-8]]) {
      poly(c,[[3,2],[x-5,y-5],[x+3,y-3],[x+6,y]],v.k);
      poly(c,[[3,1],[x-3,y-3],[x+4,y-1]],v.l);
      line(c,x,y-1,3,2,v.m);
    }
    rect(c,-5,-3,13,11,v.k);rect(c,-4,-2,11,8,'#b66338');rect(c,-4,-2,11,2,v.g);
    rect(c,-1,1,4,3,v.b);rect(c,-7,-9,4,4,v.a);rect(c,-6,-10,2,4,v.b);
  } else {
    const x=-29-wind,y=-6+sway;
    poly(c,[[-4,-24],[-17,-23],[x-3,y-2],[x+4,y-3],[x+4,y+1],[-8,-8]],v.k);
    poly(c,[[-6,-23],[-16,-22],[x,y-4],[x+6,y-5],[x+6,y-1],[-9,-10]],v.m);
    line(c,-15,-22,x+1,y-4,v.l,2);line(c,x+7,y-2,-10,-10,v.b);
    if(id==='moon') stitch(c,v,-23,-16+sway,['..b','..b','bbhbb','..b','..b']);
    else for(let j=0;j<3;j++) line(c,-16-j*3,-20+j*4,-11-j*3,-20+j*4,v.w,2);
  }
  c.restore();
}

export function tailoredCoat(c,id,armor) {
  const v=fabrics[id];
  rect(c,-12,-24,22,17,v.k);rect(c,-10,-22,18,13,v.d);
  rect(c,-7,-20,14,10,v.m);rect(c,-11,-11,20,3,v.l);
  rect(c,-12,-20,5,10,v.m);rect(c,-12,-14,5,3,v.a);
  if(id==='fox' || id==='moon') {
    line(c,-7,-21,2,-15,v.h,2);line(c,6,-21,-3,-15,v.l,2);
    rect(c,-9,-14,17,4,v.d);rect(c,-9,-13,17,2,v.a);rect(c,-1,-14,4,4,v.b);
    line(c,-7,-11,-10,-8,v.m,2);
  } else if(id==='pilot' || id==='tide') {
    rect(c,-7,-20,3,10,v.l);rect(c,-9,-12,17,3,v.d);
    for(const x of [-2,3]) for(const y of [-19,-15]) rect(c,x,y,2,2,v.b);
    rect(c,1,-12,4,3,v.g);rect(c,-12,-21,6,3,id==='tide'?v.g:v.h);
  } else {
    rect(c,-10,-21,18,4,v.h);rect(c,-2,-18,3,8,v.l);
    if(id==='rabbit') for(const x of [-7,1,5]) rect(c,x,-11,4,4,v.h);
    else {line(c,-7,-20,6,-11,v.d,3);rect(c,2,-14,5,4,v.g);}
  }
  rect(c,-10,-24,20,4,v.l);rect(c,-6,-21,6,2,v.b);
  if(armor) {rect(c,-13,-21,5,8,'#86b2cd');rect(c,-13,-21,5,2,'#d6f4ff');}
}
