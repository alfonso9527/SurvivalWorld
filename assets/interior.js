import { rect, line, poly, glow, fade, seed, surface } from './paint.js';

// 每扇窗依序定義夜空、地平線、遠景、牆板、收邊和窗形。全景與商店共用整數畫素。
const paneColors={
  palace:'162743 ffa779 292540 762632 ffc670 moon',
  greece:'1966af b3f4ff 215a9a 507a9f fff3cb marble',
  london:'323352 f3b883 342f43 473238 daa66c arch',
  loft:'13204e ed7ca1 23284c 663d42 f7b37d brick',
  sakura:'70396e ffd7cc 653254 58243d ffb7b2 paper',
  paris:'82549a ffa583 503359 364367 ffe4a4 arch',
  alps:'316c9e f9e7d7 253f61 623d31 e9b677 timber',
  nile:'943531 ffd479 753d33 614237 ffd76a marble',
  bazaar:'221955 cb6ca6 392650 154659 ffb950 arch',
  reef:'25b7d0 06396e 152642 185273 74fbda moon',
  neon:'3a116d fc54ad 18194a 342662 31efff tech',
  brass:'56394b ffc977 4d2d3f 603b2d ffa958 moon',
  bamboo:'6bbba3 fef4bd 28534e 1b514c cadd93 moon',
  canyon:'c6353b ffb961 722f3a 713735 fcd780 timber',
  venice:'3d55a0 ffbd94 40395b 803f38 ffa36d arch',
  aurora:'081c53 57d9ae 112f42 274459 acfce8 timber',
  castle:'2e1c61 e885bb 29193f 432750 d497ff arch',
  orbit:'040b2c 38306d 141b47 293463 9acfff tech',
  island:'cf4169 ffd173 203450 366056 ffd580 paper',
  mill:'478cc1 ffe6b0 3a515d 485b4a ffcd87 brick'
};
function paneDisc(c,x,y,r,col) {
  for(let i=-r;i<=r;i++) {
    const w=Math.round(Math.sqrt(r*r-i*i));rect(c,x-w,y+i,2*w+1,1,col);
  }
}

