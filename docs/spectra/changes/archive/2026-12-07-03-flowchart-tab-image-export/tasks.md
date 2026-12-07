## 1. 流程圖資料（純函式）

- [x] 1.1 實作 Node content 的節點資訊：`src/flowchart/model.ts` 的 `nodeInfoFromText(text, fileName)`（以 `parseMd`、`clipLabel`、`splitSections` 取得標籤、遺失狀態與「場景」「特效」「轉場」各自第一個同名段落的第一行非空文字，去掉開頭的清單符號）與 `nodeLines(clip, info)`（標籤、`mm:ss.mmm–mm:ss.mmm`、`場景：`／`特效：`／`轉場：` 行，標籤與摘要超過 16 個字元時截斷加 `…`；遺失時為標籤、時間、`檔案遺失`）。先寫失敗測試再實作。驗證：測試涵蓋「scene, effect, no transition」範例的四行輸出、「Missing file」情境、`1. ` 與 `* ` 清單符號、恰好 16 字不截斷與 17 字截斷、自訂範本沒有這三個標題時只有兩行。
- [x] 1.2 [after: 1.1] 依「節點摘要在重讀 .md 時一併計算」讓 `refreshClipInfo` 以 `nodeInfoFromText` 產生 `ClipRuntime`，新增 `summary` 欄位，標籤與遺失狀態的既有行為不變。先寫失敗測試再實作。驗證：以 `MemoryStorage` 測試外部改寫 `storyboards/S01.md` 的 `### 特效` 為 `粒子爆散` 後呼叫 `refreshClipInfo`，`clipInfo` 的摘要變為 `粒子爆散`（「External edit appears after focus」的資料層）；既有 `src/app/refreshLabels.test.ts` 與 `src/app/projectCommands.test.ts` 不修改仍全綠。
  - 實作偏差：「既有測試不修改仍全綠」的前提錯誤——`projectCommands.test.ts` 與 `refreshLabels.test.ts` 各有一個比對整個 `ClipRuntime` 物件的斷言，新增 `summary` 後必須在期望值補上該欄位；標籤與遺失狀態的期望值未變。
- [x] 1.3 [after: 1.1] 依「版面以腳本順序決定欄位」實作 Flowchart layout 的 `buildFlowchart(project, info)`：泳道依軌道順序（空軌也有泳道）、欄位依腳本順序每分鏡一欄、同泳道相鄰節點以箭頭相連；把 02 `buildScript` 內的排序抽成共用函式供兩者使用，`script.json` 輸出不變。先寫失敗測試再實作。驗證：測試涵蓋「three clips on two tracks」範例的欄位、泳道與唯一箭頭，「Empty track」、無分鏡專案、「Moving a clip reorders the flowchart」（S03 移到 40 秒後 S03 在第 3 欄、S02 在第 2 欄）；既有 `src/script/*.test.ts` 不修改仍全綠。

## 2. 輸出格式（純函式）

- [x] 2.1 [after: 1.3] 實作 Mermaid content 的 `src/flowchart/mermaid.ts` `renderMermaid(model)`：首行註解、`flowchart LR`、每軌一個 `subgraph lane<N>`、節點 `n<index>`、箭頭、空軌的 `lane<N>_empty`、遺失節點的 `classDef missing` 與 `class` 行、`"`／`<`／`>` 跳脫（在截斷之後才跳脫）。先寫失敗測試再實作。驗證：測試以「three clips, one empty track, one missing file」範例逐行比對完整輸出，並測「Characters that Mermaid would misread」的跳脫。
- [x] 2.2 [after: 1.3] 依「自行產生 SVG，Mermaid 只輸出文字」實作 SVG and PNG content 中的 SVG：`src/flowchart/svg.ts` `renderFlowchartSvg(model)` 回傳 `{ svg, width, height }`，含 `xmlns`、`width`、`height`、`viewBox`，泳道標頭、節點（`data-clip-id`、遺失節點 `data-missing="true"` 與虛線外框）、箭頭、無分鏡時的 `（尚無分鏡）`，顏色寫成字面值、文字用系統字型堆疊、所有文字經 XML 跳脫。先寫失敗測試再實作。驗證：測試以 `DOMParser` 解析輸出確認根元素屬性、每個分鏡各有一個 `data-clip-id` 節點且依欄位由左到右、節點文字等於 `nodeLines`、輸出不含 `href`、`url(`、`http`、`foreignObject`，「Same input gives the same SVG」兩次輸出相同；配色與排版由 agent 內容審查，外觀由 5.2 驗收。

