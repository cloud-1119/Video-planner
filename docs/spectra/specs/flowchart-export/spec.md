# flowchart-export Specification

## Purpose

The flowchart export capability writes the storyboard flowchart into the project's `exports/` folder as an SVG image, a PNG image and a Mermaid text file, so the visual flow can be shared, viewed outside the tool, or read by an AI agent.

## Requirements

### Requirement: Export flowchart button

The "流程圖" tab SHALL offer "匯出流程圖". For a project saved in a folder, it SHALL perform the same save as the toolbar save button (which also writes the AI scripts and `exports/flowchart.mmd`), then write `exports/flowchart.svg` and `exports/flowchart.png`, creating `exports/` when absent and replacing existing files, and then show `已匯出 exports/flowchart.svg、flowchart.png 與 flowchart.mmd`. For a draft, it SHALL start the draft's first save (the folder picker); WHEN that save completes, it SHALL continue as for a saved project; WHEN the picker is cancelled or the first save fails, no file under `exports/` SHALL be written. WHEN writing `project.mvplan.json` fails in that save, no image SHALL be written.

#### Scenario: Export from a saved project

- **WHEN** the project is saved in a folder and the user presses "匯出流程圖"
- **THEN** `exports/flowchart.svg`, `exports/flowchart.png` and `exports/flowchart.mmd` exist and the message `已匯出 exports/flowchart.svg、flowchart.png 與 flowchart.mmd` appears

#### Scenario: Export a draft and cancel the picker

- **WHEN** the project is a draft, the user presses "匯出流程圖" and cancels the folder picker
- **THEN** the project stays a draft and nothing is written


<!-- @trace
source: 03-flowchart-tab-image-export
updated: 2026-12-07
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - src/app/clipFiles.ts
  - src/app/flowchartCommands.ts
  - src/app/flowchartMmd.ts
  - src/app/projectCommands.ts
  - src/app/scriptCommands.ts
  - src/app/store.ts
  - src/flowchart/fixtures.ts
  - src/flowchart/mermaid.ts
  - src/flowchart/model.ts
  - src/flowchart/svg.ts
  - src/model/order.ts
  - src/script/build.ts
  - src/storage/fsAccessStorage.ts
  - src/storage/memoryStorage.ts
  - src/storage/storage.ts
  - src/ui/app.ts
  - src/ui/flowchartView.ts
  - src/ui/rasterize.ts
  - src/ui/theme.css
tests:
  - src/app/flowchartExport.test.ts
  - src/app/flowchartMmd.test.ts
  - src/app/nodeSummary.test.ts
  - src/flowchart/layout.test.ts
  - src/flowchart/mermaid.test.ts
  - src/flowchart/node.test.ts
  - src/flowchart/svg.test.ts
  - src/storage/memoryStorage.test.ts
  - src/ui/flowchartView.test.ts
-->

---
### Requirement: Mermaid file on save

WHEN the toolbar save button, Ctrl+S or "匯出 AI 腳本" completes a save for a project saved in a folder and writing `project.mvplan.json` did not fail, the system SHALL write `exports/flowchart.mmd`, including when nothing was unsaved. The editor panel's own save button SHALL NOT write it. `exports/flowchart.svg` and `exports/flowchart.png` SHALL be written only by "匯出流程圖".

#### Scenario: Ctrl+S updates only the Mermaid file

- **WHEN** the user moves a clip and presses Ctrl+S in a project that has no `exports/` folder
- **THEN** `exports/flowchart.mmd` exists with the new order, and `exports/flowchart.svg` and `exports/flowchart.png` do not exist


<!-- @trace
source: 03-flowchart-tab-image-export
updated: 2026-12-07
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - src/app/clipFiles.ts
  - src/app/flowchartCommands.ts
  - src/app/flowchartMmd.ts
  - src/app/projectCommands.ts
  - src/app/scriptCommands.ts
  - src/app/store.ts
  - src/flowchart/fixtures.ts
  - src/flowchart/mermaid.ts
  - src/flowchart/model.ts
  - src/flowchart/svg.ts
  - src/model/order.ts
  - src/script/build.ts
  - src/storage/fsAccessStorage.ts
  - src/storage/memoryStorage.ts
  - src/storage/storage.ts
  - src/ui/app.ts
  - src/ui/flowchartView.ts
  - src/ui/rasterize.ts
  - src/ui/theme.css
