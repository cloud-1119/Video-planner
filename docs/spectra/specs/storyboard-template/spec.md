# storyboard-template Specification

## Purpose

The storyboard template capability defines the structure of a storyboard Markdown file — frontmatter fields and category headings for elements and behaviours — so each shot description is written in a consistent shape that both people and AI video generators can read.

## Requirements

### Requirement: Default template content

A new project's `templates/storyboard.md` SHALL contain YAML frontmatter with the keys `id`, `title` and `tags`, followed by this heading structure, each heading with a one-line hint listing its sub-items:

- `## 要素` with `### 文字`（旁白、歌詞、台詞）, `### 文字排版`（字型、位置、出場動畫）, `### 物件`（色彩、2D／3D 形狀色塊、實際物體）, `### 場景`（色彩、渲染方式：2D 或 3D three.js）, `### 構圖`（景別、角度、圖層：前景／中景／背景）, `### 光線與氛圍`（光源方向、調色、情緒關鍵字）, `### 素材與參考`（圖片、影片、字型路徑、風格參考）
- `## 行為` with `### 特效`（動態特效方式、加入的元素、鏡頭移動方式）, `### 轉場`（進場、出場）, `### 強度`（時間、比例、緩動曲線、節拍反應）, `### 音樂對齊`（段落、節拍點）

#### Scenario: Template written on project creation

- **WHEN** a new project is created
- **THEN** `templates/storyboard.md` contains the frontmatter keys `id`, `title`, `tags` and the two level-2 headings with the eleven level-3 headings in the order listed


<!-- @trace
source: 01-storyboard-timeline-core
updated: 2026-12-06
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - index.html
  - package.json
  - scripts/check-single-file.mjs
  - src/app/audioCommands.ts
  - src/app/draft.ts
  - src/app/editorCommands.ts
  - src/app/leaveGuard.ts
  - src/app/projectCommands.ts
  - src/app/projectSwitch.ts
  - src/app/recentProject.ts
  - src/app/saveShortcut.ts
  - src/app/startup.ts
  - src/app/store.ts
  - src/app/storyboardCommands.ts
  - src/app/support.ts
  - src/audio/decode.ts
  - src/audio/peaks.ts
  - src/audio/player.ts
  - src/main.ts
  - src/md/frontmatter.ts
  - src/md/label.ts
  - src/md/naming.ts
  - src/md/template.ts
  - src/model/id.ts
  - src/model/project.ts
  - src/storage/fsAccessStorage.ts
  - src/storage/memoryStorage.ts
  - src/storage/storage.ts
  - src/timeline/ops.ts
  - src/ui/app.ts
  - src/ui/clipDrag.ts
  - src/ui/clipInteractions.ts
  - src/ui/clipsLane.ts
  - src/ui/dialog.ts
  - src/ui/editorPanel.ts
  - src/ui/keys.ts
  - src/ui/startScreen.ts
  - src/ui/theme.css
  - src/ui/timeFormat.ts
  - src/ui/timeline.ts
  - src/ui/voiceInput.ts
  - src/ui/zoom.ts
  - tsconfig.json
  - vite.config.ts
tests:
  - scripts/check-single-file.test.ts
  - src/app/audioCommands.test.ts
  - src/app/draft.test.ts
  - src/app/editorCommands.test.ts
  - src/app/leaveGuard.test.ts
  - src/app/projectCommands.test.ts
  - src/app/projectSwitch.test.ts
  - src/app/recentProject.test.ts
  - src/app/refreshLabels.test.ts
  - src/app/saveShortcut.test.ts
  - src/app/startup.test.ts
  - src/app/storyboardCommands.test.ts
  - src/app/support.test.ts
  - src/audio/peaks.test.ts
  - src/audio/player.test.ts
  - src/md/md.test.ts
  - src/model/project.test.ts
  - src/storage/memoryStorage.test.ts
  - src/timeline/ops.test.ts
  - src/ui/clipDrag.test.ts
  - src/ui/keys.test.ts
  - src/ui/startScreen.test.ts
  - src/ui/timeFormat.test.ts
  - src/ui/timeline.test.ts
  - src/ui/voiceInput.test.ts
  - src/ui/zoom.test.ts
-->

---
### Requirement: User-customized template

The system SHALL use the project's current `templates/storyboard.md` content when creating a storyboard, so edits the user makes to that file apply to later storyboards. WHEN the template file is missing, the system SHALL use the built-in default template content.

#### Scenario: Edited template is used

- **WHEN** the user adds the heading `### 道具` to `templates/storyboard.md` and creates a new storyboard
- **THEN** the new `storyboards/S<NN>.md` contains `### 道具`


