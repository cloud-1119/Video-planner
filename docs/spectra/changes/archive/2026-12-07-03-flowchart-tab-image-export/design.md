## Context

01 與 02 已封存：時間軸、分鏡 .md、專案設定，以及存檔時寫出的 `script.md`／`script.json`。01 的 Non-Goals 把「流程圖分頁、即時同步、PNG／SVG／Mermaid 匯出」留給本 change，但沒有定義流程圖的內容。提案前使用者確認：

- 流程圖依時間自動產生：每條分鏡軌一條泳道、每個分鏡一個節點、同軌相鄰分鏡以箭頭相連，跟著時間軸即時更新；不做手動連線或自由畫布。
- 節點顯示標籤、時間區間，以及「場景」「特效」「轉場」段落的第一行摘要；不顯示小節.拍。
- 匯出寫進專案資料夾的 `exports/`。
- 存檔時只自動更新 `exports/flowchart.mmd`；PNG／SVG 只在按「匯出流程圖」時產生。

現有程式（已讀過原始碼確認）：

- `refreshClipInfo`（src/app/projectCommands.ts）在開啟專案、視窗回到前景、編輯欄存檔、匯入 .md、以範本新建分鏡後重讀所有 .md，把標籤與遺失狀態存進 `AppStore.state.clipInfo`。
- 播放時 `player` 每一格都以 `store.patch({ playhead })` 觸發 store 通知；時間軸以「重繪鍵」（把相關狀態序列化後比對）避免沒有變化時重畫。
- `saveAndExport`（src/app/scriptCommands.ts）是存檔鈕、Ctrl+S 與「匯出 AI 腳本」共用的流程：`saveAll` 後，專案檔寫入未失敗就呼叫 `exportScripts`。
- `ProjectStorage` 只有 `writeText` 與會自動改名的 `copyIn`，沒有覆寫二進位檔的方法；`FsAccessStorage` 內部已有私有的 `writeBlob`。

沿用的既有決策（皆仍有效）：

- 01-storyboard-timeline-core／「以單一 HTML 檔交付，直接開啟不需伺服器」：交付物仍是單一 `MV-Planner.html`（目前約 367 KB，實測於 02 建置輸出），因此不打包大型繪圖函式庫。
- 01-storyboard-timeline-core／「純邏輯模組與介面分離以利測試先行」：版面、SVG、Mermaid 都是純函式。
- 01-storyboard-timeline-core／「時間記在專案檔而非 .md」：流程圖只讀不寫，時間仍以專案檔為準。
- 02-ai-timeline-script-export／「匯出 AI 腳本按鈕與存檔走同一流程」：「匯出流程圖」同樣先存檔再寫檔，讓匯出結果與專案檔一致。
- 02-ai-timeline-script-export／「腳本輸出固定且不含時間戳記」：SVG 與 `.mmd` 同樣固定輸出。
- 02-ai-timeline-script-export／「剔除範本提示註解」：摘要沿用 `splitSections`，提示註解不會變成摘要。

## Goals / Non-Goals

**Goals:**

- 「時間軸」「流程圖」分頁；流程圖依時間自動產生並即時更新。
- 節點內容：標籤、時間、場景／特效／轉場摘要、遺失樣式；雙擊節點開啟編輯欄。
- 匯出 `exports/flowchart.svg`、`.png`、`.mmd`；存檔時更新 `.mmd`。

**Non-Goals:**

- 手動連線、自由拖放節點或自訂版面：使用者選擇依時間自動產生，手動維持的資料不納入。
- 在流程圖上編輯時間、拖曳節點改順序：時間只在時間軸調整。
- 節點顯示小節.拍、縮圖或圖片素材：本 change 不做。
- 打包 Mermaid 函式庫在工具內繪圖：見決策「自行產生 SVG，Mermaid 只輸出文字」。
- 匯出 PDF、JPG 或其他圖片格式：本 change 不做。
- 記住上次選的分頁：每次開啟都從「時間軸」開始。
- 流程圖的縮放與平移手勢：內容超出時以捲軸捲動。

## Decisions

### 自行產生 SVG，Mermaid 只輸出文字

畫面與 `exports/flowchart.svg` 都由純函式 `renderFlowchartSvg(layout)` 產生；`exports/flowchart.mmd` 由 `renderMermaid(model)` 產生純文字，工具本身不執行 Mermaid。

- 理由：Mermaid 函式庫打包後估計有數 MB（估計值，未實測；可用 `npm pack mermaid` 的解壓大小確認），會讓 `MV-Planner.html` 變大數倍；且 Mermaid 的版面無法表達「依時間排欄」與工具的配色。不論實際大小，自繪 SVG 都是畫面、SVG、PNG 三者一致所需，因此這個估計不影響決策。
- 替代方案：用 Mermaid 繪製畫面再匯出。否決原因：上述大小與版面限制，且 Mermaid 輸出含 `foreignObject`，轉 PNG 時會汙染 canvas。

### 版面以腳本順序決定欄位

