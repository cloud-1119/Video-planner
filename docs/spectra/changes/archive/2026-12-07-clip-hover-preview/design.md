## Context

時間軸方塊由 `renderClipEl`（src/ui/clipsLane.ts）產生，每次 `createTimeline` 的 `render()` 都會重建所有方塊元素；`tl.content` 本身只建立一次。方塊目前設有 `title`（`.md` 路徑，或 `檔案遺失：<路徑>`），由瀏覽器原生提示顯示，延遲無法設定。`.clip` 使用 `clip-path`，放在方塊內的子元素超出範圍會被切掉。

每個方塊的摘要已由 `refreshClipInfo` 讀檔時以 `nodeInfoFromText` 算好，存在 `store.state.clipInfo[clipId]`（`NodeInfo`：label、missing、summary）；流程圖節點文字由 `nodeLines(clip, info)` 產生，`buildFlowchart` 另外處理「尚未讀檔」的備援（以檔名當標籤）。

依循既有決定 03-flowchart-tab-image-export /「節點摘要在重讀 .md 時一併計算」：讀檔集中在 `refreshClipInfo`，畫面上不另外讀檔，畫面與匯出用同一套規則。本變更只讀取 `clipInfo`，不新增讀檔。

## Goals / Non-Goals

**Goals:**

- 滑鼠停在時間軸方塊上 1.5 秒後，在滑鼠上方顯示與流程圖節點完全相同的文字行。
- 拖曳、調整長度、框選時不出現；捲動、縮放、按鍵前的按下滑鼠立即關閉。
- 拿掉原生 `title`，只留一種提示。

**Non-Goals:**

- 不在流程圖分頁的節點加懸停框：節點本身已顯示同樣的摘要。
- 不顯示完整 `.md` 內文或其他小節（文字、構圖等）：使用者選擇簡短摘要，避免擋住時間軸。
- 不反映編輯欄中尚未存檔的修改：摘要來自已存檔的檔案，正在編輯的內容已顯示在編輯欄。
- 不支援觸控或手寫筆的長按：只處理 `pointerType === 'mouse'`。

## Decisions

### 懸停框文字重用流程圖節點的文字行

在 src/flowchart/model.ts 新增並匯出 `clipNodeLines(clip: Clip, info: NodeInfo | undefined): string[]`，內容是目前 `buildFlowchart` 中「`info` 未定義時以檔名當標籤、`missing: false`、空摘要」的備援，加上 `nodeLines`。`buildFlowchart` 改呼叫它，懸停框也呼叫它。

- 理由：時間軸與流程圖顯示一致，16 字截斷、檔案遺失、未讀檔備援都只有一份實作。
- 替代方案：懸停框自行從 `NodeInfo.summary` 組字串。否決原因：會與流程圖規則分歧。

### 自製懸停框，掛在 body，以委派事件掛在 tl.content

新增 src/ui/clipHover.ts，匯出 `attachClipHover(tl: Timeline, store: AppStore): ClipHover`，其中 `ClipHover = { hide(): void; destroy(): void }`。在 app.ts 建立時間軸之後呼叫一次（不放在 `afterRender`，因為它每次重繪都會執行）。事件掛在只建立一次的 `tl.content`，用 `event.target.closest('.clip')` 與 `dataset.clipId` 判斷目前方塊，因此重繪重建方塊元素不影響計時。

- 懸停框是一個 `div.clip-hover`（`role="tooltip"`、`pointer-events: none`、`position: fixed`），掛在 `document.body`，每行一個子 `div` 並以 `textContent` 寫入（不用 innerHTML）。
- 理由：原生 `title` 的延遲無法設為 1.5 秒；放在 `.clip` 內會被 `clip-path` 切掉。
- 替代方案：在每次 `afterRender` 對每個方塊掛監聽。否決原因：重繪會清掉計時狀態，也會重複掛監聽。

### 計時與關閉規則