<!-- @trace
source: 01-storyboard-timeline-core
updated: 2026-12-06
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - index.html
  - package.json
  - scripts/check-single-file.mjs
  - src/app/audioCommands.ts
  - src/app/draft.ts
  - src/app/editorCommands.ts
  - src/app/leaveGuard.ts
  - src/app/projectCommands.ts
  - src/app/projectSwitch.ts
  - src/app/recentProject.ts
  - src/app/saveShortcut.ts
  - src/app/startup.ts
  - src/app/store.ts
  - src/app/storyboardCommands.ts
  - src/app/support.ts
  - src/audio/decode.ts
  - src/audio/peaks.ts
  - src/audio/player.ts
  - src/main.ts
  - src/md/frontmatter.ts
  - src/md/label.ts
  - src/md/naming.ts
  - src/md/template.ts
  - src/model/id.ts
  - src/model/project.ts
  - src/storage/fsAccessStorage.ts
  - src/storage/memoryStorage.ts
  - src/storage/storage.ts
  - src/timeline/ops.ts
  - src/ui/app.ts
  - src/ui/clipDrag.ts
  - src/ui/clipInteractions.ts
  - src/ui/clipsLane.ts
  - src/ui/dialog.ts
  - src/ui/editorPanel.ts
  - src/ui/keys.ts
  - src/ui/startScreen.ts
  - src/ui/theme.css
  - src/ui/timeFormat.ts
  - src/ui/timeline.ts
  - src/ui/voiceInput.ts
  - src/ui/zoom.ts
  - tsconfig.json
  - vite.config.ts
tests:
  - scripts/check-single-file.test.ts
  - src/app/audioCommands.test.ts
  - src/app/draft.test.ts
  - src/app/editorCommands.test.ts
  - src/app/leaveGuard.test.ts
  - src/app/projectCommands.test.ts
  - src/app/projectSwitch.test.ts
  - src/app/recentProject.test.ts
  - src/app/refreshLabels.test.ts
  - src/app/saveShortcut.test.ts
  - src/app/startup.test.ts
  - src/app/storyboardCommands.test.ts
  - src/app/support.test.ts
  - src/audio/peaks.test.ts
  - src/audio/player.test.ts
  - src/md/md.test.ts
  - src/model/project.test.ts
  - src/storage/memoryStorage.test.ts
  - src/timeline/ops.test.ts
  - src/ui/clipDrag.test.ts
  - src/ui/keys.test.ts
  - src/ui/startScreen.test.ts
  - src/ui/timeFormat.test.ts
  - src/ui/timeline.test.ts
  - src/ui/voiceInput.test.ts
  - src/ui/zoom.test.ts
-->

---
### Requirement: Frontmatter parsing

The system SHALL treat a file as having frontmatter only WHEN its first line is exactly `---` and a later line is exactly `---`; the text between them SHALL be parsed as YAML. WHEN the YAML is invalid, the system SHALL treat the whole file as body, and the editor SHALL show `frontmatter 格式錯誤，存檔時將保留原文` and SHALL save the original frontmatter block unchanged with the edited body.

#### Scenario: File without frontmatter

- **WHEN** an imported file begins with `# 開場` and has no `---` line
- **THEN** the file has no frontmatter and its whole content is the body


<!-- @trace
source: 01-storyboard-timeline-core
updated: 2026-12-06
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - index.html
  - package.json
  - scripts/check-single-file.mjs
  - src/app/audioCommands.ts
  - src/app/draft.ts
  - src/app/editorCommands.ts
  - src/app/leaveGuard.ts
  - src/app/projectCommands.ts
  - src/app/projectSwitch.ts
  - src/app/recentProject.ts
  - src/app/saveShortcut.ts
  - src/app/startup.ts
  - src/app/store.ts
  - src/app/storyboardCommands.ts
  - src/app/support.ts
  - src/audio/decode.ts
  - src/audio/peaks.ts
  - src/audio/player.ts
  - src/main.ts
  - src/md/frontmatter.ts
  - src/md/label.ts
  - src/md/naming.ts
  - src/md/template.ts
  - src/model/id.ts
  - src/model/project.ts
  - src/storage/fsAccessStorage.ts
  - src/storage/memoryStorage.ts
  - src/storage/storage.ts
  - src/timeline/ops.ts
  - src/ui/app.ts
  - src/ui/clipDrag.ts
  - src/ui/clipInteractions.ts
  - src/ui/clipsLane.ts
  - src/ui/dialog.ts
  - src/ui/editorPanel.ts
  - src/ui/keys.ts
  - src/ui/startScreen.ts
  - src/ui/theme.css
  - src/ui/timeFormat.ts
  - src/ui/timeline.ts
  - src/ui/voiceInput.ts
  - src/ui/zoom.ts
  - tsconfig.json
  - vite.config.ts
