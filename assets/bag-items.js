import { drawSupply } from './shop.js';
import { rect } from './paint.js';

// 散裝物沿用街上的圖示。料理用陶碗、深盤和點心切片區分，顏色取自主食材。
const plates={soup:'#ff923d',stew:'#de7749',chowder:'#ffe6a1',omelet:'#ffcb45',roast:'#d56742',steak:'#b74834',poultry:'#ed9549',grill:'#8ccbcf',bread:'#efad54',cheese:'#f9d753'};
export function drawBagItem(canvas,k) {
  if(!Object.hasOwn(plates,k)) return drawSupply(canvas,k);
  const c=canvas.getContext('2d'),fill=plates[k];
  const block=(x,y,w,h,color)=>rect(c,x,y,w,h,color);
  const bowl=['soup','stew','chowder'].includes(k);
  block(7,21,18,3,'#091724');
  block(5,17,22,4,'#87a6bc');block(4,16,24,2,'#ffeccc');
  if(bowl) {
    block(9,20,14,4,'#669aba');block(11,24,10,1,'#bcdfdf');
    block(6,13,20,4,fill);block(9,12,14,2,fill);
    for(const x of [10,16,21]) block(x,5+x%3,2,4,'#ecf8fc');
  } else {
    block(7,12,18,5,fill);block(10,9,12,5,fill);
    block(9,11,9,2,'#ffdf99');block(16,14,5,2,'#9b522b');
    if(k==='grill') block(5,10,4,6,fill);
    if(k==='poultry') block(21,9,6,3,'#ffefc7');
  }
  block(11,14,4,2,'#fff5c3');block(19,12,3,3,'#86c65d');
}