- `pointerover`／`pointermove`（`pointerType === 'mouse'` 且 `buttons === 0`）在某方塊上：若與目前追蹤的 clipId 不同，重設計時器為 `HOVER_DELAY_MS = 1500`；相同則只更新記錄的滑鼠位置，已顯示時讓框跟著移動。
- `buttons !== 0` 的移動事件：取消計時並隱藏。
- 計時到期時，從 `store.state.project.clips` 找出該方塊與 `store.state.clipInfo[clipId]`，以 `clipNodeLines` 產生文字並顯示；若方塊已不在專案中則不顯示。
- 隱藏並取消計時的時機：`pointerout` 且 `relatedTarget` 不在同一個方塊內；`document` 上 capture 階段的 `pointerdown`；`tl.viewport` 的 `scroll` 與 `wheel`；`window` 的 `blur`；app 切到流程圖分頁時呼叫 `hide()`；store 變更後追蹤中的方塊已不存在。
- `destroy()` 移除所有監聽、清除計時器、移除懸停框元素；app 的 `destroy` 中呼叫。

### 位置計算為純函式

`placeHoverBox(pointer: {x, y}, box: {width, height}, win: {width, height}): {left, top}`，常數 `GAP = 12`、`MARGIN = 4`：

- `left = clamp(x - width / 2, MARGIN, win.width - MARGIN - width)`（視窗比框窄時取 `MARGIN`）。
- `top = y - GAP - height`；若 `top < MARGIN`，改為 `y + GAP`。
- 框先以 `visibility: hidden` 放入取得尺寸，再設定位置並顯示。

## Implementation Contract

**Behavior:** 滑鼠在時間軸某方塊上靜止或移動累計滿 1.5 秒（期間未按鍵、未離開該方塊），出現位於滑鼠上方的懸停框，內容等於該方塊流程圖節點的文字行；離開、按下、捲動、縮放、視窗失焦、切到流程圖時消失。方塊不再有 `title`。

**Interface:**

- src/flowchart/model.ts：`export function clipNodeLines(clip: Clip, info: NodeInfo | undefined): string[]`；`buildFlowchart` 輸出不變。
- src/ui/clipHover.ts：`export const HOVER_DELAY_MS = 1500`；`export function placeHoverBox(...)`；`export function attachClipHover(tl, store): { hide(): void; destroy(): void }`。
- src/ui/clipsLane.ts：`renderClipEl` 不再設定 `title`，其他輸出不變。
- src/ui/theme.css：`.clip-hover` 樣式（深色底、細邊框、等寬時間行可選），`z-index` 高於時間軸與播放頭。

**Failure modes:** 方塊尚未讀檔時顯示檔名備援（與流程圖相同）；方塊在等待期間被刪除則不顯示；沒有錯誤訊息。

**Acceptance criteria:**

- src/ui/clipHover.test.ts（jsdom、`vi.useFakeTimers()`）涵蓋：1500ms 後出現且文字行等於 `clipNodeLines` 結果；1400ms 內離開不出現；`pointerdown` 與 `pointerout` 隱藏；`buttons !== 0` 移動不出現；重繪後同一方塊不重新計時；`destroy()` 後無殘留元素。
- `placeHoverBox` 以規格中 placement 範例表的四列為測試。
- 既有 src/flowchart 測試全部通過（`buildFlowchart` 輸出不變）。
- `renderClipEl` 產生的方塊無 `title` 屬性（timeline 測試）。
- docs/manual-checklist.md 新增手動檢查：實際停留 1.5 秒出現、拖曳不出現、最上方軌道往下翻。

**Scope:** 只動時間軸方塊的懸停顯示與上列檔案；不改專案檔格式、讀檔流程、流程圖畫面、匯出內容。

## Risks / Trade-offs

- [重繪時滑鼠下的元素被換掉] → 以 clipId 追蹤而非元素，委派事件掛在不重建的 `tl.content`。
- [播放中播放頭移動] → 播放只呼叫 `updatePlayhead`，不觸發重繪，也不影響懸停框。
- [懸停框遮住上一軌的方塊] → 框設 `pointer-events: none`，不阻擋操作；一按下滑鼠即消失。
