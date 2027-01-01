import { ridingHint } from './contract-data.js';
import { horizonHint } from './horizon-data.js';
import { clinicEligible } from './clinic-kit.js';
import { combatLesson } from './lesson-combat.js';
import { bladeHint } from './errand-data.js';
import { purchaseHint } from './shop-data.js';
import { portHint, metroHint } from './plaza-data.js';
import { godHint } from './divine-data.js';
import { campHint } from './outpost-hint.js';
import { reaperHint, reaperPathHint } from './reaper-data.js';
import { bloodHint, bloodShowHint } from './blood-data.js';
import { nextFloorNumber } from './floor-log.js';
import { assassinHint } from './assassin-data.js';
import { huntHint } from './bow-resonance.js';
import { arrowRule } from './bow-data.js';
import { soulBurstFormula, spiritAttackHint } from './contract-data.js';
import { endDamageHint, scarHint } from './blade-routes.js';
import { inCabin } from './survival.js';
import { gridPower } from './grid.js';
import { farmCapacity, farmSpace } from './farm.js';
import { hasDevice } from './workshop.js';
import { pointsLeft } from './attributes.js';
import { coinBalance } from './coins.js';
import { havenNumber } from './haven-data.js';
import { questHas } from './quest-record.js';
import { JOBS, BRANCHES } from './careers.js';

