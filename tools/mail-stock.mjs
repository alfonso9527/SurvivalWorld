import { makeMailCatalog } from '../src/mail-catalog.js';
import { newPartners } from '../src/partners.js';
import { bareInterior } from '../src/interior.js';

// 在新增遷移時取用當版資料，已部署的歷史檔不回寫。星印的固定六位編碼由資料庫展開。
export function mailStock(){
  const stock={};
  for(const {id,kind,key,max,extra} of makeMailCatalog()){
    if(kind==='seal')continue;
    (stock[kind]??=[]).push([id,key,max,extra]);
  }
  return Object.entries(stock).map(([kind,rows])=>
    "insert into sw_internal.mail_stock select value->>0,'"+kind+"',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('"+JSON.stringify(rows)+"');").join('\n')+
    "\n-- 初始資料\n-- "+JSON.stringify(newPartners())+"\n-- "+JSON.stringify(bareInterior());
}