tests:
  - src/app/flowchartExport.test.ts
  - src/app/flowchartMmd.test.ts
  - src/app/nodeSummary.test.ts
  - src/flowchart/layout.test.ts
  - src/flowchart/mermaid.test.ts
  - src/flowchart/node.test.ts
  - src/flowchart/svg.test.ts
  - src/storage/memoryStorage.test.ts
  - src/ui/flowchartView.test.ts
-->

---
### Requirement: Flowchart export failure

WHEN writing any file under `exports/` fails, the system SHALL show `流程圖匯出失敗：<error message>` and SHALL keep the outcome of the save that ran before it (a written project file stays written and its unsaved marker stays cleared). WHEN converting the drawing to PNG fails, the system SHALL show the same message and SHALL NOT write `exports/flowchart.png`.

#### Scenario: Mermaid file cannot be written

- **WHEN** the user presses Ctrl+S, `project.mvplan.json` is written, and writing `exports/flowchart.mmd` fails with `權限被撤銷`
- **THEN** the message `流程圖匯出失敗：權限被撤銷` appears and the unsaved marker is not shown


<!-- @trace
source: 03-flowchart-tab-image-export
updated: 2026-12-07
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - src/app/clipFiles.ts
  - src/app/flowchartCommands.ts
  - src/app/flowchartMmd.ts
  - src/app/projectCommands.ts
  - src/app/scriptCommands.ts
  - src/app/store.ts
  - src/flowchart/fixtures.ts
  - src/flowchart/mermaid.ts
  - src/flowchart/model.ts
  - src/flowchart/svg.ts
  - src/model/order.ts
  - src/script/build.ts
  - src/storage/fsAccessStorage.ts
  - src/storage/memoryStorage.ts
  - src/storage/storage.ts
  - src/ui/app.ts
  - src/ui/flowchartView.ts
  - src/ui/rasterize.ts
  - src/ui/theme.css
tests:
  - src/app/flowchartExport.test.ts
  - src/app/flowchartMmd.test.ts
  - src/app/nodeSummary.test.ts
  - src/flowchart/layout.test.ts
  - src/flowchart/mermaid.test.ts
  - src/flowchart/node.test.ts
  - src/flowchart/svg.test.ts
  - src/storage/memoryStorage.test.ts
  - src/ui/flowchartView.test.ts
-->

---
### Requirement: SVG and PNG content

`exports/flowchart.svg` SHALL be the same drawing as the flowchart shown on the "流程圖" tab: a standalone UTF-8 SVG document with `xmlns`, `width`, `height` and `viewBox`, its colors written as literal values, its text using system fonts, and no reference to any external file or URL. It SHALL contain no export timestamp, so the same project and `.md` files always produce the same text. `exports/flowchart.png` SHALL be that SVG drawn at twice its size: its pixel width and height SHALL be twice the SVG `width` and `height`.

#### Scenario: PNG size

- **WHEN** the SVG has `width="1000"` and `height="400"` and the PNG is written
- **THEN** the PNG is 2000 × 800 pixels

#### Scenario: Same input gives the same SVG

- **WHEN** the user exports twice without changing the project or any `.md` file
- **THEN** both writes of `exports/flowchart.svg` produce identical text


<!-- @trace
source: 03-flowchart-tab-image-export
updated: 2026-12-07
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - src/app/clipFiles.ts
  - src/app/flowchartCommands.ts
  - src/app/flowchartMmd.ts
  - src/app/projectCommands.ts
  - src/app/scriptCommands.ts
  - src/app/store.ts
  - src/flowchart/fixtures.ts
  - src/flowchart/mermaid.ts
  - src/flowchart/model.ts
  - src/flowchart/svg.ts
  - src/model/order.ts
  - src/script/build.ts
  - src/storage/fsAccessStorage.ts
  - src/storage/memoryStorage.ts
  - src/storage/storage.ts
  - src/ui/app.ts
  - src/ui/flowchartView.ts
  - src/ui/rasterize.ts
  - src/ui/theme.css