// 每次只提示一個原有功能。這些動作不替玩家消費、改配置、兌獎或推進主線。
export function noteAction(s,t) {
  const {hero:p,floor:f,home:h,elevator:c}=s;
  const show=(line,target=t.target,page=t.page)=>({line,target,page});
  const act=key=>'[data-act="'+key+'"]';
  const cabin=(line,target)=>inCabin(s)?show(line,target):show('先回電梯，再從本頁接著做。',null,null);
  switch(t.id) {
    case 'birth':return show('對照天賦圖案、品級與職業，確認哪些效果已經生效。內測帳號至少 3 字，設定密碼至少 6 字，限半形英文、數字和符號。註冊可填公開暱稱，暫停後到「雲端帳號」可改名。換樓自動儲存。雲端備份可向管理員申請異常救援，未帶復活卡時，正常死亡仍為永久死亡。新裝置登入時，舊裝置會同步並登出。舊裝置離線時請核對雲端儲存時間再接管。關機前請到「雲端帳號」確認已同步，也可在此變更密碼。忘記密碼請用原 Discord 帳號聯絡管理員。','.talents','talents');
    case 'haul':return show(p.carry?'回艙後收納手上的家具。':'沿箭頭走到亮框旁按 F 搬起家具，回艙看輪廓再按 F 放下，或用背包收納。',act('pack'),'inventory');
    case 'departure':return show('比對最低停留與崩塌倒數，切換分頁不會暫停。離開前帶好物資。'+godHint+reaperPathHint,'.station','map');
    case 'role':return show('你是'+JOBS[p.career.job].name+'。頭像右側看等級，名字右側看電梯幣。打開屬性配點，查看剩下的自由點數。確認全部洗點要 10 電梯幣，預覽免費。'+(p.blood?'試加體質提升生命與血池上限。':p.assassin || p.bow?'試加敏捷，預覽攻擊力和普攻速度。':p.swordplay?'試加力量，預覽攻擊力。':''),act('tab-attributes'));
    case 'keys':return show('把技能拖到快捷格，或展開一招再選按鍵。改鍵可在「配鍵」鍵盤圖上拖曳，特效頁能調強度。'+(p.career?combatLesson(p).text+'。':'')+(p.divine?godHint+'按 V 開萬神錄，6、7、8 切三境，9 送神。':p.legion?reaperHint+ridingHint:p.blood?bloodHint+'按 1 或 K 獻血，L 噬咬，U 血刃，I 血影步，2 或 O 回流。按 V 配招。'+bloodShowHint:p.assassin?assassinHint+'U 亂舞、I 暗影步，按 V 看各階技能。九階死亡名單會消耗全部殺意，引爆敵人身上的印記。':p.bow?'長按 J 鎖敵，點怪物換目標，按住 L 亮弓時放開。幻影也能蓄箭意。'+arrowRule+'九階試招可直接 K 接 O。'+huntHint:p.swordplay?'先長按 J 普攻蓄劍心，技能出手扣劍心，每段命中都能恢復。挑月斬接拔刀斬，亮起追斬可再按一次，再接千鋒斬。按 V 選 0～9 階，按「套用連招」換鍵。九階可一鍵連斬或耗盡劍心與 MP 施放終焉。'+endDamageHint+scarHint+'三連劍回 MP，精準閃避和架劍也能蓄心。滿劍心後每次打中敵人額外回魔，多段分開算。每級取得 1 SP。按 V 開轉職技能樹，轉階學招後再配置按鍵。技能筆記另有七職業試打。':p.pack?ridingHint+spiritAttackHint+'按 V 選 0～9 階，切到轉職技能樹可查看同階契約。七階「靈魂爆發」的基礎傷害為「'+soulBurstFormula+'」。施放後夥伴陣亡，記得復甦。九階「萬靈附生」可疊加出戰夥伴的攻擊與生命，夥伴留場同步你的主攻擊力 30 秒。回到技能配置，挑一招換鍵，再回街上施放。技能筆記另有七職業試打。':'挑一個技能，選要裝備的按鍵。回街上成功施放一次。'),'.loadout');
    case 'branch':return show(f.mission.claimed?'本層已領獎。回艙可以更換下次的路線。':'這次走「'+BRANCHES[p.career.branch].name+'」。'+BRANCHES[p.career.branch].hint,'.missionCard');
    case 'pack':return cabin('小窗單擊選取、雙擊使用，⛶ 開完整頁搜尋。點「雙窗」看穿搭，點「釘選」邊走邊看。'+(p.water?'選隨身飲用水再按存入，存回電梯箱。':h.water?'點電梯箱的飲用水，取一瓶隨身攜帶。':'滑鼠移到圖示或用手機點一下看說明。滿倉可在下方擴倉。'),p.water?act('in-water'):h.water?act('out-water'):'.bagPair');
    case 'rations':return show('點頭像下的飲食列。任務袋交給小禾，吃喝用自己的口糧。水分 '+p.needs.drink+'，飽足 '+p.needs.full+'。'+(p.needs.drink<100?'找飲用水喝一口。':'出門前帶一份口糧。'),p.needs.drink<100?act('meal-use-water'):act('meal-take-food'));
    case 'scavenge':return show('先看圖例，找到綠門和黃點。讀取最近入口的里程，出門後沿主街到入口按 E，記住原路返回的位置。','.station');
    case 'cabin':return cabin('先安置工作台，再選向左或向上擴建。委託供料會標在配方旁。',act('make-tier'));
    case 'layout':return cabin('選一件家具移到空位。確認沒有碰撞再套用，取消可保留原位。');
    case 'bench':
      if(hasDevice(c,'bench') && h.packed.length)return cabin('點「批量拆解家具」，勾選收納家具或每種留 1 件，預覽回收量。確認才會拆解。',act('salvage-stock'));
      return cabin(hasDevice(c,'bench')?'工作台已啟用，點發電機配方可預排材料。多餘家具按 N 收納，回工坊選「批量拆解家具」預覽，確認才會消耗。':'點配方簿的工作台，或上排放兩份木材、下排放兩份零件。確認製作並搬起後，找到空位按 F。',act(hasDevice(c,'bench')?'make-generator':'make-bench'));
    case 'power':return cabin(gridPower(c)?'目前還有 '+gridPower(c)+' 格電。檢查抵達時是否要自動補給。':'手搖復電後再看驅動電力。',act(gridPower(c)?'aid-auto':'aid-crank'));
    case 'care':
      if(clinicEligible(s)) return cabin('在電梯生活補領白露的洗衣機和淋浴間。',act('clinic-claim'));
      return cabin(h.clinicKit?'衣物和身體分開清潔。已清潔就留著補給，需要空間可先收納其他家具。':'接下白露的任務可獲得清潔設備。也可以使用已安置的床鋪、沙發。',h.clinicKit?'.clinic button:enabled, [data-act^="care-"]:enabled':'[data-act^="care-"]:enabled');
    case 'conditions':return show(p.health.poison || p.health.infection?'先用解毒劑處理現實期限，再接著探索。':'先確認藥瓶圖示，調製一劑解毒劑。標明交給白露的成品不能自用。',act(p.health.poison?'aid-poison':p.health.infection?'aid-infection':'aid-mix'));
    case 'farm': {
      const action=!farmCapacity(h,'plot')?['建一塊土地。','farm-build-plot-']:
        farmSpace(h,'plot')<farmCapacity(h,'plot')?['在空地播種胡蘿蔔。','farm-start-carrot']:
        !farmCapacity(h,'pen')?['種好了！在同一間擴建艙建養殖場。','farm-build-pen-']:
        !farmSpace(h,'pen')?['準備罐頭，餵一隻蛋雞。','farm-start-hen']:['點場地可搬移或交換。主動換樓至成熟後，選鮮收交給壁爐。','farm-fresh-'];
      return cabin(c.tier?action[0]:'先在電梯管理擴建一間艙房。',c.tier?'[data-act^="'+action[1]+'"]:enabled':act('tab-home'));
    }
    case 'cooking':return cabin(h.hearth===undefined?'備妥材料解鎖壁爐。':!h.hearth?'投入一根木材生火。':'在料理清單烹調胡蘿蔔湯。缺料時展開配方下方的來源。',act(h.hearth===undefined?'meal-unlock':h.hearth?'meal-cook-soup':'meal-light'));
    case 'cold':return show('先對照剩餘趟數，再吃掉快過期的那一份。','[data-act^="meal-use-"]:enabled');
    case 'luck':return show(pointsLeft(p)?'點幸運的加號，看下方機率，再用重設取消預覽。':'沒有剩餘點數，先核對現有加成。',pointsLeft(p)?act('attr-more-luk'):'.statEffect');
    case 'genes':return show(p.talent.started?'預覽抽取成本。按返回就能保留結晶。':'先查看這名角色的試玩補給內容。',act(p.talent.started?'review-crystal':'review-supply'));
    case 'fusion':return show(questHas(p,'amber')?'將兩份不同的樣本配對。':'找出可用配方。預覽不會消耗天賦，正式融合會。','[data-act^="review-fuse-"]');
    case 'clinic':return show('先核對樓層和剩餘時間。若可報名，預覽守衛任務後可以返回。',act('review-join'));
    case 'rules':return show('對照本層階級、支線、公開與隱藏規則，再確認防護。','.station');
    case 'navigation':return cabin('生活艙敲門獲准會自動進門，離開要再敲門。搬家不重設忠誠和飢渴。'+campHint+(c.radar?'偵測已啟用。選「回訪樓層」回到原場景，已崩塌的樓層無法回訪。':'將接收器帶回艙內，選研發啟用偵測器。'));
    case 'signals':return show('對照入口里程。地下診所進門後向右找接收器，向左留意微光。','.station');
    case 'gear':
      if(p.commission!==9 && !p.owned.blade && !p.wear.blade)return show('點鋼鋒短劍旁的「查看配方」，回艙安置工作台後可製作並穿戴。',act('gear-make-blade'));
      if(!p.owned.blade) return show('打倒鐵叔標記的獵物，等短劍落地，走近按 Z 或點「撿取」。','.raidSets');
      return show(p.wear.blade?'武器已穿戴。'+bladeHint+'往下看四套裝備的件數加成。':'小窗可拖到武器欄。完整頁雙擊鋼鋒短劍或按「穿戴」。',p.wear.blade?'.raidSets':act('gear-wear-blade'));
    case 'store':return show('電梯幣有 '+coinBalance(h)+' 枚。選飲用水看送達位置，再取消或確認購買。'+purchaseHint,act('shop-buy-water'));
    case 'style':return show('選一件時裝試穿，對照套裝技能後再決定。','[data-act^="style-pick-"]');
    case 'studio':return show('切換不同背景或樣板，比對預覽。確認前不會改變電梯。','[data-act^="shop-room-pick-"]');
    case 'haven':return show(portHint+metroHint+horizonHint+(havenNumber(nextFloorNumber(s))?'下一站是安全層。抵達後入塔，把介紹信交給星野。每座安全層的交易市場都能一次買多張九階體驗卡，三樓星門可選 0～9 階，兩種模式通關經驗相同，只有正式挑戰掉裝備。':'安全層在第 11、21、31 層依序出現。進塔後走右側樓梯。'),'.station');
    default:return null;
  }
}
export function noteAnswer(t,index) {
  if(!t?.choices || !Number.isInteger(index) || !t.choices[index]) return '';
  return index===t.answer?t.why:t.explain+' 再想想看。';
}
export function notePrompt(s,t,tip,root) {
  const next=noteAction(s,t);
  if(!next?.page || tip.dataset.quest) return;
  tip.hidden=false;
  tip.innerHTML='<div><strong>小叮 · '+t.title+'</strong><p>'+next.line.split('。')[0]+'</p>'+(next.line.includes('。') && next.line.split('。').slice(1).join('')?'<details><summary>完整提示</summary><p>'+next.line+'</p></details>':'')+'</div>';
  const target=next.target && root.querySelector(next.target);
  if(target) {
    target.classList.add('studyTarget');
    target.scrollIntoView({block:'nearest'});
  }
}
