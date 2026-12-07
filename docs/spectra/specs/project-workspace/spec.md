# project-workspace Specification

## Purpose

The project workspace capability organizes all planning data for one music video in a single project folder on disk, so that the planner and AI coding agents such as Claude Code or Codex can read the same files. It covers starting the tool straight into the timeline, keeping unsaved work as a draft, and creating, opening, saving and reopening project folders.

## Requirements

### Requirement: Standalone HTML delivery

The tool SHALL be delivered as one self-contained HTML file, `MV-Planner.html`, produced by `npm run build`, that works when opened directly from disk (`file://`) without a server. The file SHALL contain all scripts, styles and fonts inline and SHALL NOT reference any external script, stylesheet or font URL.

#### Scenario: Open the HTML file from disk

- **WHEN** the user double-clicks `MV-Planner.html` and it opens in Chrome
- **THEN** the timeline screen appears without any server running

#### Scenario: Build output is self-contained

- **WHEN** `npm run build` finishes
- **THEN** `MV-Planner.html` exists in the project root and contains no `<script src=`, `<link href=` or `url(` reference to another file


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
### Requirement: Open directly to the timeline

On startup the system SHALL show the timeline screen with no separate start screen. WHEN a remembered project folder exists and the browser already grants read-write access to it without a prompt, the system SHALL open that project. Otherwise the system SHALL open a draft project titled `未命名 MV` with one empty storyboard track `分鏡 1`, held in memory, and the title bar SHALL show `草稿（尚未存到資料夾）`. A draft SHALL accept every timeline and editor operation (audio, clips, tracks, editing) before it is saved.

#### Scenario: First launch

- **WHEN** the tool starts and no project folder is remembered
- **THEN** the timeline shows one empty track `分鏡 1`, the title is `未命名 MV`, and the title bar shows `草稿（尚未存到資料夾）`

#### Scenario: Launch with a remembered project that still has access

- **WHEN** the tool starts, a project folder is remembered and its permission state is `granted`
- **THEN** that project opens directly with its saved state and no permission prompt appears

#### Scenario: Launch when the browser would need to prompt

- **WHEN** the tool starts, a project folder is remembered and its permission state is `prompt`
- **THEN** no prompt appears and a draft project opens

##### Example: startup outcomes

| Remembered folder | Permission state | Folder content | Result |
| --- | --- | --- | --- |
| none | — | — | draft |
| yes | `granted` | valid project | that project opens |
| yes | `prompt` | valid project | draft |
| yes | `granted` | no `project.mvplan.json` | draft |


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
### Requirement: Browser support check

The system SHALL check for the File System Access API (`showDirectoryPicker`). WHEN the API is missing, the timeline and draft SHALL still open, and saving, "new project" and "open project" SHALL show a message containing `需要 Chrome 或 Edge 122 以上版本` instead of opening a folder picker.

#### Scenario: Unsupported browser

- **WHEN** the tool runs in a browser without `showDirectoryPicker` and the user presses save
- **THEN** a message containing `需要 Chrome 或 Edge 122 以上版本` appears and the draft stays in memory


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
### Requirement: Save a draft into a folder

The first save of a draft (the save button or Ctrl+S) SHALL ask the user to pick a folder. The picked folder MUST be empty; otherwise the system SHALL show `資料夾必須為空`, write nothing, and keep the draft. On success the system SHALL copy every draft file (storyboards, audio, `templates/storyboard.md`) into the folder at the same relative paths, write `project.mvplan.json`, remember the folder, remove the draft marker, and continue to use that folder for later saves. WHEN the user cancels the picker, the draft SHALL stay unchanged.

#### Scenario: First save of a draft

- **WHEN** a draft holds `storyboards/intro.md` and `audio/song.wav`, the user presses save and picks an empty folder
- **THEN** the folder contains `project.mvplan.json`, `storyboards/intro.md`, `audio/song.wav` and `templates/storyboard.md`, the draft marker disappears, and opening that folder later shows the same clips and audio

