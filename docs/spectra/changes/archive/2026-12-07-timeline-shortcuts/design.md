## Context

所有專案修改都經過 `AppStore.mutateProject`（命令函式與拖曳放開時各呼叫一次），分鏡的 `.md` 是專案資料夾中的獨立檔案。選取狀態是單一的 `selectedClipId`。時間軸每次重繪都清空內容後重建，只還原水平捲動位置。快捷鍵在 `mountApp` 以 `document` 的 keydown 註冊，`isTextField` 判斷焦點是否在文字欄位。

## Goals / Non-Goals

**Goals:**

- 提案列出的快捷鍵、切開、複製拖曳、框選多選。
- 可計算的規則放在純函式，以 Vitest 測試（沿用 01 的「純邏輯模組與介面分離以利測試先行」）。

**Non-Goals:**

- 剪貼簿複製貼上（Ctrl+C／Ctrl+V）。
- Ctrl+Shift+Z、Home／End、方向鍵移動播放頭。
- 復原硬碟上的檔案內容：復原不刪除、不改寫任何 `.md` 或音訊檔。
- 垂直捲動時固定時間尺與音訊列。
- 自訂快捷鍵設定畫面。

## Decisions

### 復原歷史以專案快照存在 AppStore

`mutateProject` 執行前以 `structuredClone` 保存專案快照；執行後內容與快照相同則丟棄。復原堆疊上限 100 步，新修改清空重做堆疊。新增 `store.undo()`、`store.redo()`，回傳是否有作用；還原後 `unsaved = true`、移除指向不存在方塊或軌道的選取。歷史隨 `AppStore` 實例存在，切換專案自然清空，存檔不清空。

- 替代方案：每個命令寫反向操作。否決原因：命令多且需逐一維護；專案資料很小（方塊數百筆以內為估計值，未量測；即使多十倍也只影響記憶體，不影響此決策）。

### 多步操作用一次 mutateProject

切開多個方塊、整組複製、整組移動、整組刪除各自只呼叫一次 `mutateProject`，使一次 Ctrl+Z 全部復原。檔案寫入在 `mutateProject` 之前完成。

### 選取狀態改為清單

`selectedClipId: string | null` 改為 `selectedClipIds: string[]`。時間軸與流程圖的重繪鍵、選取樣式、刪除、匯入與新建後的選取一併改用清單；流程圖點選節點等於只選該方塊。不保留舊欄位。

### 切開與複製共用分鏡檔複製

`src/app/clipOps.ts` 提供 `splitAtPlayhead(store, editor)` 與 `duplicateClips(store, editor, placements)`。新檔名用 `nextStoryboardId`，與原檔名無關。只有當 `parseMd` 解析出的 frontmatter 含 `id` 鍵時才用 `setFrontmatterValue` 改成新編號，其他情況原文照抄（frontmatter 格式錯誤時呼叫 `setFrontmatterValue` 會重複內容，所以不能呼叫）。來源方塊在編輯欄有未存修改時先呼叫 `editor.saveIfDirty()`，結果不是 `saved` 就整個操作取消。

- 使用者已決定切開時複製一份；兩段共用同一檔、後段用空白範本兩案否決。

### Alt 以按下滑鼠的時機分辨複製與停用吸附

在方塊本體 pointerdown 時 `altKey` 為真即進入複製模式，整段拖曳都吸附。一般移動拖曳中途按下 Alt 停用吸附。邊緣拖曳任何時候按 Alt 都停用吸附。

- 替代方案：停用吸附改用 Shift。否決原因：使用者已熟悉 Alt，且多數剪輯軟體 Alt+拖曳即複製。

### 整組移動以共同位移計算

整組以相同的時間差與軌道序差移動，由 `src/timeline/ops.ts` 的純函式 `moveClips` 計算可行的時間差區間（所有成員的交集，障礙物為未選取的方塊、0 與時間軸長度）。軌道序差為 0 時只能在包含原位置的連續區間內（停在鄰居邊緣）；序差不為 0 時取最接近的可行區間；序差超出軌道範圍或沒有可行區間時退回序差 0。只選一個方塊時沿用既有 `moveClip`。吸附以滑鼠抓住的那個方塊的兩緣對未選取目標計算。

### 滾輪與 Alt 鍵

`altKey` 為真時縮放（沿用 `zoomAt`），否則 `ctrlKey` 為真時改 `scrollTop`，兩者都 `preventDefault`（避免瀏覽器縮放網頁）。Alt 曾用於滾輪或拖曳時，對 Alt 的 keyup 呼叫 `preventDefault`，避免焦點跳到瀏覽器選單。重繪時一併還原 `scrollTop`。

## Implementation Contract

**行為**：見 specs 中 edit-history、audio-timeline、storyboard-tracks 的需求與情境。

**介面**：

- `AppStore.undo(): boolean`、`AppStore.redo(): boolean`
- `AppState.selectedClipIds: string[]`
- `moveClips(clips, ids, trackIds, dt, trackOffset, limit): MoveResult[]`（附 id）
- `splitAtPlayhead(store, editor): Promise<number>`、`duplicateClips(store, editor, placements): Promise<number>`，回傳新增的方塊數

**失敗訊息**（經 `store.notify`）：

| 情況 | 訊息 |
| --- | --- |
| 播放頭沒有壓到可切的方塊 | `播放頭下沒有可切開的分鏡` |
| 某方塊切開後任一段短於 0.5 秒 | `切開後長度不足 0.5 秒` |
| 複製落點重疊或超出範圍 | `此位置空間不足` |
| 來源 `.md` 不存在 | `檔案遺失：<path>` |
| 寫入新檔失敗 | `建立失敗：<原因>` |

寫檔失敗時不修改專案；已寫出的檔案保留。切開或複製進行中忽略重複觸發。

**快捷鍵觸發條件**：Ctrl 與 Meta 等同（沿用 Ctrl+S）。焦點在文字欄位時 Ctrl+Z、Ctrl+Y 不攔截。有對話框開啟時三個新快捷鍵不動作。Ctrl+K 一律 `preventDefault`，只在時間軸分頁且焦點不在文字欄位時切開。復原會移除編輯欄開著的方塊時，先走 `editor.guardRemoval`。復原或重做改變音訊路徑時，重新載入波形與播放器（無音訊則清空）。

**驗收**：`npm test` 與 `npm run build` 通過；手動項目記在 `docs/manual-checklist.md`。

**範圍**：只含上述行為；Non-Goals 所列不做。

## Risks / Trade-offs

- [復原後留下沒有方塊使用的 `.md`] → 接受；避免誤刪使用者內容。
- [瀏覽器或系統攔截 Alt+滾輪、Alt+拖曳] → 單元測試只能驗證事件處理，由使用者在實際瀏覽器驗收。
- [Ctrl+滾輪改義，習慣舊操作的人會困惑] → 手動清單與提案標示 BREAKING。