## 3. 寫出檔案與存檔流程

- [x] 3.1 依「新增覆寫二進位檔的儲存方法」在 `ProjectStorage` 新增 `writeBlob(path, blob)`：`MemoryStorage` 實作（建立上層資料夾、覆寫同名檔），`FsAccessStorage` 把既有私有 `writeBlob` 改為公開。先寫失敗測試再實作。驗證：`src/storage/memoryStorage.test.ts` 測試寫入 `exports/a.png` 後 `exists('exports')` 為 true、再寫一次內容被覆寫、`list('exports')` 只有一個檔；`FsAccessStorage` 以 agent 內容審查確認，實機由 5.1／5.2 驗收。
- [x] 3.2 [after: 1.2, 2.1] 依「存檔流程加入 .mmd，按鈕再加 SVG 與 PNG」實作 Mermaid file on save：`src/app/flowchartCommands.ts` 的 `exportFlowchartMmd(store)` 讀取當下各 .md（`NotFoundError` 視為遺失，其他讀取錯誤視為失敗）、以 `nodeInfoFromText`／`buildFlowchart`／`renderMermaid` 寫出 `exports/flowchart.mmd`；`saveAndExport` 在 `exportScripts` 後、專案檔寫入未失敗時呼叫它；失敗時顯示 Flowchart export failure 的 `流程圖匯出失敗：<訊息>`，下次成功時清掉這則訊息。先寫失敗測試再實作。驗證：以 `MemoryStorage` 測試「Ctrl+S updates only the Mermaid file」（只有 `.mmd`、沒有 SVG／PNG）、「Mermaid file cannot be written」（訊息與未儲存旗標為 false）、專案檔寫入失敗時沒有 `.mmd`、編輯欄 `saveEditor` 不寫 `.mmd`；既有 `src/app/saveShortcut.test.ts`、`saveAndExport.test.ts`、`exportButton.test.ts` 不修改仍全綠。
- [x] 3.3 [after: 2.2, 3.1, 3.2] 實作 Export flowchart button 的流程 `runFlowchartExport(store, editor, saveDraft, rasterize)`：草稿先第一次存檔（取消或失敗時不寫任何 `exports/` 檔案）、執行 `saveAndExport`、專案檔寫入未失敗時寫 `exports/flowchart.svg`，再以注入的 `rasterize(svg, width, height)` 取得 PNG 並以 `writeBlob` 寫入，全部成功顯示 `已匯出 exports/flowchart.svg、flowchart.png 與 flowchart.mmd`；轉檔失敗顯示 `流程圖匯出失敗：<訊息>` 且不寫 PNG。先寫失敗測試再實作。驗證：以 `MemoryStorage` 與假的 `rasterize` 測試「Export from a saved project」（三個檔案與訊息、`rasterize` 收到 SVG 的寬高）、「Export a draft and cancel the picker」、`rasterize` 拒絕時有 SVG 無 PNG 且顯示訊息、專案檔寫入失敗時沒有圖片。
  - spectra-exclude: flowchart-export / PNG size | 兩倍尺寸由 `rasterizeSvg` 在瀏覽器 canvas 中產生，jsdom 沒有可繪圖的 canvas，無法觀察；改由 5.1 的瀏覽器自動驗收讀取 PNG 尺寸確認

## 4. 介面