tests:
  - scripts/check-single-file.test.ts
  - src/app/audioCommands.test.ts
  - src/app/draft.test.ts
  - src/app/editorCommands.test.ts
  - src/app/leaveGuard.test.ts
  - src/app/projectCommands.test.ts
  - src/app/projectSwitch.test.ts
  - src/app/recentProject.test.ts
  - src/app/refreshLabels.test.ts
  - src/app/saveShortcut.test.ts
  - src/app/startup.test.ts
  - src/app/storyboardCommands.test.ts
  - src/app/support.test.ts
  - src/audio/peaks.test.ts
  - src/audio/player.test.ts
  - src/md/md.test.ts
  - src/model/project.test.ts
  - src/storage/memoryStorage.test.ts
  - src/timeline/ops.test.ts
  - src/ui/clipDrag.test.ts
  - src/ui/keys.test.ts
  - src/ui/startScreen.test.ts
  - src/ui/timeFormat.test.ts
  - src/ui/timeline.test.ts
  - src/ui/voiceInput.test.ts
  - src/ui/zoom.test.ts
-->

---
### Requirement: Clip label

A clip's label SHALL be the frontmatter `title` WHEN it is a non-empty string; otherwise the text of the first Markdown heading in the body; otherwise the file name without `.md`. WHEN the frontmatter `id` is a non-empty string, the label SHALL be prefixed with it and a space.

#### Scenario: Label sources

- **WHEN** labels are derived for the files below
- **THEN** they match the table

##### Example: label derivation

| Frontmatter | Body begins with | File name | Label |
| --- | --- | --- | --- |
| `id: S01`, `title: 前奏` | anything | S01.md | `S01 前奏` |
| `id: S02`, `title: ""` | `# 主歌一` | S02.md | `S02 主歌一` |
| none | plain text | intro.md | `intro` |
| `title: 副歌` | anything | x.md | `副歌` |

<!-- @trace
source: 01-storyboard-timeline-core
updated: 2026-12-06
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - index.html
  - package.json
  - scripts/check-single-file.mjs
  - src/app/audioCommands.ts
  - src/app/draft.ts
  - src/app/editorCommands.ts
  - src/app/leaveGuard.ts
  - src/app/projectCommands.ts
  - src/app/projectSwitch.ts
  - src/app/recentProject.ts
  - src/app/saveShortcut.ts
  - src/app/startup.ts
  - src/app/store.ts
  - src/app/storyboardCommands.ts
  - src/app/support.ts
  - src/audio/decode.ts
  - src/audio/peaks.ts
  - src/audio/player.ts
  - src/main.ts
  - src/md/frontmatter.ts
  - src/md/label.ts
  - src/md/naming.ts
  - src/md/template.ts
  - src/model/id.ts
  - src/model/project.ts
  - src/storage/fsAccessStorage.ts
  - src/storage/memoryStorage.ts
  - src/storage/storage.ts
  - src/timeline/ops.ts
  - src/ui/app.ts
  - src/ui/clipDrag.ts
  - src/ui/clipInteractions.ts
  - src/ui/clipsLane.ts
  - src/ui/dialog.ts
  - src/ui/editorPanel.ts
  - src/ui/keys.ts
  - src/ui/startScreen.ts
  - src/ui/theme.css
  - src/ui/timeFormat.ts
  - src/ui/timeline.ts
  - src/ui/voiceInput.ts
  - src/ui/zoom.ts
  - tsconfig.json
  - vite.config.ts
tests:
  - scripts/check-single-file.test.ts
  - src/app/audioCommands.test.ts
  - src/app/draft.test.ts
  - src/app/editorCommands.test.ts
  - src/app/leaveGuard.test.ts
  - src/app/projectCommands.test.ts
  - src/app/projectSwitch.test.ts
  - src/app/recentProject.test.ts
  - src/app/refreshLabels.test.ts
  - src/app/saveShortcut.test.ts
  - src/app/startup.test.ts
  - src/app/storyboardCommands.test.ts
  - src/app/support.test.ts
  - src/audio/peaks.test.ts
  - src/audio/player.test.ts
  - src/md/md.test.ts
  - src/model/project.test.ts
  - src/storage/memoryStorage.test.ts
  - src/timeline/ops.test.ts
  - src/ui/clipDrag.test.ts
  - src/ui/keys.test.ts
  - src/ui/startScreen.test.ts
  - src/ui/timeFormat.test.ts
  - src/ui/timeline.test.ts
  - src/ui/voiceInput.test.ts
  - src/ui/zoom.test.ts
-->