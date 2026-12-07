# ai-script-export Specification

## Purpose

The AI script export capability writes the whole music video plan into two generated files in the project folder — `script.md` for AI agents to read and `script.json` for programs — listing every storyboard clip in time order with its timing in seconds, frames and bars and its full description, so an AI coding agent such as Claude Code or Codex can build the video from one file.

## Requirements

### Requirement: Export on save

The system SHALL write `script.md` and `script.json` to the root of the project folder, replacing any existing files of those names. WHEN the toolbar save button or Ctrl+S completes for a project that is saved in a folder, the system SHALL write both script files, including when nothing was unsaved, unless writing `project.mvplan.json` failed in that save. The scripts SHALL describe the project as it stands after that save and each clip's `.md` file as it is on disk at the moment of writing. The editor panel's own save button SHALL NOT write the script files.

#### Scenario: Moving a clip and saving updates the script

- **WHEN** the user moves clip S01 to start at 20 s and presses Ctrl+S
- **THEN** `project.mvplan.json` and `script.json` both give S01 the start 20

#### Scenario: Save with nothing unsaved picks up an external edit

- **WHEN** Claude Code rewrote the body of `storyboards/S01.md`, nothing in the tool is unsaved, and the user presses the save button
- **THEN** `script.md` contains the new body of S01

#### Scenario: Editor save button leaves the scripts alone

- **WHEN** the user edits S01 in the editor panel and presses the editor panel's save button
- **THEN** `storyboards/S01.md` is written and `script.md` and `script.json` are unchanged

#### Scenario: Project file write fails

- **WHEN** the user presses Ctrl+S and writing `project.mvplan.json` fails
- **THEN** the message `儲存失敗：<error message>` appears and neither script file is written


<!-- @trace
source: 02-ai-timeline-script-export
updated: 2026-12-07
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - src/app/projectCommands.ts
  - src/app/scriptCommands.ts
  - src/app/settingsCommands.ts
  - src/model/project.ts
  - src/model/round.ts
  - src/model/settings.ts
  - src/script/build.ts
  - src/script/fixtures.ts
  - src/script/sections.ts
  - src/script/timing.ts
  - src/ui/app.ts
  - src/ui/settingsDialog.ts
  - src/ui/theme.css
tests:
  - src/app/draft.test.ts
  - src/app/exportButton.test.ts
  - src/app/projectCommands.test.ts
  - src/app/saveAndExport.test.ts
  - src/app/scriptCommands.test.ts
  - src/app/settingsCommands.test.ts
  - src/model/project.test.ts
  - src/script/build.test.ts
  - src/script/render.test.ts
  - src/script/sections.test.ts
  - src/script/timing.test.ts
  - src/ui/settingsDialog.test.ts
-->

---
### Requirement: Export button

The toolbar SHALL offer "匯出 AI 腳本". For a project saved in a folder, it SHALL perform the same save as the save button, write both script files, and then show `已匯出 script.md 與 script.json（<N> 個分鏡）`, where N is the number of clips; WHEN M of those clips have a missing `.md` file (M ≥ 1), the message SHALL be `已匯出 script.md 與 script.json（<N> 個分鏡，<M> 個檔案遺失）`. For a draft, it SHALL start the draft's first save (the folder picker); WHEN that save completes, the system SHALL write both script files and show the same message; WHEN the picker is cancelled or the first save fails, no script file SHALL be written.

#### Scenario: Export with a missing storyboard file

- **WHEN** the project has 3 clips, `storyboards/S03.md` was deleted outside the tool, and the user presses "匯出 AI 腳本"
- **THEN** both script files are written and the message `已匯出 script.md 與 script.json（3 個分鏡，1 個檔案遺失）` appears

#### Scenario: Export a draft and cancel the picker

- **WHEN** the project is a draft, the user presses "匯出 AI 腳本" and cancels the folder picker
- **THEN** the project stays a draft and no script file is written


<!-- @trace
source: 02-ai-timeline-script-export
updated: 2026-12-07
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - src/app/projectCommands.ts
  - src/app/scriptCommands.ts
  - src/app/settingsCommands.ts
  - src/model/project.ts
  - src/model/round.ts
  - src/model/settings.ts
  - src/script/build.ts
  - src/script/fixtures.ts
  - src/script/sections.ts
  - src/script/timing.ts
  - src/ui/app.ts
  - src/ui/settingsDialog.ts
  - src/ui/theme.css