#### Scenario: Draft saved into a non-empty folder

- **WHEN** the user saves a draft into a folder that already contains `x.txt`
- **THEN** the message `資料夾必須為空` appears, the folder still contains only `x.txt`, and the project remains a draft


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
### Requirement: Create a project folder

The toolbar SHALL offer "新建專案". It SHALL ask for a title, then for a folder; the picked folder MUST be empty, otherwise the system SHALL refuse with `資料夾必須為空`, create nothing, and keep the current project open. On success the system SHALL write `project.mvplan.json`, create the folders `storyboards/` and `audio/`, write the default storyboard template to `templates/storyboard.md`, remember the folder, and show the new project.

#### Scenario: Create in an empty folder

- **WHEN** the user chooses "新建專案", enters the title `夜行` and picks an empty folder named `my-song`
- **THEN** the folder contains `project.mvplan.json`, `storyboards/`, `audio/` and `templates/storyboard.md`, and the timeline shows the project `夜行` with one empty storyboard track named `分鏡 1`

#### Scenario: Create in a non-empty folder

- **WHEN** the user picks a folder that already contains any file or folder
- **THEN** the system shows `資料夾必須為空`, writes nothing, and the previous project stays open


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
### Requirement: Switch projects with unsaved changes

WHEN the current project is unsaved or the editor holds unsaved edits and the user chooses "新建專案", "開啟專案" or "重新開啟最近專案", the system SHALL ask `目前專案有尚未儲存的變更，確定離開？` and SHALL continue only after the user confirms.

#### Scenario: Cancel leaving an unsaved project

- **WHEN** the project is unsaved, the user chooses "開啟專案" and answers cancel
- **THEN** no folder picker appears and the current project stays open with its changes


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
### Requirement: Project file format

The project file `project.mvplan.json` SHALL be UTF-8 JSON with the fields `version` (integer, currently `1`), `title` (string), `audio` (`null` or an object with `path` and `duration` in seconds), `settings` (an object with `fps`, `width`, `height`, `bpm`, `beatsPerBar`, `firstBeat` and `style`, with the ranges and defaults of the project settings capability), `tracks` (ordered array of `{ id, name }`) and `clips` (array of `{ id, trackId, mdPath, start, end }`). All paths SHALL be relative to the project folder and use `/` as separator. Times SHALL be seconds rounded to 3 decimal places; `bpm` and `firstBeat` SHALL also be rounded to 3 decimal places. The system SHALL always write all seven settings keys. WHEN reading, a missing `settings` object or a missing settings key SHALL take its default value, and the project SHALL open without an error; WHEN a settings key is present with a value of the wrong type or outside its range, opening SHALL fail with `專案檔欄位無效：settings.<key>` and the current project SHALL stay open.

#### Scenario: Serialize a project

- **WHEN** a project with one audio file, one track and one clip is saved
- **THEN** the written JSON matches the example below

##### Example: serialized project

- **GIVEN** title `夜行`, audio `audio/song.mp3` of 222.5 s, default settings, track `t1` named `分鏡 1`, clip `c1` on `t1` from 12.4 s to 31 s pointing to `storyboards/S01.md`
- **WHEN** the project is saved
- **THEN** the file contains `{"version":1,"title":"夜行","audio":{"path":"audio/song.mp3","duration":222.5},"settings":{"fps":30,"width":1920,"height":1080,"bpm":null,"beatsPerBar":4,"firstBeat":0,"style":""},"tracks":[{"id":"t1","name":"分鏡 1"}],"clips":[{"id":"c1","trackId":"t1","mdPath":"storyboards/S01.md","start":12.4,"end":31}]}` (whitespace aside)

#### Scenario: Open a project file written before settings existed

- **WHEN** the user opens a folder whose `project.mvplan.json` has no `settings` field
- **THEN** the project opens with the default settings and is not marked unsaved, and the next save writes the `settings` object

#### Scenario: Settings values in the project file