`buildFlowchart(project, info)`：泳道 = 軌道順序；欄位 = 02 的腳本順序（開始時間、再軌道順序），每個分鏡獨佔一欄；箭頭連接同一泳道中相鄰的節點。節點寬高、欄距、泳道高度是固定常數，只影響外觀。

- 理由：欄位與 `script.md` 的編號一致，不同軌之間的先後也看得出來；固定尺寸讓 SVG 輸出可預測、可測試。
- 替代方案：x 座標與秒數成正比。否決原因：短分鏡的節點會重疊，文字放不下。
- 排序直接沿用 02 `buildScript` 的規則（抽出共用的排序函式），避免兩處不一致。

### 節點摘要在重讀 .md 時一併計算

`ClipRuntime` 新增 `summary: { scene: string | null; effect: string | null; transition: string | null }`。`refreshClipInfo` 讀檔時以純函式 `nodeInfoFromText(text, fileName)` 產生標籤、遺失狀態與摘要；寫 `.mmd` 時對當下讀到的檔案文字用同一個函式。

- 理由：`refreshClipInfo` 已在所有需要同步的時機讀檔，流程圖不必另外讀檔；畫面與匯出用同一套規則。
- 摘要截斷與跳脫的順序：先依原文截成 16 個字元加 `…`，Mermaid 再做 `#quot;` 等跳脫，避免跳脫字元被截斷。

### 流程圖視圖以重繪鍵避免播放時重畫

`flowchartView` 只在分頁可見時重繪，重繪鍵為序列化的 `project.tracks`、`project.clips` 與 `clipInfo`；播放頭移動不改變重繪鍵，因此不重畫。切換到「流程圖」分頁時一律重新計算一次。

### 存檔流程加入 .mmd，按鈕再加 SVG 與 PNG

- `saveAndExport` 在 `exportScripts` 之後呼叫 `exportFlowchartMmd(store)`，條件同腳本：專案檔寫入未失敗。回傳值新增 `flowchart` 欄位；`saveAll` 與其測試不變。
- `runFlowchartExport(store, editor, saveDraft, rasterize)`：草稿先走第一次存檔 → `saveAndExport` → 專案檔寫入未失敗時寫 `exports/flowchart.svg`，再以注入的 `rasterize(svg, width, height)` 轉成 PNG 寫入 → 全部成功才顯示匯出訊息。
- 寫入失敗或轉 PNG 失敗顯示 `流程圖匯出失敗：<訊息>`；後續成功的匯出會清掉這則舊訊息（與 02 腳本匯出的做法相同）。

### 新增覆寫二進位檔的儲存方法

`ProjectStorage` 新增 `writeBlob(path, blob)`：建立所需資料夾並覆寫同名檔案。`FsAccessStorage` 把既有的私有 `writeBlob` 改為公開；`MemoryStorage` 新增對應實作。PNG 以它寫入；SVG 與 `.mmd` 用既有的 `writeText`。

- 替代方案：用 `copyIn`。否決原因：`copyIn` 遇到同名檔案會改名為 `-2`，無法覆寫。

### PNG 由瀏覽器把 SVG 畫到 canvas

`rasterizeSvg`（src/ui/rasterize.ts）把 SVG 文字轉成 `data:image/svg+xml` 網址載入 `Image`，畫到兩倍大小的 canvas，再以 `canvas.toBlob('image/png')` 取得檔案。SVG 不含外部資源與 `foreignObject`，畫到 canvas 後仍可匯出。

- jsdom 沒有可繪圖的 canvas，因此這個函式不寫單元測試；匯出流程的測試注入假的 `rasterize`，實際轉檔由瀏覽器自動驗收與使用者在 `file://` 驗收確認。
- 文字使用系統字型堆疊（與介面中文字型相同），不嵌入字型；不同電腦的字型可能不同，屬可接受的外觀差異。

### 分頁放在工具列標題下方

主區域上方新增分頁列（「時間軸」「流程圖」兩個按鈕，目前分頁以薄荷綠底線標示），切換 `.shell__left` 內顯示時間軸＋播放列或流程圖視圖；「匯出流程圖」按鈕放在流程圖視圖的頂部列。顏色沿用 01 的色彩 token。

## Implementation Contract

**可觀察行為**：

- 分頁列：「時間軸」（預設）、「流程圖」。流程圖分頁頂部有「匯出流程圖」按鈕，下方是可捲動的流程圖。
- 流程圖版面與節點內容依 storyboard-flowchart spec；匯出檔案依 flowchart-export spec。
- 存檔鈕、Ctrl+S、「匯出 AI 腳本」：在既有行為之外更新 `exports/flowchart.mmd`。

**介面與資料形狀**：

