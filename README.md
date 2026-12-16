# SurvivalWorld

2D 橫向卷軸動作求生網頁遊戲（專案名稱暫定）。單機先行，預留多人連線架構。與 GameTest《邊境防線》為獨立專案。

## 開發助手必讀
1. [AGENTS.md](AGENTS.md)：工作規範、分工及提交程序。
2. [共用規則](docs/RULES.md) 與 [目前進度](docs/PROGRESS.md)。
3. 依分工閱讀 [開發計畫](docs/ROADMAP.md)、[角色與天賦](docs/CHARACTERS.md)、[美術規格](docs/ASSETS.md)。
4. 檢查 [更新紀錄](docs/CHANGELOG.md) 與最新 main 提交。文件不可取代實際程式。

## 遊戲方向
- 2D 橫向卷軸、原創 Q 版紙娃娃角色。
- 即時操作、探索、殺怪、蒐集物資、生存及成長。
- 世界範圍逐漸縮減，生存規則定期變化。
- 角色創建時直接隨機獲得 D～SSS 天賦；天賦可影響天賦數量。
- 無限進化、多種力量體系共存。
- 永久死亡，獨立空間家園及家園倉庫保留。
- 先驗證核心操作與玩法，再擴展長期經營及多人。

建議技術方向：TypeScript、Phaser 3、Vite、IndexedDB、GitHub Pages；實際版本與資料結構待第一階段實作確認。目前只完成文件，尚無遊戲程式與部署。

協作規範來源：[GameTest main 75d70be](https://github.com/alfonso9527/GameTest/tree/75d70be240f850d3ef0e7819940dd4bc2690d6ab)。只移植共用開發流程，不移入原作玩法、角色、數值、版本、素材、帳號或存檔。
