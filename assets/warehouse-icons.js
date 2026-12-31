import { gearIcon } from './gear-icons.js';
import { drawBagItem } from './bag-items.js';
import { prop } from './props.js';
import { GOODS } from '../src/data.js';
import { gearItems } from '../src/equipment.js';
import { raidItems } from '../src/raid-gear.js';

// 食材和隨身物品以小型像素圖繪製，金色亮邊標記卡片與星印。
const cargoSprites={
  carrot:['.....g.g','....ggg.','...yrog.','..yrror.','..roro..','.yrr....','.ro.....','r.......'],
  egg:['...ww...','..wwwy..','.wwwwwy.','.wwwwwy.','wwwwwwyy','ywwwwwyo','.yyyyyo.','..oooo..'],
  chicken:['.....ww.','....www.','..ooo.w.','.yyyoo..','oyyroo..','orrroo..','orooo...','.ooo....'],
  meat:['...rrr..','..rwwrr.','.rwrrwr.','rwrwwrrr','rwrwrrro','rrwwrroo','.rrrroo.','..ooo...'],
  fish:['..bba...','...aab.g','.aaaabbg','awbaaaa.','aaawwwbg','.bwwbb.g','..bb....','........'],
  flour:['..y..y..','..oyyo..','...oo...','..yyyy..','.yywwyy.','.ywwwwy.','oyyyyyyo','.oooooo.'],
  milk:['..bbbb..','...ww...', '..awwa..','.awwwwa.','.abbbba.','.aabbba.','.awwwwa.','.aaaaaa.'],
  raw:['...aa...','...gb...','..ggga..','.ggagga.','.gwagga.','.gaagga.','.agggga.','..aaaa..'],
  antidotes:['..oooo..','..yyyy..','...aw...','..awwa..','.agggga.','.wgggga.','.agggga.','..aaaa..'],
  cards:['.yyyyyy.','.yggggy.','.ygwwgy.','.ygwwgy.','.yggggy.','.ywwwwy.','.yggggy.','.yyyyyy.'],
  reviveCards:['.yyyyyy.','.yrrrwy.','.yrwwry.','.ywwwwy.','.ywwwwy.','.yrwwry.','.ywrrry.','.yyyyyy.'],
  raidCards:['.yyyyyy.','.yppppy.','.ypwwpy.','.ypwwpy.','.yppwpy.','.ypwwpy.','.yppppy.','.yyyyyy.'],
  dust:['....y...','...ywy..','.y..y...','.....y..','..y.yy..','.yywwwy.','yywwyyyo','.oooooo.'],
  crystals:['.....p..','..w.ppp.','.pwppwp.','.ppppwp.','.ppappa.','..papa..','..pap...','...p....'],
  seal:['...yy...','..yppy..','.ypwwpy.','ypwppwpy','ypwppwpy','.ypwwpy.','..yppy..','...yy...']
};
export function drawWarehouseItem(canvas,k){
  const gear=gearItems[k]??raidItems[k];
  if(gear){
    canvas.width=canvas.height=24;
    return gearIcon(canvas,gear.slot,k);
  }
  if(k.startsWith('prop')){
    const type=k.slice(4),item=GOODS[type];
    const size=Math.max(item.w,item.h)+6;
    canvas.width=canvas.height=size;
    return prop(canvas.getContext('2d'),type,Math.floor(size/2),Math.floor((size+item.h)/2));
  }
  const seal=k.startsWith('seal'),sprite=cargoSprites[seal?'seal':k];
  if(!sprite)return drawBagItem(canvas,k);
  const palette={g:'#78dd8c',p:seal?['#69df97','#bb90fa','#ff924d'][k[5]]:'#c596ff',o:'#b56838',r:'#ff6640',w:'#fff9ec',y:'#ffd16e',a:'#74ddeb',b:'#438bc5'};
  const c=canvas.getContext('2d');
  for(const edge of [true,false]) sprite.forEach((row,y)=>[...row].forEach((id,x)=>{
    if(id==='.')return;
    c.fillStyle=edge?'#08132a':palette[id];
    c.fillRect(4+3*x-Number(edge),4+3*y-Number(edge),edge?5:3,edge?5:3);
  }));
}