```ts
// src/flowchart/model.ts
interface NodeSummary { scene: string | null; effect: string | null; transition: string | null }
interface NodeInfo { label: string; missing: boolean; summary: NodeSummary }
function nodeInfoFromText(text: string | null, fileName: string): NodeInfo; // text null = 遺失
function nodeLines(clip: { start: number; end: number }, info: NodeInfo): string[]; // 含 16 字截斷
interface FlowchartModel { lanes: Array<{ trackId: string; name: string; nodes: FlowNode[] }>; edges: Array<[number, number]> }
interface FlowNode { clipId: string; index: number; column: number; lane: number; lines: string[]; missing: boolean }
function buildFlowchart(project: Project, info: Record<string, NodeInfo | undefined>): FlowchartModel;

// src/flowchart/svg.ts
function renderFlowchartSvg(model: FlowchartModel): { svg: string; width: number; height: number };
// src/flowchart/mermaid.ts
function renderMermaid(model: FlowchartModel): string;

// src/storage/storage.ts：ProjectStorage 新增 writeBlob(path: string, blob: Blob): Promise<void>

// src/app/flowchartCommands.ts
const FLOWCHART_SVG_PATH = 'exports/flowchart.svg', FLOWCHART_PNG_PATH = 'exports/flowchart.png', FLOWCHART_MMD_PATH = 'exports/flowchart.mmd';
type Rasterize = (svg: string, width: number, height: number) => Promise<Blob>;
function exportFlowchartMmd(store: AppStore): Promise<{ ok: true } | { ok: false; error: string }>;
function runFlowchartExport(store: AppStore, editor: EditorLike, saveDraft: () => Promise<boolean>, rasterize: Rasterize): Promise<void>;

// src/ui/flowchartView.ts
function createFlowchartView(store: AppStore, hooks: { openClip(id: string): void; exportFlowchart(): void }): { el: HTMLElement; show(): void; hide(): void; destroy(): void };
// src/ui/rasterize.ts
const rasterizeSvg: Rasterize;
```

節點在 SVG 中帶 `data-clip-id`，讓畫面上的雙擊能找到分鏡；遺失節點帶 `data-missing="true"` 並以虛線外框繪製。

**失敗模式**：

- `exports/` 下任何檔案寫入失敗、或轉 PNG 失敗：`流程圖匯出失敗：<訊息>`；專案檔存檔結果不受影響；轉 PNG 失敗時不寫 PNG。
- 專案檔寫入失敗：沿用 `儲存失敗：<訊息>`，不寫 `exports/` 下任何檔案。
- 草稿按「匯出流程圖」後取消選資料夾：什麼都不寫，維持草稿。
- 分鏡 .md 遺失：不算失敗，節點以遺失樣式顯示。

**驗收方式**：

- `npm test`：每個 spec scenario 與 Example 都有對應測試，以 `// spectra-scenario: <capability> / <scenario>` 標註；`.mmd` 完整範例逐行比對；版面以 `buildFlowchart` 的欄位、泳道與箭頭驗證；SVG 測試檢查 `xmlns`／`viewBox`、節點的 `data-clip-id` 與不含外部參照。
- `npm run build`：型別檢查、建置與單一檔案自足檢查通過。
- 手動驗收：docs/manual-checklist.md 新增「G. 流程圖分頁與匯出」，在 Chrome 直接開啟 `MV-Planner.html` 操作，包含 `file://` 下的 PNG 匯出。

**範圍**：

- 範圍內：storyboard-flowchart、flowchart-export 兩個 capability；`ProjectStorage.writeBlob`；分頁列與流程圖視圖；存檔流程加入 `.mmd`；手動驗收清單。
- 範圍外：Goals / Non-Goals 列出的所有項目；01、02 既有的時間軸、編輯欄、腳本內容除上述外不變。

## Risks / Trade-offs

- [`file://` 頁面把 SVG 畫到 canvas 後無法匯出（canvas 被視為汙染）] → SVG 不含外部資源與 `foreignObject`，Chrome 對這類 `data:` SVG 不汙染 canvas（推論，未在 `file://` 實測）。由使用者驗收任務在 `file://` 實測；若失敗，轉 PNG 時顯示 `流程圖匯出失敗`，SVG 與 `.mmd` 仍會寫出。
- [分鏡數多時流程圖很寬（每個分鏡一欄）] → 以水平捲軸捲動；欄距 300 像素，PNG 為兩倍。實測 Chrome 畫布單邊上限 65535 像素、面積約 2.68 億像素，約 108 個分鏡以內可匯出 PNG（由欄距推算）；超過時顯示 `流程圖匯出失敗`，SVG 與 `.mmd` 不受影響。
- [腳本匯出與 `.mmd` 匯出都失敗時，畫面只會留下後一則訊息] → 兩者通常同時因權限問題失敗，留下的訊息已足以指出問題。
- [自訂範本沒有「場景」「特效」「轉場」標題時，節點沒有摘要] → 節點仍顯示標籤與時間；摘要只比對這三個標題文字。
- [不同電腦字型不同，PNG 文字寬度略有差異] → 文字已截斷到 16 個字元，節點寬度預留空間。

## Migration Plan

不需要轉換：專案檔格式不變；`exports/` 只在存檔或匯出時建立。退回 02 版本時 `exports/` 會被忽略。
