## Why

時間軸適合調整時間，但很難一眼看出整支 MV 的畫面流程：各軌分鏡的先後、每段的場景與特效如何銜接。這個 change 新增一個依時間自動產生、跟著時間軸即時更新的流程圖分頁，並能匯出成圖片與 Mermaid 文字，供討論或交給 AI 代理參考。

## What Changes

- 畫面新增「時間軸」「流程圖」兩個分頁，切換中間的主要區域；右側編輯欄兩個分頁共用。
- 流程圖依時間自動產生：每條分鏡軌是一條泳道（依專案軌道順序由上到下），每個分鏡是一個節點，依開始時間由左到右排列，同一軌相鄰的分鏡以箭頭相連。節點顯示標籤、時間區間，以及 .md 中「場景」「特效」「轉場」段落的第一行摘要；檔案遺失的分鏡以遺失樣式顯示。
- 即時同步：移動、調整、新增、刪除分鏡，修改軌道，或 .md 內容被重新讀取（開啟專案、視窗回到前景、編輯欄存檔）後，流程圖隨之更新，不需手動重新產生。雙擊節點開啟該分鏡的編輯欄。
- 流程圖分頁的「匯出流程圖」按鈕：先執行與存檔相同的存檔流程，再於專案資料夾寫出 `exports/flowchart.svg`、`exports/flowchart.png`、`exports/flowchart.mmd`，並顯示結果；草稿會先進入第一次存檔的選資料夾流程。
- 工具列存檔、Ctrl+S 與「匯出 AI 腳本」在寫出 AI 腳本後，同時更新 `exports/flowchart.mmd`；PNG 與 SVG 只在按「匯出流程圖」時產生。
- 匯出內容只由專案與 .md 決定、不含時間戳記；畫面上的流程圖與匯出的 SVG 是同一份繪製結果。

## Non-Goals (optional)

範圍排除與被否決的方案記錄於 design.md 的 Goals / Non-Goals。

## Capabilities

### New Capabilities

- `storyboard-flowchart`: 流程圖分頁、泳道與節點的版面規則、節點內容與摘要、即時同步、雙擊節點開啟編輯欄
- `flowchart-export`: `exports/flowchart.svg`／`.png`／`.mmd` 的內容與格式、「匯出流程圖」按鈕、存檔時更新 `.mmd`、失敗處理

### Modified Capabilities

(none)

## Impact

- 修改程式碼：src/app/store.ts 與 src/app/projectCommands.ts（重新讀取 .md 時一併保存場景／特效／轉場摘要）、src/app/scriptCommands.ts（存檔流程加入 `.mmd` 更新與流程圖匯出）、src/ui/app.ts（分頁切換與流程圖視圖掛載）、src/ui/theme.css（分頁與流程圖樣式）。
- 新增程式碼：src/flowchart/ 下的版面計算、SVG 產生、Mermaid 產生模組，src/ui/flowchartView.ts（分頁內容、重繪與雙擊），src/ui/rasterize.ts（SVG 轉 PNG），以及對應的 Vitest 測試。
- 專案資料夾新增由工具產生的 `exports/` 資料夾（`flowchart.svg`、`flowchart.png`、`flowchart.mmd`）。
- 不新增相依套件：流程圖由程式自行產生 SVG，Mermaid 只輸出文字檔，不打包 Mermaid 函式庫。
- 文件：docs/manual-checklist.md 新增流程圖分頁與匯出的手動驗收項目；`MV-Planner.html` 重新建置。