function vista(c,id,sky,haze,ink) {
  const r=seed(id.charCodeAt(0)*12+id.length),cream='#fff2bd',light='#fff6db';
  const box=(x,y,w,h,k=ink)=>rect(c,x,y,w,h,k);
  const pen=(x,y,a,b,k=ink,w=1)=>line(c,x,y,a,b,k,w);
  const disk=(x,y,z,k=ink)=>paneDisc(c,x,y,z,k);
  const shape=(a,k=ink)=>poly(c,a,k);
  fade(c,25,5,120,66,sky,haze);box(25,71,120,24,ink);
  if(id==='aurora') for(let x=28;x<142;x++) {
    const h=20+Math.sin(x/12)*9+Math.cos(x/6)*3;
    fade(c,x,6,1,h+9,'#00ffff00',x<94?'#5cfcbe99':'#e390ff99');
  }
  for(let i=0;i<58;i++) box(31+r()*108,9+r()*47,id==='reef'?3:1,1,'#fffeefa1');
  if(!['reef','orbit','neon','aurora'].includes(id)) {
    const x=['paris','island','castle','mill','sakura'].includes(id)?63:105,y=id==='island'?48:31;
    glow(c,x,y,24,'#ffde7e8c');disk(x,y,id==='castle'?13:9,cream);
  }
  for(let i=0;i<18;i++) box(27+r()*102,33+r()*28,4+r()*17,1,'#ffffff35');
  for(let x=24;x<150;x+=8) {
    const y=38+r()*24;
    shape([[x-24,71],[x,y],[x+25,71]],ink+'51');
  }
  function water(col) {
    fade(c,25,58,120,27,col,ink);
    for(let i=0;i<55;i++) box(25+r()*110,58+r()*24,2+r()*9,1,i%3?light+'70':haze+'aa');
  }
  function pine(x,y,h) {
    for(let k=0;k<3;k++) {
      const a=h*(.16+k*.06),v=y-h+k*h*.23;
      shape([[x-a,v+h*.53],[x,v],[x+a,v+h*.53]]);
    }
  }
  function tower(x,y,w) {
    box(x-w/2,y,w,74-y);shape([[x-w*.74,y],[x,y-15],[x+w*.74,y]]);
    for(let j=y+3;j<65;j+=8) box(x-1,j,2,4,cream);
    box(x-1,y-20,1,7);
  }
  if(id==='palace') {
    water('#bc7773');
    box(65,18,1,43);
    for(let j=0;j<4;j++){
      const y=27+j*9,w=12+j*3;
      box(56,y,19,9);
      for(let k=59;k<74;k+=4) box(k,y+3,2,4,'#ffb563');
      shape([[65,y-6],[65+w-4,y+1],[65+w,y-2],[65+w-3,y+4],[68-w,y+4],[65-w,y-2],[69-w,y+1]]);
      box(69-w,y+3,w*2-7,1,'#ffa052');
    }
    for(let i=0;i<40;i++) {const x=100+r()*38;disk(x,42-(x-100)/2+r()*14,2+r()*4|0,i%3?'#922b35':'#da4847');}
    pen(124,36,102,68,ink,4);
  } else if(id==='greece') {
    water('#3cc9dc');
    for(let x=39;x<82;x+=8) {
      const y=47+r()*12;box(x,y,13,15,light);box(x+8,y,5,15,'#87b2d0');box(x+3,y+6,3,7);
    }
    disk(59,43,8,'#2468ac');box(51,43,17,16,light);box(58,48,4,11);
    for(let x=83;x<=118;x+=9) {box(x,40,5,20,light);box(x+4,40,2,20,'#9bbed2');box(x-1,40,8,2,cream);}
    shape([[77,39],[99,27],[121,39]],cream);shape([[84,37],[99,30],[114,37]],'#7b9daf');
    box(78,39,42,2,light);box(77,60,44,3,light);
  } else if(id==='london') {
    water('#796477');
    for(let x=35;x<107;x+=7) tower(x,52+r()*10,6);
    tower(95,34,13);box(87,34,17,14);disk(95,41,6,'#de9250');disk(95,41,5,cream);
    pen(95,41,95,37);pen(95,41,98,43);
    for(let y=49;y<64;y+=4) box(90,y,11,1,'#cc8750');
    box(30,62,110,3);
  } else if(id==='loft' || id==='neon') {
    for(let x=30;x<135;x+=9) {
      const y=24+r()*29;box(x,y,9,50);box(x+3,y-4,4,5);
      for(let j=y+3;j<72;j+=5) for(let k=x+1;k<x+8;k+=3) if(r()>.38) box(k,j,2,2,id==='loft'?cream:r()>.5?'#ff67bb':'#1ffcff');
    }
    if(id==='loft') {
      for(let w=1;w<16;w+=4) box(79-w/2,12+w*1.8,w,44);
      for(let x=73;x<86;x+=3) box(x,42,1,18,'#ffc683');
      water('#783974');
    } else {
      box(60,14,2,40,'#52fff6');box(61,19,2,35,'#ff5cde');box(93,33,16,33,'#fc287a');
      for(let i=0;i<3;i++){box(95,35+i*10,12,8);box(98,38+i*10,6,2,'#ffbcdc');}
      pen(39,70,128,47,'#2bffff',2);
    }
  } else if(id==='sakura' || id==='bamboo') {
    if(id==='sakura') {
      water('#cd7d8c');
      for(const x of [75,103]) {box(x,37,5,27,'#a72239');box(x,57,5,7);}
      box(67,34,49,4,'#c62b3d');box(69,43,44,3,'#b32c38');box(89,38,4,5);
      shape([[62,28],[73,31],[110,31],[121,28],[117,35],[66,35]]);
      pen(43,59,58,26,ink,4);pen(54,36,90,21,ink,2);
      for(let i=0;i<66;i++) disk(37+r()*53,13+r()*20,1+r()*4|0,['#df568a','#ff91af','#ffced2'][i%3]);
    } else {
      water('#80bfb0');
      for(const x of [43,51,64,108,119,124]) {
        pen(x,78,x+6,7,ink,3);
        for(let j=15;j<69;j+=15) {
          const a=x+(78-j)/12;box(a-1,j,5,1,'#93c072');
          shape([[a,j],[a-14,j-7],[a-5,j-5]]);shape([[a,j],[a+10,j-7],[a+6,j]]);
        }
      }
    }
  } else if(id==='paris') {
    for(let x=21;x<140;x+=7) box(x,55+r()*7,8,20);
    for(const sign of [-1,1]) {
      shape([[92,13],[92+sign*5,42],[92+sign*18,62],[92+sign*11,62],[92,35]]);
      pen(92,29,92+sign*12,57,cream);
    }
    box(91,13,2,43);box(81,43,23,3);box(84,28,17,2);
    for(let j=0;j<10;j++) pen(32+j*12,49,43+j*12,54,ink,2);
  } else if(id==='aurora' || id==='alps') {
    for(const [x,y] of [[55,36],[113,32],[79,id==='alps'?18:42]]) {
      shape([[x-33,69],[x,y],[x+39,69]]);
      shape([[x,y],[x+39,69],[x+11,59]],'#6889ac');
      shape([[x-13,y+17],[x,y],[x+15,y+17],[x+3,y+10],[x,y+15],[x-4,y+11]],light);
    }
    for(let x=28;x<139;x+=7) pine(x,74,11+r()*28);
    if(id==='alps'){box(73,58,22,12,'#9b5036');shape([[69,58],[84,47],[99,58]],light);box(78,61,4,5,cream);box(86,61,4,5,cream);}
  } else if(id==='nile' || id==='canyon') {
    if(id==='nile') {
      for(const [x,y] of [[110,42],[73,27],[46,48]]) {
        shape([[x-28,63],[x,y],[x+29,63]]);
        shape([[x-28,63],[x,y],[x-5,63]],'#ed9745');
      }
    } else {
      for(const x of [40,64,109]) {const y=26+r()*18;shape([[x-9,66],[x,y+7],[x+1,y],[x+15,y],[x+18,y+25],[x+29,66]]);box(x+2,y,3,19,'#ff9055');}
      box(83,41,5,30);box(78,52,15,4);box(76,45,3,10);box(92,48,3,8);
    }
    for(let j=0;j<4;j++) shape([[24,57+j*5],[140,68-j*3],[140,81],[24,81]],j%2?ink:'#dd7841');
  } else if(id==='venice' || id==='bazaar') {
    water(id==='venice'?'#53b5b2':'#cb6940');
    for(const [x,y,w] of [[52,45,10],[110,37,14],[76,40,16]]){
      disk(x,y,w);box(x-w,y,w*2+1,62-y);box(x,y-w-6,1,10);
      for(let j=x-w+4;j<x+w-1;j+=5) box(j,y+2,2,8,cream);
      pen(x-w,y,x+w,y,'#ffab56');
    }
    tower(96,30,6);
    if(id==='venice') for(let j=-34;j<=34;j++) box(85+j,53+Math.pow(j/10,2),1,4,cream);
    else for(let j=-40;j<=40;j++) if(j%5===0) disk(85+j,40-j*j/90,1,cream);
  } else if(id==='reef') {
    for(let i=0;i<32;i++) {const x=33+r()*99,y=15+r()*50;disk(x,y,2,'#8fffe3');disk(x,y,1,'#258ab5');}
    for(const [x,y] of [[66,30],[86,44],[107,26],[57,54]]) {
      shape([[x-9,y],[x,y-5],[x+8,y],[x,y+4]],'#ffae52');box(x-3,y-3,3,6,cream);
      shape([[x+5,y],[x+13,y-5],[x+13,y+5]],'#ff813d');box(x-6,y-1,2,2);
    }
    for(let i=0;i<26;i++) {const x=35+r()*98,y=47+r()*19;pen(x,74,x+5,y,i%2?'#ba3765':'#eb7061',3);pen(x+3,66,x-2,y+4,'#ff8a73',2);}
  } else if(id==='brass') {
    for(const [x,y,z] of [[57,47,18],[98,28,13],[110,65,19]]) {
      for(let j=0;j<12;j++) box(x+Math.sin(j*.524)*z-3,y+Math.cos(j*.524)*z-3,7,7);
      disk(x,y,z);disk(x,y,z-4,'#e89550');disk(x,y,z-6);disk(x,y,z-10,cream);disk(x,y,3);
    }
  } else if(id==='castle') {
    for(const [x,y,w] of [[60,56,10],[76,42,14],[90,31,13],[108,47,15],[121,54,8]]) tower(x,y,w);
    for(let j=0;j<3;j++){pen(48+j*8,28-j*4,51+j*8,31-j*4);pen(51+j*8,31-j*4,54+j*8,28-j*4);}
  } else if(id==='orbit') {
    disk(91,38,19,'#e07669');disk(88,34,16,'#ffb56c');
    for(let j=0;j<4;j++) pen(56,52+j,126,21+j,j%2?cream:'#bb85ec');
    disk(53,27,6,'#a1b8ff');disk(51,26,5,'#4c498b');
    disk(83,115,55,'#40dafa');disk(83,118,55,ink);
  } else if(id==='island') {
    water('#22bda7');
    for(const [x,y] of [[100,30],[54,44]]) {
      pen(x+8,72,x,y,ink,4);
      for(let j=-2;j<=2;j++) shape([[x,y],[x+j*6,y-8],[x+j*12,y+6],[x+j*6,y-2]]);
    }
  } else if(id==='mill') {
    shape([[83,33],[95,33],[100,65],[77,65]]);
    for(let i=0;i<4;i++) {
      const a=.52+i*Math.PI/2;pen(89,36,89+Math.cos(a)*23,36+Math.sin(a)*23,ink,3);
      pen(89+Math.cos(a)*10,36+Math.sin(a)*10,89+Math.cos(a)*23,36+Math.sin(a)*23,cream);
    }
    disk(89,36,3,'#bd5345');
    for(let i=0;i<100;i++) box(30+r()*112,61+r()*14,3,2,['#e85056','#ffa84a','#fb95ca'][i%3]);
  }
}

