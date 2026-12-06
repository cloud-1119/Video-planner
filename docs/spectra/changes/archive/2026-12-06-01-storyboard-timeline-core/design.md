## Context

專案目前是空的 git 倉庫，只有 Spectra 設定（`.spectra.yaml` 設定 `tdd: true`、`locale: tw`）。使用者要一個給 Claude Code／Codex 製作歌曲 MV 的分鏡規劃工具：仿剪輯軟體的軌道，把分鏡文字（.md）排在音訊時間軸上。discuss 階段已決定：

- 執行形式原採「本機網頁工具」（`npm run dev` 後開啟 localhost）。實作期間使用者改要求「不要 localhost 伺服器，直接做成 HTML 使用」與「打開時直接是軌道畫面」，見決策「以單一 HTML 檔交付，直接開啟不需伺服器」與「啟動直接進入軌道畫面並以草稿專案開始」。開發仍用 Vite + TypeScript 與 Vitest 測試先行，File System Access API 讀寫硬碟上的檔案。
- 整體拆成三個 change：本 change（核心時間軸與分鏡編輯）、`02-` AI 時序腳本匯出、`03-` 流程圖分頁與圖片匯出。後兩者讀取本 change 定義的專案資料模型。
- 分鏡範本採用的補充要素：文字排版、構圖、光線與氛圍、轉場、音樂對齊、強度補充（緩動曲線、節拍反應）、素材與參考；不採用「角色／主體」。

使用者本人是唯一操作者；產出的檔案會由 AI 編碼代理直接讀取，也可能被 AI 代理修改。

## Goals / Non-Goals

**Goals:**

- 以專案資料夾為單位，讓工具與 AI 代理讀寫同一批檔案。
- 雙擊單一 HTML 檔即可使用，開啟就是軌道畫面；尚未選資料夾時也能先以草稿操作。
- 音訊軌（波形、播放、時間尺、縮放）與多條分鏡軌，分鏡方塊可匯入、新建、移動、調整邊緣、刪除。
- 右側編輯欄編輯 .md、語音輸入、存檔寫回原檔，並在外部修改時提醒。
- 專案存檔、重新開啟、未儲存提醒。
- 套用指定配色與參考圖風格的介面。

**Non-Goals:**

- AI 時序腳本匯出（`script.md`／`script.json`）與 BPM、fps、解析度等專案設定：屬於 `02-` change。
- 流程圖分頁、即時同步、PNG／SVG／Mermaid 匯出：屬於 `03-` change。
- 復原／重做（undo/redo）、多選與複製貼上分鏡方塊：本 change 不做，之後視使用情況另開 change。
- 節拍偵測與節拍格線吸附：不做；音樂對齊先由使用者在 .md 內以文字描述。
- 多條音訊軌：每個專案只有一個音訊檔。
- Firefox／Safari 支援：缺少 File System Access API，已否決以「下載檔案」代替存檔的做法，因為使用者要求「修改後存檔即可」寫回原檔。
- 桌面 App 封裝（Tauri／Electron）：discuss 已否決，安裝與維護成本高；本設計的儲存層介面保留日後封裝的空間。
- 多份草稿或草稿自動保存：草稿只在記憶體中，關閉分頁前由離開確認提醒；不寫入 IndexedDB。
- 檔案監看（即時偵測外部修改）：改用「視窗取得焦點時重新讀取」與「存檔前比對修改時間」兩個較簡單的機制。

## Decisions

### 以專案資料夾為單位並在匯入時複製檔案

專案就是一個資料夾：`project.mvplan.json`、`storyboards/`、`audio/`、`templates/storyboard.md`。匯入的 .md 與音訊一律複製進資料夾。

- 理由：資料夾自成一體，AI 代理只要看這個資料夾就有完整資訊；路徑都能寫成相對路徑；外部檔案被移動也不影響專案。
- 替代方案：只記錄原檔位置。否決原因：瀏覽器無法取得檔案的絕對路徑，重開瀏覽器後也無法再存取專案資料夾以外的檔案。
- 代價：音訊檔會多一份副本（一首歌約 5–15 MB，估計值；未實測，但不影響任何決策）。

### 時間記在專案檔而非 .md

分鏡方塊的 `start`、`end`、`trackId` 只存在 `project.mvplan.json`，.md 只放內容。

- 理由：拖曳方塊只需改專案檔，不會頻繁改寫 .md，也避免與 AI 代理同時改寫 .md 而衝突。
- 替代方案：把時間寫進 .md 的 frontmatter。否決原因：每次拖曳都要寫多個檔案，且一份 .md 無法被兩個方塊共用。

