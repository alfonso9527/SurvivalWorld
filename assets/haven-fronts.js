import { rect, glow, textAt, line, fade, poly } from './paint.js';

// 以各店員的互動座標為中心。保留櫃面高度和前景走道，屋頂與陳列獨立繪製。
const shopInk='#10192b',shopGold='#ffce76';
function shopBeam(c,x,y,w,h,body,light) {
  rect(c,x-2,y-2,w+4,h+4,shopInk);
  rect(c,x,y,w,h,body);
  rect(c,x,y,w,2,light);
  rect(c,x,y+h-3,w,3,'#11132b50');
}
function shopWindow(c,x,y,w,h,a,b) {
  rect(c,x-3,y-3,w+6,h+6,shopInk);
  fade(c,x,y,w,h,a,b);
  for(let k=x+5;k<x+w-12;k+=24) {
    poly(c,[[k,y],[k+9,y],[k-3,y+23],[k-5,y+23]],'#dbfaff28');
    rect(c,k+13,y,2,h,'#0a1c3788');
  }
}
function shopSign(c,shop,i,y,w,body,light,letters) {
  shopBeam(c,-w/2,y,w,30,body,light);
  rect(c,-w/2+2,y+26,w-4,1,light);
  const a=17-w/2;
  textAt(c,'0'+(i+1),a,y+15,10,light);
  rect(c,a+13,y+7,1,15,light);
  textAt(c,shop.name,10,y+15,18,letters);
  glow(c,9,y+14,62,light+'29',.45);
}
function shopLamp(c,x,y) {
  rect(c,x-4,y-4,9,6,shopInk);
  rect(c,x-7,y+3,15,19,'#a32c32');
  rect(c,x-5,y,11,25,'#fb6534');
  rect(c,x-3,y+1,7,23,'#ffcb63');
  for(const dy of [4,10,16,21]) rect(c,x-7,y+dy,15,1,'#9a2934aa');
  rect(c,x-4,y+25,9,3,shopInk);rect(c,x,y+28,2,6,shopGold);
  glow(c,x,y+12,30,'#ff873c87');
}
function havenDiner(c,s,i) {
  fade(c,-100,134,200,96,'#632635','#cc6c38');
  shopWindow(c,-49,145,98,81,'#ffdc80','#b84a38');
  for(let x=-50;x<=50;x+=10) rect(c,x,144,2,83,'#58253a');
  for(const y of [155,178,201]) rect(c,-50,y,101,3,'#58253a');
  for(const side of [-1,1]) {
    const x=side*75;
    shopBeam(c,x-20,160,40,59,'#4b2830','#dd9451');
    for(let j=0;j<5;j++) {
      rect(c,x-14,168+j*9,8+(j%3)*5,2,'#eac78f');
      rect(c,x+10,168+j*9,5,2,'#f07044');
    }
    shopLamp(c,side*92,141);
    // 屋瓦末端微翹。
    for(let j=0;j<8;j++) {
      const a=side*(8+j*14),y=88+j*4-(j===7?6:0);
      rect(c,a-8,y,16,43-j*3,'#361c32');
      rect(c,a-6,y+3,13,32-j*3,'#b73d36');rect(c,a-6,y+3,13,3,'#f78244');
      rect(c,a-5,y+6,3,23-j*3,'#dd5140');
    }
  }
  shopBeam(c,-110,126,220,10,'#883037','#ffad56');
  for(let j=0;j<8;j++) {
    const x=-68+17*j;
    rect(c,x,136,15,18,'#9e2732');rect(c,x,151,15,2,shopGold);
    rect(c,x+6,139,3,7,'#fbc578');
  }
  shopSign(c,s,i,103,110,'#752533','#ffb256','#fff4cb');
  // 湯碗、蔥花、蛋與熱氣。
  for(let j=-1;j<=1;j++) for(let k=0;k<5;k++)
    rect(c,11*j+(k%3===1?2:0),53+k*4,3,5,'#ffecd3df');
  line(c,8,82,33,59,shopInk,3);line(c,14,83,37,63,shopInk,3);
  rect(c,-20,77,40,8,'#ef9134');rect(c,-14,73,10,6,'#8ab947');
  rect(c,0,70,13,11,'#fff4d3');rect(c,4,72,6,6,'#ffb638');
  for(let j=0;j<5;j++) {
    const w=26-j*4;
    rect(c,-w,81+j*4,w*2,5,shopInk);rect(c,-w+2,81+j*4,w*2-4,4,j===1?'#e84435':'#ffe6b8');
  }
  rect(c,-10,99,20,3,'#ffd995');glow(c,0,87,42,'#ffad4766');
}
const shopGoods=['#e55e48','#f0bd59','#6dc296','#87d6ed','#e8e9c8'];
function shopStock(c,x,y,cols,rows,medical) {
  rect(c,x-4,y-5,cols*10+5,rows*17+3,'#132b3e');
  for(let row=0;row<rows;row++) {
    const a=y+row*17;
    for(let k=0;k<cols;k++) {
      const u=x+k*10,t=shopGoods[(row*2+Math.floor(k/2))%5],h=(row+k)%3===0?9:12;
      rect(c,u,a+12-h,7,h,medical?'#d9f0ee':t);
      rect(c,u+1,a+6,5,3,medical?t:'#fff5d4');
      rect(c,u+1,a+10-h,5,2,medical?'#ea8291':'#c8eef7');
    }
    rect(c,x-3,a+12,cols*10+3,3,'#72959e');rect(c,x-3,a+12,cols*10+3,1,'#b4e8e4');
  }
}
function havenMart(c,s,i) {
  shopBeam(c,-105,103,210,126,'#165461','#72eac0');
  shopWindow(c,-96,144,192,80,'#89dec6','#45869c');
  shopStock(c,-91,154,6,4,false);shopStock(c,36,154,6,4,false);
  for(const x of [-98,-66,-33,32,64,96]) {
    rect(c,x,144,3,84,'#285563');rect(c,x+1,144,1,84,'#9bd7d3');
  }
  for(const x of [-96,34]) {
    rect(c,x,145,61,80,'#2f97bb29');
    poly(c,[[x+29,145],[x+39,145],[x+4,223],[x,223]],'#c1eeff40');
  }
  shopBeam(c,-109,106,218,34,'#f5efcc','#c0fff1');
  rect(c,-109,110,218,9,'#25ab79');rect(c,-109,123,218,5,'#ff9851');rect(c,-109,131,218,6,'#168c75');
  shopSign(c,s,i,107,110,'#105246','#7bffb1','#f1ffe8');
  shopBeam(c,-31,77,62,28,'#185553','#8ceab6');
  line(c,-16,82,-11,82,'#fffdd1',3);line(c,-11,82,-7,96,'#fffdd1',3);
  line(c,-7,96,12,96,'#fffdd1',3);line(c,12,96,16,86,'#fffdd1',3);
  rect(c,-9,86,25,3,'#fffdd1');rect(c,-7,91,21,2,'#69eeb2');
  for(const x of [-6,9]) rect(c,x,100,4,4,'#ffb450');
  glow(c,0,90,43,'#69ffc53f');
  for(const x of [-28,-3,22]) rect(c,x,146,5,82,'#173345');
  for(const x of [-27,2]) rect(c,x,175,22,4,'#c2eeb4');
}
function havenClinic(c,s,i) {
  shopBeam(c,-83,83,166,54,'#98b8c5','#ecf9f7');
  for(const x of [-76,32]) shopWindow(c,x,90,44,22,'#41789c','#9ce8e6');
  shopBeam(c,-25,68,50,51,'#eff9f5','#ffffff');
  rect(c,-6,75,12,36,'#f13959');rect(c,-18,87,36,12,'#f13959');
  glow(c,0,93,40,'#ff6c8559');
  shopBeam(c,-103,126,206,102,'#76a9bc','#dbfaff');
  shopWindow(c,-44,148,88,80,'#a3e7ed','#6396b0');
  rect(c,-2,148,4,80,'#314e66');rect(c,-43,174,86,5,'#dff8f5');
  shopBeam(c,-108,118,216,25,'#edfaf6','#ffffff');
  for(const x of [-105,52]) rect(c,x,134,53,6,'#e35975');
  shopSign(c,s,i,116,104,'#214360','#92f9ff','#f7feff');
  shopStock(c,54,157,4,4,true);
  shopBeam(c,-94,155,42,30,'#122941','#497e99');
  const pulse=[0,0,-4,4,-14,10,0,0,0];
  pulse.slice(1).forEach((n,j)=>line(c,-90+j*4,171+pulse[j],-86+j*4,171+n,'#62f9c1',2));
  rect(c,-91,200,36,27,'#eaf9f8');rect(c,-83,193,20,7,'#3b647e');
  rect(c,-76,204,6,19,'#e74464');rect(c,-83,211,20,6,'#e74464');
}
function havenForge(c,s,i) {
  for(const x of [-88,-60]) {
    const y=x===-88?57:74;
    shopBeam(c,x,y,18,72,'#513e42','#b77347');
    for(let k=y+6;k<114;k+=14) rect(c,x,k,18,2,'#281d2e');
    shopBeam(c,x-3,y,24,8,'#713837','#ff9c3e');
    glow(c,x+9,y,22,'#ff642c55');
  }
  for(let j=0;j<3;j++) {
    const x=-107+70*j;
    poly(c,[[x,126],[x+70,85],[x+70,144],[x,144]],shopInk);
    line(c,x,124,x+70,84,'#b69274',3);
    for(let k=0;k<4;k++) rect(c,x+24+k*11,120-k*6,8,6+6*k,'#e5753e');
  }
  fade(c,-101,132,202,97,'#362533','#694138');
  for(let j=0;j<8;j++) for(let x=-102+j%2*12;x<=80;x+=24) rect(c,x,141+j*11,21,9,'#a660412e');
  shopBeam(c,-109,124,218,15,'#544e52','#97a3a0');
  for(let x=-103;x<=97;x+=13) line(c,x,136,x+8,127,'#ed9f3e',4);
  shopSign(c,s,i,110,110,'#342837','#f6ae49','#fff1c2');
  // 鍛爐與耐火磚拱頂。
  for(let j=0;j<6;j++){
    const w=17+4*j;
    rect(c,-60-w,146+4*j,w*2,82-4*j,'#271d2d');
    rect(c,-58-w,148+4*j,w*2-4,80-4*j,'#845245');
  }
  rect(c,-90,168,61,57,'#331e2b');rect(c,-81,159,43,20,'#331e2b');
  fade(c,-87,180,55,41,'#811e2000','#ff5317');
  for(let j=0;j<5;j++) {
    const x=-86+j*10,y=175+(j%2)*17;
    poly(c,[[x,217],[x+6,y],[x+15,217]],'#ff7a18');
    poly(c,[[x,217],[x+5,y+13],[x+10,217]],'#ffdf64');
  }
  glow(c,-59,200,63,'#ff642e9e');
  for(let x=54;x<90;x+=25) {
    line(c,x,140,x,169,shopInk,2);
    line(c,x,165,x-13,198,'#c38553',4);
    line(c,x-8,161,x+9,168,'#a9c0c3',7);
  }
  shopBeam(c,55,206,39,6,'#7e93ab','#cad6df');
  rect(c,65,212,16,13,'#4b617b');rect(c,57,223,34,5,'#92a6ad');
}
function havenBazaar(c,s,i) {
  fade(c,-99,128,198,100,'#15405b','#552c46');
  for(const x of [-94,86]) shopBeam(c,x,133,8,95,'#8c5342',shopGold);
  rect(c,-2,60,4,37,shopGold);
  poly(c,[[2,60],[42,65],[32,71],[42,77],[2,74]],'#eb4d67');
  rect(c,7,64,7,7,shopGold);
  for(let j=0;j<10;j++) {
    const x=-110+j*22,t=j%2?'#217582':'#34b7aa';
    poly(c,[[0,79],[x,135],[x+23,135]],t);
    line(c,0,79,x,135,'#10546b',1);
    rect(c,x,135,22,10,t);rect(c,x+3,145,16,4,t);rect(c,x+7,149,8,3,shopGold);
  }
  for(const a of [-1,1]) line(c,0,79,a*109,134,shopGold,2);
  rect(c,-110,133,220,3,shopGold);
  shopSign(c,s,i,109,134,'#15435d',shopGold,'#fff4cf');
  for(const side of [-1,1]) {
    const x=side*85;
    poly(c,[[x,151],[x-side*44,151],[x,178]],'#802451');
    for(let j=0;j<4;j++) rect(c,x-side*(7+j*8),153,3,20-j*5,'#c34764');
    rect(c,x-3,151,7,6,shopGold);
  }
  for(const x of [-26,-12,2,16,30]) {
    poly(c,[[x,151],[x+10,151],[x+5,163]],x%4?shopGold:'#d75472');
  }
  glow(c,-67,189,49,'#ffc86444');
  // 天平與寶石貨箱。
  rect(c,-68,162,4,58,shopGold);rect(c,-91,168,50,3,shopGold);
  for(const x of [-83,-49]) {
    for(const a of [-1,1]) line(c,x,171,x+10*a,191,'#ffd386');
    rect(c,x-11,191,23,4,'#f39b4d');rect(c,x-7,195,15,3,shopGold);
  }
  for(const x of [-94,49]) {
    for(let j=0;j<5;j++){
      const a=x+5+j*8,y=207-j%3*5;
      poly(c,[[a-5,216],[a-5,y],[a,y-6],[a+5,y],[a+5,216]],x<0?'#f2a03e':'#48cfd2');
      rect(c,a-3,y,3,8,x<0?'#ffdc62':'#b4fcf3');
    }
    shopBeam(c,x,214,45,13,'#854936','#db9253');
  }
}

