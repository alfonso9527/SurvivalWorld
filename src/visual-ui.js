import { drawWarehouseItem } from '../assets/warehouse-icons.js';
import { drawRadar } from '../assets/navigation.js';
import { radarModel } from './navigation.js';
import { uiGlyph } from '../assets/interface-icons.js';

// 物品、家具與人物沿用場景素材，不另製一份圖鑑。
export function itemStamp(id){
  return '<canvas width="32" height="32" class="itemStamp" data-stamp="'+id+'" aria-hidden="true"></canvas>';
}
export function panelPortrait(color){
  return '<canvas width="64" height="64" data-face-color="'+color+'" aria-hidden="true"></canvas>';
}
export function paintVisuals(root,s,quest,drawFace){
  for(const c of root.querySelectorAll('canvas[data-stamp]'))drawWarehouseItem(c,c.dataset.stamp);
  const p=s.hero;
  for(const c of root.querySelectorAll('canvas[data-face-color]')){
    const own=c.dataset.faceColor==='hero';
    drawFace(c.getContext('2d'),own?p.color:Number(c.dataset.faceColor),own?p.look.hat:'',p.look.hair,p.look.face);
  }
  const chart=root.querySelector('#streetChart');
  if(chart)drawRadar(chart.getContext('2d'),radarModel(s,quest,true));
}
export function streetChart(){
  const marks=[['player','自己'],['lift','電梯'],['gate','入口'],['enemy','敵人'],['boss','首領'],['event','事件'],['goal','目標']];
  return '<figure class="streetMap"><canvas id="streetChart" width="240" height="62" aria-label="附近街區與目標位置"></canvas><figcaption>'+
    marks.map(([id,name])=>'<span><i class="'+id+'"></i>'+name+'</span>').join('')+'</figcaption></figure>';
}
export function keyMap(first){
  const keys=first?[['door','E','開門'],['build','F','搬起'],['home','F','回艙放下'],['wave','J','練習攻擊'],['door','E','關門交件'],['next','R','換樓']]:
    [['move','A D','移動'],['jump','空白','跳躍'],['down','S','穿下平台'],['door','E','互動'],['build','F','搬放'],['search','X','搜索／使用'],['inventory','Z','撿裝備'],['heart','Q','補血'],['wave','J','預設普攻'],['arts','K L U I O','技能'],['arts','V','配招'],['next','R','關門後換樓']];
  const signs={move:'◀ ▶',jump:'跳躍',down:'▼',door:'互動鍵',build:'搬起',search:'頭頂提示',inventory:'撿取',heart:'補血',wave:'攻擊鍵',arts:'招式鍵',next:'換樓'};
  return '<div class="keyMap">'+keys.map(([id,key,word])=>'<div>'+uiGlyph(id)+'<strong>'+word+'</strong><kbd>'+key+'</kbd><small>'+(key==='V'?'功能 › 技能':first && id==='door'?'互動鍵':key==='F'?'搬放鍵':signs[id])+'</small></div>').join('')+'</div>';
}