tests:
  - src/app/draft.test.ts
  - src/app/exportButton.test.ts
  - src/app/projectCommands.test.ts
  - src/app/saveAndExport.test.ts
  - src/app/scriptCommands.test.ts
  - src/app/settingsCommands.test.ts
  - src/model/project.test.ts
  - src/script/build.test.ts
  - src/script/render.test.ts
  - src/script/sections.test.ts
  - src/script/timing.test.ts
  - src/ui/settingsDialog.test.ts
-->

---
### Requirement: Script write failure

WHEN writing `script.md` or `script.json` fails, the system SHALL show `腳本匯出失敗：<error message>`. The outcome of the save that ran before it SHALL stay as it was: a project file that was written stays written and its unsaved marker stays cleared.

#### Scenario: Script file cannot be written

- **WHEN** the user presses Ctrl+S, `project.mvplan.json` is written, and writing `script.json` fails with `權限被撤銷`
- **THEN** the message `腳本匯出失敗：權限被撤銷` appears and the unsaved marker is not shown


<!-- @trace
source: 02-ai-timeline-script-export
updated: 2026-12-07
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - src/app/projectCommands.ts
  - src/app/scriptCommands.ts
  - src/app/settingsCommands.ts
  - src/model/project.ts
  - src/model/round.ts
  - src/model/settings.ts
  - src/script/build.ts
  - src/script/fixtures.ts
  - src/script/sections.ts
  - src/script/timing.ts
  - src/ui/app.ts
  - src/ui/settingsDialog.ts
  - src/ui/theme.css
tests:
  - src/app/draft.test.ts
  - src/app/exportButton.test.ts
  - src/app/projectCommands.test.ts
  - src/app/saveAndExport.test.ts
  - src/app/scriptCommands.test.ts
  - src/app/settingsCommands.test.ts
  - src/model/project.test.ts
  - src/script/build.test.ts
  - src/script/render.test.ts
  - src/script/sections.test.ts
  - src/script/timing.test.ts
  - src/ui/settingsDialog.test.ts
-->

---
### Requirement: Clip order and timing values

The scripts SHALL list every clip of the project, ordered by `start` ascending and, for equal `start`, by the order of their tracks in the project. Clips SHALL be numbered from 1 in that order. For each clip the scripts SHALL give `start`, `end`, `duration` (`end − start`, rounded to 3 decimal places), the times formatted as `mm:ss.mmm`, the start frame `round(start × fps)` and the end frame `round(end × fps)`. WHEN `bpm` is set, each time t at or after `firstBeat` SHALL also be given as a bar and beat position: with `n = floor((t − firstBeat) × bpm / 60 + 0.000001)`, the bar is `floor(n / beatsPerBar) + 1` and the beat is `(n mod beatsPerBar) + 1`, written `<bar>.<beat>`. A time before `firstBeat`, and every time WHEN `bpm` is `null`, SHALL have no bar and beat position.

#### Scenario: Clips on two tracks are merged in time order

- **WHEN** track `分鏡 1` (first in the project) holds clips at 12.4–31 s and 31–40 s, track `分鏡 2` holds a clip at 0–12.4 s and another at 31–35 s, and the scripts are written
- **THEN** the clips are numbered 1: 0–12.4 (`分鏡 2`), 2: 12.4–31 (`分鏡 1`), 3: 31–40 (`分鏡 1`), 4: 31–35 (`分鏡 2`)

#### Scenario: Frame and bar positions

- **WHEN** a time is converted with the settings below
- **THEN** the frame and bar and beat position match the table

##### Example: fps 30, 120 BPM, 4 beats per bar, first beat 0.5 s

| Time (s) | Frame | Bar.beat |
| --- | --- | --- |
| 0 | 0 | none |
| 0.2 | 6 | none |
| 0.5 | 15 | `1.1` |
| 12.4 | 372 | `6.4` |
| 31 | 930 | `16.2` |
| 40 | 1200 | `20.4` |

##### Example: other settings

| Settings | Time (s) | Frame | Bar.beat |
| --- | --- | --- | --- |
| fps 24, 90 BPM, 3 beats per bar, first beat 0 | 10 | 240 | `6.1` |
| fps 30, no BPM | 12.4 | 372 | none |


