import { portBots, portDistricts } from './plaza-data.js';
import { portReady, portName, portQuote, portStock } from './plaza-trade.js';

// 全離線。人機輪流聊天，從對話辨識交易意向。真正的報價與成交一律經過市集。
const portMaterials=[['wood',/木材|木頭|木料/],['gear',/零件|齒輪/],['gem',/晶石|水晶/],['herb',/藥草|草藥/]];
const portSelect=(list,index)=>list[index%list.length];
const portLine=(who,text,op='buy',qty=1)=>({who,text,op,qty});
const marketActions={buy:'賣你',sell:'收購',swap:'換給你'};
function portInvite(s,o,op,qty) {
  if(!portReady(s)) return portLine(o,'我在'+portDistricts[o.district].name+'，回四樓可以找我交易'+portName(o.goods)+'！');
  if(op==='suit') return portLine(o,'帶沒穿的副本裝來吧！我換同階、同部位的另一套。',op);
  const q=portQuote(s,o.id,'chat',op,qty);
  if(!q?.limit) return portLine(o,portName(o.goods)+'在這層的額度用完了，看看別人的攤吧。',op);
  if(q.limit<qty) return portLine(o,'我最多能'+marketActions[op]+portName(o.goods)+' ×'+q.limit+'，這樣可以嗎？',op,q.limit);
  const amount=op==='sell'?q.get:q.pay;
  return portLine(o,'我'+marketActions[op]+portName(o.goods)+' ×'+qty+'，'+
    (op==='swap'?'拿'+portName(q.give)+' ×'+amount+' 來換。':'共 '+amount+' 電梯幣。'),op,qty);
}
const portTopics=[
  ['有人知道天橋怎麼上去嗎？','從星軌旁的矮台跳上去！我在上面看月亮。'],
  ['有人去打終鐘守衛嗎？還缺一件攻擊套。','有同部位的備用裝就能換，記得先卸下來。'],
  ['有人看到賣藥草的攤位嗎？','流螢花園找青禾。沒空過去也可以在這裡喊收。'],
  ['剛選了請神使，0 階能穿副本裝嗎？','能啊，連 9 階都能穿。點「功能」找裝備。'],
  ['碼頭的船要開去哪裡呀？','上次我在船上等到天亮，結果是看風景的。'],
  ['逛到觀星塔院了，要怎麼回去？','塔邊的星軌能回廣場，再往左就能下三樓。']
];
export function portConversation(s,seed=0) {
  let turn=seed*3,seq=seed,topic=null;
  function ambient() {
    const n=Math.floor(turn/3),part=turn++%3;
    if(!part) {
      const op=portSelect(['buy','sell','swap','buy','suit'],n);
      const offer=portBots.filter(o=>portStock(s.floor,o.id,op)>0);
      if(offer.length) return portInvite(s,portSelect(offer,n),op,1);
    }
    return portLine(portBots[(n*3+part*2)%portBots.length],portSelect(portTopics,n)[part===2?1:0]);
  }
  function reply(text) {
    const named=portBots.find(o=>text.includes('@'+o.name));
    const last=topic;
    const goods=portMaterials.find(([,re])=>re.test(text))?.[0];
    const op=/裝備|套裝|副本裝|換裝/.test(text)?'suit':/換/.test(text)?'swap':
      /有人賣|誰賣|想買|我要買/.test(text)?'buy':
      /我賣|我要賣|出售|賣出|想賣|出清|^賣| 賣|有人收|誰收|收.*嗎/.test(text)?'sell':
      /買|收|賣|詢價/.test(text)?'buy':null;
    const count=Number(text.normalize('NFKC').match(/-?\d+(?:\.\d+)?/)?.[0]??1);
    const ask=goods || op || (last && /還有|幾個|價格|多少|再來|還能/.test(text));
    if(ask) {
      const action=op??(goods?'buy':last.op);
      const key=goods??named?.goods??last?.who.goods;
      const partners=portBots.filter(o=>action==='suit' || !key || o.goods===key);
      const enough=partners.filter(o=>portStock(s.floor,o.id,action)>=count);
      const some=partners.filter(o=>portStock(s.floor,o.id,action)>0);
      const pool=enough.length?enough:some.length?some:partners;
      const who=named && partners.includes(named)?named:!goods && pool.includes(last?.who)?last.who:portSelect(pool,seq++);
      if(action!=='suit' && (!Number.isInteger(count) || count<1 || count>12)) return portLine(who,'每筆 1～12 份，請重新喊一次數量。',action);
      topic=portInvite(s,who,action,action==='suit'?1:count);
      return topic;
    }
    const who=named??portSelect(portBots,seq++);
    if(/交易|價錢|價格|幾塊|多少錢/.test(text)) return portInvite(s,who,'buy',1);
    if(/回去|下樓|出去|回三樓/.test(text)) return portLine(who,'搭星軌繞回迎星廣場，往左走到樓梯按 E 就能回三樓。');
    if(/樓|怎麼走|位置|哪裡|在哪/.test(text)) return portLine(who,'我在'+portDistricts[who.district].name+(who.h?'的天橋上':'的街上')+'。星軌按 E 可以去下一區！');
    if(/亞當|世界王|世界[Bb][Oo][Ss][Ss]|末日/.test(text)) return portLine(who,'亞當在病毒原點，記得避開紅區，看到藍光要站進去！');
    if(/王|副本|組隊|打團|boss/i.test(text)) return portLine(who,'從廣場左側回三樓就能選副本。我是人機，這趟只能幫你補給。');
    if(/請神|面具|香火/.test(text)) return portLine(who,'請神使不看裝備階級。我會先留一套血牛裝。');
    if(/你好|安安|嗨|哈囉|hi|hello/i.test(text)) return portLine(who,'嗨！我是'+who.job+'，剛從'+portDistricts[who.district].name+'過來。你缺什麼？');
    return portLine(who,portSelect(['我這裡有'+portName(who.goods)+'，要看報價嗎？','可以喊「收木材 2」或「賣晶石 1」，也能找我換裝。','逛累了就來天橋上坐坐吧。'],seq));
  }
  return {ambient,reply};
}
