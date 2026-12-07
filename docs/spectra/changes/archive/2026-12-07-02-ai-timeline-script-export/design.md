## Context

`01-storyboard-timeline-core` 已完成並封存：專案資料夾內有 `project.mvplan.json`（軌道、方塊時間）、`storyboards/*.md`（分鏡描述）、`audio/`、`templates/storyboard.md`。01 的 Non-Goals 明確把「AI 時序腳本匯出（`script.md`／`script.json`）與 BPM、fps、解析度等專案設定」留給本 change。

目前 AI 代理要製作影片時，必須自己讀專案檔、逐一打開 .md、再把秒數換算成影格與小節。本 change 由工具直接產生一份完整、依時間排序的腳本。

使用者在提案前確認的選擇：

- 匯出時機：存檔時自動更新，另有「匯出 AI 腳本」按鈕。
- 分鏡內容：兩個檔都內嵌 .md 全文；`script.json` 另依標題拆段。
- 專案設定：fps 與解析度、BPM／拍號／第一拍時間、全域風格說明，三組都要。
- 多軌呈現：所有分鏡依開始時間排序，標註軌道名稱（軌道視為同時進行的圖層）。

沿用的既有決策（皆仍有效）：

- 01-storyboard-timeline-core／「時間記在專案檔而非 .md」：方塊時間的唯一來源仍是 `project.mvplan.json`；腳本中的時間是衍生輸出，不回寫任何 .md。
- 01-storyboard-timeline-core／「以專案資料夾為單位並在匯入時複製檔案」：腳本寫在專案資料夾根目錄，路徑全用相對路徑，AI 代理只看這個資料夾即可。
- 01-storyboard-timeline-core／「純邏輯模組與介面分離以利測試先行」：時間換算、拆段、腳本組裝都是純函式，以 Vitest 測試。
- 01-storyboard-timeline-core／「編輯欄採原始 Markdown 加標題欄位」：該決策否決的是「逐欄位表單編輯」，理由是自訂範本後欄位對不上。本 change 的拆段只用於唯讀輸出、依實際出現的標題動態產生，不改變編輯方式，因此不推翻該決策。

## Goals / Non-Goals

**Goals:**

- 專案設定（fps、寬高、BPM、每小節拍數、第一拍時間、全域風格）存進專案檔，並有設定對話框。
- 產生 `script.md`（給 AI 閱讀）與 `script.json`（給程式讀取），內容涵蓋所有分鏡的時間、影格、小節.拍、軌道與完整描述。
- 存檔時自動重寫腳本；「匯出 AI 腳本」按鈕提供明確的匯出與結果訊息。
- 相同輸入產生完全相同的輸出。

**Non-Goals:**

- 節拍偵測、時間軸上的節拍格線與吸附：沿用 01 的範圍限制，BPM 只用於腳本換算，不改變時間軸顯示。
- 呼叫 AI API、產生或渲染影片：工具只輸出檔案，由使用者自行交給 Claude Code／Codex。
- 其他輸出格式（EDL、FCPXML、SRT 字幕等）：本 change 不做。
- 從 `script.md`／`script.json` 匯入回專案：腳本是單向輸出。
- 監看 .md 檔案變動：視窗取得焦點或外部工具修改 .md 時不產生腳本；使用者在外部修改後按存檔或「匯出 AI 腳本」即可。
- 列出沒有分鏡覆蓋的空白時段：本 change 不做。
- 在工具內修改專案標題：本 change 不做。
- 流程圖分頁與圖片匯出：屬於 `03-` change。

## Decisions

### 專案設定存在專案檔的 settings 欄位並維持版本 1

`project.mvplan.json` 新增 `settings` 物件，寫出時一律包含七個鍵。讀取時缺少整個 `settings` 或缺少某個鍵都套用預設值；鍵存在但型別錯或超出範圍才報錯 `專案檔欄位無效：settings.<key>`（`settings` 本身不是物件時為 `專案檔欄位無效：settings`）。