<!-- @trace
source: 02-ai-timeline-script-export
updated: 2026-12-07
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - src/app/projectCommands.ts
  - src/app/scriptCommands.ts
  - src/app/settingsCommands.ts
  - src/model/project.ts
  - src/model/round.ts
  - src/model/settings.ts
  - src/script/build.ts
  - src/script/fixtures.ts
  - src/script/sections.ts
  - src/script/timing.ts
  - src/ui/app.ts
  - src/ui/settingsDialog.ts
  - src/ui/theme.css
tests:
  - src/app/draft.test.ts
  - src/app/exportButton.test.ts
  - src/app/projectCommands.test.ts
  - src/app/saveAndExport.test.ts
  - src/app/scriptCommands.test.ts
  - src/app/settingsCommands.test.ts
  - src/model/project.test.ts
  - src/script/build.test.ts
  - src/script/render.test.ts
  - src/script/sections.test.ts
  - src/script/timing.test.ts
  - src/ui/settingsDialog.test.ts
-->

---
### Requirement: Body sections

The system SHALL split each clip's Markdown body into sections at ATX headings (one to six `#` followed by a space) that are outside fenced code blocks (opened and closed by ```` ``` ```` or `~~~`). Each section SHALL have `heading` (the heading text), `level` (the number of `#`), `path` (the headings of the enclosing sections from the outermost, ending with its own heading) and `text` (the lines up to the next heading, with HTML comments outside fenced code blocks removed and leading and trailing whitespace trimmed). Text before the first heading SHALL form a section with `heading` `null`, `level` 0 and an empty `path` only WHEN it is non-empty after cleaning.

#### Scenario: Split a template-based body

- **WHEN** the body below is split
- **THEN** the sections match the example

##### Example: template headings with hints

- **GIVEN** the body lines `## 要素`, `<!-- 文字、文字排版 -->`, `### 文字`, `歌詞：夜行`, `### 物件`, `<!-- 色彩 -->`, `## 行為`, `### 特效`, `鏡頭緩慢推進`
- **WHEN** the body is split into sections
- **THEN** the result is `[{heading:"要素",level:2,path:["要素"],text:""},{heading:"文字",level:3,path:["要素","文字"],text:"歌詞：夜行"},{heading:"物件",level:3,path:["要素","物件"],text:""},{heading:"行為",level:2,path:["行為"],text:""},{heading:"特效",level:3,path:["行為","特效"],text:"鏡頭緩慢推進"}]`

#### Scenario: Heading inside a code block

- **WHEN** a body is `## 特效` followed by a fenced code block whose content is the line `# not a heading`
- **THEN** there is one section `特效` whose text contains the whole code block including `# not a heading`


<!-- @trace
source: 02-ai-timeline-script-export
updated: 2026-12-07
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - src/app/projectCommands.ts
  - src/app/scriptCommands.ts
  - src/app/settingsCommands.ts
  - src/model/project.ts
  - src/model/round.ts
  - src/model/settings.ts
  - src/script/build.ts
  - src/script/fixtures.ts
  - src/script/sections.ts
  - src/script/timing.ts
  - src/ui/app.ts
  - src/ui/settingsDialog.ts
  - src/ui/theme.css
tests:
  - src/app/draft.test.ts
  - src/app/exportButton.test.ts
  - src/app/projectCommands.test.ts
  - src/app/saveAndExport.test.ts
  - src/app/scriptCommands.test.ts
  - src/app/settingsCommands.test.ts
  - src/model/project.test.ts
  - src/script/build.test.ts
  - src/script/render.test.ts
  - src/script/sections.test.ts
  - src/script/timing.test.ts
  - src/ui/settingsDialog.test.ts
-->

---
### Requirement: script.json content

`script.json` SHALL be UTF-8 JSON indented with 2 spaces and SHALL contain no export timestamp, so the same project and files always produce the same text. Its top-level object SHALL hold `format` (`"mv-planner-script"`), `formatVersion` (`1`), `title`, `audio` (`null` or `{ path, duration }`), `settings` (all seven settings), `length` (the drawn timeline length: the audio duration, or 180 without audio, extended to the latest clip end), `tracks` (`[{ id, name }]` in project order) and `clips` (in script order). Each clip object SHALL hold `index`, `id`, `trackId`, `track` (the track name), `mdPath`, `label` (the clip label of the storyboard template capability), `missing`, `start`, `end`, `duration`, `startTime`, `endTime`, `startFrame`, `endFrame`, `startBarBeat` and `endBarBeat` (string or `null`), `frontmatter` (the parsed frontmatter object, or `null` when the file has none or it is invalid), `body` (the Markdown body, which is the whole file text WHEN the frontmatter is invalid) and `sections`. WHEN a clip's `.md` file is missing, `missing` SHALL be `true`, `frontmatter` and `body` SHALL be `null`, `sections` SHALL be empty and `label` SHALL be the file name without `.md`.