### 純邏輯模組與介面分離以利測試先行

純函式模組（不碰 DOM、不碰檔案系統）負責所有可計算的規則，全部用 Vitest 測試：

- `src/model/`：專案型別、驗證（含錯誤訊息）、序列化（時間四捨五入到 3 位小數）。
- `src/timeline/ops.ts`：放置（placement）、移動、邊緣調整、吸附、不重疊與最短 0.5 秒規則、時間軸長度。
- `src/audio/peaks.ts`：波形峰值計算。
- `src/md/`：frontmatter 解析與寫回（保留其他鍵與順序）、方塊標籤、範本內容、`S<NN>` 編號、重名加尾碼。

介面層（`src/ui/`）只把滑鼠位置換算成時間後呼叫上述函式，再依結果重繪。

### 儲存層介面 ProjectStorage

定義 `ProjectStorage` 介面，兩個實作：`FsAccessStorage`（包裝 `FileSystemDirectoryHandle`）與 `MemoryStorage`（測試用）。介面方法：

- `readText(path)`、`writeText(path, text)`
- `getFile(path)`：回傳 `File`（取得 `lastModified` 與音訊內容）；檔案不存在時丟出 `NotFound` 錯誤
- `exists(path)`、`list(dir)`、`isEmpty()`、`mkdir(path)`
- `copyIn(file, dir)`：依重名規則決定檔名後寫入，回傳相對路徑

新建、開啟、存檔、匯入、讀寫 .md 的流程都只依賴這個介面，因此能以 `MemoryStorage` 測試完整流程。最近專案的資料夾控制代碼存在 IndexedDB，重新開啟時呼叫 `requestPermission({ mode: 'readwrite' })`。

### 應用狀態集中於單一 store

單一 `AppStore` 持有：專案資料、未儲存旗標、播放頭時間、選取的方塊與軌道、縮放（每秒像素數）與捲動位置、各方塊標籤與遺失狀態、編輯欄狀態。所有修改都透過命令函式（例如 `moveClip`、`resizeClip`、`addTrack`），命令內部呼叫 `ops.ts` 並設定未儲存旗標；介面訂閱 store 重繪。不引入前端框架：互動集中在時間軸，以原生 DOM 與 Canvas 足以處理，也讓 AI 代理日後容易修改。

### 時間軸繪製方式

- 時間尺與波形用 Canvas 繪製，只畫可見範圍；波形峰值依目前縮放重新分桶，結果快取到縮放改變為止。
- 分鏡方塊用絕對定位的 DOM 元素，方便處理游標、雙擊與拖曳。
- 播放用 `HTMLAudioElement`（長檔案不需整段解碼才能播放）；波形另以 `AudioContext.decodeAudioData` 解碼一次。播放頭以 `requestAnimationFrame` 讀取 `audio.currentTime` 更新。
- 吸附距離以「螢幕 8 像素」換算成秒（`8 / pixelsPerSecond`），所以縮放越大吸附越精細。

### 編輯欄採原始 Markdown 加標題欄位

編輯欄是一個標題輸入框（對應 frontmatter `title`）加一個 Markdown 文字區（本文），不做逐欄位表單。

- 理由：範本已用標題劃分類別，直接寫 Markdown 最有彈性，與 AI 代理寫的格式一致，也不需要可靠的反向解析。
- 替代方案：每個類別一個表單欄位。否決原因：使用者自訂範本後欄位就對不上，且無法表達類別以外的自由內容。
- frontmatter 以 `yaml` 套件的 Document API 解析與寫回，以保留其他鍵的順序。

### 語音輸入使用 Web Speech API

使用 `webkitSpeechRecognition`／`SpeechRecognition`，`continuous: true`、`interimResults: true`，語言可選 `zh-TW`（預設）、`en-US`、`ja-JP`。最終結果插入到最後取得焦點的欄位的游標位置。

- 已知限制：Chrome 會把語音送到 Google 伺服器辨識，需要連網；不支援時提示改用 Windows 的 Win+H。

### 介面視覺語言

色彩 token（CSS 自訂屬性）：

| Token | 值 | 用途 |
| --- | --- | --- |
| `--obsidian` | #0E1118 | 背景 |
| `--mint` | #10B981 | 分鏡方塊、選取外框、播放頭 |
| `--neon` | #8B5CF6 | 音訊軌、波形、播放按鈕 |
| `--code-text` | #F3F4F6 | 文字 |
| `--track-border` | #374151 | 軌道分隔線、面板邊框、刻度 |

參考圖轉譯成的元素：

