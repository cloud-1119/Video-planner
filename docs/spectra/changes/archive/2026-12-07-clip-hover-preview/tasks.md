## 1. 共用文字行

- [x] 1.1 懸停框文字重用流程圖節點的文字行：在 src/flowchart/model.ts 新增並匯出 `clipNodeLines(clip, info)`，把 `buildFlowchart` 內「尚未讀檔時以檔名當標籤」的備援移進去，`buildFlowchart` 改呼叫它且輸出不變；在 src/flowchart 測試新增 `clipNodeLines` 的三種情況（有摘要、檔案遺失、`info` 未定義）。驗證：`npx vitest run src/flowchart` 全部通過，既有 `buildFlowchart` 測試不需修改即通過。

## 2. 懸停框

- [x] 2.1 位置計算為純函式：在 src/ui/clipHover.ts 實作 `placeHoverBox(pointer, box, win)`（`GAP = 12`、`MARGIN = 4`，上方放不下改放下方，左右夾在邊距內）。驗證：src/ui/clipHover.test.ts 以規格「Clip hover summary」placement 範例表四列為案例全部通過。
- [x] 2.2 [after: 1.1, 2.1] 自製懸停框，掛在 body，以委派事件掛在 tl.content，並依「計時與關閉規則」實作 `attachClipHover(tl, store)`：滑鼠（`pointerType === 'mouse'`、未按鍵）停在同一方塊 `HOVER_DELAY_MS = 1500` 後顯示 `div.clip-hover`，各行等於 `clipNodeLines` 結果；同一方塊內移動只跟隨不重計時；`pointerout` 離開、capture 階段 `pointerdown`、viewport `scroll`／`wheel`、`window` `blur`、按鍵移動、方塊已從專案刪除時隱藏並取消計時；`hide()` 與 `destroy()` 可用。驗證：src/ui/clipHover.test.ts 以 `vi.useFakeTimers()` 涵蓋 1500ms 出現且文字正確、1400ms 內離開不出現、按下與離開隱藏、`buttons !== 0` 不出現、時間軸重繪後同一方塊不重新計時、`destroy()` 後 `document.body` 無 `.clip-hover`，全部通過。
- [x] 2.3 [after: 2.2] `.clip-hover` 樣式：在 src/ui/theme.css 加入深色底、細邊框、`position: fixed`、`pointer-events: none`、`z-index` 高於時間軸與播放頭、每行不換行。驗證：代理人檢視 CSS 內容；實際外觀由 4.1 擁有者驗收。

## 3. 接入與移除原生提示

- [x] 3.1 [after: 2.2] 在 src/ui/app.ts 建立時間軸後呼叫一次 `attachClipHover`（不放在 `afterRender`），切到流程圖分頁時呼叫 `hide()`，app `destroy` 時呼叫 `destroy()`。驗證：`npx vitest run` 全部通過，並由代理人檢視接線程式碼確認只呼叫一次。
- [x] 3.2 移除方塊原生提示：src/ui/clipsLane.ts 的 `renderClipEl` 不再設定 `title`，其他輸出不變；在 src/ui/timeline.test.ts 新增斷言：存在與遺失的方塊元素都沒有 `title` 屬性。驗證：`npx vitest run src/ui/timeline.test.ts` 通過。
- [x] 3.3 [after: 3.1, 3.2] 在 docs/manual-checklist.md 新增手動檢查項目：停留 1.5 秒出現摘要、拖曳方塊時不出現、最上方軌道的框改出現在滑鼠下方、視窗右緣的框向內推。驗證：代理人檢視清單文字涵蓋這四項。

## 4. 擁有者驗收

- [x] 4.1 [after: 2.3, 3.3] 擁有者在實際 app 中照 docs/manual-checklist.md 新增的四項操作。驗證：滑鼠停在方塊上約 1.5 秒出現標籤、時間與場景／特效／轉場摘要，拖曳時不出現，靠上與靠右時框完整留在視窗內，且不再出現瀏覽器原生的路徑提示。
