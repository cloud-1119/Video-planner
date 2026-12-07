## Why

時間軸目前只能一次操作一個方塊，改錯了沒有辦法復原，也沒有切開與快速複製，調整分鏡時要反覆手動拖拉。加入剪輯軟體常見的快捷鍵與滑鼠操作，讓排分鏡的手感接近剪片。

## What Changes

- Ctrl+Z 復原、Ctrl+Y 重做專案內容（方塊、軌道、音訊、專案設定）。
- Ctrl+K 在播放頭位置切開方塊，後半段使用複製出來的新 `.md`。
- 先按住 Alt 再拖曳方塊本體會複製一份跟著游標，放開時建立；複製品使用新的 `.md`。
- 在分鏡軌空白處按左鍵拖曳可框選多個方塊，Ctrl+點方塊加選或減選；多選可一起移動、複製、刪除、切開。
- **BREAKING** 滾輪組合改變：Alt+滾輪縮放時間軸（原為 Ctrl+滾輪），Ctrl+滾輪改為上下捲動；單純滾輪維持左右捲動。
- 拖曳移動時「按住 Alt 停用吸附」改為拖曳開始後才按下 Alt；拖曳邊緣時行為不變。

復原重做與多選在 `01-storyboard-timeline-core` 的非目標中列為「之後視使用情況另開 change」，本 change 就是該後續工作。

## Capabilities

### New Capabilities

- `edit-history`: 專案內容的復原與重做。

### Modified Capabilities

- `audio-timeline`: 縮放與捲動的滾輪組合改變。
- `storyboard-tracks`: 新增框選多選、切開、Alt 拖曳複製；移動、吸附、選取與刪除改為支援多選。

## Impact

- Affected specs: edit-history（新增）、audio-timeline、storyboard-tracks
- Affected code:
  - New: src/app/history.test.ts, src/app/clipOps.ts, src/app/clipOps.test.ts, src/ui/marquee.ts, src/ui/marquee.test.ts, src/ui/appShortcuts.test.ts
  - Modified: src/app/store.ts, src/app/storyboardCommands.ts, src/timeline/ops.ts, src/ui/app.ts, src/ui/timeline.ts, src/ui/clipInteractions.ts, src/ui/clipDrag.ts, src/ui/keys.ts, src/ui/settingsDialog.ts, src/ui/flowchartView.ts, src/ui/theme.css, docs/manual-checklist.md, MV-Planner.html
  - Removed: none
