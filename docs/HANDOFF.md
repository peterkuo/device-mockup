# device-mockup 專案交接

> **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**

## 目標與使用情境
- 產品：**手機電腦樣機套殼產生器 Device Mockup**（Top 100 #022，對標 Mockuphone / Shots.so / Rotato）。
- 80/20 核心：免登入、零廣告、無浮水印、無 Pro 付費牆；開箱即有 3 組內建範例畫面，支援上傳／拖放／`Ctrl+V`（`⌘V`）貼上截圖，自動套入手機、筆電、平板、瀏覽器、雙機組合與雙手機外框，自由調整陰影角度／深度、漸層底圖／透明底、比例與 `1×`/`2× HD` PNG 匯出。
- 主要裝置：全裝置通用（桌機 `1280×800` 左右雙欄工作室、無右側卷軸；手機 `390×844` 上方預覽＋3 分頁單手控台，首屏完整容納主按鈕「下載 PNG」）。
- 地區分類：**(C) 可泛化工具**（無地區法規／格式綁定，公開清單不標記 `data-region`）。

## 預覽編號與 Beta 標記
- 版號：`version.js` 為 `const RELEASE = 'v001';`；頁首低調顯示 `v001 · Beta by TaiOne`（`dir="ltr"`、可選取純文字、不可點擊）。
- 本輪為首次建立，`history/index.json` 為 `[]`，`tools/blocked-versions.json` 為 `[]`。

## 檔案分工、資料保存與離線機制
- `index.html`：語意化版面、頂列極簡（R100，`#language` 收於「？」頂端）、R098 `#toast` `popover="manual"`（含 4 秒 Undo 按鈕）、R034 分段說明、R042 `#moreApps` 與意見許願箱 `#feedback`。
- `mockup.js`：純 Canvas 2D 渲染引擎（3 組程序化範例畫面、6 種裝置組合、3 種機身材質、物理導向三層柔和陰影與高光、7 組精選漸層＋透明底＋自訂漸層、iOS Safari 記憶體防護）。
- `app.js`：狀態管理、拖放／上傳／貼上、角度旋鈕指標與鍵盤操作、R053 僅含樣式參數之分享連結、版本化 `localStorage`（`device-mockup.settings.v1` 與 `device-mockup.language`，全包 `try/catch`）。
- `style.css`：無印工作室低彩度 Design Tokens、桌機 `1280×800` 零卷軸、手機 `390×844` 首屏全收、`prefers-reduced-motion` 支援。
- `locales.js`：完整 18 語系（80 keys/語系，繁中與英文為主並含 RTL 阿拉伯文）。
- `tools/directory-names.json`：已填妥 18 語系公開清單顯示名稱並通過 `validateDirectoryNames()`。
- `site.js` / `sw.js` / `download.js` / `versions.js` / `offline.html`：GoatCounter 限定 `https://peterkuo.github.io/device-mockup/`（`t=device-mockup`）、瀏覽器自動查版與主畫面手動更新隔離、`hasCustomImage` 載入截圖時防止更新重載。
- `icons/app-180.png`、`app-192.png`、`app-512.png`：由 `tools/icons.mjs` 程序化繪製之筆電＋手機極簡圖示。

## 已通過驗收證據（2026-12-26，本機 Headless Edge / Node v24.20.0）
- **JS 語法檢查**（`node --check` 全 8 支 JS）：0 錯誤。
- **`node --test tools/verify.mjs`**：19/19 通過（18 語系完整度、`offline.html` 同步與白名單、SW 預快取、GoatCounter 隔離、歷史封存防護、`directory-names.json`、`preview.mjs` 放行清單、互動 ID 接線、`MockupEngine` Safari 畫布上限）。
- **`webapp-kit/tools/stability-lint.mjs device-mockup`**：0 error(s), 0 warn(s)。
- **`webapp-kit/tools/stability-smoke.mjs device-mockup`**：5/5 gates 通過（clean-load、corrupt-storage、3 viewports overflow、offline-mode、rapid-clicks）。
- **端對端 CDP 實測＋視覺截圖複核**（暫存腳本測完已刪除）：
  - 桌機 `1280×800`：38 個可見控件全數通過 Hit-Test／無裁切／無水平溢位／右側面板零卷軸、`下載 PNG` 首屏可見。
  - 手機 `390×844`：28 個可見控件全數通過 Hit-Test／最小觸控尺寸／無水平溢位、3 分頁切換正常、`下載 PNG` 完整落在首屏內。
  - 核心流程：6/6 裝置切換皆更新畫布、材質與背景切換生效、陰影角度滑桿與旋鈕即時連動、上傳合成 PNG 顯示清除鈕、清除與重設均出現 Undo Toast 且成功復原、`localStorage` 重整還原正確、`zh-TW` / `de` / `ar`（`dir="rtl"`）無爆版、`file://` 直開 `offline.html` 正常渲染且不含線上專屬更新／歷史區塊。
- **待實機項目**：iPhone／iPad Safari 實際加入主畫面、獨立視窗手動更新、照片圖庫上傳與 `2× HD` 匯出記憶體體感；Android Chrome 安裝與剪貼簿複製圖片。

## 本機預覽、測試與建置指令
```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 發布員待辦規格（本對話依解耦鐵律未執行建倉與推送）
- 儲存庫名稱與資料夾一致：`device-mockup`（公開 repo，分支 `main`，Pages 來源 `main` 根目錄）。
- 預期正式網址：`https://peterkuo.github.io/device-mockup/`
- 預期統計路徑：`https://taione.goatcounter.com/count` → `/device-mockup/`
- 預期英文 About：`Wrap screenshots into clean phone, laptop, tablet, browser and dual-device frames with directional shadows and gradient backdrops. 100% offline, no uploads.`
- 公開清單：`tools/directory-names.json` 已填妥 18 語系；無硬地區標記（不加 `data-region`）。建議簡短介紹草稿：「拖入截圖一鍵套入手機、筆電、平板與瀏覽器外框，自由調整陰影角度與漸層底圖，免上傳、無浮水印輸出 PNG。」
- Local 清單：本對話已執行 `catalog.mjs --add device-mockup` 與 `--refresh`。
- GH 狀態：**待 GH 發布員單線建倉、推送 `main`、啟用 Pages、線上驗收並投遞 `directory-queue`。**

## 已知限制與下一步
- `Beta` 期：剪貼簿「複製圖片」在 `file://` 或部分舊瀏覽器會安全降級提示改用「下載 PNG」。
- 待 GH 發布員發布上線後，依正式網址完成線上 `smoke --url` 與 GoatCounter 請求確認；日後轉正式版前再補做 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T12:19:31.995Z
- **GitHub 儲存庫**：https://github.com/peterkuo/device-mockup（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/device-mockup/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs device-mockup --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