// 三段塔身、雙翼尖塔與升降井。動態轎廂由前景依畫面時間繪製。
function havenTower(c,s,i) {
  const bronze='#b67a54',lilac='#afa4ff';
  glow(c,0,66,120,'#8274fa70');
  for(const side of [-1,1]){
    const x=side*81;
    rect(c,x-2,44,4,28,shopGold);
    glow(c,x,44,14,'#bb88ffbb');rect(c,x-2,42,5,5,'#fff7da');
    shopBeam(c,x-11,65,22,74,'#34335b',shopGold);
    shopBeam(c,x-18,79,36,86,'#232a4a',bronze);
    for(const dx of [-11,-2,7]) {
      fade(c,x+dx,85,4,52,lilac,'#7454bd');
      rect(c,x+dx,85,4,3,'#fffde4');
    }
    for(const y of [108,133]) shopBeam(c,x-20,y,40,4,'#4c3c6c',bronze);
  }
  for(let j=0;j<4;j++){
    const w=14+j*14;
    shopBeam(c,-w,23+j*12,2*w,124-j*12,'#252443',shopGold);
    for(const side of [-1,1]) {
      rect(c,w*side-2,23+12*j,4,119-12*j,bronze);
      rect(c,w*side-1,23+12*j,2,119-12*j,shopGold);
    }
  }
  for(const x of [-49,-36,28,41]) {
    for(let y=66;y<127;y+=20) fade(c,x,y,8,16,'#efe1ff','#6254cc');
  }
  shopBeam(c,-19,38,38,107,'#100f2f',lilac);
  for(const side of [-1,1]) {
    rect(c,side*14-1,43,2,88,'#827cfb');
    for(let y=46;y<130;y+=9) rect(c,side*10-1,y,2,3,'#9f95ff');
  }
  for(const side of [-1,1]) {
    for(const y of [74,94,114]) {
      rect(c,side*39-17,y+9,35,2,'#83658c');
      rect(c,side*39-17,y+11,35,1,'#ffcf88');
    }
    glow(c,side*39,93,32,'#9e7bfc60');
  }
  // 星形塔冠。
  glow(c,0,23,39,'#ae90ffb3');
  poly(c,[[0,2],[6,17],[21,23],[6,28],[0,44],[-6,28],[-21,23],[-6,17]],shopGold);
  poly(c,[[0,10],[5,23],[0,36],[-5,23]],'#ffffed');
  shopBeam(c,-108,140,216,91,'#443763',shopGold);
  shopWindow(c,-52,155,104,72,'#a4a2fb','#383965');
  for(const x of [-50,-2,46]) rect(c,x,152,4,76,shopGold);
  for(const side of [-1,1]) {
    const x=side*78;
    shopBeam(c,x-21,148,42,80,'#262547',bronze);
    poly(c,[[x-15,151],[x+15,151],[x+15,198],[x,213],[x-15,198]],'#7953b3');
    for(const dy of [0,10]) {
      line(c,x-10,180+dy,x,171+dy,shopGold,3);
      line(c,x,171+dy,x+10,180+dy,shopGold,3);
    }
    rect(c,x-16,150,33,4,shopGold);
  }
  shopBeam(c,-112,136,224,13,'#46366b',shopGold);
  shopSign(c,s,i,119,148,'#291d4c',shopGold,'#f7efff');
}
export function havenCar(c,t) {
  const y=75+Math.round(27*Math.cos(t*.85));
  glow(c,0,y+6,26,'#997bffac');
  rect(c,-11,y-2,22,16,shopInk);rect(c,-10,y,20,12,shopGold);
  rect(c,-8,y+1,16,9,'#a496ff');rect(c,-7,y+1,14,3,'#fcf8ff');
  rect(c,-1,y,2,12,'#584d9a');
}
const havenFacades={diner:havenDiner,mart:havenMart,clinic:havenClinic,forge:havenForge,bazaar:havenBazaar,guild:havenTower};
export function havenFront(c,s,i) {
  rect(c,-109,134,218,126,shopInk);
  havenFacades[s.id](c,s,i);
  fade(c,-98,153,196,23,'#160f224d','#19112800');
  fade(c,-98,202,196,26,'#0e162600','#11162867');
  for(const x of [-107,99]) shopBeam(c,x,149,8,102,s.coat,s.color);
  shopBeam(c,-102,229,204,29,s.coat,s.color);
  rect(c,-102,234,204,23,'#1a182b80');
  for(let x=-99;x<99;x+=18) rect(c,x,235,2,20,'#101b3055');
  rect(c,-106,255,212,5,shopInk);
  glow(c,0,260,103,s.color+'30',.16);
}
