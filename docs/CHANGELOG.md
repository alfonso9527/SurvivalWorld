# 更新紀錄

以 GitHub 提交為準；本文件為開發交接摘要。每次更新記載台灣日期、版本、變更內容、提交參照、實際測試與部署狀態。

| 日期（台灣） | 版本 | 內容 | 狀態 |
|---|---|---|---|
| 2026-12-18 | v0.7.0 | 從 [b7b0c06](https://github.com/alfonso9527/SurvivalWorld/commit/b7b0c060f633fbc4065df3d11152512d2daea4e5) 接續，提交「新增 v0.7.0 時裝屬性、套裝能力與五格技能配置」。跨套試搭、18 件時裝屬性與三套專屬能力。K、L 依天賦和職業提供的主動技能起始，U、I、O 留空，後續可自由搭配。第 8 版保留原角色技能及衣櫃。 | 100 項測試、語法、建置、256 份舊存檔、343 種搭配及三種畫布流程通過。實體手機未測。[部署紀錄](https://github.com/alfonso9527/SurvivalWorld/actions) |
| 2026-12-18 | v0.6.0 | 從 [4d64fab](https://github.com/alfonso9527/SurvivalWorld/commit/4d64fab954441e698ead0783ce7ce7381fa3aa22) 接續，提交「新增 v0.6.0 時裝商店、動態試穿與永久衣櫃」。選好職業分支後可試穿並用免費券購買六套原創時裝。三部位自由混搭，頭像和角色同步。第 7 版存檔保留衣櫃與餘券。取得方式與價格暫定。 | 88 項測試、語法、離線建置、256 份舊檔、三種畫布操作模擬及 686 張左右造型檢查通過。實體手機未測。[部署紀錄](https://github.com/alfonso9527/SurvivalWorld/actions) |
| 2026-12-18 | v0.5.0 | 由 [75a0a1e](https://github.com/alfonso9527/SurvivalWorld/commit/75a0a1ea41a08d941ddf54033a0f38294d50d5c8) 接續，提交「調整 v0.5.0 開局，首趟搬運後換樓解鎖職業」。先抽出生天賦，搬回門外家具並換樓後才抽職業、選分支及使用技能。第 6 版快照保留舊角色和電梯。 | 80 項測試、語法、單檔建置、三種畫布操作及 512 份舊版存檔遷移通過。部署見 [Actions](https://github.com/alfonso9527/SurvivalWorld/actions)。 |
| 2026-12-18 | v0.4.3 | 由 [685bb70](https://github.com/alfonso9527/SurvivalWorld/commit/685bb7034bf8a99924402f331de12c9c919bba4a) 接續，提交「新增 v0.4.3 主動重新創角與電梯家園繼承確認」。可從角色頁確認換人，重抽天賦與職業，保留電梯、倉庫及同層狀態。寫入失敗時保留原角色。 | 71 項測試、語法、單檔建置、三種畫布操作模擬、各 256 份 v0.4.1 與 v0.4.2 舊檔及 756 次換人存讀通過。推送後部署結果見 [Actions](https://github.com/alfonso9527/SurvivalWorld/actions)。 |
| 2026-12-17 | v0.4.2 | 由 [f750f30](https://github.com/alfonso9527/SurvivalWorld/commit/f750f3038d20ede0c900b1833b331d83c0d6d2c0) 接續，提交「暫時移除 v0.4.2 五大力量體系並保留舊角色技能」。停用加點、加成及跨職解鎖，保留五職、天賦進化與已學技能。分支常規獎勵暫改為經驗。快照第 5 版封存舊投入與點數。 | 63 項測試、語法、單檔建置、三種畫布操作及 256 份舊快照遷移通過。部署結果見 [Actions](https://github.com/alfonso9527/SurvivalWorld/actions)。 |
| 2026-12-17 | v0.4.1 | 由 [a696d8e](https://github.com/alfonso9527/SurvivalWorld/commit/a696d8ed353dd2617753f2c8a67a1380131f4111) 接續，提交「修正 v0.4.1 角色移動抽動與鏡頭不同步」。同步角色與鏡頭繪製、按實際位移播放步伐並對齊風行靴。沿用既有移速、碰撞和存檔。 | 59 項測試、語法、單檔建置及三種畫布操作模擬通過。等速跟隨時的水平擺動由 3～4 畫素降至 0。推送後部署結果見 [Actions](https://github.com/alfonso9527/SurvivalWorld/actions)。 |
| 2026-12-17 | v0.4.0 | 由 [73a1b71](https://github.com/alfonso9527/SurvivalWorld/commit/73a1b7194cf6540bd6281e66a31649d376a29af7) 接續，提交「實作 v0.4.0 天賦連鎖抽取、進化試煉、融合與永久變異」。試玩共 27 種天賦，新增每日與獻祭抽取、結晶、進化卡、診所試煉、融合、變異及系統通知。快照升為第 4 版，保留原天賦階級與家園。 | 53 項測試、語法、單檔建置、三種畫布模擬、256 份舊版快照遷移及 8,960 輪存讀通過。推送後部署結果見 [Actions](https://github.com/alfonso9527/SurvivalWorld/actions)。 |
| 2026-12-17 | v0.3.0 | 由 [35148ff](https://github.com/alfonso9527/SurvivalWorld/commit/35148ff0a9bd082723044184c2780d8f56757538) 接續，提交「實作 v0.3.0 天賦與職業抽獎、技能替換、玩法分支及多層自由建造」。新增可操作創角、五職、七技能、分支獎勵、加蓋、重排與家具拖曳。快照升為第 3 版，保留舊角色與家園。 | 40 項測試、語法、單檔建置、三種畫布及兩種建造預覽寬度模擬通過。推送後部署結果見 [Actions](https://github.com/alfonso9527/SurvivalWorld/actions)。 |
| 2026-12-16 | v0.2.0 | 由 `592b56a` 接續，提交「擴充 v0.2.0 單機探索、電梯家園、工坊與角色進化」。新增大地圖、室內支線、事件與守衛、電梯及材料倉擴建、家具、設備、製作、進化、夥伴與快照遷移。 | 29 項測試、語法與單檔建置、三種畫布尺寸模擬通過。公開站部署結果依 [Actions](https://github.com/alfonso9527/SurvivalWorld/actions) 為準。 |
| 2026-12-16 | v0.1.0 公開入口 | 從 `8378409` 更新 GitHub Pages 試玩入口與靜態發布設定，遊戲程式和存檔格式不變。 | Pages 已啟用，15 項測試通過，已核對資源相對路徑。發布狀態見 [Actions](https://github.com/alfonso9527/SurvivalWorld/actions)。 |
| 2026-12-16 | v0.1.0 部署 | 以 [ce06caa](https://github.com/alfonso9527/SurvivalWorld/commit/ce06caa3ed1de7ebcaf69fdac1f94a73e6558cb0) 發布擁有者專用的線上試玩站，未變更遊戲或存檔格式。 | 15 項測試通過，Chrome 預覽可開門、移動、拾取、擊倒怪物及查看背包。私人站已發布，確認登入入口，手機實機待測。 |
| 2026-12-16 | v0.1.0 | 電梯求生首個單機試玩版。新增移動、跳躍、戰鬥、路障、三種樓層配置、搬運入庫、門板、天賦、死亡繼承、觸控介面及離線建置。以 `618d734` 為基準，提交標題「實作 v0.1.0 電梯求生單機原型與離線試玩建置」。 | 15 項邏輯測試與建置通過，離線模擬輸入與繪製通過。瀏覽器實機待驗，Pages 未啟用。 |
| 2026-12-16 | 文件初始化（未建立遊戲版本） | 從 GameTest 移植通用開發分工、工作程序、文件維護、測試、資料保護及提交規範；依 SurvivalWorld 已確認方向建立專用規則、角色、美術與計畫。未移植前作玩法、程式、資料或素材。 | 本次文件提交；尚無遊戲建置或部署 |
