## Why

替歌曲 MV 這類有聲影片寫分鏡腳本時，目前缺少一個能「對著音訊時間軸」排列分鏡描述的工具，導致交給 Claude Code 或 Codex 生成影片時，時間點與畫面描述需要人工對照。這個 change 建立工具的核心：仿剪輯軟體的軌道介面，讓分鏡文字（.md）直接放在音訊時間軸上編輯與調整，後續的 AI 腳本匯出與流程圖都建立在它的資料之上。

## What Changes

- 新增單一 HTML 檔工具 `MV-Planner.html`（以 Vite + TypeScript 開發、`npm run build` 打包成一個檔案），在 Chrome／Edge 直接開啟即可使用，不需要伺服器；以「專案資料夾」為單位運作：資料夾內含專案檔 `project.mvplan.json`、`storyboards/`（分鏡 .md）、`audio/`（音訊）、`templates/storyboard.md`（分鏡範本）。
- 開啟工具時直接進入軌道畫面，沒有獨立的起始畫面：上次的專案若瀏覽器仍允許存取就直接開啟，否則以「草稿」專案開始（暫存在記憶體），第一次存檔時才選擇空資料夾；工具列提供新建專案、開啟專案、重新開啟最近專案。
- 新增音訊軌：載入歌曲或音訊（複製進專案的 `audio/`），顯示波形、時間尺、播放頭，支援播放／暫停、點擊時間尺跳轉、縮放與水平捲動。
- 新增分鏡軌：可有多條，同一軌內分鏡方塊不可重疊；以「開啟檔案」或拖曳 .md 進入軌道放置分鏡方塊（複製進 `storyboards/`），或以範本新建分鏡。
- 拖曳分鏡方塊本體可改變時間位置（可跨軌），拖曳左右邊緣可改變起點、終點與區間長度，並吸附相鄰邊緣與播放頭。
- 雙擊分鏡方塊於右側開啟編輯欄，編輯標題與 Markdown 內容，支援語音輸入（Web Speech API），按存檔寫回原 .md 檔；若檔案在外部（例如被 AI 工具）修改過，存檔前先確認。
- 新增分鏡範本，預先列出要素（文字、文字排版、物件、場景、構圖、光線與氛圍、素材與參考）與行為（特效、轉場、強度、音樂對齊）分類。
- 專案可儲存與重新開啟；未儲存時顯示標記並在關閉分頁前提醒。
- 介面採用指定配色（#0E1118、#10B981、#8B5CF6、#F3F4F6、#374151）與參考圖的粗獷排版風格（斜切角、角括號框、直排標籤、條碼刻度、半色調網點）。

## Non-Goals (optional)

範圍排除與被否決的方案記錄於 design.md 的 Goals / Non-Goals。

## Capabilities

### New Capabilities

- `project-workspace`: 單一 HTML 檔交付、啟動直接進入軌道畫面與草稿專案、草稿第一次存檔、新建／開啟／儲存專案資料夾與專案檔、切換專案前的未儲存確認、最近專案重新開啟
- `audio-timeline`: 音訊載入、波形、時間尺、播放與播放頭、縮放與捲動、時間軸長度規則
- `storyboard-tracks`: 多條分鏡軌、分鏡方塊的匯入／新建／刪除、移動與邊緣調整、不重疊與吸附規則
- `storyboard-editor`: 右側編輯欄、標題與內容編輯、存檔寫回 .md、外部修改偵測、語音輸入
- `storyboard-template`: 分鏡 .md 的範本結構、frontmatter 欄位與方塊標籤的決定方式

### Modified Capabilities

(none)

## Impact

- 新增程式碼：整個前端應用（`src/` 下的資料模型、時間軸運算、儲存層、介面），`index.html`、`package.json`、`vite.config.ts`、`tsconfig.json`；建置產物 `MV-Planner.html`（專案根目錄）。
- 新增相依套件：vite、vite-plugin-singlefile（打包成單一 HTML）、typescript、vitest、jsdom、yaml（frontmatter 解析）、@fontsource/space-grotesk、@fontsource/jetbrains-mono（只打包 latin 字集）。
- 瀏覽器需求：Chrome／Edge 122 以上（File System Access API、Web Speech API），以 `file://` 直接開啟；其他瀏覽器仍可開啟草稿，但存檔、新建、開啟專案時顯示不支援訊息。
- 後續 change 依賴本 change 的專案資料模型：`02-` AI 時序腳本匯出、`03-` 流程圖分頁與圖片匯出。