- 理由：新增欄位是向下相容的擴充，01 產生的專案檔不需轉換即可開啟；容忍缺鍵也讓 AI 代理手動改專案檔時不易出錯。
- 替代方案：版本升為 `2` 並在開啟時轉換。否決原因：01 的「Open a project folder」需求會拒絕 `version` 不是 `1` 的檔案，升版反而讓舊版工具無法開新檔，且沒有需要轉換的既有欄位。
- 替代方案：設定另存 `settings.json`。否決原因：多一個檔案要同步，草稿第一次存檔與開啟流程都要跟著處理。

### fps 限定為整數

fps 只接受 1–240 的整數，29.97 這類值會被拒絕。

- 理由：常見的程式化影片工具（例如 Remotion）與 AI 代理處理整數 fps 最直接；影格換算 `round(t × fps)` 不會產生非整數影格的歧義。
- 代價：需要 NTSC 29.97 的使用者改填 30。目前使用者以 AI 生成影片為主，可接受。

### 腳本由純函式組裝，檔案讀寫只在命令層

- `src/script/timing.ts`：`frameAt(t, fps)`、`barBeatAt(t, settings)`。
- `src/script/sections.ts`：`splitSections(body)`。
- `src/script/build.ts`：`buildScript(project, files)` 把專案與「各 mdPath 的檔案文字或 null（遺失）」組成 `ScriptData`；`renderScriptJson(data)`、`renderScriptMd(data)` 輸出文字。
- `src/app/scriptCommands.ts`：`exportScripts(store)` 透過 `ProjectStorage` 讀取各 .md、呼叫上述函式、寫出兩個檔。

這樣整份 `script.md` 可以用規格中的完整範例逐行比對測試，不需要檔案系統。時間格式沿用既有的 `formatTime`（src/ui/timeFormat.ts，純函式），方塊標籤沿用 `clipLabel`，frontmatter 解析沿用 `parseMd`，時間軸長度沿用 `drawnLength`。

### 存檔後匯出以新函式包裝 saveAll

新增 `saveAndExport(store, editor)`：先呼叫既有的 `saveAll`，只要專案檔寫入沒有失敗（`project !== false`）就呼叫 `exportScripts`。工具列存檔鈕與 Ctrl+S 改呼叫它；`saveAll` 本身不變。

- 理由：既有的 src/app/saveShortcut.test.ts 以完整寫入清單（例如 `['storyboards/a.md', PROJECT_FILE]`）驗證 `saveAll`，不改 `saveAll` 能讓這些測試與 01 的 Ctrl+S 規格保持原樣。
- 即使沒有任何未儲存內容也會匯出，因為 AI 代理可能已在外部改過 .md，此時按存檔就是使用者要求更新腳本。
- 編輯欄自己的存檔鈕不匯出：此時時間軸可能有尚未存檔的變更，若匯出會讓 `script.json` 與 `project.mvplan.json` 不一致。

### 匯出 AI 腳本按鈕與存檔走同一流程

按鈕執行「草稿先走第一次存檔 → `saveAndExport` → 顯示結果訊息」。與存檔鈕的差別只在成功時顯示 `已匯出 script.md 與 script.json（N 個分鏡[，M 個檔案遺失]）`；存檔鈕成功時保持安靜，只在失敗時顯示訊息。

- 理由：腳本永遠與已存檔的專案檔一致。
- 替代方案：按鈕只依記憶體中的時間軸匯出、不存專案檔。否決原因：會產生與專案檔不一致的腳本，AI 代理同時讀兩者時會困惑。

### script.md 以調降標題層級內嵌本文

本文依拆出的段落輸出，標題層級加 3（`#`→`####`、`##`→`#####`、`###`→`######`，最多到 6），讓分鏡內容落在 `### <編號>. <標籤>` 之下；內容為空且沒有非空子段落的標題省略，避免每個分鏡都帶十幾個空標題。