- [x] 4.1 [after: 1.2, 2.2] 依「分頁放在工具列標題下方」與「流程圖視圖以重繪鍵避免播放時重畫」實作 Timeline and flowchart tabs、Live update 與 Open a clip from the flowchart：`src/ui/flowchartView.ts` 的 `createFlowchartView`（以 `buildFlowchart`＋`renderFlowchartSvg` 繪製、只在可見時重繪、重繪鍵為軌道、分鏡與 `clipInfo`，切換顯示時一律重算；雙擊帶 `data-clip-id` 的節點呼叫 `openClip`；頂部列有「匯出流程圖」按鈕呼叫 `exportFlowchart`），`src/ui/app.ts` 新增分頁列（預設「時間軸」），切換時隱藏時間軸與播放列、顯示流程圖，編輯欄維持；樣式加入 `src/ui/theme.css`。先寫失敗測試再實作。驗證：jsdom 測試（`src/ui/flowchartView.test.ts`）涵蓋「Switch to the flowchart」（時間軸隱藏、編輯欄仍在）、新增分鏡後流程圖節點數隨之增加（可見時）、只改 `playhead` 不重繪（SVG 元素維持同一個）、「Double-click a node」呼叫 `openClip` 並帶正確 id；分頁外觀由 agent 內容審查，實機由 5.2 驗收。
- [x] 4.2 [after: 3.3, 4.1] 依「PNG 由瀏覽器把 SVG 畫到 canvas」實作 `src/ui/rasterize.ts` 的 `rasterizeSvg`（`data:image/svg+xml` 載入 `Image`、畫到兩倍大小 canvas、`toBlob('image/png')`，載入或轉檔失敗時拒絕並帶錯誤訊息），並在 `src/ui/app.ts` 把「匯出流程圖」接到 `runFlowchartExport(store, editor, actions.saveDraft, rasterizeSvg)`。驗證：`npm test` 與 `npx tsc --noEmit` 通過；`rasterizeSvg` 在 jsdom 無法執行，由 agent 內容審查並在 5.1 的瀏覽器自動驗收中確認 PNG 為 SVG 的兩倍尺寸。

## 5. 驗收

- [x] 5.1 [after: 4.2] 在 `docs/manual-checklist.md` 新增「G. 流程圖分頁與匯出」（切換分頁、節點內容與摘要、移動分鏡後流程圖更新、外部改 .md 回到視窗後摘要更新、雙擊節點開啟編輯欄、按「匯出流程圖」後 `exports/` 三個檔案、Ctrl+S 只更新 `.mmd`、草稿匯出先選資料夾），執行 `npm test`、`npm run build`，並以 Playwright 驅動 Chrome 操作建置後的 `MV-Planner.html` 執行清單 G 節可自動化的項目，讀取匯出的 PNG 確認尺寸為 SVG `width`／`height` 的兩倍。驗證：`npm test` 全綠、`npm run build` 通過自足檢查、自動操作逐項通過；清單內容由 agent 內容審查。
- [x] 5.2 [after: 5.1] 使用者在 Chrome 直接雙擊開啟 `MV-Planner.html`（`file://`），在真實資料夾的專案中按「匯出流程圖」；驗證：`exports/flowchart.png` 可用看圖程式開啟且內容與畫面一致、`exports/flowchart.svg` 可在瀏覽器開啟、`exports/flowchart.mmd` 貼到 Mermaid 預覽（例如 GitHub 的 Markdown 預覽）可正確顯示泳道與箭頭，清單 G 節全部打勾。
  - 代驗紀錄（5.2 尚未完成）：使用者要求 agent 代為操作。agent 以自動化 Chrome 在 127.0.0.1＋虛擬資料夾完成清單 G 節行為、檢視匯出的 PNG、以瀏覽器開啟 SVG、以本機 Mermaid 渲染 .mmd，並在 file:// 頁面確認 SVG 轉 PNG 步驟可行。未能驗證：file:// 下匯出寫入硬碟真實資料夾（自動化無法取得硬碟資料夾權限）；待使用者操作。
  - 驗收證據：使用者回覆「可以」確認 file:// 下匯出至真實資料夾；agent 未觀察此次操作。
  - 代驗後修正：`.mmd` 另將 `#` 跳脫為 `#35;`（使用者同意），規格已同步更新。