tests:
  - src/app/flowchartExport.test.ts
  - src/app/flowchartMmd.test.ts
  - src/app/nodeSummary.test.ts
  - src/flowchart/layout.test.ts
  - src/flowchart/mermaid.test.ts
  - src/flowchart/node.test.ts
  - src/flowchart/svg.test.ts
  - src/storage/memoryStorage.test.ts
  - src/ui/flowchartView.test.ts
-->

---
### Requirement: Mermaid content

`exports/flowchart.mmd` SHALL be Mermaid flowchart text with no export timestamp: a first line `%% 此檔由 MV Planner 自動產生，請勿直接修改：會在下次存檔或匯出時覆寫。`, then `flowchart LR`, then one `subgraph lane<N>["<track name>"]` … `end` block per track in project order (N from 1). Inside a block, each clip of that track SHALL be a node `n<index>["<lines>"]` in start order, where `<index>` is the clip's script order number and `<lines>` are the node lines of the storyboard flowchart capability joined with `<br/>`, followed by one `n<a> --> n<b>` line per arrow of that lane. In every name and line, `#` SHALL be written `#35;`, `"` SHALL be written `#quot;`, `<` `#lt;` and `>` `#gt;`. A track without clips SHALL hold the single node `lane<N>_empty["（尚無分鏡）"]`. WHEN any clip's file is missing, the text SHALL end with `  classDef missing stroke-dasharray: 5 5` and one `  class n<index> missing` line per missing clip, in script order. Lines inside a block SHALL be indented by 4 spaces and block lines by 2.

#### Scenario: Mermaid text for two tracks

- **WHEN** `exports/flowchart.mmd` is written for the project below
- **THEN** its text equals the example, line for line

##### Example: three clips, one empty track, one missing file

- **GIVEN** track `分鏡 1` holds S01 (the clip of the "scene, effect, no transition" example) and S02 at 12.4–31 s whose label is `S02 主歌` and body has no `場景`, `特效` or `轉場` section; track `分鏡 2` holds S03 at 31–40 s whose file is missing; track `分鏡 3` holds no clip
- **WHEN** `exports/flowchart.mmd` is written
- **THEN** the file is:

```text
%% 此檔由 MV Planner 自動產生，請勿直接修改：會在下次存檔或匯出時覆寫。
flowchart LR
  subgraph lane1["分鏡 1"]
    n1["S01 前奏<br/>00:00.000–00:12.400<br/>場景：霓虹街道，雨夜反光的柏油路面與招…<br/>特效：鏡頭緩慢推進"]
    n2["S02 主歌<br/>00:12.400–00:31.000"]
    n1 --> n2
  end
  subgraph lane2["分鏡 2"]
    n3["S03<br/>00:31.000–00:40.000<br/>檔案遺失"]
  end
  subgraph lane3["分鏡 3"]
    lane3_empty["（尚無分鏡）"]
  end
  classDef missing stroke-dasharray: 5 5
  class n3 missing
```

#### Scenario: Characters that Mermaid would misread

- **WHEN** a clip's label is `"夜"<前奏>`
- **THEN** its node text starts with `#quot;夜#quot;#lt;前奏#gt;`
- **AND** a label `#1; intro` is written `#35;1; intro`

<!-- @trace
source: 03-flowchart-tab-image-export
updated: 2026-12-07
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - src/app/clipFiles.ts
  - src/app/flowchartCommands.ts
  - src/app/flowchartMmd.ts
  - src/app/projectCommands.ts
  - src/app/scriptCommands.ts
  - src/app/store.ts
  - src/flowchart/fixtures.ts
  - src/flowchart/mermaid.ts
  - src/flowchart/model.ts
  - src/flowchart/svg.ts
  - src/model/order.ts
  - src/script/build.ts
  - src/storage/fsAccessStorage.ts
  - src/storage/memoryStorage.ts
  - src/storage/storage.ts
  - src/ui/app.ts
  - src/ui/flowchartView.ts
  - src/ui/rasterize.ts
  - src/ui/theme.css
tests:
  - src/app/flowchartExport.test.ts
  - src/app/flowchartMmd.test.ts
  - src/app/nodeSummary.test.ts
  - src/flowchart/layout.test.ts
  - src/flowchart/mermaid.test.ts
  - src/flowchart/node.test.ts
  - src/flowchart/svg.test.ts
  - src/storage/memoryStorage.test.ts
  - src/ui/flowchartView.test.ts
-->