import { zeroCores, zeroJobs, zeroTier, zeroGift, zeroOutcome } from './zero-data.js';
import { zeroBlock, zeroReady, zeroBenefit, zeroTrust, zeroEnd, zeroAffinity, zeroTop } from './zero.js';
import { canWeave, voyageRules, publicRules } from './voyage.js';
import { atHaven } from './haven-data.js';

function zeroButton(cmd,label,off=false,style='') {
  return '<button data-z="'+cmd+'" class="'+style+'"'+(off?' disabled':'')+'>'+label+'</button>';
}
function zeroOptions(z) {
  return '<div class="zeroOptions">'+Object.entries(zeroCores).map(([k,[type,name,color,passive,skill]])=>
    '<button style="--ink:'+color+'" data-z="core-'+k+'"'+(z?.kind===k?' disabled':'')+'><strong>'+type+' · '+name+
    '</strong><span>'+passive+' ／ '+skill+'</span></button>').join('')+'</div>';
}
function zeroWorld(s) {
  const f=s.floor,v=f.exploration,trait=zeroAffinity(s,true);
  if(!v || !canWeave(f,'erase')) return '';
  const lines=publicRules(f).map(k=>voyageRules[k].join(' · ')).join('、')||'無';
  const future=trait || s.elevator.radar || f.disaster?.linked?v.hidden.map(k=>voyageRules[k][0]).join(' → '):'等待世界顯現';
  const target=v.rules.length>1?'<label>原規則　<select id="zeroOld">'+v.rules.map(k=>
    '<option value="'+k+'">'+voyageRules[k][0]+'</option>').join('')+'</select></label>':'';
  const first=target?'所選':voyageRules[v.rules[0]][0];
  const options=Object.keys(voyageRules).filter(k=>canWeave(f,'add-'+k)).map(k=>
    '<option value="'+k+'">'+voyageRules[k].join(' · ')+'</option>').join('');
  return '<details><summary>本層世界規則 · '+f.n+'F '+(f.weave?'已改寫':'可干涉')+'</summary><p>'+lines+'<br>暗規　'+future+'</p>'+
    (f.weave?'':('<p>本層限改一次。'+(trait?trait+'可免費改寫。':'消耗 1 份研究資料。')+'</p>'+
    target+(options?'<label>新規則　<select id="zeroRule">'+options+'</select></label>':'無可新增的規則。')+
    '<div class="zeroRow">'+(options?zeroButton('world-add','新增')+zeroButton('world-swap','取代'+first):'')+
    zeroButton('world-erase','移除'+first)+'</div>'))+'</details>';
}
function zeroPlay(r) {
  const j=zeroJobs[r.index];
  return '<div class="zeroPlay"><div class="zeroRead"><b>'+j.floor+'F · '+(r.bent?'禁令解除':j.law)+
    '</b><span id="zeroHUD"></span></div><canvas id="zeroField" height="224" aria-label="'+j.name+'"></canvas>'+
    '<div id="zeroCue" role="status"></div>'+(r.lost?zeroButton('enter','重新投影',false,'zeroGo'):
    '<div class="zeroPads">'+[['left','◀','A'],['right','▶','D'],['jump','跳躍','空白'],['hit','脈衝','J'],['use','接通','E']].map(([k,t,key])=>
    '<button data-zkey="'+k+'">'+t+'<small>'+key+'</small></button>').join('')+'</div>')+
    '<p>'+(r.bent?'禁令已解除。':j.tip)+'分身受損可重試，本體安全。</p></div>';
}
function zeroRadio(z,j) {
  return '<div class="zeroCard"><b>'+j.person+'</b><p>'+j.voice+'</p>'+
    j.choices.map(([name,d,loot],n)=>zeroButton('reply-'+n,name+'<span>信任 '+(d>0?'+':'')+d+'　'+
    zeroGift(loot)+(z.log.length===5 && !n && zeroTrust(z)+d>=5?'、研究資料 +5':'')+'</span>',false,'zeroReply')).join('')+'</div>';
}
function zeroStation(s,z,j,block) {
  if(!j) return '<div class="zeroCard"><b>終章 · '+zeroEnd(z)+'</b><p>'+
    ({'守燈人的家':'你在門邊多放了一雙拖鞋。很久以後，一個迷路的孩子敲了三下門。',
      '七號與零號':'岑澄的聲音穿過雜訊。「下次別一個人走。」井道裡亮起了一整排燈。',
      '孤獨的廣播':'航線已送出。無人應答。你每天仍會把廣播再播一遍。'})[zeroEnd(z)]+'<br>旅程仍可繼續。核心與航行紀錄已留在電梯上。</p></div>';
  if(z.docked && !block) return zeroRadio(z,j);
  if(!zeroReady(s)) return '<p>'+(block || '最高到過 '+zeroTop(s)+'F，抵達 '+j.unlock+'F 可繼續。')+'</p>';
  const trait=zeroAffinity(s);
  return '<div class="zeroCard"><b>'+(z.bent?'禁令已解除':j.law)+'</b>　'+(z.bent?'重試依然有效。':j.tip)+
    '<div class="zeroRow">'+zeroButton('enter','派出分身  →',false,'zeroGo')+(z.bent?'':zeroButton('bend',trait?trait+' · 免費解除':'解除禁令 · 研究 −1',!(s.home.research>=1) && !trait))+
    '</div><small>靠近光柱按 E，依序接通三處訊號。撤回或失敗可重來。</small></div>';
}
export function zeroPanel(s,trial,run) {
  if(run) return zeroPlay(run);
  const z=s.elevator.zero,idx=z?.log.length||0,j=zeroJobs[idx],block=zeroBlock(s);
  const trialPick=trial?'<label class="zeroTrial">獨立試演 · 不寫入正式存檔<select aria-label="跳站試演" id="zeroCase"><option value="">跳站試演</option><option value="0">重選核心</option>'+
    zeroJobs.map((q,i)=>'<option value="'+(i+1)+'">'+q.floor+'F '+q.name+'</option>').join('')+'</select></label>':'';
  const top=trialPick+'<div class="zeroView"><canvas width="608" height="158" id="zeroSky"></canvas><div><small>井道通訊　/　'+
    (j?(z?.docked?'交涉中':'第 0'+(idx+1)+' 站'):'終章')+'</small><strong>'+(j?j.floor+'F '+j.name:zeroEnd(z))+
    '</strong></div></div><div class="zeroStops">'+zeroJobs.map((q,i)=>'<span class="'+(i<idx?'past':idx===i?'lit':'')+'">'+q.floor+'F</span>').join('')+'</div>';
  if(!z) return top+(block?'<p>'+block+'</p>':'<p>'+j.note+'</p><b>選擇電梯核心</b>　<small>首枚免費，安全層可花 2 份研究資料更換。</small>'+zeroOptions(z));
  const trust=zeroTrust(z),prev=s.home.outpost?.lives?.[0];
  const plate=!idx && prev?'殘骸名牌印著「第 '+prev.id+' 位倖存者，最後停靠 '+prev.n+'F」。':'';
  return top+'<div class="zeroMeta"><b style="color:'+zeroCores[z.kind][2]+'">'+zeroCores[z.kind][1]+'  '+['Ⅰ','Ⅱ','Ⅲ'][zeroTier(z)-1]+
    '</b>　研究 '+(s.home.research??0)+'　信任 '+trust+(trust>=2?' · 援護':trust<0?' · 追兵':'')+'</div>'+
    (j && !z.docked?'<p>'+j.note+plate+'</p>':'')+zeroStation(s,z,j,block)+(!block?zeroWorld(s):'')+
    '<details><summary>核心進化與改裝 · '+zeroBenefit(z)+'</summary><p>主動前往新樓層時生效。'+zeroCores[z.kind][4]+
    '。通過第 2、5 站進化。信任達 2 有七號護盾與火力支援，低於 0 會有追兵。</p>'+
    (atHaven(s.floor) && !block && !z.docked?'更換花費 2 份研究資料，保留進化階段。'+zeroOptions(z):'在安全層可花 2 份研究資料改裝，交涉中暫停改裝。')+'</details>'+
    (idx?'<details><summary>航行紀錄　'+idx+' / 6</summary>'+z.log.map((n,i)=>{
      const q=zeroJobs[i],choice=q.choices[n];
      return '<p><b>'+q.floor+'F '+q.name+' · '+choice[0]+'</b><br>'+q.voice+'<br>'+zeroOutcome(i,n,trust)+'</p>';
    }).join('')+'</details>':'');
}
