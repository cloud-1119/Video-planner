# project-settings Specification

## Purpose

The project settings capability stores the video parameters of one music video — frame rate, frame size, tempo, bar length, first beat and an overall style note — in the project, so exported AI scripts can state timing in frames and bars and give every shot the same overall direction.

## Requirements

### Requirement: Project settings fields and defaults

Every project SHALL hold these settings: `fps` (integer 1–240), `width` and `height` (integers 16–8192, in pixels), `bpm` (`null` or a number 20–400), `beatsPerBar` (integer 1–16), `firstBeat` (seconds, a number 0 or greater) and `style` (string). A project created with "新建專案" and a new draft SHALL start with `fps` 30, `width` 1920, `height` 1080, `bpm` `null`, `beatsPerBar` 4, `firstBeat` 0 and `style` empty. Settings SHALL NOT change any clip time, track or the timeline display.

#### Scenario: Defaults of a new draft

- **WHEN** the tool starts with no remembered project and opens a draft
- **THEN** the draft's settings are fps 30, 1920×1080, no BPM, 4 beats per bar, first beat 0 and an empty style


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
### Requirement: Settings dialog

The toolbar SHALL offer "專案設定", which opens a dialog with one field per setting, filled with the current values (the BPM field empty when `bpm` is `null`, the style as a multi-line text field). Pressing "確定" with valid input SHALL apply the values and close the dialog; WHEN any applied value differs from the current settings, the project SHALL be marked unsaved, and WHEN all values are equal, the unsaved state SHALL stay unchanged. Pressing "取消" or Escape SHALL close the dialog and change nothing.

#### Scenario: Apply changed settings

- **WHEN** the project is saved, the user opens "專案設定", enters `128` as BPM and presses "確定"
- **THEN** the project's `bpm` is 128, the unsaved marker appears, and the next save writes `"bpm": 128` to `project.mvplan.json`

#### Scenario: Confirm without changes

- **WHEN** the project is saved and the user opens "專案設定" and presses "確定" without editing
- **THEN** the dialog closes and no unsaved marker appears

#### Scenario: Cancel the dialog

- **WHEN** the user changes fps to `60` in the dialog and presses Escape
- **THEN** the project's fps is still 30 and the unsaved state is unchanged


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
### Requirement: Settings input validation

When "確定" is pressed, the system SHALL read each field after trimming spaces and SHALL check it against its range. WHEN any field is invalid, the system SHALL show that field's message next to it, keep the dialog open, and apply nothing. An empty BPM field SHALL mean `bpm` `null`. Accepted `bpm` and `firstBeat` values SHALL be rounded to 3 decimal places.

#### Scenario: Field checks

- **WHEN** the user presses "確定" with the input below
- **THEN** the result matches the table

##### Example: settings input outcomes

| Field | Input | Result |
| --- | --- | --- |
| fps | `0` | message `fps 必須是 1–240 的整數` |
| fps | `29.97` | message `fps 必須是 1–240 的整數` |
| fps | `60` | accepted, fps 60 |
| width | `1920.5` | message `寬度必須是 16–8192 的整數` |
| height | `8` | message `高度必須是 16–8192 的整數` |
| BPM | (empty) | accepted, bpm `null` |
| BPM | `abc` | message `BPM 必須是 20–400 的數字，或留空` |
| BPM | `128.5` | accepted, bpm 128.5 |
| beats per bar | `0` | message `每小節拍數必須是 1–16 的整數` |
| first beat | `-1` | message `第一拍時間必須是 0 以上的秒數` |
| first beat | `0.4567` | accepted, firstBeat 0.457 |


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
### Requirement: Use the playhead as the first beat

The settings dialog SHALL offer a "使用播放頭時間" button that fills the first-beat field with the current playhead time rounded to 3 decimal places. The value SHALL be applied only when the user then presses "確定".

#### Scenario: Take the first beat from the playhead

- **WHEN** the playhead is at 1.2346 s and the user presses "使用播放頭時間" in the dialog
- **THEN** the first-beat field shows `1.235` and the project's `firstBeat` changes only after "確定"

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