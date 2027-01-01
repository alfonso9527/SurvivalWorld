import { uiGlyph } from '../assets/interface-icons.js';
import { frontierSite, frontierUnlocked } from './horizon.js';

const quickRoutes=[
  ['horizon','航站','0'],['home','電梯','T'],['inventory','背包','B'],['craft','製作',''],
  ['gear','裝備',''],['arts','技能','V'],['talents','天賦','P'],['character','角色','C'],['map','地圖','G'],['shop','商店','']
];
const quickPages=new Set([...quickRoutes.map(row=>row[0]),'pause','aid','provisions','build','domestic','farm','quarters','outpost','stops','shelter','kitchen','help','atlas','routes','signal','tree','broker','partners','fashion','materials','studio']);
export function quickNavigation(root,page,s,blocked){
  const show=!blocked && quickPages.has(page) && s.hero.career.stage==='play' && !s.dead && !s.travel;
  root.hidden=!show;
  if(!show)return;
  const label=['partners','fashion','materials','studio'].includes(page)?'shop':page;
  const html=quickRoutes.filter(([id])=>id!=='horizon' || frontierUnlocked(s)).map(([id,name,key])=>
    '<button type="button" data-quick="'+id+'"'+(label===id?' aria-current="page"':'')+'>'+uiGlyph(id)+name+(key?'<kbd>'+key+'</kbd>':'')+'</button>').join('');
  if(root.innerHTML===html)return;
  root.innerHTML=html;
  requestAnimationFrame(()=>{
    const selected=root.querySelector('[aria-current]');
    root.scrollLeft=selected?selected.offsetLeft-(root.clientWidth-selected.clientWidth)/2:0;
  });
}
export function syncFrontierHud(s,b,blocked){
  const hide=blocked || !frontierUnlocked(s);
  if(b.hidden!==hide)b.hidden=hide;
  if(hide)return;
  const a=frontierSite(s);
  const text=!a||a.log?'航站':a.ready?'回應':a.pulse?(a.x<s.hero.x-82?'← ':'')+['播種','點火','跳躍'][a.k]:a.special?'柱 '+a.stage+'/3':'航站';
  if(b.lastElementChild.textContent!==text)b.lastElementChild.textContent=text;
  b.classList.toggle('linked',!!a?.ready && !a.log);
  const title='萬界航站 (0)'+(a && !a.ready?' · '+(a.pulse||'沿主街往右追蹤光柱'):'');
  if(b.title!==title)b.title=title;
}
