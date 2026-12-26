import { reaperSP, reaperSchools } from './reaper-data.js';
import { bloodSchools, bloodSP } from './blood-data.js';
import { assassinSchools, assassinSP } from './assassin-data.js';
import { bowSchools, bowSP } from './bow-data.js';
import { summonLevel, summonRoster } from './summon-data.js';
import { swordSchools, swordSP } from './sword-tree.js';
import { spLeft } from './contract.js';

// 選頁只供介面使用。未解鎖階級也能翻閱，配點與換鍵仍須經過原本的職業判定。
export function skillTier(p,selected) {
  const current=summonLevel(p.rank).tier;
  return Number.isInteger(selected) && selected>=0 && selected<=9?selected:current;
}
export function tierFrame(p,t,body,tree=false) {
  const {tier,level,max}=summonLevel(p.rank);
  const blade=!!p.swordplay,job=p.legion?'死靈君王':p.blood?'噬血者':p.assassin?'刺客':p.bow?'弓箭手':blade?'刀客':'召喚師',sp=p.legion?reaperSP(p):p.blood?bloodSP(p):p.assassin?assassinSP(p):p.bow?bowSP(p):blade?swordSP(p):spLeft(p);
  const name=n=>p.legion?reaperSchools[n]:p.blood?bloodSchools[n]:p.assassin?assassinSchools[n]:p.bow?bowSchools[n]:blade?swordSchools[n]:summonRoster[n].name;
  const tabs=Array.from({length:10},(_,n)=>{
    const selected=t===n,locked=n>tier;
    const label=n+' 階 '+name(n)+(locked?'，未解鎖，可預覽':tier===n?'，角色當階':'');
    return '<button type="button" role="tab" id="skillTab'+n+'" data-act="skillTier-'+n+'" aria-controls="skillTierPanel" aria-selected="'+selected+
      '" tabindex="'+(selected?0:-1)+'" aria-label="'+label+'" title="'+label+'"'+(locked?' class="futureTier"':'')+'>'+n+' 階</button>';
  }).join('');
  return '<div class="skillTabs" role="tablist" aria-label="技能階級">'+tabs+'</div>'+
    '<section id="skillTierPanel" tabindex="0" role="tabpanel" aria-labelledby="skillTab'+t+'" data-tier="'+t+'">'+
    '<div class="skillTitle"><div><strong>'+t+' 階 · '+name(t)+'</strong><small>'+job+' '+tier+' 階　'+level+' / '+max+' 級</small></div>'+
    (tree?'<b>'+sp+' SP</b><button class="do" data-act="tab-arts">配置技能</button>':
      '<button class="do" data-act="tab-tree">轉職技能樹 · '+sp+' SP</button>')+'</div>'+
    (t>tier?'<p class="tierLocked">預覽中 · 通過 '+t+' 階試煉後開放</p>':'')+body+'</section>';
}
// 鍵盤與觸控走同一個切頁入口。直向手機為兩列，每列五階。
export function tierKeyboard(event) {
  const tab=event.target.closest('.skillTabs [role="tab"]');
  if(!tab || event.altKey || event.ctrlKey || event.metaKey) return;
  const tabs=[...tab.parentElement.children],i=tabs.indexOf(tab);
  const step=tabs[0].offsetTop===tabs[5].offsetTop?1:5;
  const next={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-step,ArrowDown:i+step,Home:0,End:9}[event.key];
  if(!Number.isInteger(next)) return;
  event.preventDefault();
  tabs[(next+10)%10].click();
}
