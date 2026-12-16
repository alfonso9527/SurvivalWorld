// 將專案的具名 ES 模組依相依順序包入單一試玩檔，不需要外部套件或連線。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { Script } from 'node:vm';
import { VERSION } from '../src/data.js';
const read=path=>readFileSync(path,'utf8');
const seen=new Set();
const modules=[];
function visit(path) {
  if(seen.has(path)) return;
  seen.add(path);
  const source=read(path).replace(/^import \{[^}]+\} from '([^']+)';\s*$/gm,(_,url)=>{
    visit(resolve(dirname(path),url));
    return '';
  }).replace(/^export (?=function |const )/gm,'');
  modules.push(source);
}
visit(resolve('src/main.js'));
const script='(()=>{\n"use strict";\n'+modules.join('\n')+'\n})();';
new Script(script);
if(JSON.parse(read('package.json')).version!==VERSION) throw Error('版本不一致');
const html=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+read('style.css')+'</style>')
  .replace('<script type="module" src="src/main.js"></script>',()=>'<script>\n'+script+'\n</script>');
if(/(?:src|href)="(?!data:)/.test(html)) throw Error('仍有外部依賴');
mkdirSync('dist',{recursive:true});
const path='dist/SurvivalWorld-v'+VERSION+'.html';
writeFileSync(path,html);
console.log('已建立單檔試玩版 '+path);
