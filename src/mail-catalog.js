import { marketCatalog } from './catalog.js';
import { raidItems } from './raid-gear.js';
import { pocketItems } from './locker.js';
import { petBook, mountBook } from './partner-data.js';
import { outfits } from './fashion.js';
import { interiorThemes, suiteSpec } from './interior-data.js';
import { disasterProfiles } from './disaster-data.js';
import { masks } from './divine-data.js';
import { perishable } from './pantry.js';
import { supplyCases, caseSize } from './supplies.js';
import { sigilName, sigilText, sigilLimit } from './sigil.js';

// 以物品固定代號寄信。伺服器只接受相同目錄中的編號，不收任意存檔路徑。
export function makeMailCatalog(){
  const rows=[];
  function add(id,name,group,kind,key=id,max=999999,extra){
    rows.push({id,name,group,kind,key,max,extra});
  }
  add('coins','電梯幣','貨幣與票券','coins');
  add('tickets','時裝試玩券','貨幣與票券','tickets');
  for(const [id,[title]] of Object.entries(pocketItems))add(id,title,'貨幣與票券','pocket');
  add('mountCards','坐騎復活卡','貨幣與票券','mountCards');
  add('passes','試煉進化次數','貨幣與票券','pocket');
  for(const [id,o] of Object.entries(marketCatalog)){
    if(Object.hasOwn(pocketItems,id))continue;
    if(o.kind==='resource')add(id,o.name,o.page==='materials'?'素材與研究':'食物與飲料','resource');
    if(o.kind==='ingredient')add(id,o.name,'食材',perishable(id)?'fresh':'dry');
    if(o.kind==='furniture')add(id,o.name,o.group==='room'?'家具':'生活設備','furniture',o.type);
    if(o.kind==='equipment')add(id,o.name,'普通裝備','gear',id,1);
  }
  for(const [id,o] of Object.entries(supplyCases))add(id,o.name+'（拆為 '+caseSize+' 份）','食物與飲料','resource',o.foodId,999999,caseSize);
  add('research','研究資料','素材與研究','research');
  for(const o of disasterProfiles)add('sample-'+o.id,o.material,'素材與研究','sample',o.id);
  for(const o of Object.values(raidItems))add(o.id,o.name,'副本裝備','raid',o.id,1);
  for(const o of petBook)add(o.id,o.name,'寵物','pet',o.id,1);
  for(const o of mountBook)add(o.id,o.name,'坐騎','mount',o.id,1);
  for(const o of outfits)add('suit-'+o.id,o.name+'套裝','時裝','outfit',o.id,1);
  for(const [id,[name,wall,decor]] of Object.entries(interiorThemes)){
    add('wall-'+id,name+' · '+wall,'電梯背景','wall',id,1);
    add('decor-'+id,name+' · '+decor,'電梯掛飾','decor',id,1);
    for(const mode of ['standard','deluxe'])
      add(mode+'-'+id,name+(mode==='standard'?'標準樣板':'豪華樣板')+'（含家具）','樣板電梯','plan',id,1,suiteSpec(id,mode).flat());
  }
  add('incense','香火','請神使','incense');
  for(const o of masks)add('mask-'+o.id,o.name+'面具','請神使','mask',o.id,1);
  for(let family=0;family<3;family++)for(let grade=0;grade<3;grade++)
    for(let main=0;main<4;main++)for(let sub=0;sub<4;sub++)if(main!==sub)
      for(let level=0;level<=3;level++)for(const awake of [false,true]){
        const a={family,grade,main,sub,level,awake};
        const hidden=awake?'':'（'+['移速','拾取','搬運','減傷'][sub]+'）';
        const id='seal'+[family,grade,main,sub,level,Number(awake)].join('');
        add(id,sigilName(a)+' '+sigilText(a)+hidden,'裂隙星印','seal',id,sigilLimit);
      }
  return rows;
}
let mailEntries;
export function mailCatalog(){
  return mailEntries??=new Map(makeMailCatalog().map(o=>[o.id,o]));
}
