# storyboard-flowchart Specification

## Purpose

The storyboard flowchart capability shows the whole music video as a diagram generated from the timeline — one swimlane per storyboard track, one node per clip in time order with its scene, effect and transition summary — and keeps it in step with the timeline, so the visual flow of the video can be read at a glance.

## Requirements

### Requirement: Timeline and flowchart tabs

The system SHALL show two tabs, "時間軸" and "流程圖", that switch the main area between the timeline (with the playback bar) and the flowchart. The tool SHALL start on "時間軸". The editor panel, the toolbar, playback and keyboard shortcuts SHALL keep working on both tabs. The selected tab SHALL NOT be saved in the project.

#### Scenario: Switch to the flowchart

- **WHEN** the user clicks "流程圖" while the editor panel shows S01
- **THEN** the flowchart replaces the timeline and playback bar, and the editor panel still shows S01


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
### Requirement: Flowchart layout

The flowchart SHALL have one lane per storyboard track, in project track order from top to bottom, each headed by the track name; a track without clips SHALL still have its lane. Every clip SHALL be one node in its track's lane. Nodes SHALL be placed in columns from left to right by the script order of the AI script export capability (start ascending, then track order), one column per clip, so that a node that starts later is never left of a node that starts earlier. Within each lane, every node except the last SHALL have an arrow to the next node of that lane. WHEN the project has no clips, the flowchart SHALL show `（尚無分鏡）`.

#### Scenario: Two tracks in time order

- **WHEN** the flowchart is drawn for the clips below
- **THEN** the columns and arrows match the example

##### Example: three clips on two tracks

- **GIVEN** track `分鏡 1` holds S01 at 0–12.4 s and S02 at 12.4–31 s; track `分鏡 2` holds S03 at 5–20 s
- **WHEN** the flowchart is laid out
- **THEN** S01 is in column 1 of lane 1, S03 in column 2 of lane 2, S02 in column 3 of lane 1, and the only arrow goes from S01 to S02

#### Scenario: Empty track

- **WHEN** the project has tracks `分鏡 1` with two clips and `分鏡 2` with none
- **THEN** the flowchart shows a lane headed `分鏡 2` with no nodes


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
### Requirement: Node content

Each node SHALL show, one per line: the clip label (as defined by the storyboard template capability); the time range as `mm:ss.mmm–mm:ss.mmm`; then, for each of the headings `場景`, `特效` and `轉場` in that order, the line `<heading>：<summary>` WHEN the clip's Markdown body has a section with exactly that heading text (the first such section, at any level) whose text has a non-empty line. The summary SHALL be the first non-empty line of that section text — HTML comments removed as in the body sections rule of the AI script export capability — with a leading list marker (`-`, `*`, `+` or `<number>.` followed by a space) removed. A label or summary longer than 16 characters (Unicode code points) SHALL be cut to its first 16 characters followed by `…`. WHEN the clip's file is missing, the node SHALL show the label, the time range and `檔案遺失`, and SHALL be drawn in the missing style.

#### Scenario: Summaries from a template-based file

- **WHEN** the node is drawn for the file below
- **THEN** its lines match the example

##### Example: scene, effect, no transition

- **GIVEN** clip S01 at 0–12.4 s whose frontmatter has `id: S01` and `title: 前奏` and whose body lines are `## 要素`, `### 場景`, `- 霓虹街道，雨夜反光的柏油路面與招牌`, `## 行為`, `### 特效`, `<!-- 動態特效方式 -->`, `鏡頭緩慢推進`, `### 轉場`
- **WHEN** the node is drawn
- **THEN** its lines are `S01 前奏`, `00:00.000–00:12.400`, `場景：霓虹街道，雨夜反光的柏油路面與招…` and `特效：鏡頭緩慢推進`

#### Scenario: Missing file

- **WHEN** clip S03 at 31–40 s points to a file that does not exist
- **THEN** its node shows `S03`, `00:31.000–00:40.000` and `檔案遺失` in the missing style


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
### Requirement: Live update

The flowchart SHALL show the current tracks, clips and times immediately after any change to them (adding, moving, resizing or deleting a clip; adding, renaming or deleting a track), including changes not yet saved. Node labels and summaries SHALL reflect each `.md` file as of the last time the system read it, which happens when a project opens, when the window regains focus, after the editor panel saves, and after a clip is imported or created from the template.

#### Scenario: Moving a clip reorders the flowchart

- **WHEN** the flowchart of the "three clips on two tracks" example is shown and the user moves S03 on the timeline to start at 40 s, then opens the "流程圖" tab
- **THEN** S03 is in column 3 and S02 in column 2

#### Scenario: External edit appears after focus

- **WHEN** Claude Code changes the `### 特效` line of `storyboards/S01.md` to `粒子爆散` and the user returns to the tool window on the "流程圖" tab
- **THEN** the S01 node shows `特效：粒子爆散`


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
### Requirement: Open a clip from the flowchart

Double-clicking a node SHALL open that clip in the editor panel with the same behavior as double-clicking its clip on the timeline, including the unsaved-edits question and, for a missing file, the message `檔案遺失：<mdPath>`.

#### Scenario: Double-click a node

- **WHEN** the user double-clicks the S02 node
- **THEN** the editor panel shows S02's title and body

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