## Why

時間軸上的分鏡方塊很窄，只看得到編號、標籤與時間，想知道某段的場景、特效或轉場，必須雙擊開啟編輯欄或切到流程圖分頁。滑鼠停在方塊上就能看到簡短摘要，可以在不離開時間軸的情況下快速瀏覽整首歌的分鏡安排。

## What Changes

- 滑鼠停在時間軸的分鏡方塊上 1.5 秒後，在滑鼠上方顯示一個懸停框，內容與流程圖節點相同：標籤、時間範圍，以及有填寫的 `場景`、`特效`、`轉場` 摘要行（各截為 16 字加 `…`）；檔案遺失時顯示 `檔案遺失`。
- 上方空間不足時改顯示在滑鼠下方；碰到視窗左右邊緣時向內推。
- 滑鼠離開方塊、按下滑鼠、捲動或縮放時間軸時立即關閉；按住滑鼠（拖曳、框選）期間不顯示。
- 移除分鏡方塊原有的瀏覽器原生提示（`title`，內容為 `.md` 路徑或 `檔案遺失：<路徑>`），避免兩個提示同時出現。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `storyboard-tracks`: 新增「滑鼠停留顯示分鏡摘要」需求。

## Impact

- 受影響規格：`storyboard-tracks`
- 受影響程式碼：
  - 新增 src/ui/clipHover.ts（懸停框的計時、定位與顯示）與 src/ui/clipHover.test.ts
  - src/ui/clipsLane.ts（移除 `title`）
  - src/ui/app.ts（建立時間軸後掛上懸停行為）
  - src/flowchart/model.ts（匯出取得節點文字行的共用函式，供懸停框重用）
  - src/ui/theme.css（懸停框樣式）
  - docs/manual-checklist.md（新增手動檢查項目）
- 不影響專案檔格式、`.md` 讀檔流程、匯出內容。