- 替代方案：把本文原樣放進 ```` ```markdown ```` 程式碼區塊。否決原因：AI 讀起來像引用的原始碼而非說明，且本文內本身有程式碼區塊時需要處理圍欄長度。
- 代價：`####` 以下的標題調降後都變成 `######`，層級資訊在 `script.md` 中會被壓平；完整層級仍保留在 `script.json` 的 `sections.path`。

### 剔除範本提示註解

範本每個標題下的 `<!-- 提示 -->` 是寫作提示，不是分鏡內容。拆段時移除程式碼區塊以外的 HTML 註解，因此 `script.md` 與 `sections` 都不含提示；`script.json` 的 `body` 保留原文不動，供需要原始內容的程式使用。

### 腳本輸出固定且不含時間戳記

`script.json` 以 2 個空白縮排、固定欄位順序輸出，兩個檔都不寫匯出時間。

- 理由：每次存檔都會重寫腳本；內容不變時檔案文字也不變，git diff 與 AI 代理的檔案監看才不會被無意義的變動干擾。
- `script.json` 帶 `format: "mv-planner-script"` 與 `formatVersion: 1`，讓 `03-` 或外部程式能辨識格式。

### 設定對話框沿用既有 modal 樣式

`openSettingsDialog(doc, { settings, playhead })` 回傳 `Promise<ProjectSettings | null>`（取消為 null），使用 theme.css 既有的 `.modal`、`.modal__box`、`.modal__row` 與按鈕樣式，欄位錯誤以欄位下方的小字顯示。驗證邏輯放在純函式 `validateSettingsForm`，對話框只負責收集字串與顯示錯誤；套用由 `applySettings(store, next)` 處理，值相同時不標記未儲存。

## Implementation Contract

**可觀察行為**：

- 工具列新增「專案設定」與「匯出 AI 腳本」兩個按鈕（放在「存檔」之後）。
- 「專案設定」對話框欄位與標籤：影格率（fps）、寬度、高度、BPM（可留空）、每小節拍數、第一拍時間（秒，旁有「使用播放頭時間」按鈕）、全域風格說明（多行）；按鈕「確定」「取消」。
- 存檔鈕與 Ctrl+S：存檔後寫出 `script.md`、`script.json`（專案在資料夾中、專案檔寫入未失敗時）。
- 「匯出 AI 腳本」：同上，成功後顯示匯出訊息；草稿先選資料夾。

**介面與資料形狀**：

```ts
// src/model/settings.ts
interface ProjectSettings {
  fps: number; width: number; height: number;
  bpm: number | null; beatsPerBar: number; firstBeat: number; style: string;
}
const DEFAULT_SETTINGS: ProjectSettings; // 30, 1920, 1080, null, 4, 0, ''
function readSettings(raw: unknown): { ok: true; settings: ProjectSettings } | { ok: false; field: string }; // field: 'settings' 或 'settings.<key>'
interface SettingsForm { fps: string; width: string; height: string; bpm: string; beatsPerBar: string; firstBeat: string; style: string }
function validateSettingsForm(form: SettingsForm):
  { ok: true; settings: ProjectSettings } | { ok: false; errors: Partial<Record<keyof SettingsForm, string>> };

// src/model/project.ts：Project 新增必要欄位 settings: ProjectSettings

// src/app/settingsCommands.ts
function applySettings(store: AppStore, next: ProjectSettings): boolean; // 有變更時 mutateProject 並回傳 true

// src/script/timing.ts
function frameAt(t: number, fps: number): number;
function barBeatAt(t: number, s: ProjectSettings): string | null;

// src/script/sections.ts
interface Section { heading: string | null; level: number; path: string[]; text: string }
function splitSections(body: string): Section[];

// src/script/build.ts
function buildScript(project: Project, files: Record<string, string | null>): ScriptData; // key 為 mdPath，null 表示遺失
function renderScriptJson(data: ScriptData): string;
function renderScriptMd(data: ScriptData): string;

// src/app/scriptCommands.ts
const SCRIPT_MD_PATH = 'script.md', SCRIPT_JSON_PATH = 'script.json';
type ExportResult = { ok: true; clips: number; missing: number } | { ok: false; error: string };
function exportScripts(store: AppStore): Promise<ExportResult>;
function saveAndExport(store: AppStore, editor: EditorLike): Promise<{ save: SaveAllResult; script: ExportResult | null }>;
function exportNotice(r: { clips: number; missing: number }): string;
```

