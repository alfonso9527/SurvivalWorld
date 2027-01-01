# SurvivalWorld ｜ 電梯求生

**v0.113.0 單機試玩與邀請制內測**。帶著一座電梯穿過不同世界。走進廢棄超市，把物資甚至整台冰箱搬回來，關門前記得看看有沒有怪物跟進來。

[派工總覽 #18](https://github.com/alfonso9527/SurvivalWorld/issues/18) · [工作單與相依關係](docs/ROADMAP.md#v0180-後續派工)

## 試玩

### v0.113.0 隨行視窗與戰鬥操作

[第六層隨行視窗試演](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=6&desk=1&panel=field&v=0.113.0) · [九階刀客道場](https://alfonso9527.github.io/SurvivalWorld/?training=blade&start=dojo&build=full&tier=9&v=0.113.0) · [v0.112.0 備份 959338d](https://github.com/alfonso9527/SurvivalWorld/tree/backup/v0.112.0-before-ui-959338d)

一般探索時，B 開背包、- 開裝備、C 看角色、V 配技能。視窗開著仍能移動、攻擊及受傷。拖標題移位，Esc 逐窗關閉，⛶ 進完整頁。窄螢幕一次顯示一窗。

單擊選物品，雙擊使用或取出，右鍵看操作。回艙拖到另一區存取整組，也能把裝備拖到部位、把補給拖上道具列。技能拖到戰鬥列，或點技能再點鍵位。按 ] 進「特效」，調自己與其他玩家的技能透明度、切換命中頓感。

### v0.112.0 圖像化鍵盤配置

[完整鍵盤試演](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=6&panel=keys&v=0.112.0) · [九階刀客道場](https://alfonso9527.github.io/SurvivalWorld/?training=blade&start=dojo&build=full&tier=9&v=0.112.0)

點「配鍵」或按 ] 叫出完整鍵盤。把技能拖到新鍵，或先點功能再按實體鍵。占用中的兩鍵會交換，按錯可點「復原」。小螢幕能左右滑動或跳到左手、右手、方向及數字區。從場上直接開啟，按「完成」就能繼續移動。試演重整後還原。

### v0.111.0 隨身視窗、操作配置與戰鬥手感

[背包換裝試演](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=6&desk=1&panel=inventory&v=0.111.0) · [技能配置試演](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=6&desk=1&panel=arts&v=0.111.0)

按 B 開背包，點「雙窗」看目前穿搭。桌機雙擊重錘換裝，手機點重錘再選「穿戴」。點「釘選」會縮成小窗，移動時也能看。試演獨立於正式角色，重整後重置。

按 V 拖曳技能到戰鬥格，手機可展開招式後點格。按 ] 或點「配鍵」換鍵或選道具。預設 F1～F4 是藥包、罐頭、水和騎乘。按反引號或點頁碼切換三列。按 - 開裝備，按 = 開製作。正式遊戲把設定存在目前瀏覽器。

### v0.110.0 工作台批量拆解家具

