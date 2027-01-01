import { allowedCode, deckGroups, keyText } from './action-keys.js';
import { uiGlyph } from '../assets/interface-icons.js';

// ANSI 104 鍵，四個欄位代表一個標準鍵寬。導航區和數字區可獨立捲入視野。
const keyRun=str=>str.split(' ');
const letters=s=>Array.from(s,k=>'Key'+k);
const keyZones=[
  [
    ['Escape',4,...keyRun('F1 F2 F3 F4'),2,...keyRun('F5 F6 F7 F8'),2,...keyRun('F9 F10 F11 F12')],
    ['Backquote',...Array.from('1234567890',k=>'Digit'+k),'Minus','Equal',['Backspace',8]],
    [['Tab',6],...letters('QWERTYUIOP'),'BracketLeft','BracketRight',['Backslash',6]],
    [['CapsLock',7],...letters('ASDFGHJKL'),'Semicolon','Quote',['Enter',9]],
    [['ShiftLeft',9],...letters('ZXCVBNM'),'Comma','Period','Slash',['ShiftRight',11]],
    [['ControlLeft',5],['MetaLeft',5],['AltLeft',5],['Space',25],['AltRight',5],['MetaRight',5],['ContextMenu',5],['ControlRight',5]]
  ],
  [
    keyRun('PrintScreen ScrollLock Pause'),keyRun('Insert Home PageUp'),keyRun('Delete End PageDown'),[],
    [4,'ArrowUp'],keyRun('ArrowLeft ArrowDown ArrowRight')
  ],
  [
    [],keyRun('NumLock NumpadDivide NumpadMultiply NumpadSubtract'),
    ['Numpad7','Numpad8','Numpad9',['NumpadAdd',4,2]],keyRun('Numpad4 Numpad5 Numpad6'),
    ['Numpad1','Numpad2','Numpad3',['NumpadEnter',4,2]],[['Numpad0',8],'NumpadDecimal']
  ]
];
export const keyboardLayout=keyZones.map(rows=>rows.flatMap((row,y)=>{
  let x=1;
  return row.flatMap(entry=>{
    if(typeof entry==='number'){x+=entry;return [];}
    const [code,width=4,height=1]=Array.isArray(entry)?entry:[entry];
    const key={code,x,y:y+1,width,height};x+=width;return [key];
  });
}));
const capNames={Escape:'Esc',Backspace:'Backspace',CapsLock:'Caps',ControlLeft:'Ctrl',ControlRight:'Ctrl',ShiftLeft:'Shift',ShiftRight:'Shift',MetaLeft:'Win',MetaRight:'Win',AltLeft:'Alt',AltRight:'Alt',ContextMenu:'Menu',Space:'Space',PrintScreen:'PrtSc',ScrollLock:'ScrLk',Insert:'Ins',Delete:'Del',PageUp:'PgUp',PageDown:'PgDn',NumLock:'Num',NumpadDivide:'÷',NumpadMultiply:'×',NumpadSubtract:'−',NumpadAdd:'+',NumpadEnter:'Enter',NumpadDecimal:'.'};
const boardNames=Object.assign({},...deckGroups.map(([,g])=>g));
const keyIcons={KeyA:'move',KeyD:'move',ArrowLeft:'move',ArrowRight:'move',ArrowDown:'down',ArrowUp:'jump',Space:'jump',KeyW:'jump',KeyS:'down',
  KeyE:'door',KeyF:'build',KeyZ:'gear',KeyX:'search',KeyQ:'heart',KeyR:'next',KeyT:'home',KeyB:'inventory',KeyV:'arts',KeyG:'map',KeyP:'talents',
  KeyC:'character',KeyY:'signal',KeyN:'build',Digit0:'horizon',Minus:'gear',Equal:'craft',BracketRight:'settings',Backquote:'pair'};
const boardLegend={walk:'移動',fight:'戰鬥',use:'探索',panel:'選單',belt:'道具',fixed:'保留'};
const boardTag=id=>!id?'free':/^(F[1-4]|Backquote)$/.test(id)?'belt':Object.hasOwn(deckGroups[1][1],id)?'fight':
  Object.hasOwn(deckGroups[2][1],id)?'panel':/^Key[EXFZQR]$/.test(id)?'use':'walk';
export function keyboardBoard(keys,custom){
  const reverse=Object.fromEntries(Object.entries(keys).map(([id,k])=>[k,id]));
  function cap({code,x,y,width,height}){
    const action=reverse[code],title=capNames[code]??keyText(code).replace(/^N(\d)$/,'$1');
    const fixed=!allowedCode(code),type=fixed?'fixed':boardTag(action);
    const detail=custom[action],label=detail?.label??boardNames[action]?.replace(/ [②③]/,'')??'';
    const caption=label || (code==='Escape'?'取消':code==='Numpad0'?'航站':code==='Numpad5'?'騎乘':'');
    const info=keyText(code)+' · '+(detail?.idle?'目前職業未使用':label||caption||(fixed?'保留鍵':'空鍵'))+(detail?.label?'（'+boardNames[action]+'）':'');
    const safe=text=>text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    const icon=detail?.icon??(keyIcons[action]?uiGlyph(keyIcons[action]):'');
    return '<button type="button" class="keyCap'+(detail?.idle?' idleCap':'')+(caption.length>3?' longCap':'')+'" data-color="'+type+'" data-code="'+code+'" style="grid-area:'+y+' / '+x+' / span '+height+' / span '+width+'" '+
      (fixed?'disabled':action?'data-remap="'+action+'" draggable="true" aria-pressed="false"':'')+
      ' title="'+safe(info)+'" aria-label="'+safe(info)+'"><b>'+safe(title)+'</b>'+icon+'<span>'+safe(caption)+'</span></button>';
  }
  return '<div class="keyBoard">'+keyboardLayout.map(section=>'<div class="keyZone">'+section.map(cap).join('')+'</div>').join('')+'</div>';
}
export function keyboardLegend(){
  return Object.entries(boardLegend).map(([k,v])=>'<span data-color="'+k+'">'+v+'</span>').join('');
}
