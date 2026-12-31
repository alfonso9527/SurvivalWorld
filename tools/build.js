// 將具名 ES 模組依相依順序合併。公開站的登入入口和遊戲本體分開，離線檔另內嵌所有圖集。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { VERSION } from '../src/data.js';
import { betaLibrary, betaIntegrity } from '../src/beta-client.js';
const read=path=>readFileSync(path,'utf8').replaceAll('\r\n','\n');
function bundle(entry){
  const seen=new Set(),modules=[];
  function visit(path){
    if(seen.has(path))return;
    seen.add(path);
    const source=read(path).replace(/^import \{[^}]+\} from '([^']+)';\s*$/gm,(_,url)=>{
      if(/\bas\b/.test(_.slice(0,_.indexOf('}'))))throw Error('不支援匯入別名 '+path);
      visit(resolve(dirname(path),url));
      return '';
    }).replace(/^export (?=function |const |async function )/gm,'');
    modules.push(source);
  }
  visit(resolve(entry));
  return modules.join('\n');
}
const runtime=bundle('src/main.js');
const boot=bundle('src/boot.js');
const wrap=body=>'(()=>{\n"use strict";\n'+body+'\n})();\n';
const game=wrap(runtime+'\ndocument.currentScript.gameRuntime=gameRuntime;');
new Script(game);
const css=read('style.css');
const index=read('index.html');
const head=/<!-- start:head -->[\s\S]*?<!-- end:head -->/;
const screen=/<!-- start:screen -->[\s\S]*?<!-- end:screen -->/;
const code=/<!-- start:script -->[\s\S]*?<!-- end:script -->/;
if(!head.test(index)||!screen.test(index)||!code.test(index)||!index.includes('v'+VERSION+'</title>') ||
  JSON.parse(read('package.json')).version!==VERSION)throw Error('請核對入口及版本');
const integrity=body=>'sha384-'+createHash('sha384').update(body).digest('base64');
if(integrity(readFileSync(betaLibrary))!==betaIntegrity)throw Error('登入元件內容不符');
const spec=(path,body,title,code)=>({
  url:path+'?v='+createHash('sha256').update(body).digest('hex').slice(0,12),integrity:integrity(body),title,code
});
const config={version:VERSION,css:spec('style.css',css,'介面','CSS'),game:spec('assets/play.js',game,'遊戲','GAME')};
// 首頁直接帶入登入表單的必要樣式，完整樣式表下載時不會露出空白 HUD。
const base=css.slice(0,css.indexOf('#game,#scene,#screen'));
const gate=css.slice(css.indexOf('#betaGate,#betaGate *'),css.indexOf('#clearAccount.betaMenu'));
if(!base.includes(':root')||!gate.includes('.betaSheet')||boot.length>48000)throw Error('請檢查首屏大小和必要樣式');
const critical=base+gate+read('tools/boot.css');
function page(style,script){
  new Script(script);
  if(/<\/script/i.test(script))throw Error('程式包含未跳脫的 script 結尾');
  return index.replace(head,()=>'<!-- start:head --><style>\n'+style+'</style><!-- end:head -->')
    .replace(screen,()=>'<!-- start:screen -->\n'+read('tools/boot.html')+'<!-- end:screen -->')
    .replace(code,()=>'<!-- start:script --><script>\n'+script+'</script><!-- end:script -->');
}
const online=page(critical,wrap(boot+'\nbootGame('+JSON.stringify(config)+');'));
const embedded=runtime.replace(/'(assets\/(?:royal|spirits|partners|enemies|outbreak|enemies\/raids|world\/raids)\/[a-z]+\.(webp|png|json))\?v=\d+'/g,(_,file,ext)=>{
  const mime=ext==='json'?'application/json':'image/'+ext;
  return "'data:"+mime+";base64,"+readFileSync(file).toString('base64')+"'";
});
const html=page(css+read('tools/boot.css'),wrap(embedded+'\ndocument.getElementById("game").hidden=false;gameRuntime.startAdventure();document.getElementById("boot").hidden=true;'));
if(/src="(?!data:)|href="(?!data:|\?training=|")/.test(html))throw Error('仍有外部依賴');
if(process.argv.includes('--check') || process.env.GITHUB_ACTIONS==='true'){
  if(online!==index || read('assets/play.js')!==game)throw Error('公開版未同步，請先執行 npm run build');
}else{
  writeFileSync('assets/play.js',game);
  if(online!==index)writeFileSync('index.html',online);
}
mkdirSync('dist',{recursive:true});
const path='dist/SurvivalWorld-v'+VERSION+'.html';
writeFileSync(path,html);
console.log('已建置公開入口、遊戲主程式與單檔 '+path);
