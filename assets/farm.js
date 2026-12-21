import { farmKinds } from '../src/farm-data.js';
import { rect } from './paint.js';

// 選單與電梯共用同一份像素圖。牆上只顯示正在使用的品種，亮燈表示已有收成。
const farmColors={g:'#4db66e',l:'#aff685',o:'#ff943c',y:'#ffda70',r:'#ef5242',w:'#fff3cc',b:'#5dd4ed',d:'#19213a',s:'#ce763b'};
const farmPixels={
  plot:['.......ll.','...g..lg..','.llgg.g...','...ggg....','....g.....','.yyyyyyyy.','ysssssssyo','ossoossos.','soosssoos.','.sssssss..'],
  pen:['.y......y.','.o......o.','yyyyyyyyyy','oosoooooso','.s..bb..s.','.s.bwwb.s.','yyyyyyyyyy','oosoooooso','.s..bb..s.','.s......s.'],
  wheat:['....yy..y.','...yy.yy..','....yyyy..','..yyoy..y.','...yoyyy..','.y..oy....','..yyoggg..','...go.....','..gg......','.g........'],
  cow:['.y.....y..','..ywwwy...','ddwwwddww.','.wddwwww..','.wdwwwwd..','.wwwwwww..','..ooooo...','..ododo...','...yyy....','..........'],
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
export function drawFarm(c,h,t) {
  if(!h.farm) return;
  const compact=Object.values(h.farm).filter(a=>a.some(Boolean)).length>4;
  c.save();
  if(compact) {c.translate(12,51);c.scale(.7,.7);}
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
  c.restore();
}