#### Scenario: Clip object for a storyboard file

- **WHEN** the scripts are written for the clip below
- **THEN** its object in `clips` matches the example

##### Example: clip S01

- **GIVEN** settings fps 30, 120 BPM, 4 beats per bar, first beat 0.5; track `t1` named `分鏡 1`; clip `c1` on `t1` from 12.4 s to 31 s, second in script order, pointing to `storyboards/S01.md`, whose frontmatter is `id: S01`, `title: 前奏`, `tags: [night, slow]` and whose body is the body of the "template headings with hints" example
- **WHEN** `script.json` is written
- **THEN** the clip object holds `index` 2, `id` `"c1"`, `trackId` `"t1"`, `track` `"分鏡 1"`, `mdPath` `"storyboards/S01.md"`, `label` `"S01 前奏"`, `missing` false, `start` 12.4, `end` 31, `duration` 18.6, `startTime` `"00:12.400"`, `endTime` `"00:31.000"`, `startFrame` 372, `endFrame` 930, `startBarBeat` `"6.4"`, `endBarBeat` `"16.2"`, `frontmatter` `{"id":"S01","title":"前奏","tags":["night","slow"]}`, `body` equal to the file text after the frontmatter block, and `sections` equal to the result of that example

#### Scenario: Same input gives the same file

- **WHEN** the user saves twice without changing the project or any `.md` file
- **THEN** both writes of `script.json` produce identical text


<!-- @trace
source: 02-ai-timeline-script-export
updated: 2026-12-07
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - src/app/projectCommands.ts
  - src/app/scriptCommands.ts
  - src/app/settingsCommands.ts
  - src/model/project.ts
  - src/model/round.ts
  - src/model/settings.ts
  - src/script/build.ts
  - src/script/fixtures.ts
  - src/script/sections.ts
  - src/script/timing.ts
  - src/ui/app.ts
  - src/ui/settingsDialog.ts
  - src/ui/theme.css
tests:
  - src/app/draft.test.ts
  - src/app/exportButton.test.ts
  - src/app/projectCommands.test.ts
  - src/app/saveAndExport.test.ts
  - src/app/scriptCommands.test.ts
  - src/app/settingsCommands.test.ts
  - src/model/project.test.ts
  - src/script/build.test.ts
  - src/script/render.test.ts
  - src/script/sections.test.ts
  - src/script/timing.test.ts
  - src/ui/settingsDialog.test.ts
-->

---
### Requirement: script.md content

`script.md` SHALL be Markdown in this order: a first-line HTML comment stating that the file is generated by MV Planner and that storyboard content is edited in the `.md` files under `storyboards/`; the heading `# <title> — AI 時序腳本`; a `## 專案設定` list (audio path and duration, or `無`; frame size and fps; tempo as `<bpm> BPM，每小節 <beatsPerBar> 拍，第一拍 <mm:ss.mmm>`, or `未設定`; clip count and track names); a `## 全域風格` section holding `style`, omitted WHEN `style` is empty; a `## 時間軸總覽` table with one row per clip; and a `## 分鏡內容` section with one `### <number>. <label>` block per clip. Each clip block SHALL list time, frames, bar and beat, track, file, and every frontmatter key other than `id` and `title` whose value is not empty (a string as is, a list joined with `、`, any other value as JSON), followed by the body sections with each heading's level raised by 3 (capped at 6). A section whose text is empty and which has no following deeper section with non-empty text SHALL be omitted. WHEN `bpm` is `null`, the bar and beat column and lines SHALL be omitted. A missing position SHALL be written `—`. A `|` inside a table cell SHALL be written `\|`. A missing file SHALL be shown as `> 檔案遺失：<mdPath>` in place of its body; a clip with no non-empty section SHALL show `（尚未填寫內容）`; a project with no clips SHALL show `（尚無分鏡）` under both `## 時間軸總覽` and `## 分鏡內容`.

