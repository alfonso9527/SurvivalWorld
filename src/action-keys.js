// 設定只記裝置與操作，存檔和共闖仍使用既有的動作名稱。
export const deckGroups=[
 ['移動與探索',{KeyA:'左移',KeyD:'右移',KeyS:'穿下',Space:'跳躍',KeyW:'跳躍 ②',ArrowLeft:'左移 ②',ArrowRight:'右移 ②',ArrowUp:'跳躍 ③',ArrowDown:'穿下 ②',KeyE:'互動',KeyX:'查看',KeyF:'搬放',KeyZ:'撿裝',KeyQ:'補血',KeyR:'換樓'}],
 ['戰鬥',{KeyJ:'主攻',KeyK:'技能 1',KeyL:'技能 2',KeyU:'技能 3',KeyI:'技能 4',KeyO:'技能 5',Digit1:'職業 1',Digit2:'職業 2',Digit3:'職業 3',Digit4:'職業 4',Digit5:'職業 5',Digit6:'職業 6',Digit7:'職業 7',Digit8:'職業 8',Digit9:'職業 9'}],
 ['視窗與快捷列',{KeyB:'背包',KeyT:'電梯',KeyC:'角色',KeyV:'技能',KeyP:'天賦',KeyG:'地圖',KeyN:'建造',KeyY:'訊號',KeyH:'功能／亡靈',KeyM:'音效',Digit0:'航站',Minus:'裝備',Equal:'工坊',BracketRight:'設定',Backquote:'下一列',F1:'快捷 1',F2:'快捷 2',F3:'快捷 3',F4:'快捷 4'}]
];
export const deckDefault=['kits','food','water','ride','pickup','moveItem','inspect','door','gear','craft','provisions','map'];
const codes=deckGroups.flatMap(([,items])=>Object.keys(items));
export const allowedCode=k=>typeof k==='string'&&/^(Key[A-Z]|Digit\d|Arrow(Left|Right|Down|Up)|Space|F[1-4]|Minus|Equal|Backquote|Bracket(Left|Right)|Backslash|Semicolon|Quote|Comma|Period|Slash|Numpad[1-46-9]|Insert|Delete|Home|End|PageUp|PageDown|Numpad(Divide|Multiply|Subtract|Add|Decimal))$/.test(k);
export function deviceProfile(data,validItem=()=>false){
  const entries=codes.map(k=>data?.keys?.[k]??k);
  const keys=entries.every(allowedCode)&&new Set(entries).size===entries.length?Object.fromEntries(codes.map((k,i)=>[k,entries[i]])):Object.fromEntries(codes.map(k=>[k,k]));
  const belt=deckDefault.map((k,i)=>validItem(data?.belt?.[i])?data.belt[i]:k);
  const pos={};
  for(const k of ['inventory','gear','arts','home','craft','mini','broker','character','talents','map','pause','provisions','deck','fieldinventory','fieldgear','fieldarts','fieldcharacter']){
    const pair=data?.pos?.[k];
    if(Array.isArray(pair)&&pair.length===2&&pair.every(Number.isFinite))pos[k]=pair.map(n=>Math.min(1,Math.max(0,n)));
  }
  const opacity=(v,fallback)=>Number.isInteger(v)&&v>=0&&v<=100?v:fallback;
  const effects={self:opacity(data?.effects?.self,100),others:opacity(data?.effects?.others,70),impact:data?.effects?.impact!==false};
  return {keys,belt,pos,effects,tab:[0,1,2].includes(data?.tab)?data.tab:0};
}
export function exchangeKey(keys,id,next){
  if(!codes.includes(id)||!allowedCode(next))return false;
  const prev=keys[id],other=codes.find(k=>keys[k]===next);
  if(other)keys[other]=prev;
  keys[id]=next;
  return true;
}
const shortCode={PageUp:'PgUp',PageDown:'PgDn',Insert:'Ins',Delete:'Del',NumpadAdd:'N+',NumpadSubtract:'N−',NumpadMultiply:'N×',NumpadDivide:'N÷',NumpadDecimal:'N.',ArrowUp:'↑',ArrowDown:'↓',ArrowRight:'→',ArrowLeft:'←',Space:'空白',Minus:'-',Equal:'=',Backquote:'`',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/'};
export const keyText=code=>shortCode[code]??code.replace(/^(Key|Digit)/,'').replace('Numpad','N');
let actionKeyMap={},gameMap={};
export function useKeyMap(keys){
  actionKeyMap=keys;
  gameMap=Object.fromEntries(Object.entries(keys).map(([action,code])=>[code,action]));
}
export const mappedKey=code=>keyText(actionKeyMap[code]??code);
export const gameKey=e=>gameMap[e.code]??(Object.hasOwn(actionKeyMap,e.code)?'':e.code);
