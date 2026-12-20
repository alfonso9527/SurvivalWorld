import { bayKey } from '../src/farm-bays.js';
import { farmKinds } from '../src/farm-data.js';
import { rect } from './paint.js';

// 選單與電梯共用同一份像素圖。牆上只顯示正在使用的品種，亮燈表示已有收成。
const farmColors={g:'#4db66e',l:'#aff685',o:'#ff943c',y:'#ffda70',r:'#ef5242',w:'#fff3cc',b:'#5dd4ed',d:'#19213a',s:'#ce763b'};
const farmPixels={
  plot:['.......ll.','...g..lg..','.llgg.g...','...ggg....','....g.....','.yyyyyyyy.','ysssssssyo','ossoossos.','soosssoos.','.sssssss..'],
  pen:['.y......y.','.o......o.','yyyyyyyyyy','oosoooooso','.s..bb..s.','.s.bwwb.s.','yyyyyyyyyy','oosoooooso','.s..bb..s.','.s......s.'],
  carrot:['......lg.l','......gglg','.....g.ggg','....yoo.gg','...yooos..','..yoosoo..','..oooss...','.ooso.....','.os.......','s.........'],
  mint:['...ll.....','...lgg....','.l..gg..ll','llg.g..llg','.lggg.ggg.','...gggg...','....glgggl','.lggg..gg.','ggg.g.....','....g.....'],
  hen:['.....rr...','....wrrw..','....wwdw..','w..wwwwwyy','wwwwwwwr..','ywwyyww...','.wwwwwy...','..yyy.....','..o..o....','..oo.oo...'],
  fish:['....oo....','...orrs..y','..wwoww.oy','.owroowwo.','oydwooowr.','.wwwoow.oy','..yyyww..y','....oo....','...os.....','..........']
};
function farmDots(id,draw) {
  farmPixels[id].forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=='.') draw(x,y,farmColors[v]);}));
}
export function farmIcon(id) {
  let svg='<svg aria-hidden="true" viewBox="0 0 10 10" shape-rendering="crispEdges">';
  farmDots(id,(x,y,color)=>{svg+='<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+color+'"/>';});
  return svg+'</svg>';
}
// 各艙的設施掛在內牆，主艙另顯示全電梯正在生產的品種。
export function drawFarmBay(c,sites,level,bay,x,y) {
  const site=sites?.[bayKey(level,bay)];
  if(!site) return;
  for(const group of ['plot','pen']) {
    if(!site[group]) continue;
    const left=x+(group==='plot'?-52:8);
    rect(c,left,y,44,31,'#081824');
    rect(c,left+2,y+2,40,27,group==='plot'?'#28473b':'#224558');
    rect(c,left+2,y+26,40,3,group==='plot'?'#92cb83':'#70cde5');
    farmDots(group,(i,j,color)=>rect(c,left+12+i*2,y+4+j*2,2,2,color));
  }
}
export function drawFarm(c,h,t) {
  if(!h.farm) return;
  let x=37;
  for(const id of Object.keys(farmKinds)) {
    const batch=h.farm[id];
    if(!batch?.some(Boolean)) continue;
    rect(c,x-4,144,30,35,'#081722');
    rect(c,x-2,146,26,31,'#203640');
    rect(c,x-2,173,26,4,'#845838');
    rect(c,x-3,171,28,2,'#dcab6c');
    const y=149+(id==='fish'?Math.round(Math.sin(t*3)):0);
    farmDots(id,(i,j,color)=>rect(c,x+1+i*2,y+j*2,2,2,color));
    rect(c,x+7,174,8,2,batch[0]?'#9bff9d':'#504342');
    x+=32;
  }
}