- **WHEN** a project file holds the `settings` content below and is opened
- **THEN** the outcome matches the table

##### Example: settings read outcomes

| `settings` content | Outcome |
| --- | --- |
| `{"fps":60}` | opens with fps 60 and every other setting at its default |
| `{"fps":0}` | error `專案檔欄位無效：settings.fps` |
| `{"width":"1920"}` | error `專案檔欄位無效：settings.width` |
| `{"bpm":null}` | opens with no BPM |
| `{"bpm":500}` | error `專案檔欄位無效：settings.bpm` |
| `{"style":3}` | error `專案檔欄位無效：settings.style` |
| `"fast"` | error `專案檔欄位無效：settings` |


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
### Requirement: Open a project folder

The toolbar SHALL offer "開啟專案", which opens a project from a folder the user picks that contains `project.mvplan.json`. WHEN the file is missing, is not valid JSON, has a `version` other than `1`, or fails field validation, the system SHALL show an error naming the problem and SHALL keep the current project open.

#### Scenario: Open a valid project

- **WHEN** the user picks a folder containing a valid `project.mvplan.json`
- **THEN** the timeline shows its audio, tracks and clips at the stored times

#### Scenario: Reject an invalid project file

- **WHEN** the picked folder's `project.mvplan.json` is invalid
- **THEN** the system shows the error and the previous project stays open

##### Example: validation failures

| Project file content | Error shown |
| --- | --- |
| file absent | `找不到 project.mvplan.json` |
| `{not json` | `專案檔不是有效的 JSON` |
| `{"version":2,...}` | `不支援的專案版本：2` |
| clip with `start` 10, `end` 8 | `分鏡 c1 的時間區間無效` |
| clip whose `trackId` is not in `tracks` | `分鏡 c1 指向不存在的軌道` |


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
### Requirement: Missing storyboard files on open

WHEN a clip's `mdPath` file does not exist while opening a project, the system SHALL still open the project and SHALL mark that clip as missing. A missing clip SHALL NOT open the editor, and it SHALL remain deletable.

#### Scenario: Storyboard file deleted outside the tool

- **WHEN** `storyboards/S02.md` was deleted and the project is opened
- **THEN** clip S02 appears with the missing marking, double-clicking it shows `檔案遺失：storyboards/S02.md`, and the Delete key removes it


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
### Requirement: Save project and unsaved state

The system SHALL track whether the project has changes not yet written to `project.mvplan.json`. Any change to tracks, clips or audio SHALL mark the project unsaved, and the title bar SHALL show an unsaved marker (a draft shows the draft marker instead). Pressing the save button or Ctrl+S SHALL write the project file and clear the marker. WHEN the project is unsaved or the editor holds unsaved edits and the user closes or reloads the tab, the system SHALL trigger the browser's leave-page confirmation.

#### Scenario: Save clears the unsaved marker

- **WHEN** the user moves a clip and then presses Ctrl+S
- **THEN** `project.mvplan.json` contains the new clip times and the unsaved marker disappears

#### Scenario: Leaving with unsaved changes

- **WHEN** the project is unsaved and the user closes the tab
- **THEN** the browser shows its leave-page confirmation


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
### Requirement: Reopen the recent project

The system SHALL remember the folder of the last opened, created or first-saved project between sessions. WHEN a folder is remembered, the toolbar SHALL offer "重新開啟最近專案", which SHALL request folder permission again WHEN the browser requires it; WHEN permission is denied or the folder no longer holds a valid project, the system SHALL show a message (`資料夾權限被拒絕` or the validation error) and keep the current project open.

#### Scenario: Reopen after restarting the browser

- **WHEN** the user restarts the browser, the tool opens a draft, the user clicks "重新開啟最近專案" and grants permission
- **THEN** the last project opens with its saved state

#### Scenario: Permission denied on reopen

- **WHEN** the user clicks "重新開啟最近專案" and denies permission
- **THEN** the message `資料夾權限被拒絕` appears and the current project stays open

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