// 獨立的掛飾圖樣可跨背景混搭。亮部、主色、暗部和金屬邊緣各占一色。
const hangingArt={
  palace:'e73632 790d28 ..ggggg../.daaaaaa./daawaaawad/daawaaawad/daawaaawad/daawaaawad/.daaaaaa./..ggggg../....g..../...aaa.../...aga.../...aaa...',
  greece:'3886da 123570 ..ggggg../...aaa.../.ggadag../g.aaaaa.g/gaawaaaag/.aaaaaaa./.gggdggg./.adgggda./..daaad../...dad.../..ggggg..',
  london:'b97546 542c1d ...ggg.../..gadag../.gwwwwwg./gwwwdwwwg/gwwwdwwwg/gwwwwddwg/.gwwwwwg./..gaaag../..dadad../..dagad../..dagad../..ddddd..',
  loft:'ed4b78 13172a ...ddd.../.ddddddd./.dwwdddd./ddwdaaadd/dddagaadd/dddaaaddd/.ddddddd./.ddddddd./...ddd...',
  sakura:'ff91b7 ad3157 ...aaa.../.aawwaaa./aawwaawaa/daawaawad/.dgagagd./..dgggd../...dgd.../....g..../...g.g...',
  paris:'e95787 27724b ..aa.aa../.awaaawa./..aaaaa../aa..d..aa/awadddawa/.addddda./..ddddd../...gag.../...ggg.../..gg.gg..',
  alps:'c49562 533320 g.g...g.g/gag...gag/.gg...gg./..gg.gg../aa.aaa.aa/.daaaaad./..adada../...aaa.../...ada.../....d....',
  nile:'12cac7 244676 ...ggg.../..gwwwg../g..ggg..g/gg.aaa.gg/gagaaagag/.gagadag./..gadag../..gadag../...ggg.../....g....',
  bazaar:'30e6d0 116385 ....g..../...ggg.../..gdddg../.gdaaadg./.gawwwag./.gawwwag./.gdaaadg./..gdddg../...ggg.../....g..../....a....',
  reef:'ff9fc7 99589b ...aaa.../.aaawaaa./aawawawaa/aaaaaaaaa/.aawwwaa./..wwwww../...www.../.gaaaaag./..ggggg..',
  neon:'65ffff 3364ed .....daa./....daw../...daw.../..daw..../.dawwaaa./.daaaaw../....da.../...da..../..da...../.d.......',
  brass:'d47748 5a252a ...ggg.../.ggaaagg./.gwwwwwg./gwdwwwdwg/gwwwwdwwg/gwwwdwwwg/.gwwwwwg./.ggaaagg./...ddd.../...aaa.../..ggggg..',
  bamboo:'97dba1 204c45 ggggggggg/.awwwwwa./.awwwgwa./.awddwwa./.awdwdwa./.adwwdda./.addawdd./.aaaaaaa./.awwwwwa./ggggggggg',
  canyon:'cf7541 5c2d25 ...ddd.../..aadaa../..aaaaa../.aaaaaaa./.dddgddd./gdaaaaadg/ggggggggg',
  venice:'cb52ad 562965 g...g...g/ag.ggg.ga/aaagggaaa/addagadda/agaagaaga/.agg.gga./..a...a..',
  aurora:'8df4ff 5faafa .a..w..a./..aawaa../a..awa..a/.a.awa.a./wwwwwwwww/.a.awa.a./a..awa..a/..aawaa../.a..w..a.',
  castle:'ff8f40 783f52 ..a...a../.awa.awa./..g...g../..w...w../..w...w../.ggg.ggg./..d.g.d../..ggggg../....g..../....g....',
  orbit:'6f95ec 32458c ....g..../....g..../dd.aaa.dd/aagwawgaa/aagaaagaa/dd.aaa.dd/...ggg.../....g..../...g.g...',
  island:'a2dae7 285875 ...aaa.../...a.a.../...aaa.../....a..../.ggggggg./....a..../a...a...a/aa..a..aa/aaa.a.aaa/.aaaaaaa./...aaa...',
  mill:'ff6370 16644d ...a.a.../...aaa.../a.a.a.a.a/aaa.d.aaa/.a..d..a./.ddddddd./..ddddd../..ggggg../...gag.../...gag.../...ggg...'
};
const ornamentCache=new Map();
export function paintHanging(c,id,x,y) {
  if(!id) return;
  if(!ornamentCache.has(id)) {
    const tile=surface(40,40);
    drawOrnament(tile,id,20,20);
    ornamentCache.set(id,tile.canvas);
  }
  c.drawImage(ornamentCache.get(id),x-20,y-20);
}
function drawOrnament(c,id,x,y) {
  const [a,d,pattern]=hangingArt[id].split(' ');
  const pal={a:'#'+a,d:'#'+d,g:'#ffbe60',w:'#fff3d5'};
  const rows=pattern.split('/');
  glow(c,x,y,19,pal.a+'64');
  for(const shadow of [true,false]) rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++) if(pal[row[i]]) rect(c,x-row.length+2*i,y-rows.length+j*2,shadow?3:2,shadow?4:2,shadow?'#0f1026':pal[row[i]]);
  });
}
const paneCache=new Map();
function windowPane(id) {
  if(paneCache.has(id)) return paneCache.get(id);
  const c=surface(170,130),[sky,haze,ink,wall,trim,style]=paneColors[id].split(' ').map((k,i)=>i===5?k:'#'+k);
  const dark='#101425',round=style==='moon',arch=style==='arch',tech=style==='tech';
  fade(c,0,0,170,130,wall,ink);
  for(let j=0;j<13;j++) {
    const y=10*j;
    rect(c,0,y,170,1,dark+'55');
    if(style==='brick') for(let i=0;i<10;i++) rect(c,i*20+j%2*10,y,1,10,dark+'55');
  }
  for(const x of [4,134]) {
    rect(c,x,10,32,75,dark+'99');rect(c,x+2,12,28,71,wall);
    for(const dx of [4,27]) rect(c,x+dx,13,1,69,trim+'88');
    for(const y of [15,76]) rect(c,x+5,y,22,1,trim+'77');
    if(style==='paper' || id==='palace') for(let i=0;i<4;i++) rect(c,x+6+i*6,16,1,60,ink);
    if(tech) for(let i=0;i<6;i++) rect(c,x+7,58+i*3,18,1,trim+'88');
    if(style==='timber') {line(c,x+2,13,x+27,81,ink,4);line(c,x+2,80,x+27,12,ink,4);}
  }
  function rim(n,color) {
    if(round) paneDisc(c,85,48,46-n,color);
    else if(arch) {paneDisc(c,85,48,46-n,color);rect(c,39+n,48,93-2*n,46-n,color);}
    else {
      const x=34+n,y=4+n,b=tech?14:0;
      poly(c,[[x+b,y],[170-x-b,y],[170-x,y+b],[170-x,96-y-b],[170-x-b,96-y],[x+b,96-y],[x,96-y-b],[x,y+b]],color);
    }
  }
  rim(0,dark);rim(2,trim);rim(4,ink);rim(6,dark);
  c.save();c.beginPath();
  if(round || arch) {
    c.arc(85,48,39,arch?Math.PI:0,Math.PI*2);
    if(arch) {c.lineTo(124,86);c.lineTo(46,86);}
  } else if(tech) {
    c.moveTo(55,11);for(const [x,y] of [[115,11],[129,25],[129,71],[115,85],[55,85],[41,71],[41,25]]) c.lineTo(x,y);
  } else c.rect(41,11,88,74);
  c.clip();vista(c,id,sky,haze,ink);
  fade(c,24,60,122,30,ink+'00',dark+'e0');
  if(['loft','london','castle','paris','alps','mill'].includes(id)){
    for(const x of [62,108]) rect(c,x,6,2,84,dark);
    rect(c,36,35,96,2,dark);
  }
  if(id==='palace' || id==='bamboo') for(let i=0;i<4;i++) {
    for(const x of [46,114]) rect(c,x,28+i*4,11,1,ink);
    for(const x of [48,54,115,121]) rect(c,x,19,1,23,ink);
  }
  poly(c,[[72,8],[82,8],[46,77],[36,77]],'#ffffff12');c.restore();
  for(const x of [0,161]) {
    const marble=style==='marble';
    rect(c,x,0,9,130,dark);rect(c,x+1,3,6,125,marble?'#b5b5bd':wall);
    rect(c,x+2,3,2,125,trim+'bf');
    for(const y of [3,7,78,84]) rect(c,x-1,y,11,2,trim);
  }
  rect(c,0,0,170,3,dark);rect(c,0,3,170,1,trim);
  for(const x of [20,150]) {
    rect(c,x-6,6,12,2,trim);glow(c,x,8,22,trim+'85');
    poly(c,[[x-5,9],[x+5,9],[x+13,60],[x-13,60]],trim+'13');
  }
  for(const y of [89,121]) {rect(c,0,y,170,8,dark);rect(c,0,y,170,2,trim);rect(c,0,y+3,170,2,wall);}
  for(let x=3;x<166;x+=28) {
    rect(c,x,97,24,21,dark);rect(c,x+1,98,22,19,wall);rect(c,x+3,100,18,15,ink+'99');
    rect(c,x+10,105,4,4,trim+'88');
  }
  paneCache.set(id,c.canvas);return c.canvas;
}

export function paintInterior(c,d,x,y) {
  if(!d) return;
  if(d.wall) c.drawImage(windowPane(d.wall),x,y-130);
  paintHanging(c,d.left,x+20,y-(d.wall?96:76));
  paintHanging(c,d.right,x+150,y-96);
}