[家具拆解試玩](https://alfonso9527.github.io/SurvivalWorld/?training=living&start=recycle&v=0.110.0) · [多人內測](https://alfonso9527.github.io/SurvivalWorld/?beta=1&v=0.110.0)

回到電梯，在工作台旁按 X 或打開「製作工坊」，點「批量拆解家具」。勾選倉庫家具、輸入數量，或點「每種留 1 件」。預覽木材和零件，確認後才會拆解。試玩有 22 件收納家具，重整可重來，不影響正式存檔。

### v0.109.0 好友世界共闖

[多人內測](https://alfonso9527.github.io/SurvivalWorld/?beta=1&v=0.109.0) · [連線、結算與限制](docs/BETA.md)

副本外按 B 開背包、C 看角色、V 配技能、G 看地圖、Esc 開多人選單。手機可點「功能」。開選單時世界繼續運作，角色仍會受傷。個人裝備、消耗與購物記在自己身上，右上「共闖」管理隊伍和主人電梯的操作權限。

主人切換分頁時，隊友可以繼續行動。共闖期間切頁不會暫停戰鬥或倒數，請先回安全處。主人仍需保持遊戲開啟。

1. 互加好友，兩人都空手回到各自電梯。主人在「好友」開放來訪，再按「開放共闖」。
2. 好友按「更新」，在主人旁點「一起闖關」。原來的「傳送」仍可參觀上次同步的電梯。
3. 按 F 搬運，寵物回收和探索掉落全隊各得一份。全員空手回艙才能換樓。右上角「共闖」可呼叫隊友、分配權限或離開。
4. 到安全層公會三樓中央星門，主人選階，全員確認後一起打裝備。倒地後靠近按 E 救援，限 30 秒。全員倒地立即結算死亡，主人死亡即關房。

### v0.107.0 自動進艙、造反反擊與好友來訪

[敲門進艙](https://alfonso9527.github.io/SurvivalWorld/?training=horizon&panel=door&v=0.107.0) · [反擊造反者](https://alfonso9527.github.io/SurvivalWorld/?training=horizon&panel=quarters&v=0.107.0) · [低血量試演](https://alfonso9527.github.io/SurvivalWorld/?training=horizon&panel=lethal&v=0.107.0) · [多人內測](https://alfonso9527.github.io/SurvivalWorld/?beta=1&v=0.107.0)

- 點「敲門」，聽到「請進」會自動走入艙內。等黑幕消失即可交談。離開後要再敲門。
- 兩個造反試演都要點兩次「快轉一天」。第二次後立刻按住 J 或普攻鍵可反擊，跳開可閃避。低血量試演只有 8 點生命，沒有復活卡，站著不動可測試陣亡。上述試演不寫入正式存檔。
- 多人內測點「好友」，輸入對方的旅人編號，或從星港真人名單邀請。接受後就能私聊。空手回到自己的電梯，點好友旁的「傳送」到訪，點地面或按 A／D 走動、W／S 換層，按「回自己電梯」離開。

### v0.106.0 敲門拜訪與造反突襲

[敲門拜訪](https://alfonso9527.github.io/SurvivalWorld/?training=horizon&panel=door&v=0.106.0) · [突襲與搶物](https://alfonso9527.github.io/SurvivalWorld/?training=horizon&panel=quarters&v=0.106.0) · [高忠誠缺水](https://alfonso9527.github.io/SurvivalWorld/?training=horizon&panel=thirst&v=0.106.0)

- 點「敲門」，看到「請進」後會自動走進黑色艙房。進去才看得到住戶，點「交談」可聊天。走出房間會關門。值班或飢渴時可先在生活艙安排下班或補給。
- 突襲試演點兩次「快轉一天」會自動回到電梯。站著不動可觀察命中扣血。想閃避時，等「快跳開」出現再跳。事後到空艙看損失。
- 高忠誠缺水試演點三次快轉可測試渴死及安葬。試演不寫入正式存檔。

### v0.105.0 一艙一人與居民補給

[選艙與搬家](https://alfonso9527.github.io/SurvivalWorld/?training=horizon&panel=care&v=0.105.0) · [斷糧與造反](https://alfonso9527.github.io/SurvivalWorld/?training=horizon&panel=quarters&v=0.105.0) · [電梯內的艙門](https://alfonso9527.github.io/SurvivalWorld/?training=horizon&panel=door&v=0.105.0)

- 空手回電梯按 T → 生活艙 → 選擴建艙 → 搬入。每艙一人，舊居民等你安排。已入住的房間請先敲門。
- 每人實玩滿一小時吃一份罐頭、喝一份水。點餐櫃補給，食水充足會逐日提高忠誠。離線不扣。
- 獨立試演可快轉一天。造反會自動回到電梯，另有高忠誠缺水試演。重整重試，不寫入正式進度。

### v0.104.0 農牧搬移與居民生活艙

[農牧搬移](https://alfonso9527.github.io/SurvivalWorld/?training=farm&panel=farm&v=0.104.0) · [自由建造](https://alfonso9527.github.io/SurvivalWorld/?training=farm&panel=build&v=0.104.0) · [擴建艙入口](https://alfonso9527.github.io/SurvivalWorld/?training=horizon&panel=door&v=0.104.0) · [居民生活艙](https://alfonso9527.github.io/SurvivalWorld/?training=horizon&panel=quarters&v=0.104.0)

試玩使用獨立角色，不寫入正式進度。

- 就職後回電梯，按 T 進「種植與養殖」，點已建場地選左右或目的艙。也能按 N 在自由建造拖曳，選樓層後按「套用位置」。遇到同類設施可交換。
- 有居民後，空手回電梯點「生活艙」或按 T 進入。入住方式已依 v0.105.0 更新。下班會停止原有工作，先確認再操作。

### v0.103.0 圖像選單

[技能配鍵](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=6&panel=arts&v=0.103.0) · [任務日誌](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=6&panel=course&v=0.103.0) · [街區地圖](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=6&panel=map&v=0.103.0) · [餐飲](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=6&panel=provisions&v=0.103.0) · [天賦](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=6&panel=talents&v=0.103.0)

這些連結使用第六層練習角色，不影響正式存檔。點招式圖卡再選按鍵，回到場上看快捷列的圖案。任務日誌會標出下一步，地圖下方有圖例。

### v0.102.0 小叮帶路

[創角與第一層](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=1&v=0.102.0) · [第二層試用七個職業](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=2&v=0.102.0) · [第三層幫小禾打包](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=3&v=0.102.0)

三個連結都是獨立試演，不寫入正式角色。初次遊玩先跟著小叮搬家具，選職前可以試按 J、K、L 或觸控按鈕。第三層點頭像下方的飲食列可以試吃。創角或前三層暫停時，可切換「小叮帶路」「完整介面」「略過教學」。手機在「功能」裡找「更多」。

### v0.101.2 左上角角色資訊

頭像右側第一行顯示名字與電梯幣，第二行顯示等級和職業。底部保留經驗條。手機收起功能選單仍可看餘額。超過六位數時用萬、億、兆縮寫，完整金額可在背包或商店查看。

[試看鐵匠鋪的 25 枚電梯幣](https://alfonso9527.github.io/SurvivalWorld/?training=haven&start=forge&v=0.101.2) · [試看九階死靈君王](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&job=reaper&march=small&v=0.101.2)

### v0.101.1 首次開啟與內測登入

[多人內測](https://alfonso9527.github.io/SurvivalWorld/?beta=1) 可先填帳號，遊戲在背景下載。[單機試玩](https://alfonso9527.github.io/SurvivalWorld/) 與內測都會顯示載入進度。下載失敗時可按「重新載入」。若仍無法進入，請回報畫面上的 SW 錯誤碼、版本與瀏覽器，保留網站資料及存檔。

### v0.101.0 請神使五神造型與普攻

[孫悟空](https://alfonso9527.github.io/SurvivalWorld/?training=adam&job=medium&mode=boss&god=wukong&form=3&v=0.101.0) · [楊戩](https://alfonso9527.github.io/SurvivalWorld/?training=adam&job=medium&mode=boss&god=yang&form=3&v=0.101.0) · [哪吒](https://alfonso9527.github.io/SurvivalWorld/?training=adam&job=medium&mode=boss&god=nezha&form=3&v=0.101.0) · [關羽](https://alfonso9527.github.io/SurvivalWorld/?training=adam&job=medium&mode=boss&god=guan&form=3&v=0.101.0) · [刑天](https://alfonso9527.github.io/SurvivalWorld/?training=adam&job=medium&mode=boss&god=xing&form=3&v=0.101.0)

五個入口皆以成神姿態試打亞當。按住 **J** 看普攻連段，關羽可蓄力後放開 **J**。要單看終結技，請重新開啟試玩後直接按 **O**，避免亞當先被擊倒。

### v0.100.0 七職技能演出與君王虛影

進入[君王真身試演](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=9&ride=4&v=0.100.0)，按 **5** 下座、再按一次回座。下座後的背景君王沿用真身的白髮、金冠和重甲。進入[步行試戰](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=9&v=0.100.0)，按 **O** 看萬界歸墟開啟冥門、巨劍落地。

| 試演 | 操作 |
|---|---|
| [刀客](https://alfonso9527.github.io/SurvivalWorld/?training=blade&start=dojo&build=full&tier=9&v=0.100.0) | O 終焉 |
| [弓箭手](https://alfonso9527.github.io/SurvivalWorld/?training=archer&tier=9&v=0.100.0) | K 集滿箭意，O 射日 |
| [刺客](https://alfonso9527.github.io/SurvivalWorld/?training=assassin&tier=9&v=0.100.0) | I 後按住 J 命中，再按 O 死亡名單 |
| [噬血者](https://alfonso9527.github.io/SurvivalWorld/?training=blood&tier=9&v=0.100.0) | O 血月降臨 |
| [召喚師](https://alfonso9527.github.io/SurvivalWorld/?training=summoner&tier=9&ride=-1&fight=1&v=0.100.0) | 上方選擇萬靈歸一，按 U 施放 |
| [請神使](https://alfonso9527.github.io/SurvivalWorld/?training=adam&job=medium&mode=boss&god=yang&form=3&v=0.100.0) | 成神後按 O，預選二郎神 |

### v0.99.0 七武御座與七職攻擊演出

[骸骨抬轎](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=7&ride=1&v=0.99.0) · [浮空王座](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=7&ride=3&v=0.99.0) · [君王真身試戰](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=9&ride=4&fight=1&v=0.99.0) · [噬血者](https://alfonso9527.github.io/SurvivalWorld/?training=blood&tier=9&v=0.99.0)

君王空手端坐，七件武器浮在身後。按 **J** 看七武依序出擊，**4** 切換先鋒，**5** 上下座。即使場上沒有敵人也能看空揮。噬血者九階按 **K** 展開始祖真身，再按 **L** 進入血之國度。七職的出手動作和命中效果都已更新。

### v0.98.1 御座代行攻擊

[七階御座試戰](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=7&ride=3&fight=1&v=0.98.1) · [九階君王真身試戰](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=9&ride=4&fight=1&v=0.98.1)

君王上座後空手端坐，左右扶手的晶石分別迎擊兩側敵人。按 J 普攻，按 4 切換御座武裝，按 5 下座恢復手持。可按 H 到「君王御座」切換外觀。

### v0.98.0 契約騎乘與君王真身

[騎應龍](https://alfonso9527.github.io/SurvivalWorld/?training=summoner&tier=9&ride=10&v=0.98.0) · [七階御座](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=7&ride=1&v=0.98.0) · [君王真身](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=9&ride=4&v=0.98.0) · [巨劍試戰](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=9&ride=4&fight=1&v=0.98.0)

- 試演與正式存檔隔離。召喚師可在「萬靈契約」召喚夥伴並指定騎乘，按 5 上下騎。按住空白鍵或 W 升空，放開懸停，按 S 或 ↓ 下降。鳳凰與應龍可飛行。
- 死靈君王七階按 H 開「君王御座」，九階從亡靈庫移入素材，選「君王真身」。按 2 出征、3 收回，5 上下座。真身依投入的亡靈槽數成長，融合時釋放玩家槽位。普通、精英在真身崩解時永久消失，首領需先復活再重新融合。
- 試演網址的 `ride` 對應契約獸 0～10 或御座 1～4。加上 `&fight=1` 保留試演敵人。切換階級或按重試會回到原有職業試演。

### v0.97.0 萬界航站

[航站試演，不存檔](https://alfonso9527.github.io/SurvivalWorld/?training=horizon&v=0.97.0) · [單機](https://alfonso9527.github.io/SurvivalWorld/?v=0.97.0) · [多人內測](https://alfonso9527.github.io/SurvivalWorld/?beta=1&v=0.97.0)

- 試演從 21F 開始。接回機械師陸燈，在「建設」選 2F、陸燈和機廠，再到「研究」開發耐熱機床。從「航誌」可親訪 19F，或委託派隊。用「參觀」試走自己的電梯。
- 一般存檔就職且到過 11F 後，按 0 或從功能選單開啟航站。沿主街找光柱，15F 起每五層挑戰三座光柱。每層只能選一次接人或採樣，探索兩個新站後會收到回訊。
- 空手回艙可加蓋、派工，向商隊買賣及交貨。玩家掛單與開放參觀限內測，詳見 [內測說明](docs/BETA.md)。
- 選單上方直接切換常用頁。窄螢幕可左右滑動，滑鼠可滾輪切換可見範圍。按 B 搜尋背包與倉庫，清空搜尋後恢復全部品項。手機按住方向鍵滑到另一側可直接轉身。

### v0.96.7 遊戲內收件夾

- [登入內測](https://alfonso9527.github.io/SurvivalWorld/?beta=1&v=0.96.7)後開始或繼續探索，點遊戲右上角的金色信封。紅色數字代表未讀信件數。讀完信後若還有附件，信封會顯示金色「領」。開信後按「領取附件」才會入帳。

### v0.96.6 原初感染者・亞當

- [挑戰亞當](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&job=reaper&march=small&v=0.96.6) · [狂暴外觀](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&phase=9&march=small&v=0.96.6) · [亡靈亞當出征](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=army&march=small&v=0.96.6)。本體帶有赤紅病毒核心和異變巨爪，隨生命降低長出更多骨刃。契約體為冰藍色。技能、預警、命中範圍和收服機率不變。

### v0.96.5 亞當收服機率

- 死靈君王本人或軍團拿到尾刀後，每次呼喊的成功率等於本輪個人有效傷害 ÷ 亞當最大生命，最高 100%。按 1 呼喊或按 H 查看機率，每隻最多三次，預留 20,000 槽。
- [試演 39% 傷害占比](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=call&chance=normal&phase=39&march=small&v=0.96.5) · [試演 100% 傷害占比](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=call&chance=normal&phase=100&march=small&v=0.96.5)。試演可換個人傷害占比，選「一般」套用正式機率。

### v0.96.4 坐騎比例與神龍飛行

- [試騎 11 款坐騎](https://alfonso9527.github.io/SurvivalWorld/?training=worlds&world=outbreak&partners=1&v=0.96.4)。在商店的夥伴頁用試演幣購入後裝備，關閉選單觀察。各款依身形放大約 28%～38%。蒼穹神龍以頭頸帶動滑翔，尾根和尾穗稍後跟上，角色盤坐於鞍座。

### v0.96.3 蒼穹神龍連續飛行動畫

- [試騎神龍](https://alfonso9527.github.io/SurvivalWorld/?training=worlds&world=outbreak&partners=1&v=0.96.3)：待機、飛行與下騎助戰皆有連續龍頭起伏、龍身波動、擺尾及收爪；移動時擺幅增加，盤腿角色維持貼合鞍位。不改數值及碰撞。

### v0.96.2 蒼穹神龍騰空

- [試騎神龍](https://alfonso9527.github.io/SurvivalWorld/?training=worlds&world=outbreak&partners=1&v=0.96.2)：使用試演幣購入蒼穹神龍並裝備，待機、移動、下騎助戰均保持離地騰空、四爪收攏，角色盤坐隨鞍位浮動。僅變更顯示，不改動跳躍、地形碰撞或技能數值。

### v0.96.1 坐騎盤腿坐姿

- [試騎坐騎](https://alfonso9527.github.io/SurvivalWorld/?training=worlds&world=outbreak&partners=1&v=0.96.1)：十一款坐騎上的角色改用收攏雙膝、鞋尖交疊的盤腿坐姿。左右轉向、移動及跳躍保留騎乘坐姿，下騎回到原動作。角色屬性、坐騎能力與進度不變。

### v0.96.0 內測信件與贈禮

- 收件夾可查看所有信件或只看待領禮物。入口位置見上方 v0.96.7 說明。
- 管理員在「內測管理 · 送禮與玩家 → 贈送禮物」選擇帳號，填寫主旨、內容，搜尋並加入附件，再核對寄出。詳見[管理與領件說明](docs/BETA.md#贈送禮物)。

### v0.95.1 寵物與坐騎新造型

- 18 隻寵物與 11 隻坐騎換上專屬造型。在商店或裝備頁點圖放大，再點一次收合。看看鑑寶狐的單片眼鏡、鋼鐵獵鷹的機翼和蒼穹神龍的長鬚。已持有的夥伴會直接換裝，無需重買。

- [進入邀請制內測](https://alfonso9527.github.io/SurvivalWorld/?beta=1&v=0.96.0)。選職後開啟「商店 → 夥伴」，選物品、裝備、搬運寵物各一隻，再選一隻助戰或傳送坐騎。購入後按「裝備」，可從裝備頁調整工作、下騎、傳送及復活。
- 走到任一安全層的鐵匠鋪或交易市場，按 E 選「批量出售」。可勾選背包與倉庫的不同品項，直接輸入數量，預覽整單後確認。穿戴品不上架，鎖定同款可保護備品。在電梯安置工作台後，製作頁另可拆解裝備。
- [試買夥伴與批售](https://alfonso9527.github.io/SurvivalWorld/?training=haven&start=bazaar&partners=1&v=0.96.0)　[試騎、戰鬥與搬運](https://alfonso9527.github.io/SurvivalWorld/?training=worlds&world=outbreak&partners=1&v=0.96.0)。兩個試演各提供 20 萬枚試演幣和末日都市座標，重新載入重置。試演不讀寫正式角色。野外試演先按 E 開門，搬運寵物預設手動指定，可切成自動搬運。
- 第九層委託和生存筆記有操作提醒。角色永久死亡會失去全部夥伴。坐騎復活卡與角色復活卡分開計算。真人交易、私人世界與傳送至其他玩家尚未開放。

### v0.94.1 每座安全層都能購買復活卡

- 到 **任一安全層（11、21、31 樓等）的交易市場** 找梨安，復活卡每張 1,000 電梯幣，不限張數。死亡時自動消耗隨身 1 張，10 秒後原角色在電梯內復活，裝備和整個背包保留。倉庫內的卡可繼承，外出前記得領取。身上沒卡仍會永久死亡。
- 商店的「道具」與「素材」共 82 款。家具和設備先入背包，回艙按 B 存入倉庫，再取出搬放。普通裝備可在「我的裝備」穿戴。寵物與坐騎於 v0.95.0 開放購買和使用。
- [在 21 樓試買復活卡](https://alfonso9527.github.io/SurvivalWorld/?training=haven&start=bazaar&revive=1&floor=21&v=0.94.1)。試演提供 3,000 枚電梯幣。買兩張後按「繼續遊戲」和「模擬死亡」，等 10 秒即可在電梯內檢查剩下的一張。試演不讀寫正式存檔。

### v0.93.0 亞當追擊與整批購買

- [內測共鬥](https://alfonso9527.github.io/SurvivalWorld/?beta=1)的亞當會追擊本輪仍在場、累積有效傷害最高的玩家。寄生孢子與感染爆裂隨機點名其他人，脊刺穿心與巨臂處決找距離最遠的人。落點在起手時固定，看到紅區就能閃避。
- 點「商店 → 道具或素材 → 購買」，輸入份數或按「最多」，看清總額與餘額再確認。超市、醫院、解毒劑、九階體驗卡與星港交易也能輸入數量。
- [用 200 枚試演幣試買](https://alfonso9527.github.io/SurvivalWorld/?training=haven&start=bazaar&v=0.93.0)。關閉交易市場後打開商店，買 125 瓶飲用水會花 125 幣，剩 75 幣。試演不影響正式存檔。

### v0.92.0 跨世界聊天與購物入包

- [內測](https://alfonso9527.github.io/SurvivalWorld/?beta=1)第一次到公會四樓開啟真人頻道後，在電梯、一般世界、支線或副本也能聊天。按 **Enter** 或點 **真人旁的＋** 展開。離開星港會保留草稿和收到的訊息。
- 商店、安全層和星港買入的道具與素材直接放進**隨身背包**。倉庫滿了也能買。回電梯按 **B** 可存入倉庫，讓下一位角色繼承。
- [試買道具](https://alfonso9527.github.io/SurvivalWorld/?training=haven&start=bazaar)可用試演提供的 200 電梯幣開啟商店買水，不影響正式存檔。

### v0.91.0 亞當討伐經驗與聊天重連

[登入邀請制內測](https://alfonso9527.github.io/SurvivalWorld/?beta=1) · [試打亞當](https://alfonso9527.github.io/SurvivalWorld/?training=adam&job=blade&mode=boss) · [查看 3 億傷害試演戰報](https://alfonso9527.github.io/SurvivalWorld/?training=adam&job=reaper&mode=call)

- 亞當倒下時，個人實際打掉多少 HP 就領多少經驗。打掉 500 萬 HP 可得 500 萬 EXP。點亞當血條或重生倒數查看戰報。試演進度與正式帳號分開。
- 真人聊天斷線會自動重連，也可按「重連」。同一次造訪可補收最近 10 分鐘內最多 60 則訊息。恢復後再按「送出」發送草稿。

### v0.90.1 請神使的 O 技能與送神

[登入邀請制內測](https://alfonso9527.github.io/SurvivalWorld/?beta=1) · [五神與 3,000 香火試演](https://alfonso9527.github.io/SurvivalWorld/?training=rift&job=medium&start=incense)

- 請神使降神時按 **O** 放神明大招，按 **9** 或點神明列的「送神」回到凡人。此時按字母 **O** 或點第五技能格即可「燒香拜佛」。剩 12.3 秒需 130 香火，付足才會清除五神共用的請神冷卻。再次請神另需 100 香火。
- 已在凡人 O 自訂配招的玩家，按 **V** 可卸下該格招式，恢復「燒香拜佛」。也可以保留配招，直接從萬神錄抵扣。
- 試演中關閉選單，按 **8** 成神、**9** 送神，再按 **O**。試演沿用正式扣費，不寫入正式進度。
- **切換分頁不會暫停。** 遊玩中離開分頁會放開方向與攻擊鍵，怪物、技能冷卻、飢渴與世界崩塌仍繼續。離開前請先回到安全處。單人區域可按 Esc 手動暫停，多人同場仍會受傷。

### v0.89.0 圖示背包與電梯倉庫

[登入邀請制內測](https://alfonso9527.github.io/SurvivalWorld/?beta=1) · [獨立倉庫試演](https://alfonso9527.github.io/SurvivalWorld/?training=living&start=bag&stacks=1)

- 回電梯按 **B**。滑鼠移到圖示或用鍵盤聚焦，可查看用途、數量和保鮮度。手機先點物品看說明，再按操作鍵。
- 同一種物品每格最多 99 件。試演中倉庫有 98 份木材，選「整組」依次存入 99 份和剩下的 3 份，會看到三格，分別為 99、99、2。
- 倉庫起始 12 格。沒有空格時仍能補滿同類物品。就職後可在背包下方按「＋ 擴倉」，確認材料後增加 12 格，擴建次數不限。
- 「存物資」收好散裝飲食和材料。裝備、星印、九階體驗卡等請點選存入，穿戴中的裝備和星印須先卸下。**已入倉的物品可由下一位角色領回**，隨身和穿戴中的物品會隨角色死亡失去。

### v0.88.0 九格合成台與配方簿

[直接試做工作台](https://alfonso9527.github.io/SurvivalWorld/?training=living&start=craft)　試演備有四種材料，重新整理可重來，不寫入正式帳號。

1. 就職後點功能列「製作」。手機先點「功能」。也能從背包或電梯管理進入。
2. 選「清空」，在相鄰兩格各放一份木材，正下方各放一份零件。可以拖曳，也可以先點材料再點格子。上下兩排對調會變成壁爐配方。
3. 也可以點配方簿自動排好。預覽和清空都不扣料。確認「製作並搬起」後，找空位按 **F** 或點「放下」安置工作台，便能合成裝備與電器。
4. 按 **B** 可存取材料、吃喝或急救。按 **T** 可在「建設」整理家具、在「日常」洗衣烹飪、在「探索」回訪樓層。料理和電梯擴建保留原本的操作。

### v0.87.1 多人世界切換分頁

[內測](https://alfonso9527.github.io/SurvivalWorld/?beta=1)的公會四樓星港和病毒原點保持連線時，切換分頁會放開方向鍵與攻擊鍵，回來即可操作。按 Esc 或點右上角的三條線可開啟多人選單。**切頁、看戰報和整理背包時，亞當仍能擊殺角色。** 暫離前請用回程信標回到電梯。單人區域可手動暫停，切頁規則已於 v0.90.0 更新。

### v0.87.0 公開暱稱

在[內測入口](https://alfonso9527.github.io/SurvivalWorld/?beta=1)註冊時可填公開暱稱，舊帳號登入後也能設定。遊戲內打開「選單 → 雲端帳號 → 更改暱稱」即可改名。真人聊天和在線名單會顯示「暱稱 #旅人編號」，同名時請核對編號。留空就沿用旅人編號。請用原帳號登入。

### v0.86.0 全服共鬥亞當

從[雲端內測](https://alfonso9527.github.io/SurvivalWorld/?beta=1)登入，先搭電梯到殭屍都市並出艙。到任一安全層的公會四樓，從外界之門進末日都市，一路往右走到「病毒原點」。已到過的角色可直達。不同樓層的玩家都能看見彼此，一起打同一隻亞當。點血條看全服貢獻榜，尾刀後全服等 10 分鐘，離線照計。單機和試演使用獨立戰況。

[亞當尾刀試玩](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=last&march=small&v=0.85.1)　按「開始討伐」後長按 J，擊殺後點上方倒數查看戰報。獨立試玩不寫入正式帳號。

### v0.85.0 白露的衛生課

[第五層領設備](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=5&v=0.85.0) · [第二層選職練招](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=2&v=0.85.0) · [第十一層送信](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=11&v=0.85.0) 均為獨立試演，不影響帳號。

- 第五層找白露接任務，每座電梯可得滾筒洗衣機、淋浴間各一台。若空間不足，回艙開「自由建造」從收納擺放。舊進度已接單或已完成，可在「電梯管理 → 使用生活設備」補領。
- 先清掉附近的怪物再取醫療箱。回艙用任務材料調藥後，可直接練習清潔。兩台各附一次用水，洗衣另附首次用電。已乾淨可保留下次再用，不影響交件。
- 前十層接單和日誌都有步驟清單，第二層依職業與現用按鍵提示。第十一層把介紹信交給星野，沿指引探索公會四層。

### v0.87.0 邀請制內測

[內測登入與註冊](https://alfonso9527.github.io/SurvivalWorld/?beta=1) · [單機試玩](https://alfonso9527.github.io/SurvivalWorld/)

- 和朋友各用一個內測帳號，到任一安全層的電梯公會，在三樓最右側按 E 上四樓。不同安全層共用星港市集，在迎星廣場就能看見對方。點「在線」人數查看公開暱稱、旅人編號、職業、等級及所在街區。
- 「真人」是共用聊天頻道，按 Enter 或點輸入框發話。離開四樓，進入單人場景仍可展開聊天。人機詢價請切到「人機」，真人可在病毒原點共同討伐亞當，尚未開放真人交易。[連線與隱私說明](docs/BETA.md#星港真人聊天)
- 內測成功同步後，換樓等重要進度會自動備份。進度異常時請停止遊玩，記下帳號、樓層和發生時間，向管理員申請[存檔救援](docs/BETA.md#存檔備份與還原)。正常永久死亡規則不變。
- 內測請選「邀請註冊」，填寫帳號、密碼、確認密碼和一次性邀請碼，可選填公開暱稱。之後用帳號及密碼登入，不需要 Google 或信箱。帳號不分英文大小寫，重複時請換一個名稱。
- 帳號限 3～20 字，以英文字母開頭，可加數字與底線。新密碼限 6～72 字，可用半形英文字母、數字與符號，不含空格。舊帳號可用原密碼登入。
- 變更密碼可在登入後的帳號頁、遊戲內「雲端帳號」或管理後台操作。忘記密碼時，請用當初收到邀請碼的 Discord 帳號私訊管理員，取得重設碼後在登入頁按「忘記密碼」。管理員發放前請先登記收件人的 DC ID。
- 內測與單機角色分開。內測換樓自動存檔，每個帳號同時限一台登入。換機時請讓舊裝置保持連線，它會同步並登出。若系統已確認舊裝置離線，可立即核對儲存時間並確認接管。沒有雲端存檔時會另外提醒。未上傳的進度無法帶到新裝置。關機前可用「雲端帳號 → 同步並登出」。
- 管理員登入後選「內測管理 · 送禮與玩家」，可建立、重新複製或撤銷未使用的邀請碼。可停用、恢復一般玩家，也可輸入完整帳號後永久刪除該帳號和雲端進度。「監控」可查在線人數、玩家總數、存檔、資料庫容量與本月流量估算。用量達參考額度八成時後台會顯示警告。請勿公開管理員邀請碼。[內測操作與部署](docs/BETA.md)

### v0.82.2 弓箭手萬箭歸宗

[弓箭手挑戰亞當](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&job=archer&v=0.82.2) · [九階射場](https://alfonso9527.github.io/SurvivalWorld/?training=archer&tier=9&build=full&v=0.82.2)

- 從零箭意按 K「萬箭歸宗」，補滿自身 10,000 箭意，並給場上每名可標記的敵人掛滿留矢。試打角色已學會「神之留矢」，每名敵人各有 10,000 支。
- 看到 O 顯示「留矢 100%」就能按下「射日」，分九輪引爆。無須先普攻或召影。自身箭意已滿、敵人留矢未滿時也可使用 K。

### v0.81.0 刀客七影與終焉

[刀客挑戰亞當](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&job=blade&v=0.81.0) · [九階練習場](https://alfonso9527.github.io/SurvivalWorld/?training=blade&tier=9&build=full&start=dojo&v=0.81.0)

- 在亞當試打畫面直接按 K 或點「流影裂空」召出七影，再按同招可與金色箭頭指向的殘影換位。等上一套連招結束再接 J 疾風連牙，最後按 I 終式・寂滅引爆刀痕。
- 想看七影時停，可以直接按 O 終焉。施放時消耗全部劍心與 MP。收刀時，每點起手劍心另外扣掉各目標生命上限的 1%。試打角色起手有 100 劍心。
- 舊角色保留原本的配置。已學齊九階六招的刀客可在技能頁切到九階並套用連招。

### v0.80.0 四位神明的連招

[楊戩](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&job=medium&god=yang&form=3&v=0.80.0) · [哪吒](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&job=medium&god=nezha&form=3&v=0.80.0) · [關羽](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&job=medium&god=guan&form=3&v=0.80.0) · [刑天](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&job=medium&god=xing&form=3&v=0.80.0) · [持續練招](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=medium&god=yang&form=3&loop=1&v=0.80.0)

上方連結直接以成神境界挑戰滿血亞當。第一招就能開戰，手機點同名技能。按「試玩設定」可另選神明與境界。按 V 展開「技能與權柄」查看當前境界的五個被動。

| 神明 | 建議順序 | 何時收尾 |
|---|---|---|
| 楊戩 | K → I → L → U → O | 天眼開後讓分身、哮天犬追擊，等天印滿 24 層再放天罰神光。 |
| 哪吒 | L → K → I → U → O | 先用混天綾綁住敵人，九瓣全亮後穿雲並引爆火蓮。 |
| 關羽 | K → L → U → I → O | 騎赤兔時接拖刀計。等回斬命中、三顆龍魂亮起再收刀。 |
| 刑天 | U → L → I → K → O | 戰吼後用衝撞與旋斧快速疊戰意，巨斧落下後可繼續累積。 |

持續練招可用 1～5 換神、6～8 換境界、9 送神。新被動的數值供試玩，正式遊戲沿用原本的面具收錄條件、香火消耗與冷卻。

### v0.79.0 齊天大聖

[成神挑戰亞當](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&job=medium&god=wukong&form=3&v=0.79.0) · [演神挑戰亞當](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&job=medium&god=wukong&form=1&v=0.79.0) · [持續練招](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=medium&god=wukong&form=3&loop=1&v=0.79.0)

想看神針落地，進入滿血討伐後直接按 **I 定海一棒**，手機點同名技能。重新整理後直接按 **O 法天象地・大鬧天宮** 看群猴合擊。按「開始討伐」會讓分身自動出手，亞當可能在第一秒就倒下。想多打幾輪可選持續練招。

演神由零隻開始，命中或按 L 補分身。成神自帶 72 隻，L 改為群猴亂舞。U 定身後接 J，觀察血條上方的鬥戰層數。按 V 看萬神錄。原本配好「七十二變」的欄位和冷卻會沿用到「定海一棒」。

### v0.78.2 生命百分比傷害

[召喚師挑戰亞當](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&job=summoner&v=0.78.2) · [請神使挑戰亞當](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&job=medium&v=0.78.2)

點「開始討伐」。召喚師按 O 解放，應龍的天地裁決每層龍印扣 2.5%，最多五層。對 3 億生命的亞當，四層扣 3,000 萬，五層扣 3,750 萬。普通攻擊與滿印追擊另外計算。

請神使按 6、7、8 切換境界。降神後，每段命中以場上敵人最高生命上限的 0.2% 作為保底。打亞當時，原本打 20 萬會補到 60 萬，原本打 80 萬就維持 80 萬。

### v0.78.1 死靈君王 · 十王滿編

[挑戰滿血亞當](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&v=0.78.1) · [直接呼喊](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=call&v=0.78.1) · [亞當與十王出戰](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=army&v=0.78.1) · [副本試打](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=reaper&army=full&v=0.78.1) · [原有小隊](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&march=small&v=0.78.1)

- 末日都市試玩預設帶齊 0～9 階副本王，30,248 隻亡靈占滿 30,900 槽。按開始討伐就會自動追擊。按 H 可查看名單。試玩設定可切回小隊，九階練習場和副本試打也可選滿編。
- 想試收服可直接開呼喊練習。按 1 成功後，試玩戰豬讓出 20,000 槽。按 2 讓亞當和十王一起出征，共 10,249 隻。一般遊戲須自行締約及預留槽位。

### v0.78.0 末日都市與世界 BOSS 亞當

[滿血討伐](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=boss&v=0.78.0) · [尾刀練習](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=last&v=0.78.0) · [直接呼喊](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=call&v=0.78.0) · [亡靈試戰](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=army&phase=9&v=0.78.0) · [都市探索](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=city&v=0.78.0) · [四樓入口](https://alfonso9527.github.io/SurvivalWorld/?training=adam&mode=gate&v=0.78.0) · [一般遊戲](https://alfonso9527.github.io/SurvivalWorld/?v=0.78.0)

- 想試收服就選「尾刀練習」。按開始討伐後用 J 搶最後 1 HP，按 1 呼喊「臣服吧，亡靈」，2 讓軍團出征，H 開亡靈殿堂。手機可直接點上方的呼喊和亞當出征。出征後點「亡靈試戰」可重開一場對戰本體。
- 試玩設定可換七職業和指定亞當起始生命。亡靈試戰改為調整我方亞當。尾刀及呼喊練習預設必定回應，可切回一般機率。試玩只用記憶體，重開或套用設定會重置。
- 一般遊戲先搭電梯到「殭屍都市」踏出艙門。到安全層公會四樓星港，選外界之門。從營地向右走到街道盡頭按 E 深入，左端按 E 回上區。沒有電梯，按 R 或回程信標返回原層，受傷會中斷。
- 進入核心後可和三名本機人機討伐。看上方預警、紅色危險區及藍色避難區，點血條看戰報。死靈君王需親手或由軍團尾刀，離開前就地呼喊。每次依個人有效傷害占最大生命的比例判定，最多三次，預留 20,000 亡靈槽。一般遊戲仍會永久死亡。

### v0.77.0 公會四樓 · 星港市集

[直接逛四樓](https://alfonso9527.github.io/SurvivalWorld/?training=haven&start=plaza&v=0.77.0) · [從三樓上樓](https://alfonso9527.github.io/SurvivalWorld/?training=haven&start=plaza&stairs=1&v=0.77.0) · [一般遊戲](https://alfonso9527.github.io/SurvivalWorld/?v=0.77.0)

- 在安全層進入電梯公會，走到三樓副本大廳右端按 E。四樓有 5 個街區、5 位攤主和 10 位人機。往右逛、跳上天橋，或在星軌站按 E 到下一區，最後一站繞回廣場。廣場左側下樓。
- 聊天大廳進場自動開啟。內測請先切到「人機」。按 Enter 或點輸入框試試「收木材 2」「賣晶石 1」「換零件」「換裝備」。點回覆旁的「交易」或「10 人機」名單選人，也能在街上靠近對方按 E。確認才成交。人機依本機規則接話，現階段沒有真人連線。
- 試玩入口使用獨立的 0 階 1 級請神使，提供 120 電梯幣、材料和兩件 9 階裝備。可直接開裝備頁穿戴，重新整理重置，不影響一般遊戲。

### v0.76.0 請神冷卻與香火抵扣

[試用五神與 3,000 香火](https://alfonso9527.github.io/SurvivalWorld/?training=rift&job=medium&start=incense&v=0.76.0) · [一般遊戲](https://alfonso9527.github.io/SurvivalWorld/?v=0.76.0)

- 演神（扮演）冷卻 30 秒，化神 60 秒，成神 3 分鐘。五神共用，發動時開始計時，同一次請神採用過的最高境界。切換不會重算已等的時間或已付的香火。
- 按 V 進萬神錄，正式副本中按 V 或暫停。每 10 香火可抵 1 秒。可以減 1 秒、10 秒或一次抵到可負擔的上限。最後未滿 1 秒按 1 秒計。下次請神仍需 100 香火。
- 獨立試演可按成神，再點「清除冷卻」，按送神後即可重新請神。關閉選單才會自然倒數。試演不讀寫正式存檔，原七職試打仍免香火和請神冷卻。

### v0.75.0 雙塔裂隙

[七職獵場試演](https://alfonso9527.github.io/SurvivalWorld/?training=rift&v=0.75.0) · [刀客直達赤銅天爐](https://alfonso9527.github.io/SurvivalWorld/?training=rift&job=blade&zone=1&tier=0&go=1&v=0.75.0) · [一般遊戲](https://alfonso9527.github.io/SurvivalWorld/?v=0.75.0)

- 外出時短按空白鍵小跳、按住跳高，按 S 穿過單向平台。急停與轉向更快，普攻收招前可先按一次 J。
- 往右跳上西塔和東塔，在塔頂按 E 點燈。清掉兩隻精英後可啟動地面星門。想拿傳說品質，先跳到星門右上方取隱星。擊倒首領後在寶匣按 E 拿星印和星砂，按 C 進入裝備管理。
- 試演可按 Esc 重選職業、獵場階級與場地，重開即重置，不讀寫一般遊戲存檔。一般遊戲從 12 樓起，部分新開的探索世界會在主街出現入口。注意崩塌倒數，帶著本尊進入仍有永久死亡風險。

### v0.74.0 零號航線

[從第一站開始](https://alfonso9527.github.io/SurvivalWorld/?training=zero&v=0.74.0) · [跳到第一扇門](https://alfonso9527.github.io/SurvivalWorld/?training=zero&stage=6&core=eye&v=0.74.0) · [一般遊戲](https://alfonso9527.github.io/SurvivalWorld/?v=0.74.0)

- 正式遊戲完成選職、到過 11F 後，空手回到有電的電梯，按 **T → 零號航線**，免費選擇第一枚進化核心。機械能自動迎擊，生命增加護盾，空間能跳得更高，魔法強化脈衝，神秘能免費干涉規則。
- 在新樓層累積核心收益，最高層數達 11、14、18、21、25、31 時依序接通六站。先讀禁令，再派分身。按 **A、D** 移動、**空白鍵** 跳躍、**J** 發出脈衝，到光柱按 **E** 接通，手機可同時按住多鍵。三處接通後與對方交涉，援助、交換與掠奪會影響信任、追兵和結局。
- 「本層世界規則」可增減或替換目前探索世界的公開規則，每個世界只有一次機會。航線由電梯繼承。副本傷害、職業和一般樓層順序維持原設定。
- 試演只用記憶體，重新整理會重置。「跳站試演」保留所選核心並假設前站皆選第一項，方便查看後段。這版為單機 NPC 故事，所有新增數值暫供試玩。

### v0.73.0 副本傷害與首領生命

[九階召喚師跨階試打](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=summoner&v=0.73.0) · [公會星門試演](https://alfonso9527.github.io/SurvivalWorld/?training=raid&tier=9&v=0.73.0)

- 在七職試打的「首領」欄切換 0 階終鐘守衛與 9 階零號司梯者，保留同一名角色與配裝。副本取消每秒傷害壓縮、職業及關卡換算與刀客合招折算。護盾、鏡像、破綻、冰凍與技能本身的條件仍生效。
- 十位首領改採各階固定試玩生命，允許直接擊倒。紀錄只計實扣血量，不足一秒的成績顯示至小數第三位。完整血量和實測見[首領戰](docs/BOSS.md)。

### v0.72.0 電梯異變與隨機事件

[試玩活著的電梯](https://alfonso9527.github.io/SurvivalWorld/?training=signals&event=heart&v=0.72.0) · [探索不存在的樓層](https://alfonso9527.github.io/SurvivalWorld/?training=signals&event=minus&v=0.72.0) · [救援少女](https://alfonso9527.github.io/SurvivalWorld/?training=signals&event=rescue&v=0.72.0)

- 試演不寫入正式存檔。可在通訊頁切換 11 個情境或重試，切換會重開試演。選擇「開啟負樓層投影」後，沿艙內底層依序往左、右、中間走，點訊號收取報酬。
- 正式遊戲從第 12 層起，主動前往新的普通樓層有機會收到異常訊號。按 **Y**、點場景訊號，或從 **T → 電梯異常訊號** 查看。空手回艙處理，前往新樓前記得完成並結算。
- 入侵者能造成永久死亡。活電梯吃下罐頭只會甦醒，需要另外確認才會永久共生，之後換到新樓能自動修門。機率、報酬與時間均為試玩暫定值。

### v0.71.1 修正攻擊時多出的佩劍

[請神使 · 凡人試打](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=medium&god=wukong&form=0&loop=1&v=0.71.1) · [召喚師試打](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=summoner&v=0.71.1)

按「開始試打」後長按 **J** 或手機普攻鍵。請神使凡人只揮動借來的神兵，召喚師以契書和法印攻擊。鋼鋒短劍與副本長刃仍提供裝備加成。

### v0.71.0 請神使 · 五神出招重製

[五神持續練招 · 成神開場](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=medium&god=wukong&form=3&loop=1&v=0.71.0) · [正式遊戲](https://alfonso9527.github.io/SurvivalWorld/?v=0.71.0)

- 按「開始試打」後，用 **1～5** 切換孫悟空、楊戩、哪吒、關羽、刑天。**6／7／8** 切境界，**9** 送神。手機可點生命條上方的選單和按鈕。
- 用 **J** 比較五把神兵的起手和收勢，關羽要按住再放開。**K、L、U、I、O** 施放神技，試試 **O** 的巨棍、天眼雷光、火蓮、青龍和裂地重斧。**M** 切換音效。
- 本體與神影先後出手。神影殘像與招式題字只供辨識，傷害、命中時間、境界與冷卻沿用前版。

### v0.70.0 請神使與萬神錄

[持續練招 · 五神自由切換](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=medium&god=wukong&form=1&loop=1&v=0.70.0) · [七職試打 · 直接試五神](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=medium&god=wukong&form=1&v=0.70.0) · [第二層選職試演](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=2&v=0.70.0) · [正式遊戲](https://alfonso9527.github.io/SurvivalWorld/?v=0.70.0)

- 想看完整招式可勾「持續練招」。每次擊破後首領立即補滿生命，技能和境界接著計時。按暫停結束或選 60 秒試打。取消勾選即可正常挑戰。
- 試打先點面具與境界，按「開始試打」。戰中按 **1～5** 依序換成孫悟空、楊戩、哪吒、關羽、刑天，按 **6／7／8** 切換演神、化神、成神，**9** 送神。手機點生命條上方的神明與按鈕。**J** 普攻，**K、L、U、I、O** 放招。戰中可以換神，免香火與請神冷卻，不動正式存檔。
- 正式遊戲完成首趟交貨並換樓後可直接選「請神使」。確認時隨機獲得一張面具。角色固定 0 階 1 級。按 **V** 打開萬神錄，查看試煉、供奉與技能。凡人能混搭收錄過的神兵及借招，降神時自動換上五招，送神恢復原配置。
- 正式請神最長 3 分鐘，五神的共用冷卻已於 v0.76.0 改為依境界計算。滿時間下演神、化神、成神各可維持 180、90、30 秒。切換境界會沿用剩餘時間，提前送神也要等冷卻。香火、消耗速度、試煉與傷害數字為暫定試玩值。

### v0.69.0 死靈君王開放一般選職

[直接體驗第二層選職](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=2&v=0.69.0) · [零階呼喊練習](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=0&v=0.69.0) · [正式遊戲](https://alfonso9527.github.io/SurvivalWorld/?v=0.69.0)

- 正式遊戲完成首趟搬運、交貨並換樓後，直接點「死靈君王」→「確認就職」→ 選分支。和其他五職一樣，無須抽選、討伐首領或取得信物。
- 出門找岑鋒接任務，長按 **J** 擊倒怪物，按 **1** 呼喊，成功後按 **2** 出征。**H** 可查看亡靈庫。選職試演和呼喊練習都不寫入正式存檔。
- 舊角色保留原職業、技能和軍團。已選其他職業仍可按 **V** 查看「冥界的低語」轉職進度。

### v0.68.1 恢復副本爆發傷害

[九階死靈君王滿編試打](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=reaper&army=full&v=0.68.1)。普通與深層星門都取消上版追加的減傷，可直接秒殺首領。勾選深層仍有閃避反擊加成。試打不改正式存檔。

### v0.68.0 星燈家園、回聲殘頁與深層星門

[星燈家園與救援](https://alfonso9527.github.io/SurvivalWorld/?training=outpost&v=0.68.0) · [失落天文台](https://alfonso9527.github.io/SurvivalWorld/?training=worlds&world=orbit&tier=3&start=room&v=0.68.0) · [六職業試打／滿編深層](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=reaper&army=full&deep=1&v=0.68.0)

三個入口都使用獨立試演。家園試演可先在空位安放一張收納床，讓江澤擔任技師。按繼續遊戲，按 E 開門，往右走到光柱，原地起跳落地。空手回艙按 G 選擇救人或解析。想直接觀星，進入天文台試演後按繼續遊戲，先往右校準鏡頭，8 秒內到左側接收星圖，兩處都按 E。

- 正式角色就職後，空手回電梯按 **T → 星燈家園**。按 A、D 或點選格子，設床、爐灶、工具台與觀測儀，安排居民工作。每次手動抵達新樓層都有產出。
- **12 樓起**在非安全層尋找主街回聲，靠近解讀。按 **G → 旅途圖鑑** 看殘頁、討伐、星印與歷代紀錄。完成四種不同回聲後，從家園與導航用二級導航前往失落天文台。
- 公會三樓可自選深層星門，成功閃避有 4 秒反擊機會，正式首勝點亮該階星印。體驗卡只給經驗。試打平台可換首領、四套九階裝備、亡靈編制，展開紀錄看各來源實際扣血。首領承傷試玩數據見 [首領戰](docs/BOSS.md)。

### v0.67.2 亡靈主動追擊

[零階呼喊與自動攻擊](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=0&v=0.67.2) · [六階首領軍團](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=6&v=0.67.2)

零階試演開場有三個殘魂。按 **1** 呼喊最近的殘魂，成功後按 **2** 出征，不用按 J。手機點「亡靈殿 → 臣服吧，亡靈 → 待命亡靈出征 → 返回戰場」。亡靈會追敵、施放生前招式、擊殺後換敵，沒有敵人時會拆附近的路障。按 **3** 撤回。試演不寫入正式進度。

### v0.67.1 九階君王虛影

[九階外觀預覽](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=9&start=aura&v=0.67.1) · [帶軍團試招](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=9&v=0.67.1) · [一般遊戲](https://alfonso9527.github.io/SurvivalWorld/)

- 九階死靈君王待機就有黑藍君王虛影、冥冠、冥火和足下雙層法陣。試演可按「外觀」收起軍團和目標，按「試招」重新進入戰鬥試演。兩者都不寫入正式存檔。
- 自 v0.69.0 起，首次選職可直接選死靈君王。已就職者按 V 或點技能配置查看轉職進度。同一角色累計擊敗 3 名首領，或從精英、首領取得冥王信物，即可接受召喚。正式副本計入，試打與體驗卡不計。
- 確認轉職會永久失去原職技能、職業資源與召喚物，保留等級、階級、天賦、裝備、分支與配點。

### v0.67.0 死靈君王與亡靈軍團

[零階呼喊](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=0&v=0.67.0) · [九階試招](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=9&v=0.67.0) · [滿編試演](https://alfonso9527.github.io/SurvivalWorld/?training=reaper&tier=9&army=full&v=0.67.0) · [六職試打](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=reaper&v=0.67.0)

- 試演不碰正式帳號。零階場已準備三個殘魂，先按 **1** 呼喊「臣服吧，亡靈」，成功後按 **2** 出征。按 **3** 撤回、**4** 換武器、**H** 開啟亡靈殿堂。觸控可用生命條上方的按鈕。**V** 可分階學習和配置技能。
- 九階場已派出小隊。建議先用 **L** 亡者國度減半維持費，再按 **K** 萬兵歸宗、**I** 君王審判，最後按 **O** 萬界歸墟。想改用死亡天災可進技能頁換鍵。滿編時若魔力歸零且收支相等，按 **3** 收兵回魔。
- 舊存檔已有的出生覺醒、冥王信物或首領討伐進度繼續有效。符合條件後按 **V** 確認轉職。原職技能與召喚物將永久失去，等級、配點、天賦與裝備保留。[完整技能](docs/CHARACTERS.md)與[試玩規則](docs/RULES.md)。

### v0.66.0 噬血者與血色王座

[零階上手](https://alfonso9527.github.io/SurvivalWorld/?training=blood&tier=0) · [九階演出](https://alfonso9527.github.io/SurvivalWorld/?training=blood&tier=9&v=0.66.0) · [五職業試打](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=blood) · [公會試血](https://alfonso9527.github.io/SurvivalWorld/?training=promotion&job=blood&tier=0) · [購卡試演](https://alfonso9527.github.io/SurvivalWorld/?training=haven&start=bazaar&job=blood)

- 正式角色第一趟交貨換樓後可選噬血者。沒有 MP，先按 **1** 或 **K** 獻血，靠近怪物按 **L** 噬咬，長按 **J** 揮爪。命中回復生命，溢出存入血池。**2** 或 **O** 可以回流。手機可按血池旁的兩個按鈕，換招後仍可操作。
- 九階滿技試招可按上方 **演出**，依序施放 **K** 始祖真身、**I** 血源解放、**L** 血之國度、**J** 血爪、**U** 萬血神兵與 **O** 血月降臨。想自己操作，按「停止」或手動出招即可接手。技能已經施放就會進入冷卻，可按「重試」重開試招。
- 只看血月可以直接按 **O**。看著月亮外圈亮滿十二顆寶石，下一聲響指就是終結。國度仍有效時，角色會重新坐回王座。按 **V** 可把「不死之身」換上快捷列。
- 試演資料與正式角色隔離。血池上限隨體質、裝備與階級成長。各階招式與暫定試玩數值見[角色表](docs/CHARACTERS.md)及[規則](docs/RULES.md)。

### v0.64.0 回訪樓層與購卡

[直接試玩 21 層回訪](https://alfonso9527.github.io/SurvivalWorld/?training=haven&start=return)。從回訪清單選 11 層或兩座一般世界。要試買卡，在安全層關閉選單，點上方「交易市場」。帶有 1,000 電梯幣，可以一次買 10 張，和正式進度分開。

正式角色就職後，回電梯、放下家具、關妥門，滿足最低停留時間後按 **T → 回訪樓層 → 選擇樓層**。點樓號按鈕直接出發，消耗 1 點驅動電力。原來的怪物、物資和搜索進度都會保留。限時世界離開後繼續按遊戲時間倒數，完全崩塌後移除。安全層與永不崩塌的世界可持續回訪。

**R 或「換樓」繼續最高樓層進度**。例如抵達 21 層再回 11 層，按 R 前往 22 層。若要回 21 層，從回訪清單選它。舊版存檔可回到過去的安全層，舊版已離開的一般世界沒有地圖紀錄。

### 九階體驗卡與副本選關

[從 11 層交易市場試玩](https://alfonso9527.github.io/SurvivalWorld/?training=haven&start=bazaar&job=assassin)。試演有 200 電梯幣，買卡後關閉商店，點上方「直達星門」。可切換四職重開試演，不影響正式存檔。

正式遊戲到 **任一安全層的交易市場** 找梨安，每張 **100 電梯幣**。用加減鍵、輸入張數或按「最多」，確認總價後按購買。進公會三樓星門後，先選 0～9 階的關卡，再選模式。

| 模式 | 角色能力 | 入場與獎勵 |
|---|---|---|
| 正式挑戰 | 原職業、技能和裝備 | 不扣卡。打贏取得該關的經驗、擊殺紀錄及地上裝備 |
| 九階體驗 | 本人等級、配點、天賦與裝備，暫借本職九階技能 | 可先調整 J、K、L、U、I、O。成功入場扣一張。打贏取得與正式挑戰相同的經驗，不掉裝備、不計擊殺，離場不退卡 |

通關經驗按所選副本階級計算。本人達到當階等級上限後，多出的經驗會先保留，轉階仍要到二樓挑戰。有未撿的裝備時，星門會先送你回原地。選關、換鍵和預覽都不扣卡。

### v0.62.1 四職選擇

此版首趟交貨並換樓後開放召喚師、刀客、弓箭手或刺客，後續擴充至六職。手機可先看各職打法，點選後展開技能及被動，按「確認就職」才會生效。已就職的舊角色保留原職業、技能、裝備和進度。

[體驗第二層選職](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=2) · [四職業試打](https://alfonso9527.github.io/SurvivalWorld/?training=compare)

### v0.62.0 刺客與四職業試打

- [死亡名單](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=assassin)　先按 **I** 死神契約、**L** 暗影天災，長按 **J** 追擊。**K** 融合分身，再按 **O** 消耗殺意。**U** 可隱身。
- [十二影衛](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=assassin&build=swarm)　按 **K** 召影，**I、U** 開契約與國度，長按 **J**。殺意滿 100 可按 **L** 讓影衛集火，再按 **O** 引爆。
- [連殺場](https://alfonso9527.github.io/SurvivalWorld/?training=assassin&tier=9&mode=chain)　先按 **K** 隱身，連按 **L** 瞬身背刺。每擊殺一隻就能立刻再次出招，也可用 **I** 連環暗殺。上方「重試」重開本場。
- [0～9 階試招](https://alfonso9527.github.io/SurvivalWorld/?training=assassin&tier=9)　上方切換階級與滿技／自行配點，按 **V** 查看技能樹和鍵位。以上試演均與正式存檔隔離。

正式角色完成首次搬運並換樓後可選刺客。0 階起擊殺便會刷新一般攻擊技能。「死亡名單」固定冷卻 30 秒。詳見[刺客技能表](docs/CHARACTERS.md)。

### v0.61.2 刀客「終焉」百倍收刀

在[九階試招場](https://alfonso9527.github.io/SurvivalWorld/?training=blade&start=dojo&tier=9&build=full)直接按 **O**。時停中五套合招各打出 10 倍傷害，亂斬 24 下後收刀，每個目標再承受全體時停總傷害的 **100 倍**。想挑戰首領，到[四職業試打](https://alfonso9527.github.io/SurvivalWorld/?training=compare)選「終焉混搭」，按 **J** 命中蓄劍心，再按 **O**。成績只計首領實際扣血。

### v0.61.1 召喚物攻擊力十倍試玩

[九階召喚師試打](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=summoner&build=burst)可先讓 11 隻夥伴自行攻擊，按 **K** 看契約面板，再按 **O** 施放萬靈附生、**U** 施放靈魂爆發。0～9 階召喚物的物攻和魔攻已調至原本的 10 倍。副本仍有減傷，面板基礎傷害和首領實際扣血會有差異。

### v0.61.0 三職試打配點與全部洗點

在[四職業試打](https://alfonso9527.github.io/SurvivalWorld/?training=compare)選好職業和技能預設，按 **C** 或點 **屬性配點**。每套預設各自保留配置。開打後不能改點，結束後展開試打紀錄可比較當場配點與傷害。試打分頁提供 1,000 枚模擬電梯幣，不影響正式存檔。

正式角色按 **C → 屬性配點 → 全部洗點**，將創角和升級投入的六項自由點一次退回。可以先重配，也能保留全部點數稍後再分。按 **確認洗點** 才扣 **10 電梯幣**。出生值、天賦、技能點與裝備都會保留。

- 加減按鈕可選每次 1、10、100 或 1,000 點，也可用「全加」分完剩餘點數。
- 分配尚未投入的點數免費。「重設本次配點」只撤回草稿。選「取消洗點」可回到洗點前的草稿。

### v0.60.0 刀客與弓箭手配點

到[刀客道場](https://alfonso9527.github.io/SurvivalWorld/?training=blade&start=dojo&tier=9&build=full)或[弓箭手射場](https://alfonso9527.github.io/SurvivalWorld/?training=archer&tier=9)，按 **C** 或點頭像 → **屬性配點**。先給刀客加力量，或給弓箭手加敏捷，觀察攻擊力與普攻速度預覽。按「重設本次配點」可撤回草稿，確認後才生效。試演可重開，與正式存檔隔離。

兩職的體質、智力和精神分別影響生命上限、魔力上限和自然回魔。前五項依投入的自由點計算，收益遞減，係數為[試玩值](docs/CHARACTERS.md)。幸運沿用原有規則。舊角色的投入自動生效。

### v0.59.2 弓箭手每箭 0.25 倍

本體每箭的基礎倍率調為 0.25。十二神影維持 50% 繼承，每支神影箭為本體攻擊力的 0.125 倍。射速、箭意與射日不變。在[四職業試打](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=archer)按 U 後長按 J，可以比較調整後的持續輸出。

### v0.59.1 弓箭手傷害調整

本體每箭的基礎倍率為 0.5。十二神影每道繼承 50% 攻擊力，每支神影箭的基礎倍率為 0.25。「神弓共鳴」隨十二神影生效，已學習者可重新使用原先投入的 45 SP。射速、箭意與「射日」公式維持原設定。

### v0.59.0 弓箭手與射日

[九階射場](https://alfonso9527.github.io/SurvivalWorld/?training=archer&tier=9) · [零階練習](https://alfonso9527.github.io/SurvivalWorld/?training=archer&tier=0) · [自行配點](https://alfonso9527.github.io/SurvivalWorld/?training=archer&tier=9&build=manual) · [四職業試打](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=archer)。射場和試打使用獨立角色，不會寫入正式存檔。

九階先按 **U** 召出十二神影，長按 **J** 走射，按 **I** 加開無限箭域。箭意從 0 開始，射一箭加 1，幻影和空射也算。按 **O** 花光當前箭意施放「射日」，不必等滿。滿值 10,000 時，每個標記的九日合計為攻擊力的 90,000 倍，重疊爆炸、燃燒及副本減傷另計。冷卻固定 30 秒。

正式角色完成首次搬運、換樓後可選弓箭手。點選敵人可指定目標，按 **V** 切換 0～9 階技能與配點。當階滿級後到公會二樓挑戰試弓。詳見[各階弓術](docs/CHARACTERS.md#弓箭手與箭神--v0590)。

### v0.58.4 鳳凰第四次涅槃修正

修正第四次涅槃進入白焰時畫面卡住的問題。若仍停在舊版，請重新整理確認頁面版本。可沿用原存檔，無需清除資料。

### v0.58.3 召喚師「靈魂爆發」

[試玩靈魂爆發](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=summoner&build=burst)。按 **K** 看基礎傷害，按 **U** 消耗全部靈魂引爆。也可先按 **O** 附生，讓 11 隻夥伴同步主攻後再引爆。**施放後場上夥伴全部陣亡**，按 **L** 復甦，鳳凰可自行涅槃。試打不影響正式角色。

每個目標的基礎傷害為出戰召喚物的主攻擊力總和 ×（施放當下的靈魂數量 × 10）。滿 100 魂時為主攻總和的 1,000 倍。七階學習，升級縮短冷卻。鳳凰共生、裝備和首領減傷會影響實際扣血。

### v0.58.1 召喚師「萬靈附生」

[直接試玩萬靈附生](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=summoner&build=possession)。選「完整挑戰」或「60 秒試打」，按 **O** 附生，11 隻夥伴繼續作戰，主攻擊力都會跟著你提升。長按 **J** 同步用靈彈攻擊，按 **K** 查看出戰名單與同步數值。手機可點對應招式。持續和冷卻都是 30 秒，倒數結束後夥伴恢復各自的攻擊力。

正式角色升到九階後，按 **V** →「轉職技能樹」→「9 階」學習，再回到「技能配置」選擇按鍵。先召喚想要附生的夥伴，出戰的陣容會決定加成與外觀。

### v0.57.0 雙職業試打

[進入雙職業試打](https://alfonso9527.github.io/SurvivalWorld/?training=compare) · [從召喚師開始](https://alfonso9527.github.io/SurvivalWorld/?training=compare&job=summoner)

選刀客或召喚師，兩職都以九階 999 級和攻擊套六件挑戰零號司梯者。按 V 或「調整技能」換鍵，再選「60 秒試打」或「完整挑戰」。開場長按 J 普攻，技能自行按鍵施放。手機用畫面按鈕。按 Esc 或「暫停」可提前結算。

在**同一分頁**換職再打，點選成績查看平均 DPS、總傷害、最佳連續 10 秒、副本計時和出戰按鍵。兩種模式分開計分。重新整理會清除本次紀錄與自訂技能，不影響正式進度。

### v0.56.3 技能階級分頁

[刀客九階試招](https://alfonso9527.github.io/SurvivalWorld/?training=blade&start=dojo&tier=9&build=full) · [召喚師九階試演](https://alfonso9527.github.io/SurvivalWorld/?training=summoner&tier=9) · [刀客二階試配點](https://alfonso9527.github.io/SurvivalWorld/?training=blade&start=dojo&tier=2)

按 **V** 或從手機選單開啟「技能配置」。上方選 **0～9 階**，每次只列出一階的職業招式。點「轉職技能樹」會停在同一階，學完再按「配置技能」換鍵。虛線分頁可預覽未解鎖的技能。切頁不改角色階級，也不換掉已裝備的六招。

刀客可在各階按「套用連招」。天賦與套裝主動技在下方的「共用技能」，普攻說明和還原本職配置在「普攻與按鍵設定」。

### v0.56.2 刀客逐段回劍心

進入[零階練習](https://alfonso9527.github.io/SurvivalWorld/?training=blade&start=dojo&tier=0&build=full)，原地點一次 J 普攻，再依序按 K、L、O。每段打中至少一隻怪物就回一次劍心，接完連招可看到劍心從 0 變成 6、17、22、32。其他技能出手都要付劍心，按 V 可查消耗。

按「重試」後長按 J 到劍心 100%，放開後按 O「千鋒斬」。首段先補回花掉的 10 劍心，後兩段各命中兩個目標，MP 條顯示「命中+4」。也可以進[一階試招](https://alfonso9527.github.io/SurvivalWorld/?training=blade&start=dojo&tier=1&build=full)直接按 K 試五連斬。每次命中額外回 1 MP 為試玩值。

### v0.56.0 刀客連招與終焉

[九階試招](https://alfonso9527.github.io/SurvivalWorld/?training=blade&start=dojo&tier=9&build=full) · [零階練習](https://alfonso9527.github.io/SurvivalWorld/?training=blade&start=dojo&tier=0) · [街區實戰](https://alfonso9527.github.io/SurvivalWorld/?training=blade) · [逐階技能表](docs/CHARACTERS.md#刀客轉職技能樹)

試招場有三個不還手的對手，擊倒後回滿血，不掉寶。試演不讀寫正式進度，重新整理即可重來。下列按鍵對應畫面技能，手機點按或按住同一招即可。

- **九階試招**　進場按 O「終焉」。時停依序打出五套 10 倍連招，接原傷害的全圖亂斬。收刀時每隻被鎖定的怪物都會額外受到全體時停合計傷害的 100 倍。每次消耗現有全部劍心及 MP，兩者各至少要有 1 點，冷卻固定 30 秒。按「重試」可直接重新試招。
- **分開試五套**　J 疾風連牙串起 0～2 階，K 流影裂空串起 3～5 階，L 破曉、U 百影斬、I 終式・寂滅分別演練 6、7、8 階。每套按一次，出完再按下一套。九階試招的 J 已替換成技能，若劍心不足，長按 J 仍能普攻蓄心，放開再按即可出招。
- **手動連招**　試招場切換階級，按工具列建議順序命中，每段限時 1.6 秒。零階先按 J 蓄心，再按 K 挑月斬、L 拔刀斬、O 千鋒斬。[三階](https://alfonso9527.github.io/SurvivalWorld/?training=blade&start=dojo&tier=3&build=full)可按住 K 等「放開」，接 L、U。[六階](https://alfonso9527.github.io/SurvivalWorld/?training=blade&start=dojo&tier=6&build=full)按 K、L，之後每看到一次「追斬」再按一次 L，共兩次。進入街區按 E 開門再向右找敵人。
- **配置**　按 V 選階，先在轉職技能樹學會要用的招式，再按「套用連招」或個別換鍵。舊角色不自動換鍵。

- **正式遊玩**　首趟交貨並換樓後，選擇刀客。當階滿級到安全層公會二樓水晶按 E 挑戰問刀試煉。按 V 或點「技能」可分配刀術點、在轉職技能樹學招和配置快捷鍵。SP 與刀術點分開計算。
- **舊角色**　原劍士自動改稱刀客，原鍵位、修行、技能等級與冷卻保留，舊劍意按比例轉成劍心。部分招式改為近身連斬，舊試演網址仍可使用。數值均為試玩值。

[體驗選職](https://alfonso9527.github.io/SurvivalWorld/?training=blade&start=job) · [一階自己配點](https://alfonso9527.github.io/SurvivalWorld/?training=blade&tier=1) · [挑戰轉階](https://alfonso9527.github.io/SurvivalWorld/?training=promotion&job=blade&tier=0) · [試打同階首領](https://alfonso9527.github.io/SurvivalWorld/?training=raid&job=blade&tier=0)

### v0.51.0 八個世界的探索支線

[直接探索超市](https://alfonso9527.github.io/SurvivalWorld/?training=worlds&world=market&start=room) · [沉船潛水](https://alfonso9527.github.io/SurvivalWorld/?training=worlds&world=flood&start=room) · [星蝕密庫](https://alfonso9527.github.io/SurvivalWorld/?training=worlds&world=relic&tier=4&start=room)

試演不讀寫正式進度。按「繼續遊戲」後看目標箭頭，站在地面按 E 或點頭頂提示。從中央出口回主街。頂列可重開任一世界和階級，「去支線」與「回入口」會重開試演。

正式遊戲完成首趟搬運後，世界從角色當階及相鄰階級隨機選取，限制在 0～9 階。高階每區的額外物資更多。按 G 或點世界名稱看階級、支線、停留和崩塌時間、公開及隱藏規則。第一道牆前有世界專屬入口，穿過牆後仍有診所。商街照常在 11、21、31 等樓停靠。[十條路線與特殊站解鎖](docs/WORLD-EXPLORATION.md) · [正式決策和試玩設定](docs/RULES.md#世界難度與特殊穿越)

### v0.50.0 十階首領與房間

從午夜鐘塔的終鐘守衛到世界終點的零號司梯者，十位首領和場景都換成細緻像素畫。進場前可以先認外觀，開戰後留意蓄力動作和地面的預警。遇上跨界撕裂，躲進兩隻手套之間的綠色區域。

[看終鐘守衛出拳](https://alfonso9527.github.io/SurvivalWorld/?training=raid&tier=0)　[找千面花魁的真身](https://alfonso9527.github.io/SurvivalWorld/?training=raid&tier=3&set=fang)　[挑戰雷霆聖龍](https://alfonso9527.github.io/SurvivalWorld/?training=raid&tier=6&set=fang)

[引巨獸撞車擋](https://alfonso9527.github.io/SurvivalWorld/?training=raid&tier=1)　[跟著指揮家踩琴鍵](https://alfonso9527.github.io/SurvivalWorld/?training=raid&tier=7&set=fang)　[挑戰零號司梯者](https://alfonso9527.github.io/SurvivalWorld/?training=raid&tier=9&set=fang)

試演頁上方可切換 0～9 階滿級召喚師、基本裝備或四種套裝，切換後會重新開局，不讀寫正式存檔。進場前先看房間與首領預覽，戰鬥中看上方倒數和場地提示，按 Esc 暫停可再讀破解方式。各階試玩連結與招式見[首領戰](docs/BOSS.md)。

### v0.48.0 裝備落地與拾取

[第九層撿取短劍](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=9)　開門找鐵叔接任務，擊倒紅記獵物，等鋼鋒短劍落地。走近按 **Z** 或點 **撿取**，按住能連撿。空欄會自動穿上，已有武器時可到裝備頁換上短劍。穿好後回去找鐵叔。

一般怪物、契約獸擊倒的獵物和副本首領都會在場上掉裝。先看名稱、階級及套裝，再決定是否撿取。散裝食物、零件、晶石等照常靠近收集。一般掉裝留在原區域，換樓前記得帶走。

### 公會三樓星門

正式角色在第 11、21、31 層等安全層走進電梯公會，走右邊樓梯上二樓，從左邊樓梯上三樓。靠近中央星門，按 E 或點提示。四職皆可挑戰，星門預選角色當階，可改選 0～9 階任一房間，每場只有一名首領。0 階保留[終鐘守衛](https://alfonso9527.github.io/SurvivalWorld/?training=raid&tier=0)。看到「現在跳」就起跳，墜錘和回音要離開紅框，擺刃換邊避免被推離射程，十二點躲進綠色光柱。閃過三招後趁破甲反擊。按 Q 補血，按 Esc 暫停。

正式挑戰擊倒後立即獲得至少普通首領十倍的經驗，地上會掉一件與關卡同階的裝備。走近按 Z 或點「撿取」才會收進裝備頁。正式角色若沒撿就離場或重整，從三樓星門可回到原來的掉落點。裝備頁看冷卻套、攻擊套、攻速套及血牛套的件數與加成。第九、十層任務和筆記可回顧。實測條件和暫定規則見[首領戰說明](docs/BOSS.md)。

### v0.46.1 最後一班電梯 · 沿途問路

「水還在箱子裡。」無線電裡傳來一句話就斷了。從小叮開始，沿著斷掉的電線、診所的暗格和劍鞘上的星星，找回最後一位搜救隊員。

- **接任務**　首層先找艙內小叮。第二層起按 E 開門，走到街上「！」旁按 E，或點標記走近，選「接下任務」。
- **解任務**　看右上角的下一步和小地圖。到金色箭頭旁站穩按 E 拾取，看到紅記就準備戰鬥。可以用「前往」開啟背包、工坊等正式功能，依原配方或頁首捷徑使用委託材料。
- **帶路與問路**　點右上「走向」或場景標記，角色會沿路走近。遇敵、受傷、遇到障礙或手動操作會停止。門和樓梯需自己確認。藍色對話圖示可問線索或在交件後再聊。圖示與入口、補給站重疊時，按 E 用設施，點圖示做任務。
- **跟著做**　任務日誌下方的 41 個筆記主題可逐一展開。30 項連到實際功能，11 段可回話問原因。材料不足時展開「缺料怎麼找」，查看隨身庫存、當前區域的物資或其他來源。
- **交任務**　回原委託人頭上的「？」按 E，選「交付任務」才會領獎。第 11 層進星燈商街公會塔一樓，向星野登記交信。
- **中途離開**　任務日誌可回顧故事與生存筆記，漏接的章節可在普通樓層指定追蹤，再到街上接取。主動換樓和緊急撤離會保留進度，未護送入艙的隊員須重新會合。崩塌時先保命。

委託物品獨立於一般庫存。放下的工作台、擴建艙房和播下的作物會留下來。已經有的設施可沿用，查看融合不必消耗天賦。點下表樓層可獨立試玩，重新整理即重置，不寫入正式帳號。

| 試玩 | 委託人 | 章節 | 行動 |
|---|---|---|---|
| [1F](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=1) | 小叮 | 留一個人的位置 | 搬回家具，擊退練習怪，關好門後向小叮回報。 |
| [2F](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=2) | 岑鋒 | 聽見劍鳴的人 | 在主街施放職業技能、擊倒紅記獵物。召喚出戰及夥伴擊殺也算。 |
| [3F](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=3) | 小禾 | 忘在箱裡的水 | 找罐頭和水，按 B 打包交件。撿到家書前能回訪加接或取消尋信。 |
| [4F](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=4) | 阿鉚 | 一張放得下地圖的桌子 | 取回維修箱，回艙製作工作台，按 F 放下後擴建。 |
| [5F](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=5) | 白露 | 白袍上的血跡 | 接單拿洗衣機和淋浴間，帶回藥草與水，急救頁選任務配方調藥。可練習清潔再交件。 |
| [6F](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=6) | 阿穗 | 還能吃到熱飯嗎 | 取回種苗，在艙內開墾播種，用田邊現成的胡蘿蔔煮湯。 |
| [7F](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=7) | 雁博士 | 兩道指紋 | 取回兩個樣本，取得一枚結晶，依序放入不同樣本或預覽自己的有效配方。 |
| [8F](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=8) | 遠舟 | 診所沒有的房間 | 擊破路障進入地下診所取出接收器，研發偵測，在地圖依里程定位，到主街天線按 E 校準。診所有隱藏線索。 |
| [9F](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=9) | 鐵叔 | 劍鞘上的星星 | 擊倒標記獵物，走近按 Z 或點「撿取」拿起鋼鋒短劍，穿戴就能回報，原已佩戴可核對星紋。 |
| [10F](https://alfonso9527.github.io/SurvivalWorld/?training=course&floor=10) | 青岫 | 最後一班電梯 | 清路、找到失聯隊員，留門等他走進電梯，再回去領公會介紹信。 |

### v0.40.1 背包與電梯箱

[直接試用背包](https://alfonso9527.github.io/SurvivalWorld/?training=living&start=bag)使用獨立試演，重播可還原物資。

- 回電梯按 **B** 或點背包圖示，點隨身物資存入，點電梯箱物品取出。可切換單件、半組、整組。電腦上按住 Shift 點擊或拖到另一側，直接移動整組。手機可切換數量後點物品並確認。點「存物資」收好所有放得下的散裝物資。
- 新帳號預設手動存入，既有帳號維持自動存入。可在背包切換。手動模式下散裝物資留在身上，無卡陣亡會失去，擴建或製作前請先存好。整箱食品、採集食材、樣本與研究資料仍會自動交付。
- 外出按 B 可直接點隨身餐飲吃喝。回到電梯才能存取箱子。原有庫存和食品剩餘保存期全部沿用，倉庫格數依 v0.89.0 規則換算。

### v0.39.0 遊戲日曆

樓層資訊與選單會顯示第幾天、幾點幾分。**遊戲 1 天＝現實 1 小時**，所以現實過 2 分 30 秒，遊戲就過 1 小時。新存檔與首次升級的舊存檔從第 1 天 00:00 起算。日曆依裝置時間運行，暫停和離線期間仍會前進。舊角色的病症期限不變。

### v0.38.0 停電、腐敗與限時急救

[急救試演](https://alfonso9527.github.io/SurvivalWorld/?training=living&start=emergency)使用獨立記憶體，重播即可重來。正式角色請從背包點「生存急救」，或按 T 進「使用生活設備」。點左上角頭像下方的異常欄可直接開啟「急救與維護」。手機優先顯示最早到期的感染或中毒倒數，「+2」表示另有兩項提示。

- 試演先不解毒，選「快轉 1 小時」可看屍變。重播後只解感染，同樣操作可看中毒死亡。
- 兩種都解毒後快轉 3 小時，模擬抵達安全層，呼叫醫師治療骨折。快轉會同步推進試演日曆和病症倒數。
- 手搖復電後可看見電梯恢復照明。驅動與家電共用發電機和蓄電池，另外有供照明、驅動的內建電池。發電和轉存照常在設備頁操作。
- **感染及中毒各有現實一小時期限，暫停、離線都會繼續。** 角色一開始有一劑解毒劑，出發前可補做。一般治療無法解毒。詳細條件見 [規則](docs/RULES.md)。

### v0.37.0 電梯生活與生存設備

[試用全套 12 種設備](https://alfonso9527.github.io/SurvivalWorld/?training=living&start=domestic) · 試演角色帶傷、生病且需要休息，只有試演使用這組狀態。重播即可重置，不讀寫正式進度。

1. 在「水電與溫度」用 1 木材發電，把 4 點電力轉存到蓄電池，注水並開冷氣。
2. 在「清潔與治療」洗衣、淋浴並用藥草治療。
3. 在「休息與飲食」睡眠、坐沙發、看電影、微波一份三明治。按「享受舒適」提高心情。

正式角色就職後，按 **F** 搬回並安置，靠近按 **X** 或按 **T → 日常 → 生活設備**。新樓層能找到冷氣、蓄電池與淋浴間，也能在工坊製作。用電只影響新家電操作，電梯穿越、信標、原本的冰箱保鮮和修門照常。

### v0.36.0 出艙求生與備糧

[試玩生存演練](https://alfonso9527.github.io/SurvivalWorld/?training=survival) · 水分只夠出艙 8 秒。試演只使用記憶體，正式角色與電梯箱不受影響。

1. 點「一鍵備糧」帶走罐頭和水。也可以空手挑戰，在街上找水和三明治。
2. 點「繼續遊戲」，按 E 開門，按 D 往右走。頭像旁會顯示最先耗盡的項目及剩餘時間。
3. 點飲食列，按建議吃喝，把飽足和水分都補到 25 以上。按 A 往左回電梯，查看演練結果。

正式遊戲就職後開放。點左上飲食列可查出艙預估、提領口糧與選擇餐點。背包有合適物資時不重複提領。回艙暫停飢渴，世界崩塌另行計時。

### v0.35.0 電梯布置

[帶著 300 枚試用電梯幣逛樣板間](https://alfonso9527.github.io/SurvivalWorld/?training=living&start=studio) · 選「豪華樣板 → 希臘風」，確認購買後按「繼續遊戲」查看兩間艙。再進「電梯布置 → 裝飾」，把右側陶瓶換成英國掛鐘。試演進度只留在記憶體，重播即可重新挑選。

### v0.34.0 幸福度、心情與幸運

- **電梯看幸福度**。向左或向上擴建到 Lv.2 需 5 分，之後每級多需 5 分，Lv.21 起需 100 分。仍需原本的木材與零件，擴建不扣幸福度，收起家具不降級。
- **角色看心情**。心情超過 50 後，每多 1 點，角色暴擊率增加 0.1 個百分點。珍稀開箱率為（心情＋幸運）× 0.25%，最高 100%。例如心情 60、幸運 20，開箱有 20% 機率額外拿到 2 顆晶石。
- 上述數值暫供試玩。可用下方試演比較放鬆前後的數字，再從「前往家具」選保險箱，按 **X** 查看當下機率。

[試玩電梯幸福度](https://alfonso9527.github.io/SurvivalWorld/?training=living&start=happiness) · 按 **F** 放下沙發，幸福度從 15 升到 20。按 **X** 選擇放鬆，心情可增加 6 點。按 **T** 或點「功能 → 幸福度」，可用備好的材料從 Lv.4 擴建到 Lv.5。試演不讀寫正式進度。

[試搬 27 種家具](https://alfonso9527.github.io/SurvivalWorld/?training=living&start=furniture) · 起點有雙人沙發。先按 **X** 搜索，再按 **F** 搬起，往左走或點「回艙」，按 **F** 安置後按 **X** 使用。上方選單可直達各件物品。試演不讀寫正式進度。

[試吃美食與飲料](https://alfonso9527.github.io/SurvivalWorld/?training=living&start=mood) · 從飲食補給頁開始，點漢堡和可樂，觀察心情從 50 升到 66。僅使用試演存檔。

[搬一箱泡麵回電梯](https://alfonso9527.github.io/SurvivalWorld/?training=living&start=haul) · 按 **F** 搬起，按住 **A** 往左回艙。散裝自動拾取。按 **B → 吃喝與備糧** 查看庫存。試演把四箱集中在門口，不寫入正式進度。

[到鐵匠鋪選購裝備](https://alfonso9527.github.io/SurvivalWorld/?training=haven&start=forge) · 按 **X** 跟鐵叔交談，試用 25 枚電梯幣。關閉或重播不影響正式角色。

[召喚師轉階試煉 · 直接挑戰](https://alfonso9527.github.io/SurvivalWorld/?training=promotion&tier=0) · 可選 0→1 到 8→9 階，從二樓水晶開始。試演使用獨立滿級角色與隨身補給，不寫入正式存檔。

[從電梯公會塔門開始試玩](https://alfonso9527.github.io/SurvivalWorld/?training=haven&start=guild) · 獨立試演，不寫入正式存檔。按 E 進塔，一樓往右、二樓往左找樓梯。

[直接逛 11F 安全層「星燈商街」](https://alfonso9527.github.io/SurvivalWorld/?training=haven) · 獨立角色自備 25 枚電梯幣，從餐廳出發往右走，地圖可查六棟建築。重播只重設試演，不讀寫正式進度。

[直接體驗電梯生活](https://alfonso9527.github.io/SurvivalWorld/?training=living) · 獨立試演，不讀寫正式進度。點頭頂提示取生水，前往壁爐煮沸。上方「農牧場」可鮮收小麥，再用剩下的火力烤麵包。開門向右走到第一個垃圾桶就能試搜物資。

[直接試煮兩道料理](https://alfonso9527.github.io/SurvivalWorld/?training=kitchen) · 使用獨立的二樓角色和試演物資，重播會重設試演，不讀寫正式進度。先解鎖壁爐、添柴，再點「烹調」。成品可從「飲食補給」吃掉或帶走。

[直接從二樓試引導機](https://alfonso9527.github.io/SurvivalWorld/?training=worlds&world=outbreak) · 獨立試演，不讀寫正式存檔。就職後金色引導機會跟在肩側。點右上「嚮導」，可選推薦、本層委託、世界調查或電梯家園，展開進度看下一步。若曾略過提示，點「恢復提示與引導機」即可。


[直接試新版介面](https://alfonso9527.github.io/SurvivalWorld/?training=summoner&tier=7) · 不讀寫正式存檔。點右上「嚮導」試釘選，或點小地圖查看完整路線。地圖圖示可切換小圖、大圖和隱藏。小螢幕預設收起小地圖，點正上方世界名稱也能直接開啟地圖。

左上保留頭像與名稱。正下方顯示生命、已啟用的魔力與職業資源。最底下的綠條顯示等級、職業及經驗進度。電梯、背包、天賦、技能、裝備、商店在左下功能列，手機點「功能」展開。戰鬥與互動鍵在右下。

[農牧生長試演](https://alfonso9527.github.io/SurvivalWorld/?training=farm) · 兩間擴建艙已種好胡蘿蔔、薄荷，並飼養蛋雞、鯉魚。按兩次「模擬一趟」逐步觀察成長，按「放大查看」切換艙房。「重播」從幼苗和幼體重新開始。試演只使用記憶體，不會讀寫正式進度。

[開啟電梯求生](https://alfonso9527.github.io/SurvivalWorld/) · 直接使用瀏覽器遊玩，手機建議橫向。

[直接試玩八個一般世界與兩個特殊站](https://alfonso9527.github.io/SurvivalWorld/?training=worlds) · 可切換世界、換奇遇、重試。使用刀客與三份藥包，只在記憶體保存。切換或重試會重開這場試玩。也可從正式遊戲的暫停選單另開。

[試玩殭屍都市的新造型](https://alfonso9527.github.io/SurvivalWorld/?training=worlds&world=outbreak) · 出電梯後依序會看到普通感染者、暴走感染者、肥胖感染者和感染警衛。啟動防疫站、打破第一道路障，沿訪客訊號前進。預設為倖存者，按一次「換奇遇」重開可見流浪商人，再按一次為研究員。每場只出現一名訪客。[查看動作圖集](docs/OUTBREAK-CAST.md)

[直接看怪物巡邏](https://alfonso9527.github.io/SurvivalWorld/?training=worlds&world=outbreak) · 先別開門，觀察門外活屍來回走動。開門靠近後牠們會追擊，拉開距離就會折返。舊巡邏版的主街有 48 隻，新行程依街區數和密度生成，一般側室維持 4 隻。首趟教學不加怪，舊存檔從下一次新出發開始套用。

**[殭屍都市探索原型](docs/OUTBREAK.md)**　取樣後可以直接往左回艙，也可在第一道路障前進樓搜索。預設試玩會遇到住宅區，點「換奇遇」會重抽街區和訊號，點「重試」會重開同一布局。地圖標出從電梯門起算的里程與從角色出發的方向和距離。

1. 開門前點偵測卡或按 **G** 看地圖。按 **E** 開門，依箭頭與距離走到補給站，先放下家具，在地面靠近站點。頭頂出現「啟動」時，按 **E** 或點「互動」取得樣本和研究資料。
2. 想保住收穫就往左回電梯。想繼續探索就按住 **J** 打破路障，依地圖訊號找訪客，完成互動後可選擇挑戰晶冠王。注意危害百分比和崩塌倒數。
3. 回艙自動入庫。按 **T → 家園與導航 → 管理** 建造設施、研發偵測或指定已造訪的世界。指定後仍須滿足停留時間、放下家具、關門並換樓。
4. 正式遊戲保留首趟搬運、練習與選職業流程。完成首趟交貨後，五個末日世界才加入隨機抽選。既有世界和已排定的行程不會被換掉。

[試玩新版召喚師](https://alfonso9527.github.io/SurvivalWorld/?training=summoner&tier=0) · 從黑白雙犬開始，切換 0～9 轉看 11 隻夥伴。原地可看眨眼或振翅，開門後移動可看跟隨、追敵與出招。試演不寫入正式存檔。

[七轉試演](https://alfonso9527.github.io/SurvivalWorld/?training=summoner&tier=7) · 下方中央紅條顯示 HP、藍條顯示 MP，底下紫色細條顯示魂力。按 **E** 開門，靠近敵人或路障柱後按 **U** 施放靈魂爆發。出戰夥伴會陣亡，可在契約頁復甦。

**看懂傷害數字**　金色是角色攻擊，青藍色加爪印是召喚物，紫色是持續傷害或連鎖爆炸，紅色負數是角色受傷。暴擊會放大並標上「暴擊」。密集命中會合計，旁邊的「段」是次數，顯示的傷害已是總和。

[怪物練習場](https://alfonso9527.github.io/SurvivalWorld/?training=monsters) · 使用刀客。選一隻怪，按 E 或點「開門」迎戰。先站在原地能看清怪物接近時的步伐、跳躍和振翅。戰豬亮橘線時跳過衝鋒，毒囊蟾瞄準時走出綠圈，裂月螳舉鐮時退開或繞背。可換怪或重試，練習場不讀寫正式進度。

[試打晶冠王](https://alfonso9527.github.io/SurvivalWorld/?training=monsters&foe=king) · 首領試作有兩個階段。橘色震波要跳，紫色劍影要繞背，半血後站進金柱間的空隙。詳見[首領研究](docs/BOSS.md)。

正式冒險保留首趟教學。霜牙豹與紅晶巨猿接替原本的小怪和巨獸，緋翼蝠會俯衝，金鑽鼴會鑽地突襲。讀取舊檔可看到更新後的外觀，保留原有怪物狀態。新配置從新生成的樓層與追擊事件生效。配置與數值均供試玩。

### 第一趟搬運

序章由電梯輔助系統以原創 NPC 對話引導。點「下一句」／「繼續」或按空白鍵推進，文字尚未播完時先顯示全文；「上一句」可回看本段。對話期間停住遊戲及兩個計時器，結束後依閃爍圖示完成目標。讀檔從已讀句數接續，不重新配點或抽取天賦。

1. 新角色先分配屬性點數，也可以保留點數。點「確認配點並免費抽取天賦」，確認結果後點「開始探索」。天賦已經生效。跟著閃爍的金色圖示操作，每次只開放當前目標。被動天賦照常生效，主動技能等引導完成後開放。
2. 靠近小叮按 E 接任務，看右上角的六步指引。按 E 開門，按 D 或按住亮起的右方向鍵，走到引導機和金色箭頭標示的木箱旁。在地面按 F 或點頭頂「搬起木箱」。若站在箱上，按住向下穿到地面。搬運期間沒有怪物。
3. 往左搬回電梯，在空位按 F 放下。沒有空位時按 B，點「收進電梯」。只撿材料、拆掉家具、搬動電梯裡原有的家具都不算。
4. 交貨後才會出現一隻練習怪。按住 J 或畫面上的攻擊鍵，擊倒牠。練習怪不會反擊。
5. 按 E 關門，回小叮身邊交任務。**首趟教學交付後就能換樓，不必等倒數。**手機可點上方「點此換樓」或右下亮起的「換樓」。也可按 R 或直接點頭頂提示出發。**抵達下一層才會開放職業自選**，選完分支並按「繼續探索」就能自由操作。世界完全崩塌時，待在電梯內也會自動撤離。最低停留結束不會自動換樓。

### 取得職業後

就職後，右上追蹤區會提示下一步，對應按鈕會亮起。開地圖查看偵測結果，在末日世界啟動補給站，往左回艙自動入庫，再從「電梯 → 家園與導航 → 管理」點「研發」。四步都可自由操作。點「略過」可關閉提示，從右上「嚮導」回看或恢復未完成的步驟。正式遊戲讀檔會接續進度。

「生存嚮導」可切換分支任務追蹤，並從 14 項功能中釘選一項。這兩個選擇僅本次遊玩有效。點追蹤標題可收合，撤離警告會自動展開。點「下一項」直接進入對應選單，電梯輔助系統會在頁面上方顯示操作說明；按「已了解」後可直接進下一項或繼續遊戲。只記錄已閱讀的教學，不要求為教學消耗材料、資源或試玩券，可隨時回來接續。崩塌時優先撤回電梯，建造要在艙內。

各功能有獨立頁面，直接點主畫面圖示開啟。從指南或其他頁面進入子頁後，左下按鈕會標示返回的頁面。也可按 Esc 逐層返回，或點「繼續遊戲」直接關閉選單。


1. 比較主動技能、冷卻和被動效果，從召喚師、刀客、弓箭手、刺客中自選一個。按「確認就職」前都能改選。就職後再選狩獵、探勘或營造，點「繼續探索」。J 預設為本職普攻，六鍵都能配置主動技，召喚師預設 U 留空，刺客預設 O 留空。工坊、擴建和進階天賦功能也會開放。
2. 點功能列閃電圖示「技能」或按 **V** 開啟「技能配置」，點技能旁的 **J、K、L、U、I、O** 指定欄位。J 換招後，鍵盤和手機攻擊鍵都改為單次施放。刀客缺劍心時長按 J 可暫時普攻。要恢復預設普攻，點上方 J 欄卸下替換技能。點上方已裝備欄位可卸下，點遊戲中的空格按鈕可直接進入配置。換欄、卸下都保留冷卻。舊存檔的 J 預設為普攻。點「套用本職預設」可一次配置本職技能，天賦及時裝技能仍可自行換入。
3. 選擇分支時先預覽目標。開始探索後，點右上角的「擊倒 3 隻怪物 0/3」等任務鍵，就能查看做法、進度和獎勵。達標後回電梯，點金色「任務可領獎」，再按領獎按鈕。領獎後該按鈕會換成「玩法分支」，可回電梯切換分支。每層只領一份經驗獎勵，每個分支首次領獎還可免費加抽一個成長天賦。

**召喚師轉階**　當階滿級後繼續累積經驗。到星燈商街電梯公會二樓，靠近中央水晶按 E、X 或點提示進入萬靈神域。先確認夥伴出戰與技能配置。對手為下一階 1 級召喚師，開場召出所有已解鎖的夥伴。五分鐘內擊倒對手本人即可轉階，結算溢出經驗後至多到新階滿級。按 V 查看新技能，契約頁可派出新夥伴。

戰鬥期間按 Q 使用隨身罐頭或藥包，按 B 查看飲食補給，Esc 可暫停或放棄。戰敗與逾時可直接重試，不會永久死亡。離開時回復入場前的角色狀態及消耗品。中途重新載入會回到挑戰前的公會存檔。試煉傷害、回復和對手配點為暫定試玩值。

**試玩召喚師**　按 **K** 開啟萬靈契約，選「全部召喚」讓黑白雙犬一起出戰，也可以逐隻召喚、收回或復甦。升階後保留低階夥伴。**J** 發射靈魂彈，**L** 指定獵殺目標，**I** 治療，**O** 解放。按 **V** 進入轉職技能樹，投入 SP 後回技能配置，把新招放入 **U** 或其他欄位。直達[各轉技能與召喚物](docs/CHARACTERS.md#萬靈契約)。

**[0～9 轉實戰試演](https://alfonso9527.github.io/SurvivalWorld/?training=summoner&tier=0)**　上方選單或左右箭頭可切轉，當階夥伴會自動出戰。按 **E** 開門，按 **K** 加入其他已解鎖夥伴。用上方 **J** 和 **U** 選單換招，零轉也能選契約指令。選「普攻」還原 J。「重試」重開本階並保留所選的試演技能。試演不讀寫正式存檔。原本的慢速試演仍在技能頁。

**想重新抽天賦並自選職業？** 完成引導後按 **C** 或點左上頭像，選「重新創角」。新角色仍要完成自己的第一趟搬運。先看保留清單，再決定是否放棄目前角色。按 Esc 或「取消，保留角色」可以返回。

- **保留**電梯擴建、門板耐久、已入庫物資、家園家具、農牧進度、電梯幣、衣櫃與剩餘試玩券。新角色回到同一樓層的電梯，倒數、怪物和已領獎勵紀錄不會重設。
- **永久失去**原角色的等級、屬性點數、天賦和天賦道具、職業、技能、召喚物、裝備及隨身物資。建議先把要留下的東西存進電梯箱，並安置或收納從門外搬回的家具。

### 清除本機帳號

想從第 1 層空手重來時，按 **Esc** 或點右上角的暫停鍵，再點選單右上角的「刪除帳號」。一般遊戲的對話、前十層教學、生存嚮導、創角、角色和陣亡畫面也能開啟確認視窗。獨立試演無法刪除一般帳號，請先點「返回一般遊戲」。核對倖存者和樓層，勾選「我了解清除後無法復原」，再按「永久刪除帳號」。看到清除完成後，可按「重新開始」進入第 1 層配點和天賦抽取。

**清除會永久刪除這份本機進度**，包括角色、電梯、家園、電梯箱、農牧進度、舊夥伴紀錄、衣櫃、餘券及本作舊版備份。只想換角色並保留家產時，請改選「重新創角」。按「取消，保留帳號」或 Esc 可以退出確認畫面。

範圍限目前瀏覽器同來源的 SurvivalWorld 存檔。其他裝置、瀏覽器及其他遊戲的資料不受影響。若提示進度已變更，請重新載入並核對最新進度。

### 幸運與自由配點

- 創角時，六項基礎屬性和初始自由點數分別隨機取得 1～30 點。「＋」加一點，「全加」投入剩餘點數。抽取前可以重設。就職後可花 10 電梯幣退回所有投入點數，不會重抽天賦。
- 既有角色按 **C** 或點左上頭像，進入「屬性配點」。首趟搬運期間暫時鎖定。升級目前每級增加 5 點，尚未確認的分配可重設或直接返回角色頁取消。
- **幸運為通用屬性**。幸運會提高抽到高階天賦的機率，也會影響暴擊、擊倒怪物時的稀有掉落、寶箱品質、星雨事件與晶礦層。其他五項依職業生效，召喚師、刀客、弓箭手和刺客各有不同用途。所有係數與獎勵均供試玩。

自 v0.4.2 起暫停五大力量體系和舊進化點加點。升級仍會累計角色等級，不再發放進化點。天賦進化照常開放。原有投入和剩餘點數已封存，舊技能欄、冷卻和家園保留。移除原生命加成後，超出新上限的生命會調整至新上限。

### 我的裝備

自己或召喚物擊倒怪物時，若有裝備掉落，等圖示落地後走近按 Z 或點「撿取」。11F、21F 等安全層可在醫院右邊的鐵匠鋪直接購買，不需工作台。掉落與購買只會自動穿上空欄，已有同部位裝備可自行替換。優先掉落未持有款式，重複品自動回收為 1 零件。

選好職業分支並繼續探索後，點功能列盾牌圖示「裝備」。選「查看配方」進入工坊，回電梯安置工作台後可用箱內材料製作。武器、防具、鞋靴、手套、護符和戒指各有兩款，每欄穿一件。新製品會自動穿上，同欄原裝備留在角色身上供替換。用「隱藏時裝預覽」可單獨看裝備，不會卸下時裝或停用加成。

### 11F、21F、31F…　安全層「星燈商街」

第 1 層仍從廢棄超市開始。推進最高進度時從第 11 層起每隔 10 層固定停靠一次，導航不能略過，也不扣導航電力。這裡有 6 位店員與 12 位居民。沒有怪物、襲擊或崩塌，逛街不消耗飽足和水分。開門後可隨時回艙，放下家具並關妥門就能換樓。

從電梯往右走，沿途可看見餐廳的湯碗與紅燈籠、超市的購物車招牌、醫院的十字燈、鐵匠鋪的煙囪與鍛爐、交易市場的藍綠帳篷。街尾有星形塔冠和玻璃升降梯的高塔就是電梯公會。

就職後空手走到塔門，按 E、X 或點頭頂提示進入一樓一般大廳。右邊櫃檯找星野登記，再往右到樓梯口按同一個互動鍵，角色會沿樓梯走上二樓轉階大廳。往左穿過二樓，再上樓到三樓副本大廳。二樓中央水晶開放四職轉階。三樓星門開放 0～9 階選關與本職九階體驗。按 G 查看塔內導覽。沿原路下樓，從一樓左側出口回到商街。

就職後空手站在櫃檯旁按 X、E，或點頭頂提示和手機「交談」。地圖標示各店的方向和距離。下列服務、消耗及售價為暫定試玩值。

| 由左至右 | 店員 | 服務 |
|---|---|---|
| 餐廳 | 阿禾 | 3 電梯幣補滿飽足和水分，心情 +15 |
| 超市 | 米果 | 1 幣買水、2 幣買罐頭，放入隨身背包 |
| 醫院 | 白露 | 3 幣補滿生命，4 幣買隨身藥包 |
| 鐵匠鋪 | 鐵叔 | 6～18 幣購買裝備，2 幣修復門板，或用 2 木材加工 1 零件 |
| 交易市場 | 梨安 | 賣出 1 木材得 1 幣，1 晶石得 3 幣 |
| 電梯公會 | 星野 | 每座安全層登記一次，領取 1 份研究資料 |

### 搜索與電梯生活

就職後，空手靠近物件站穩，按 **X** 或點角色頭頂的提示。按 **F** 仍可搬起或放下家具。以下為試玩設定。

- **外出找物資**　帶金色放大鏡的垃圾桶、收銀機、置物櫃、木箱、貨架和冰箱可搜一次。電梯幣直接入帳，其他物資要帶回電梯。先搜再搬或拆解，直接拆解會失去未搜出的內容。殭屍都市室內的置物櫃還能找到待救的倖存者。
- **使用設施**　從製作工坊做床鋪或集雨儲水桶，再用 F 放下或到自由建造中安置。關門、清除艙內敵人後可休息回復 30 生命。儲水桶可取 2 份生水，必須煮沸才能喝。兩種操作每層各限一次。
- **搬運即食補給**　就職後探索新樓層，主街和支線有泡麵、三明治、漢堡、可樂、飯糰、熱狗、果汁及運動飲料。走近散裝即可拾取，整箱站在底部按 F 搬起，再按一次可放下。每箱帶回電梯自動入庫 3 份。按 X 搜索貨架、木箱及冰箱也能找到食品。舊進度目前的地圖不回填新物件。
- **管理鮮食**　農牧場可選鮮收或製罐。鮮食存進壁爐食材庫，先消耗最早到期的批次。生鮮常溫保存 3 趟，安置冰箱可延長為 6 趟。僅主動換樓抵達時計算。生水、麵粉與完成的料理不腐敗。

### 飢餓、口渴與壁爐

就職後點左上角頭像旁的「飽足／水分／心情」，或從背包開啟「吃喝與備糧」。心情暫定從 50 開始，上限 100。吃飽後仍可為了心情享用美食，列表會顯示實際能增加的點數。心情不隨時間下降。飲食補給頁與屬性配點頁會顯示暴擊率與珍稀開箱率。出發前用「帶走 1」把食物和飲用水裝進背包。外出只能用隨身物資，回艙可用庫存。商店買的罐頭與飲用水送到電梯箱，新生成的非教學主街也有飲用水可撿。

在電梯內選「電梯管理 → 前往壁爐」。用電梯箱的零件和木材各 2 解鎖，會自動安置實體壁爐，空間不足則收納。之後每投入 1 木材可烹調兩次。火力用盡再添柴，剩餘火力與熟食都保留在家園。配方和數值皆為暫定試玩值。

| 飲食 | 食材 | 飽足 | 水分 | 心情 |
|---|---|---:|---:| ---: |
| 罐頭 | 可直接食用，沿用原補血效果 | +30 | — | — |
| 飲用水 | 生水 × 1 煮沸，也可購買或撿取 | — | +45 | — |
| 炭烤拼盤 | 罐頭 × 1 | +55 | — | +8 |
| 暖胃燉湯 | 罐頭 × 1、飲用水 × 1 | +70 | +55 | +10 |
| 胡蘿蔔湯 | 胡蘿蔔 × 1、飲用水 × 1 | +45 | +55 | +6 |
| 煎蛋 | 雞蛋 × 1 | +40 | — | +5 |
| 炭烤雞腿 | 雞肉 × 1 | +65 | — | +10 |
| 鹽烤魚 | 生魚 × 1 | +55 | — | +9 |
| 鮮魚湯 | 生魚 × 1、飲用水 × 1 | +70 | +60 | +12 |
| 爐烤麵包 | 麵粉 × 1 | +45 | — | +5 |
| 煎牛排 | 生肉 × 1 | +80 | — | +15 |
| 手工乳酪 | 牛奶 × 1 | +45 | +10 | +7 |

飽足與水分上限各 100。出艙探索每 6 秒消耗 1 飽足，每 4 秒消耗 1 水分。任一歸零時每 5 秒扣 1 生命，最低保留 1 點。回艙後停止消耗，不會回滿。教學、怪物練習場、暫停、選單、穿越及離線均不消耗。

### 商店

選好職業分支並繼續探索後，點功能列「商店」切換「道具」「時裝」「素材」「電梯」。四頁共用電梯幣，時裝也能選擇試玩券兌換。購買道具或素材時可輸入正整數，按「最多」只會填入能購買的數量。確認後才付款，取消或切換分頁不扣款。

**怎麼賺電梯幣？** 玩家或召喚物擊倒一般怪物可得 1 枚，擊倒晶冠守衛或首領可得 5 枚。首趟練習怪不發幣。電梯幣直接存入家園，不必回艙，不占電梯箱材料格，陣亡、換樓和重新創角都會保留。功能列上方的金幣圖示、背包及商店均可查看餘額。新舊存檔從 0 枚起算，不折算既有零件或擊倒紀錄。獎勵及價格都是試玩值。

| 分頁 | 商品 | 暫定試玩單價 | 購買後 |
|---|---|---|---|
| 道具 | 飲用水 | 1 電梯幣 | 隨身背包，可直接喝 |
| 道具 | 罐頭 | 2 電梯幣 | 隨身背包，外出也能吃 |
| 道具 | 隨身藥包 | 4 電梯幣 | 交給目前角色，可手動存入倉庫 |
| 道具 | 解毒劑 | 3 電梯幣 | 隨身急救 |
| 道具 | 8 款即食飲食、10 道料理 | 3、6 電梯幣 | 隨身背包，依原保鮮規則處理 |
| 道具 | 生水、其餘 7 種食材 | 1、3 電梯幣 | 按 B 存入倉庫後料理 |
| 道具 | 17 款家具、19 款設備 | 6～30 電梯幣 | 隨身背包，存入倉庫後再取出擺放 |
| 道具 | 12 件普通裝備 | 6～18 電梯幣 | 同款限持一件，手動裝備 |
| 素材 | 零件 | 4 電梯幣 | 隨身背包 |
| 時裝 | 六套時裝 | 每套 20 電梯幣或 1 張試玩券 | 收藏在永久衣櫃 |
| 素材 | 木材、藥草 | 每份 2 電梯幣 | 隨身背包，每格 99 份 |
| 素材 | 晶石 | 6 電梯幣 | 隨身背包，每格 99 份 |
| 電梯 | 20 款背景 | 每款 24 電梯幣 | 全艙換景，原廠艙壁可免費換回 |
| 電梯 | 20 款掛飾 | 每款 8 電梯幣 | 左右可混搭、取下或掛同款 |
| 電梯 | 20 套標準樣板 | 每套 60 電梯幣 | 主艙布置，含背景、掛飾、壁爐、工作台與一件搭配家具 |
| 電梯 | 20 套豪華樣板 | 每套 96 電梯幣 | 兩艙布置，另有沙發和兩件家具 |

買入不占倉庫格數。開啟自動入庫的角色下次從外面回艙時，仍會按設定存入可收納的物資。零件仍能用於建設、製作與導航。末日世界的流浪商人仍有獨立交易。

#### 電梯布置與樣板

- 從「商店 → 電梯」或「電梯管理 → 電梯布置」進入。點縮圖預覽，確認後才扣款。已有背景和掛飾會扣抵套價。已購品可免費切換，角色接替後仍保留。
- 套用樣板需空手回艙。豪華版優先使用左側相鄰艙，只有直向擴建時使用正上方。確認前可看收納件數與幸福度變化。占位家具會自動入庫，農牧場維持原位。
- 每套首次購買會交付實體家具並解鎖壁爐，仍要添木材生火。重套用現有家具，缺件時先補齊同款並放進收納。單買背景與掛飾不加幸福度。

#### 時裝與衣櫃

1. 在「商店」選「時裝」，或從「裝備」直接進入時裝商店。
2. 在「精選套裝」點選造型，可以轉身或走動。每份存檔暫給 6 張免費試玩券。試穿免費，選擇電梯幣或試玩券並確認後才會收藏，接著可選「穿上整套」。
3. 到「我的衣櫃」分別挑選頭飾、服裝、背飾、髮型、臉飾、手套、鞋子和武器外觀，再按「套用穿搭」。想穿回原裝，選「整套」→「還原」→「套用穿搭」。離開試穿畫面會放棄未套用的搭配。

商店也能先跨套試搭，查看各部位和合計屬性。48 件時裝各有加成，實際穿上才生效。三套試玩時裝另有三件套效果，穿齊後按「配置技能」就能選欄位。換掉頭飾、服裝、背飾當中任一件時，套裝能力消失，原本被蓋住的技能會回來。

| 三件套 | 被動能力 | 主動技能 |
|---|---|---|
| 緋狐燈祭 | 獵焰，對大型敵人提高傷害 | 狐火，攻擊前方敵人並依命中數回血 |
| 星砂夜語 | 星律，縮短主動技能冷卻 | 星幕，凍結周圍敵人並回復生命 |
| 蒸汽飛行 | 輕載，搬運時能跳到空手高度 | 氣旋，搬運中也能推敵並吸取物資 |

雨林信使、初雪絨兔與潮汐船長可拆開搭配，保留各件屬性。收藏和餘券隨同一份瀏覽器存檔保留，新角色從原裝開始。套裝效果、數值、價格與開放時機仍在試玩。

### 試玩天賦

1. 取得職業並選好分支後，點功能列「天賦」或按 P，在天賦頁領取試玩補給。每名角色可領 2 枚天賦結晶和 1 張天賦進化卡一次。舊角色也能領。
2. 每枚結晶抽一個尚未持有的天賦。用進化卡可指定一個天賦升一階，必定成功，最高 SSS。新組合出現時，點「查看融合」預覽，確認後會消耗兩個原始天賦。「查看通知」可回看最近 80 則紀錄。
3. 奇數樓距完全崩塌超過 45 秒（或永不崩塌）時，在電梯內選「天賦 → 查看活動 → 參加試煉」。打破第一道路障，往右約 69 m 進地下診所，在換樓前擊倒兩名紫色標記的試煉守衛。回天賦頁選「試煉進化」，可免卡升一階。
4. 每層第一個補給箱可得一枚結晶，遠端晶冠守衛的寶庫可得一張進化卡。診所的變異可預覽或拒絕。**隱藏密室的污染箱可能永久替換最後取得的天賦**，請先看互動提示再決定是否開箱。

### 取得職業後第一次擴建

1. 先在電梯安置一種家具，幸福度達 5 分。首趟若有收納家具，可用自由建造放下。開門後往右走，按住 J 擊倒第一隻怪物，沿途蒐集木材和零件。第一次擴建各需兩份，先前入庫的物資也能用。
2. 向左走回電梯，按 B 選「存物資」，點功能列「電梯」或按 T，選「向上加蓋」，跳躍上樓，按住下方向回到底層。也可選「向左擴建」。兩個方向都不限次數，每次需要 2 木材和「2 加上已擴建次數」份零件。
3. 找到冰箱或貨架，停止攻擊，在地面按 F 搬起，搬回電梯空位按 F 放下。回電梯按 E 關門，最低停留結束後可以按 R 自行換樓，也可以按 E 重新開門繼續探索。
4. 想繼續搜索可先打破路障，到地下診所入口按 E 搜索。地圖會顯示入口位置、下一個事件、崩塌狀況與寶庫進度。

在電梯內按 N 或選「電梯 → 自由建造」。選手中、已安置或收納的家具，點選目標樓層，在預覽內拖曳或使用方向按鈕，綠框時按「套用位置」。多間艙房可放大檢視。點「重排艙房」下方的排列會立即套用，數字由下往上讀。例如有三間時，選「2 + 1」會變成底層兩間、上層一間。若有家具超出新配置，先移開或收納。大型電梯可按樓層和艙號定位。從 11 間起可自訂排列，例如 12 間可填入 `6+4+2`。

### 種植與養殖

1. 就職後回到艙內，按 **T**，先選「向左擴建」或「向上加蓋」。起始艙不能蓋農牧設施。已擴建的舊檔可直接使用原有擴建艙。
2. 選「種植與養殖」，核對樓層和艙號。有多間時可切換上一間、下一間，或輸入擴建艙編號後按「定位」。
3. 選「建造土地」才能播種，選「建造養殖場」才能投餵。兩種設施獨立，每間擴建艙暫定各限一格，可只建其一、兩者都建或留空。擴建仍消耗木材和零件，建場地暫不另收材料。

場地由家園保留，重排時按由下往上、由右往左的順序搬遷。同類場地共用，原有批次可繼續生長與收成，有空位才能開始下一批。主動換樓抵達後成長一次。自動撤離、開關門和讀檔都不催熟。下表為每格暫定試玩值。

| 品種 | 開始消耗 | 換樓趟數 | 收成入庫 |
|---|---|---|---|
| 胡蘿蔔 | 免費 | 1 | 胡蘿蔔 × 1 或罐頭 × 1 |
| 小麥 | 免費 | 2 | 麵粉 × 2 |
| 薄荷 | 免費 | 2 | 藥草 × 2 |
| 蛋雞 | 罐頭 × 1 | 2 | 雞蛋 × 2 和雞肉 × 1，或罐頭 × 4 |
| 乳牛 | 罐頭 × 2 | 3 | 牛奶 × 2 和生肉 × 1 |
| 鯉魚 | 罐頭 × 1 | 1 | 生魚 × 2 或罐頭 × 2 |

土畦、雞欄和魚池都放在擴建艙的地板上。自由建造時可預覽位置，主艙牆上的小圖示只顯示生產狀態。胡蘿蔔從土中冒出橘色根部，薄荷長出新葉並開花。雛雞會走動、啄食，長大後出現雞蛋。鯉魚會擺尾轉向，成熟後體型變大。亮起綠燈與金色星光時即可收成。在「種植與養殖」可查看對應艙房的動畫和剩餘趟數。多艙共用生產批次，讀檔後品種的展示位置可能改變。

成熟後回同一頁收成，空出的格子可以再用。倉庫放不下的作物會留在原處。維修師與星狐暫停出場和加成，舊檔保留取得紀錄。召喚師的黑白雙犬照常出戰。

| 動作 | 桌機試玩鍵位 |
|---|---|
| 左右移動 | A、D 或方向鍵 |
| 跳躍、穿下單向平台 | 空白鍵、W 或 ↑ 跳躍，S 或 ↓ 下落 |
| 連續攻擊 | J 設為普攻時按住 |
| 打破路障柱 | 普攻或傷害技能。召喚夥伴附近沒有可攻擊的敵人時也會幫忙 |
| 開關門、修門、進出建築及搜刮 | E 或點角色上方提示 |
| 已配置的主動技能 | J、K、L、U、I、O |
| 技能配置 | V 或功能列「技能」 |
| 天賦持有、進化、融合、活動、通知 | P 或點功能列「天賦」 |
| 搬起或放下家具 | 在地面按 F，搬運時無法攻擊 |
| 近身使用設施、搜索或拆解 | X，或點頭頂提示 |
| 補血 | Q，優先使用罐頭，再使用藥包 |
| 前往下一層 | 教學完成後免等，一般樓層須滿最低停留時間。回電梯、放下家具、關好門後按 R，或點上方「點此換樓」或右下「換樓」 |
| 背包 | B 或背包圖示 |
| 電梯箱 | 電梯內按 B，點背包存入、點電梯箱取出。Shift 點擊或拖到另一側移動整組 |
| 電梯管理 | T 或功能列「電梯」 |
| 製作工坊 | 點「製作」，也可從背包、電梯管理或裝備頁進入 |
| 自由建造、重排艙房 | 在電梯內按 N |
| 角色資訊、屬性配點、原裝染色、重新創角 | C 或點左上頭像 |
| 裝備管理、道具、時裝、素材與電梯布置 | 功能列「裝備」或「商店」 |
| 職業與玩法分支 | 右上任務鍵，領獎後點「玩法分支」 |
| 樓層地圖、信標回程 | G 或地圖圖示 |
| 音效、暫停與說明 | M、Esc |

觸控介面建議橫向操作，左下移動，右下跳躍、攻擊與互動。完成首趟教學或一般樓層已滿最低停留時間，關妥門後，點上方「點此換樓」、右下「換樓」或角色頭頂「前往下一層」即可出發。試玩鍵位、數值、天賦效果及樓層細節都可再調整。

- 抵達後可不限時整備。首次開門才起算最低停留（暫定 30 秒）及本版定時崩塌；關門、重開、讀檔與同層換角不重置。首趟完成交貨及攻擊教學可免等。一般樓層最低停留結束可繼續探索，沒有每日穿越次數限制。
- 第一層固定從廢棄超市開始。除固定安全層外，主動換樓時隨機抽選世界，抽到同一世界會進入下一區，暫定最多連續三區。完全崩塌時強制前往其他世界。樓層、世界和區域分開顯示。
- 每區首次成功開門後分別計算最低停留與崩塌。廢棄超市 300 秒完全崩塌、最後 145 秒縮減；冷鏈倉庫 360 秒、最後 180 秒縮減；暮光賣場永不崩塌。全部數值及入口配置為試玩，非正式難度規格。
- 崩塌時間到，電梯直接撤離；留在電梯內的存活角色、物資及闖入的怪物隨行（安全層入站時清除怪物），門外與室內角色永久死亡。角色中心越過紅線仍會死亡。支線出口可能比世界更早崩塌，請看出口倒數。出口失效時，有可用的回程信標可從背包返回。單人手動暫停與關閉遊戲沿用原規則，切換分頁時遊戲繼續。
- 回電梯按 B 存入，倉庫放不下的部分仍在身上。背包可收納及拆解手中家具。工坊家具拆解只回收基礎材料，外面找到的家具保留天賦和職業加成。工作台、發電機及信標都要放下才會生效。
- **永久死亡**會失去角色和隨身物資。新角色繼承艙房、電梯箱、已安置與收納的家具、農牧進度、門板、電梯幣、衣櫃與剩餘試玩券，重抽天賦，完成首趟搬運並換樓後再自選職業。角色成長會重置，裝備只有存入倉庫才能繼承。搬動中的家產會歸位或收納，在門外放下再撿回的原家產也會收納。
- 第 25 版存檔沿用原鍵，升級寫入前備份第 1～24 版舊檔。第 19 版的生病狀態轉為感冒，原水電量保留。更早的舊角色從健康、清潔狀態開始。舊角色缺少心情值時補為 50。新食品的隨身和庫存數量從零開始。第 15 版保留飽足、水分與火力，已解鎖壁爐補發一座爐台。更早版本首次取得滿飽足與水分。出發後保存目的地與地圖種子，運行中讀檔不重新抽選。角色、電梯艙體及永久家園資料分開；舊樓層保留原崩塌倒數、地圖、事件及已開門的時間。保留原天賦、屬性、家園、技能、穿搭及裝備。
- 單機進度限同一瀏覽器與來源，使用獨立試玩存檔。檔案模式、無痕模式或儲存受限時可能無法保留進度，無法讀寫會顯示警示。單機版沒有雲端同步。

## 執行與建置

專案使用原生 JavaScript 模組、Canvas 2D 與 Web Audio，單機遊戲無外部執行依賴。只有內測入口會載入指定版本及完整性驗證的 Supabase SDK。可直接由靜態網站伺服器提供專案根目錄。例如在 Windows 專案目錄使用 `py -m http.server 8000 --bind 127.0.0.1`，再開啟 [本機試玩頁](http://127.0.0.1:8000/)。

使用 Node.js 22 以上可執行下列指令，不需安裝套件。

```sh
npm test
npm run build
```

每次修改網頁程式或樣式後，請執行 `npm run build` 並一併提交有變動的 `index.html` 和 `assets/play.js`。建置時會從 `src/boot.js`、`tools/boot.html`、`tools/boot.css` 和主樣式產生首頁啟動區塊，從 `src/main.js` 合併遊戲程式，依內容更新快取網址和完整性驗證值。請修改來源檔，勿手改產生的區塊與合併檔。`node tools/build.js --check` 可檢查公開檔案是否同步。

建置後直接用瀏覽器開啟 `dist/SurvivalWorld-v0.113.0.html` 即可離線試玩。專案根目錄的 `index.html` 請透過 HTTP 開啟。GitHub Pages 使用 main 根目錄，發布後從專案網址開啟。

## 程式結構

| 路徑 | 責任 |
|---|---|
| src/errand.js、src/errand-data.js、src/quest-record.js、src/quest-field.js | 委託狀態、事件和相容驗證 |
| src/quest-work.js、src/quest-puzzles.js、src/quest-route.js、src/material-guide.js | 正式配方、樣本配對、里程定位、帶路與缺料來源 |
| src/quest-ui.js、src/quest-contact.js、src/quest-lines.js、src/quest-notes.js、assets/errand.js | 日誌、現場對話、生存筆記與標記 |
| src/disaster-data.js、disaster.js、disaster-save.js | 末日世界設定、危害與互動、研究與家園、增量資料校驗 |
| src/disaster-ui.js、disaster-trial.js、assets/disaster.js | 偵測、試玩入口、導航及街景演出 |

| src/destinations.js、src/world.js、src/elevator.js | 世界識別與目的地策略、獨立崩塌及停留計時、出發條件與艙體資料 |
| src/data.js、src/regions.js | 原型參數、角色與樓層資料 |
| src/game.js、src/physics.js | 固定步長的狀態更新、操作規則、戰鬥與碰撞 |
| src/coins.js | 家園電梯幣餘額、擊倒獎勵與扣款檢查 |
| src/haven-data.js、src/haven.js、src/haven-ui.js、src/haven-trial.js、assets/haven.js、assets/haven-fronts.js | 安全層排程、店員服務、地圖與獨立試演、商街場景與人物動畫 |
| src/pantry.js、src/living-data.js、src/living.js、src/living-ui.js、assets/living.js | 食材保存、設施互動、場景搜索、圖像與提示 |
| src/provision-data.js、src/survival.js、src/kitchen.js、src/kitchen-ui.js、assets/hearth.js | 飲食數值、消耗、壁爐料理與爐火動畫 |
| src/interior-data.js、src/interior.js、src/interior-ui.js、assets/interior.js | 電梯樣式、家具安置、購買確認及窗景掛飾繪製 |
| src/shop-data.js、src/shop.js、src/shop-ui.js、assets/shop.js | 商店分類、試玩價格、交易與商品圖示 |
| src/farm-data.js、src/farm-bays.js、src/farm.js、src/farm-ui.js、assets/farm.js | 農牧品種、進度與收成、操作面板及圖示 |
| src/farm-scene.js、assets/farm-scene.js、src/farm-trial.js | 批次顯示、像素動畫與獨立試演 |
| src/workshop.js、src/expedition.js | 材料、配方、成長、互動、崩塌和世界事件 |
| src/progression.js、src/skill-bar.js、src/careers.js、src/routes.js、src/role-ui.js | 職業、技能、分支任務、領獎、創角畫面與主動換人 |
| src/talent-data.js、src/talents.js | 天賦定義、階級權重、抽取、進化、融合和變異 |
| src/talent-events.js、src/talent-state.js | 活動與探索事件、舊版天賦遷移和資料檢查 |
| src/talent-ui.js、src/talent-actions.js | 天賦介面、預覽及確認操作 |
| src/practice.js | 首趟無怪場景、練習怪與舊檔接續 |
| src/mission-guide.js | 依本層分支進度、位置及崩塌狀態提供任務和撤離提示 |
| src/guide.js | 依實際搬運、門況與停留進度決定首趟目標與可用操作 |
| src/building.js、src/editor.js | 艙房配置、家具碰撞、建造預覽和拖曳 |
| src/attributes.js、src/luck.js、src/attribute-ui.js、assets/stat-icons.js | 角色屬性與自由點數、幸運機率、配點頁及圖示 |
| src/save.js、src/account-ui.js | 本機快照、版本檢查、讀寫失敗處理、帳號清除確認與跨分頁停寫 |
| src/main.js、src/controls.js | 遊戲迴圈、輸入與音效 |
| src/equipment.js、src/equipment-ui.js、assets/gear-icons.js | 裝備資料、配方、穿脫、管理頁與圖示 |
| assets/doll.js、assets/accessories.js、assets/actors.js | 頭部畫素、髮型、臉飾、持物與分層動作 |
| src/fashion.js、src/fashion-ui.js、src/fashion-power.js、src/fashion-info.js、assets/fashion.js | 套裝、衣櫃、試穿、屬性、套裝能力與分層繪圖 |
| src/motion.js、src/view.js、src/hud.js、src/menus.js、assets/ | 角色與鏡頭同步、介面、原創繪圖與動畫 |
| tests/、tools/ | 邏輯回歸測試及單檔建置 |

## 開發交接

先查最新 main、相關程式，以及 [AGENTS](AGENTS.md)、[規則](docs/RULES.md)、[進度](docs/PROGRESS.md)、[計畫](docs/ROADMAP.md)、[角色](docs/CHARACTERS.md)、[美術](docs/ASSETS.md)、[更新紀錄](docs/CHANGELOG.md)。使用者最新明確指示優先。

本作與 GameTest 獨立，只承接共用協作程序。長期方向包括原創 Q 版紙娃娃換裝、天賦、無限進化與單機驗證後的多人化。力量體系後續設計待確認。
