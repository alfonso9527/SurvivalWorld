import { freshCondition, freshHealth } from './domestic-data.js';
import { freshNeeds, emptyPantry } from './provision-data.js';
import { gearFlags } from './equipment.js';
import { makeLook, newWardrobe } from './fashion.js';
import { talentEvents } from './talent-state.js';
import { mission } from './careers.js';
// 每層只在建立時抽取區段、側室與事件。存檔直接保存產生的結果。
export const WIDTH=1200;
export const DISTRICTS=[
  {name:'雨林遺跡', rooms:['樹冠哨站','地下菌窟'], color:'#84f6ab', bonus:'wood'},
  {name:'浮空仙山', rooms:['丹房','山門密室'], color:'#ffe299', bonus:'herb'},
  {name:'星砂王城', rooms:['占星塔','地下書庫'], color:'#d4a9ff', bonus:'gem'},
  {name:'機械港', rooms:['反應爐','維修廠'], color:'#7de7ff', bonus:'gear'},
  {name:'舊城車站', rooms:['屋頂花園','地下診所'], color:'#ff9c91', bonus:'food'},
];
export const eventPeriod=45;
export const EVENTS=[
  {name:'補給空投',description:'在你附近投下藥草和零件'},
  {name:'獸群追擊',description:'霜牙豹與緋翼蝠從附近出現'},
  {name:'靈潮',description:'短時間內跳得更高'},
  {name:'磁暴',description:'電梯門受到衝擊，至少保留 1 點耐久'},
];
export function area(f) { return f.room>=0 ? f.rooms[f.room] : f; }
export function section(f,x) {
  return f.room>=0 ? area(f) : f.zones.find(z=>x>=z.left && x<z.right);
}
export function extras() {
  return {...emptyPantry(),wood:0,herb:0,gem:0};
}
export function adventure() {
  return {...extras(),health:freshHealth(),needs:freshNeeds(),condition:freshCondition(),xp:0,rank:1,kits:0,
    wear:gearFlags(),owned:gearFlags(),
    look:makeLook(),color:0,skill:0,pulse:0,keep:{}};
}
export function baseCamp() {
  return {...extras(),store:0,racks:1,serial:0,crew:false,pet:false,packed:[],wardrobe:newWardrobe()};
}
// 商街和普通樓層共用任務、天賦與空區域欄位，商街不生成戰鬥地圖。
export function emptyStreet(f,entry) {
  return Object.assign(f,{mission:mission(),gifts:talentEvents(),room:-1,rooms:[],zones:[],sites:[],
    limit:300,end:entry,ev:0,events:[],float:0,recalled:false});
}
export function trialFloor(f,rand,monster,base,entry) {
  const pick=n=>Math.floor(rand()*n);
  const loot=(x,type,h=0)=>({x,y:base-h,type});
  const size=f.exploration?.districts??8;
  emptyStreet(f,entry+size*WIDTH);
  f.events=Array.from({length:5},(_,i)=>(i+pick(4))%4);
  f.loot.push(loot(312,'wood'),loot(598,'gear'),loot(642,'wood'),loot(760,'herb'),loot(972,'gem'));
  const mob=(x,kind)=>{
    const m=monster(x,kind==='king'||kind==='ape');
    if(kind==='king') m.max=m.hp=24;
    if(kind==='lynx') m.max=m.hp=4;
    m.kind=kind;
    return m;
  };
  function room(center,kind,name,stair,i) {
    const x=center-WIDTH/2;
    const r={left:x,right:x+WIDTH,center,kind,name,stair,visited:false,
      loot:[],ledges:[],objects:[],enemies:[],sites:[],blocks:[]};
    const near=pick(70);
    r.ledges.push({x:x+225+near,h:72,w:112},{x:x+380+near,h:133,w:125},
      {x:x+840-near,h:62,w:120},{x:x+990-near,h:126,w:128});
    r.loot.push(loot(x+225+near,'herb',72),loot(x+380+near,'gem',133),
      loot(x+840-near,'gear',62),loot(x+990-near,'gem',126),loot(x+670,'wood'),loot(x+545,'food'));
    r.objects.push({x:x+495,type:i%2?'box':'shelf',id:f.n+'-室-'+i});
    if(!f.tutorial) r.enemies.push(mob(x+230,'lynx'),mob(x+920,i%2?'ape':'lynx'));
    r.sites.push({type:'exit',x:center},{type:'cache',x:x+1090});
    if(i>=2) r.sites.push({type:'cache',x:x+100});
    f.sites.push({type:'enter',x:center,to:i});
    f.rooms.push(r);
  }
  room(900,4,'地下診所','下樓',0);
  const secret=2+pick(size-3);
  const pool=[];
  for(let i=0;i<size;i++) {
    if(!pool.length) pool.push(0,1,2,3,4);
    let idx=pick(pool.length);
    if(pool.length>1 && f.zones.at(-1)?.kind===pool[idx]) idx=(idx+1)%pool.length;
    const kind=pool.splice(idx,1)[0], district=DISTRICTS[kind];
    const x=entry+i*WIDTH, center=x+600, alt=pick(2), jig=pick(81);
    f.zones.push({left:x,right:x+WIDTH,kind,name:district.name});
    room(center,kind,district.rooms[alt],alt?'下樓':'上樓',i+1);
    if(i===secret) {
      f.rooms.at(-1).secret=true;
      f.blocks.push({x:center,w:32,h:150,hp:4,max:4,secret:true});
      f.rooms.at(-1).loot.push(loot(center+75,'gem'),loot(center-75,'gem'));
    }
    const levels=alt?[65,132,59,113]:[78,54,135,64];
    const loc=[140+jig,320+jig,810-jig,965-jig];
    levels.forEach((h,k)=>{
      const pos=x+loc[k];
      f.ledges.push({x:pos,h,w:120});
      f.loot.push(loot(pos,k===2?'gem':district.bonus,h));
    });
    f.objects.push({x:x+260,type:['shelf','box','fridge'][pick(3)],id:f.n+'-街-'+i});
    f.loot.push(loot(x+80,'gear'),loot(x+430,'herb'),loot(x+690,district.bonus),loot(x+982,'wood'));
    // 即使首趟不出怪，仍維持地圖生成使用的亂數順序。
    const kind2=i===size-1?'king':pick(2)?'ape':'lynx';
    if(!f.tutorial) f.enemies.push(mob(x+270+jig,'lynx'),mob(x+785,kind2));
    if(i%2===0) f.blocks.push({x:x+1050,w:32,h:150,hp:4,max:4});
    f.sites.push({x:x+1130,type:i===size-1?'vault':'cache'});
  }
  return f;
}
