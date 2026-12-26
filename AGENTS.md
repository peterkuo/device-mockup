# device-mockup 專案規則

此為獨立的 GitHub Pages 靜態 Web App（手機電腦樣機套殼產生器，Top 100 #022）。先讀相鄰 `../webapp-kit/AGENTS.md` 及其共用章節；無法存取時讀 [完整規則快照](docs/WEBAPP-RULES.md)。用繁體中文（台灣）溝通。

- 每次施工先依共用開工流程檢查規範更新，再依序閱讀 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先完整讀完第一、二層，絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 與 Git 工作區；預設嚴格隔離不讀其他專案。
- 版號格式為小寫 `v` 加至少三位數（`version.js` 嚴格保持 `const RELEASE = 'v001';`）；試作期頁首低調顯示 `v001 · Beta by TaiOne`（整組純文字、可選取複製、不可點擊、`dir="ltr"`）。
- 所有修改於首次預覽前執行 `node tools/prepare-preview.mjs` 建置 `offline.html`，並通過 `node --test tools/verify.mjs`、共用庫 `tools/stability-lint.mjs device-mockup` 與 `tools/stability-smoke.mjs device-mockup`。
- **新 App 首發 GH 單線解耦**：本專案目前已完成本機驗收與首次提交，尚未建倉；GitHub 建倉、推送、Pages 啟用與投遞 `directory-queue` 統一交由常駐窗口「**GH 發布員**」單線處理。

## 本專案特有規範與邊界

- **100% 純前端 Canvas 2D**：零後端、免登入、零廣告、零外部 CDN、零 40MB+ 模型、零 FFmpeg.wasm（無需 COOP/COEP）。
- **iOS Safari 記憶體保護**：上傳截圖解碼時自動等比縮小至最長邊 ≤ `2400px`；匯出畫布總像素上限為 `14,000,000 px`，避免 Safari Canvas backing-store 崩潰。
- **隱私與分享（R053）**：截圖絕不上傳、不寫入 `localStorage` 或 URL；「分享樣式」僅編碼外框／配色／比例／陰影參數至網址片段 `#...`。
- **離線與歷史白名單**：`tools/verify.mjs` 與 `tools/history.mjs` 僅放行 `#feedback`、`#moreApps`（`https://peterkuo.github.io/webApps/`）與兩行本機 `URL.createObjectURL` 賦值（`img.src = url;`、`a.href = url;`）。
- **地區分類**：屬 `(C) 可泛化工具`（無地區法規／格式限制，不加 `data-region`），已備妥 18 語系 UI 與 `tools/directory-names.json`。