- 分鏡方塊與面板用 `clip-path` 斜切角（右上與左下切角），呼應調色盤參考圖的卡片。
- 選取狀態與面板標題用「」角括號式的角落框線（只畫四角的 L 形線）。
- 軌道標頭左側用直排小字標籤（`writing-mode: vertical-rl`），例如 `AUDIO／音訊`、`TRACK 01`。
- 時間尺畫成條碼式刻度：每秒細線、每 5 秒中線、每 15 秒粗線加時間碼。
- 分鏡編號與時間碼用大字號等寬粗體，呼應目次參考圖的大號編號。
- 半色調網點（CSS radial-gradient 圖樣）用於背景質感與拖曳中的方塊；遺失檔案的方塊用斜條紋警示圖樣（呼應 DANGER 斜線），因配色中沒有紅色。
- 字型：英數用 Space Grotesk（標題）與 JetBrains Mono（時間碼、標籤），以 `@fontsource` 隨程式打包，離線可用；中文用系統字型 `"Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif`，避免打包大型中文字型。

### 以單一 HTML 檔交付，直接開啟不需伺服器

`npm run build` 以 `vite-plugin-singlefile` 把程式、樣式、字型全部內嵌成 `dist/index.html`，再由 `postbuild` 複製為專案根目錄的 `MV-Planner.html`。使用者雙擊即可在 Chrome／Edge 以 `file://` 開啟。

- 理由：使用者明確要求不使用 localhost 伺服器。實測 Chrome 的 `file://` 頁面 `isSecureContext` 為 true、具備 `showDirectoryPicker` 與 IndexedDB，資料夾讀寫可用。
- 字型只打包 Space Grotesk 與 JetBrains Mono 的 latin 字集；中文用系統字型。建置後檔案約 358 KB（實測）。
- 建置檢查：`postbuild` 確認 `MV-Planner.html` 不含外部 `<script src=`、`<link href=` 與 `url(` 檔案參照，否則建置失敗。
- 替代方案：保留 `npm run dev` 的本機伺服器。否決原因：使用者每次使用都要先啟動伺服器。
- 開發時仍可用 `npm run dev`（Vite 開發伺服器）做即時重新載入，但交付物是 `MV-Planner.html`。

### 啟動直接進入軌道畫面並以草稿專案開始

開啟工具時沒有起始畫面，直接顯示時間軸：

1. 記住的資料夾存在，且 `queryPermission({ mode: 'readwrite' })` 已是 `granted` → 直接開啟該專案（啟動時沒有使用者手勢，不得呼叫 `requestPermission`）。
2. 其他情況 → 建立草稿專案：`createDraft()` 以 `MemoryStorage` 建立標題 `未命名 MV`、一條 `分鏡 1` 軌的專案，`AppStore.draft` 為 true，標題列顯示 `草稿（尚未存到資料夾）`。

啟動決策抽成可測的函式（`src/app/startup.ts` 的 `chooseStartup`），`src/main.ts` 只負責呼叫與掛載畫面。原本的起始畫面模組（`renderStartScreen`）移除；`isFsAccessSupported` 移到不依賴起始畫面的模組。

- 理由：使用者要求開啟就能操作，不必先決定資料夾。
- 替代方案：保留起始畫面但預設選中上次專案。否決原因：仍多一個步驟。

### 草稿第一次存檔時才選擇資料夾

草稿的存檔（存檔鈕或 Ctrl+S）先呼叫 `materializeDraft(store, target)`：目標資料夾必須為空；把 `MemoryStorage` 中專案檔以外的所有檔案以相同相對路徑複製過去、建立 `storyboards/` 與 `audio/`，再把 `AppStore.storage` 換成資料夾儲存、`draft` 改為 false、寫入 `project.mvplan.json`，並記住資料夾。寫入專案檔失敗時退回草稿狀態。之後的存檔與一般專案相同。

- 理由：分鏡與音訊的相對路徑在草稿與資料夾中相同，搬移時不需改寫專案資料。
- 工具列的「新建專案」「開啟專案」「重新開啟最近專案」在目前專案未儲存或編輯欄有未存內容時，先詢問 `目前專案有尚未儲存的變更，確定離開？`；失敗時保留目前專案並顯示錯誤。

## Implementation Contract

**可觀察行為**（詳見各 spec）：