#### Scenario: Full script for a small project

- **WHEN** `script.md` is written for the project below
- **THEN** its text equals the example, line for line

##### Example: three clips, one missing

- **GIVEN** title `夜行`; audio `audio/song.mp3` of 222.5 s; settings 1920×1080, fps 30, 120 BPM, 4 beats per bar, first beat 0.5, style `霓虹夜景，低飽和藍紫色調`; tracks `分鏡 1` then `分鏡 2`; clip on `分鏡 2` at 0–12.4 s pointing to `storyboards/S02.md` with no frontmatter and the body `# 開場` / `黑畫面淡入`; clip S01 of the "clip S01" example; clip on `分鏡 1` at 31–40 s pointing to the missing `storyboards/S03.md`
- **WHEN** `script.md` is written
- **THEN** the file is:

```text
<!-- 此檔由 MV Planner 自動產生，請勿直接修改：分鏡內容請編輯 storyboards/ 內的 .md 檔，此檔會在下次存檔或匯出時覆寫。 -->
# 夜行 — AI 時序腳本

## 專案設定

- 音訊：audio/song.mp3（03:42.500）
- 畫面：1920×1080，30 fps
- 節拍：120 BPM，每小節 4 拍，第一拍 00:00.500
- 分鏡：3 個（軌道：分鏡 1、分鏡 2）

## 全域風格

霓虹夜景，低飽和藍紫色調

## 時間軸總覽

| # | 時間 | 影格 | 小節.拍 | 軌道 | 分鏡 |
| --- | --- | --- | --- | --- | --- |
| 1 | 00:00.000 – 00:12.400 | 0–372 | — – 6.4 | 分鏡 2 | 開場 |
| 2 | 00:12.400 – 00:31.000 | 372–930 | 6.4 – 16.2 | 分鏡 1 | S01 前奏 |
| 3 | 00:31.000 – 00:40.000 | 930–1200 | 16.2 – 20.4 | 分鏡 1 | S03 |

## 分鏡內容

### 1. 開場

- 時間：00:00.000 – 00:12.400（12.400 秒）
- 影格：0–372
- 小節.拍：— – 6.4
- 軌道：分鏡 2
- 檔案：storyboards/S02.md

#### 開場

黑畫面淡入

### 2. S01 前奏

- 時間：00:12.400 – 00:31.000（18.600 秒）
- 影格：372–930
- 小節.拍：6.4 – 16.2
- 軌道：分鏡 1
- 檔案：storyboards/S01.md
- tags：night、slow

##### 要素

###### 文字

歌詞：夜行

##### 行為

###### 特效

鏡頭緩慢推進

### 3. S03

- 時間：00:31.000 – 00:40.000（9.000 秒）
- 影格：930–1200
- 小節.拍：16.2 – 20.4
- 軌道：分鏡 1
- 檔案：storyboards/S03.md

> 檔案遺失：storyboards/S03.md
```

#### Scenario: Script without tempo, audio or style

- **WHEN** `script.md` is written for a project with no audio, `bpm` `null` and an empty style
- **THEN** the settings list shows `- 音訊：無` and `- 節拍：未設定`, there is no `## 全域風格` section, and neither the overview table nor any clip block contains `小節.拍`

<!-- @trace
source: 02-ai-timeline-script-export
updated: 2026-12-07
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - src/app/projectCommands.ts
  - src/app/scriptCommands.ts
  - src/app/settingsCommands.ts
  - src/model/project.ts
  - src/model/round.ts
  - src/model/settings.ts
  - src/script/build.ts
  - src/script/fixtures.ts
  - src/script/sections.ts
  - src/script/timing.ts
  - src/ui/app.ts
  - src/ui/settingsDialog.ts
  - src/ui/theme.css
tests:
  - src/app/draft.test.ts
  - src/app/exportButton.test.ts
  - src/app/projectCommands.test.ts
  - src/app/saveAndExport.test.ts
  - src/app/scriptCommands.test.ts
  - src/app/settingsCommands.test.ts
  - src/model/project.test.ts
  - src/script/build.test.ts
  - src/script/render.test.ts
  - src/script/sections.test.ts
  - src/script/timing.test.ts
  - src/ui/settingsDialog.test.ts
-->