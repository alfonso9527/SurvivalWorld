// 將專案的具名 ES 模組依相依順序包入單一試玩檔，不需要外部套件或連線。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { VERSION } from '../src/data.js';
const read=path=>readFileSync(path,'utf8');
const seen=new Set();
const modules=[];
function visit(path) {
  if(seen.has(path)) return;
  seen.add(path);
  const source=read(path).replace(/^import \{[^}]+\} from '([^']+)';\s*$/gm,(_,url)=>{
    // 離線版移除匯入陳述，別名會變成未宣告變數或誤讀其他模組的同名資料。
    if(/\bas\b/.test(_.slice(0,_.indexOf('}')))) throw Error('單檔建置不支援匯入別名，請使用原名 '+path);
    visit(resolve(dirname(path),url));
    return '';
  }).replace(/^export (?=function |const )/gm,'');
  // 單檔版內嵌透明圖集與座標，離線讀取不會對網站發出請求。
  modules.push(source.replace(/'(assets\/(?:royal|spirits|partners|enemies|outbreak|enemies\/raids|world\/raids)\/[a-z]+\.(webp|png|json))\?v=\d+'/g,(_,file,ext)=>{
    const mime=ext==='json'?'application/json':'image/'+ext;
    return "'data:"+mime+";base64,"+readFileSync(file).toString('base64')+"'";
  }));
}
visit(resolve('src/main.js'));
const script='(()=>{\n"use strict";\n'+modules.join('\n')+'\n})();';
new Script(script);
if(JSON.parse(read('package.json')).version!==VERSION) throw Error('版本不一致');
// 公開站的入口、樣式及間接載入的模組各用內容雜湊更新快取。單檔版仍內嵌全部程式。
const index=read('index.html');
const cssTag=/<link rel="stylesheet" href="style\.css(?:\?v=[a-f0-9]+)?">/;
const jsTag=/(?:<script type="importmap">[\s\S]*?<\/script>\s*)?<script type="module" src="src\/main\.js(?:\?v=[a-f0-9]+)?"><\/script>/;
if(!cssTag.test(index) || !jsTag.test(index) || !index.includes('v'+VERSION+'</title>')) throw Error('請核對網頁入口及版本');
const urlFor=path=>path+'?v='+createHash('sha256').update(read(path).replaceAll('\r\n','\n')).digest('hex').slice(0,12);
const imports={};
for(const file of [...seen].map(p=>relative('.',p).split(sep).join('/')).sort()) {
  if(file!=='src/main.js') imports['./'+file]=urlFor('./'+file);
}
const mapTag='<script type="importmap">'+JSON.stringify({imports},null,2)+'</script>';
const online=index.replace(cssTag,'<link rel="stylesheet" href="'+urlFor('style.css')+'">')
  .replace(jsTag,mapTag+'\n  <script type="module" src="'+urlFor('src/main.js')+'"></script>');
const html=online.replace(cssTag,()=>'<style>\n'+read('style.css')+'</style>')
  .replace(jsTag,()=>'<script>\n'+script+'\n</script>');
// 試演僅切換同一份 HTML 的查詢參數，仍可完全離線使用。
if(/src="(?!data:)|href="(?!data:|\?training=)/.test(html)) throw Error('仍有外部依賴');
if(online!==index) {
  writeFileSync('index.html',online);
  console.log('已同步 index.html 的公開站資源網址，請一併提交。');
}
mkdirSync('dist',{recursive:true});
const path='dist/SurvivalWorld-v'+VERSION+'.html';
writeFileSync(path,html);
console.log('已建立單檔試玩版 '+path);
