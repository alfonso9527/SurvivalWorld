// 兩個方向分別授權，插入與接收都使用私人頻道。掉線時不讓 SDK 退回逐封 HTTP。
export function coopWire(client,ticket,host,receive){
  const paths=['keys','view'],ready=[false,false];
  const channels=paths.map((path,i)=>{
    const ch=client.channel('sw-coop:'+ticket+':'+path,{config:{private:true,broadcast:{self:false}}});
    if(i===Number(!host))ch.on('broadcast',{event:'frame'},({payload})=>receive(payload));
    ch.subscribe(status=>{ready[i]=status==='SUBSCRIBED';});
    return ch;
  });
  return {send(payload){
    if(!ready.every(Boolean))return false;
    void channels[Number(host)].send({type:'broadcast',event:'frame',payload}).catch(()=>{});
    return true;
  },close(){for(const ch of channels)void client.removeChannel(ch);}};
}