`script.json` 與 `script.md` 的完整格式見 ai-script-export spec；`project.mvplan.json` 的 `settings` 見 project-workspace spec 的 Project file format。

**失敗模式**：

- 專案檔中 `settings` 不合法：開啟失敗並顯示 `專案檔欄位無效：settings[.<key>]`，保留目前專案。
- 設定對話框輸入不合法：欄位旁顯示訊息（見 project-settings spec 表格），不套用、不關閉。
- 專案檔寫入失敗：沿用 `儲存失敗：<訊息>`，不寫腳本。
- 腳本寫入失敗：`腳本匯出失敗：<訊息>`；專案檔存檔結果不受影響。
- 個別 .md 遺失：不算失敗，腳本中標示 `檔案遺失`，按鈕訊息附上遺失數。
- 草稿按「匯出 AI 腳本」後取消選資料夾：什麼都不寫，維持草稿。

**驗收方式**：

- `npm test`：每個 spec scenario 與 Example 表格都有對應測試，測試上方以既有慣例 `// spectra-scenario: <capability> / <scenario>` 標註；`script.md` 完整範例以逐行相等比對。
- `npm run build`：型別檢查、建置與單一檔案自足檢查通過，產生新的 `MV-Planner.html`。
- 手動驗收：docs/manual-checklist.md 新增「F. 專案設定與 AI 腳本」一節，在 Chrome 中逐項操作。

**範圍**：

- 範圍內：上述三個 capability（project-settings、ai-script-export、project-workspace 的 Project file format 修改）、工具列兩個按鈕、設定對話框、手動驗收清單。
- 範圍外：Goals / Non-Goals 中列出的所有項目；01 既有的存檔、編輯欄存檔、開啟專案行為除上述外不變。

## Risks / Trade-offs

- [每次存檔都讀取全部 .md 並重寫兩個檔] → 分鏡數在數十個以內時讀取量很小（估計值，未實測；若 100 個分鏡以上的專案存檔明顯變慢，再改為只在內容變更時寫出）。輸出固定，內容不變時檔案文字相同。
- [使用者或 AI 直接修改 `script.md` 會在下次存檔被覆寫] → 檔案第一行註解說明此檔為自動產生、應改 `storyboards/` 內的 .md。
- [`script.md` 中 `####` 以下的標題層級被壓平] → 完整層級保留在 `script.json` 的 `sections.path`。
- [frontmatter 中的 YAML 日期等值經 `toJS` 轉成 Date，輸出為 ISO 字串] → 範本只用 `id`、`title`、`tags`，可接受。
- [存檔鈕成功時不顯示匯出訊息，使用者可能不知道腳本已更新] → 「匯出 AI 腳本」按鈕提供明確訊息；手動驗收清單說明存檔即更新。
- [fps 不接受 29.97] → 見決策「fps 限定為整數」。

## Migration Plan

- 01 產生的專案檔沒有 `settings`：開啟時套用預設值、不標記未儲存；下一次存檔寫入完整的 `settings`。不需要轉換工具。
- 回復：若需退回 01 版本，01 的 `parseProject` 不檢查未知欄位，含 `settings` 的專案檔仍可被舊版開啟（舊版存檔時會丟掉 `settings`）。