- 啟動：直接顯示時間軸；依「啟動直接進入軌道畫面並以草稿專案開始」決定開啟上次專案或草稿。草稿第一次存檔選空資料夾。不支援的瀏覽器仍可操作草稿，存檔、新建、開啟時顯示需要 Chrome 或 Edge 122 以上版本。
- 主畫面：上方工具列（專案標題、未儲存標記或草稿標記、新建專案、開啟專案、重新開啟最近專案（有記住的資料夾時）、存檔、開啟音訊、開啟分鏡檔、新建分鏡、新增軌道）；中間時間軸（時間尺、音訊軌、分鏡軌、播放頭）；下方播放控制與時間顯示；右側編輯欄（雙擊開啟）。
- 快捷鍵：Space 播放／暫停、Ctrl+S 儲存（編輯欄未存的 .md 與未存的專案檔都寫入）、Delete／Backspace 刪除選取方塊、Ctrl+滾輪縮放、拖曳時按 Alt 停用吸附。焦點在文字欄位時，Space 與 Delete 不觸發時間軸動作。

**資料格式**：

- `project.mvplan.json`：見 project-workspace spec 的 Project file format。id 以 `crypto.randomUUID()` 產生。
- 分鏡 .md：可選的 YAML frontmatter（`id`、`title`、`tags` 與任何其他鍵）加 Markdown 本文；範本結構見 storyboard-template spec。

**失敗模式**（都以畫面上的訊息呈現，不寫入任何檔案）：

- 開啟專案的驗證錯誤：顯示 spec 中的錯誤訊息表，保留目前專案。
- 草稿存到非空資料夾或新建到非空資料夾：`資料夾必須為空`，不寫入任何檔案，保留目前狀態。
- 音訊解碼失敗：`無法解碼音訊檔：<檔名>`，保留原音訊。
- 匯入非 .md：`只接受 .md 檔`；空間不足：`此位置空間不足`。
- 寫入失敗（權限遭撤回或磁碟錯誤）：顯示 `儲存失敗：<錯誤訊息>`，未儲存標記保持不變。
- 語音辨識錯誤：見 storyboard-editor spec。

**驗收方式**：

- `npm test`：Vitest 涵蓋所有純邏輯模組與以 `MemoryStorage` 執行的專案流程（新建、開啟、存檔、匯入、新建分鏡、存檔寫回 .md、外部修改偵測）；每個 spec 中帶 Example 表格的情境都有對應測試。
- `npm run build`：TypeScript 型別檢查、Vite 建置成功，並產生通過自足檢查的 `MV-Planner.html`。
- 手動驗收清單（`docs/manual-checklist.md`）：直接開啟 `MV-Planner.html`，在 Chrome 中逐項操作拖曳、邊緣調整、吸附、播放、縮放、語音輸入、重開瀏覽器後重新開啟專案。

**範圍**：

- 範圍內：上述 5 個 capability、介面視覺語言、單一 HTML 檔建置。
- 範圍外：Goals / Non-Goals 中列出的所有項目。

## Risks / Trade-offs

- [File System Access API 僅限 Chromium 瀏覽器] → 存檔、新建、開啟時明確提示；儲存層介面獨立，日後可換成桌面 App 的檔案存取實作。
- [Web Speech API 需要連網且語音會送到 Google] → 編輯欄的語音按鈕提示文字說明此事，並提供 Win+H 作為替代。
- [AI 代理與使用者同時修改同一份 .md] → 存檔前比對最後修改時間並詢問；視窗取得焦點時重新讀取標籤。仍可能在「詢問後選擇覆蓋」時蓋掉 AI 的修改，這是使用者明確選擇的結果。
- [長音訊解碼耗時與記憶體] → 只解碼一次並快取峰值；播放不依賴解碼結果。10 分鐘以上的音訊未實測，若解碼超過 5 秒，再考慮改用 Web Worker（需實測確認）。
- [`file://` 頁面共用同一個來源] → 不同位置的 `MV-Planner.html` 共用 IndexedDB 中記住的資料夾，換了檔案位置仍會開啟同一個最近專案；目前可接受。
- [草稿第一次存檔時，複製完檔案後寫專案檔失敗（或複製到一半失敗）] → 已複製的檔案會留在所選資料夾，重試同一個資料夾會因「資料夾必須為空」被拒絕，需手動清空。ProjectStorage 目前沒有刪除檔案的介面，補上它並在失敗時清理是後續工作；此情況需要磁碟或權限錯誤才會發生，目前可接受（審查報告 draft.ts 警告，已知限制）。
- [草稿只在記憶體中] → 關閉或重新整理分頁會遺失草稿；有內容時由離開確認提醒。
- [Web Speech API 在 `file://` 下的行為未實測] → 由使用者驗收 4.2 確認；若不可用，再另開 change 處理。
- [無復原功能，誤刪方塊] → 刪除只移除方塊，.md 檔仍在 `storyboards/`，可重新匯入；專案檔只在存檔時寫入，不存檔重開即可回到上次狀態。
