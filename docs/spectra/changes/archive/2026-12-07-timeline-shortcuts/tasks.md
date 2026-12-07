## 1. 復原與選取基礎

- [x] 1.1 實作 Undo and redo project changes 的資料層（「復原歷史以專案快照存在 AppStore」）：`store.undo()`／`store.redo()`、100 步上限、無變化不記錄、新修改清空重做、還原後標記未儲存。驗證：新增 `src/app/history.test.ts` 覆蓋 spec 的移動、新修改清空重做情境，`npm test` 通過。
- [x] 1.2 [after: 1.1] 「選取狀態改為清單」：`selectedClipIds` 取代 `selectedClipId`，Delete／Backspace 移除全部選取方塊且一次復原（「多步操作用一次 mutateProject」），先經 `editor.guardRemoval`，`.md` 保留（Select and delete clips 的刪除部分）；流程圖點選與高亮、匯入與新建後選取照常。驗證：更新 `src/app/storyboardCommands.test.ts`、`src/ui/flowchartView.test.ts`，加入刪 3 個復原一次的測試，`npm test` 通過。
- [x] 1.3 [after: 1.2] 接上 Ctrl+Z／Ctrl+Y 並符合 Shortcuts respect text editing：文字欄位與對話框中不動作、移除編輯中方塊前詢問、音訊路徑改變時重新載入波形與播放器。驗證：在 jsdom 以 `mountApp` 發送 keydown 的測試涵蓋文字欄位、取消、音訊還原三情境，`npm test` 通過。

## 2. 滑鼠操作

- [x] 2.1 [after: 1.3] Zoom and scroll（「滾輪與 Alt 鍵」）：Alt+滾輪縮放、Ctrl+滾輪垂直捲動、滾輪水平捲動，重繪與切換分頁保留 `scrollTop`，用過 Alt 後 keyup 被 `preventDefault`。驗證：`src/ui/timeline.test.ts` 新增三種滾輪與重繪保留捲動的測試，`npm test` 通過。
- [x] 2.2 [after: 2.1] Marquee selection 與 Select and delete clips 的 Ctrl+點選：空白處拖曳框選、點空白清除、時間尺行為不變、點多選中的方塊而未拖曳時只選該方塊。矩形與方塊相交判斷放在 `src/ui/marquee.ts` 純函式。驗證：`src/ui/marquee.test.ts` 涵蓋跨軌框選與 Ctrl 切換，`npm test` 通過。
- [x] 2.3 [after: 2.2] Move a clip 支援整組（「整組移動以共同位移計算」）：`moveClips` 純函式與拖曳接線，邊緣拖曳只調整抓住的方塊。驗證：`src/timeline/ops.test.ts` 涵蓋整組停住情境、跨軌成功與超出軌道退回；既有單一方塊測試不改斷言仍通過。

## 3. 切開與複製

- [x] 3.1 [after: 2.3] Split clips at the playhead（「切開與複製共用分鏡檔複製」）：`splitAtPlayhead` 與 Ctrl+K，含先存編輯欄、失敗訊息、一次復原、進行中忽略重複觸發。驗證：`src/app/clipOps.test.ts` 以 `MemoryStorage` 涵蓋 spec 兩情境、frontmatter 格式錯誤時原文照抄、來源遺失，`npm test` 通過。
- [x] 3.2 [after: 3.1] Copy clips by Alt drag 與 Snapping（「Alt 以按下滑鼠的時機分辨複製與停用吸附」）：`duplicateClips`、跟隨游標的預覽、整組複製、落點不可用時不建立。驗證：`src/app/clipOps.test.ts` 與 `src/ui/clipDrag.test.ts` 涵蓋複製兩情境及三種 Alt 時機，`npm test` 通過。

## 4. 收尾

- [x] 4.1 [after: 3.2] 更新 `docs/manual-checklist.md` 的快捷鍵與滑鼠操作項目（含修改既有 Alt 不吸附那一項），並以 `npm run build` 產生新的 `MV-Planner.html`。驗證：`npm test` 與 `npm run build` 通過，清單內容經檢視與 specs 一致。
- [x] 4.2 [after: 4.1] 使用者在瀏覽器開啟 `MV-Planner.html` 依清單操作 Ctrl+Z／Y／K、三種滾輪、框選、Alt 拖曳複製。驗證：清單新項目全部打勾，放開 Alt 後焦點不跳到瀏覽器選單。

4.2 驗收紀錄：自動化 Chrome／Edge 各 20 項通過（以瀏覽器私有資料夾代替選資料夾視窗）。尚待使用者實機確認：放開 Alt 後焦點、Alt／Ctrl+滾輪不縮放網頁、Ctrl+K 不跳搜尋列、換音訊復原後的實際聲音。
使用者回覆 4 項實機確認都正常。
