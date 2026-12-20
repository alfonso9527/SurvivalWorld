import { prize } from './props.js';
import { rect, glow } from './paint.js';

// 商品與街上掉落物使用相同的像素圖，另繪製工坊藥包。
export function drawSupply(canvas,id) {
  const c=canvas.getContext('2d');
  if(id!=='kits') return prize(c,id,16,16,0);
  glow(c,16,16,16,'#ff80804a');
  rect(c,12,7,8,5,'#a9c1d5');rect(c,14,9,4,2,'#202d41');
  rect(c,6,11,20,14,'#571d2a');rect(c,7,11,18,12,'#c93b48');
  rect(c,8,11,16,3,'#ff7770');rect(c,8,17,16,1,'#802a38');
  rect(c,12,16,8,2,'#fff9d9');rect(c,15,13,2,8,'#fff9d9');
}
