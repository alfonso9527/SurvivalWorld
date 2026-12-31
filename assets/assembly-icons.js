import { drawBagItem } from './bag-items.js';
import { gearIcon } from './gear-icons.js';
import { prop } from './props.js';
import { gearItems } from '../src/equipment.js';
import { GOODS } from '../src/data.js';

// 配方、材料格和產物都沿用遊戲裡的像素圖，依實體外框等比例置中。
export function paintAssembly(root){
  for(const canvas of root.querySelectorAll('[data-assembly-icon]')){
    const key=canvas.dataset.assemblyIcon;
    const gear=gearItems[key],item=GOODS[key];
    if(gear){
      canvas.width=canvas.height=24;
      gearIcon(canvas,gear.slot,key);
    }else if(item){
      const size=Math.max(item.w,item.h)+8;
      canvas.width=canvas.height=size;
      prop(canvas.getContext('2d'),key,Math.floor(size/2),Math.floor((size+item.h)/2));
    }else drawBagItem(canvas,key);
  }
}
