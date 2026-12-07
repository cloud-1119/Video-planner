## Why

01 完成後，分鏡的時間（在 `project.mvplan.json`）與畫面描述（在 `storyboards/*.md`）分散在多個檔案，Claude Code／Codex 要生成影片時必須自己對照每個方塊的時間、軌道與檔案，也不知道影片的 fps、解析度與歌曲節拍。這個 change 把整支 MV 匯出成一份依時間排列、內容完整的腳本，讓 AI 代理只讀一個檔案就能開始製作。

## What Changes

- 新增專案設定：fps、畫面寬高、BPM、每小節拍數、第一拍時間、全域風格說明；存在 `project.mvplan.json` 新增的 `settings` 欄位，沒有此欄位的舊專案檔以預設值開啟（版本號維持 `1`）。
- 工具列新增「專案設定」，開啟設定對話框；輸入不合法時在欄位旁顯示錯誤且不套用；「第一拍時間」可一鍵帶入播放頭時間；設定有變更時專案標記為未儲存。
- 新增 AI 時序腳本：在專案資料夾根目錄寫出 `script.md`（給 AI 閱讀的 Markdown）與 `script.json`（給程式讀取的結構化資料）。所有分鏡依開始時間排序（同時間依軌道順序），每段標註軌道名稱、起訖時間、影格（依 fps 換算）、小節.拍（有設定 BPM 時），並內嵌該 `.md` 的 frontmatter 與本文全文；`script.json` 另把本文依 Markdown 標題拆成段落（sections）。範本的提示註解（`<!-- -->`）不會出現在腳本中；檔案遺失的分鏡會被標示出來。
- 工具列的「存檔」與 Ctrl+S 在存檔後自動重寫兩個腳本檔；新增「匯出 AI 腳本」按鈕，執行同樣的存檔與匯出並顯示匯出結果（分鏡數、遺失檔案數），用於只在外部改了 `.md` 的情況。草稿專案按此按鈕會先進入第一次存檔的選資料夾流程。
- 腳本內容只由專案資料與 `.md` 檔決定、不含匯出時間戳記，內容未變時重寫結果相同。

## Non-Goals (optional)

範圍排除與被否決的方案記錄於 design.md 的 Goals / Non-Goals。

## Capabilities

### New Capabilities

- `project-settings`: 專案設定欄位、預設值與合法範圍、設定對話框、變更時標記未儲存
- `ai-script-export`: `script.md`／`script.json` 的內容與格式、時間與影格與小節.拍換算、本文依標題拆段、存檔時自動匯出、「匯出 AI 腳本」按鈕與失敗處理

### Modified Capabilities

- `project-workspace`: Project file format 需求新增 `settings` 欄位、缺少時的預設值，以及設定欄位的驗證錯誤訊息

## Impact

- 修改程式碼：src/model/project.ts（`settings` 欄位的序列化與驗證）、src/app/projectCommands.ts（新專案寫入預設設定）、src/app/saveShortcut.ts（存檔後匯出腳本）、src/ui/app.ts（工具列新增兩個按鈕）。
- 新增程式碼：src/model/settings.ts、src/script/ 下的時間換算、段落拆分、腳本組裝與輸出模組，src/app/scriptCommands.ts、src/app/settingsCommands.ts、src/ui/settingsDialog.ts，以及對應的 Vitest 測試。
- 需同步更新的既有測試：src/model/project.test.ts 與 src/app/projectCommands.test.ts 直接建構 `Project` 物件，需加上 `settings`。
- 專案資料夾新增兩個由工具產生的檔案：`script.md`、`script.json`（每次存檔覆寫）。
- 文件：docs/manual-checklist.md 新增專案設定與腳本匯出的手動驗收項目。
- 不新增相依套件；沿用既有的 `yaml` 套件解析 frontmatter。後續 `03-` 流程圖 change 可讀取 `script.json`。
