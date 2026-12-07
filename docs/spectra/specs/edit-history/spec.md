# edit-history Specification

## Purpose

Undo and redo of project content, so that timeline editing mistakes can be reversed without manual repair.

## Requirements

### Requirement: Undo and redo project changes

Ctrl+Z SHALL restore the project to its state before the latest change and Ctrl+Y SHALL reapply the latest undone change. Changes to clips, tracks, audio and project settings SHALL be undoable, and one user action affecting several clips SHALL be one step. The system SHALL keep at least the latest 100 steps. A new change SHALL discard the redo steps. Undo and redo SHALL mark the project unsaved and SHALL NOT delete or rewrite any `.md` or audio file. Opening another project SHALL start an empty history.

#### Scenario: Undo and redo a move

- **WHEN** the user moves a clip from 10 s to 20 s, presses Ctrl+Z, then presses Ctrl+Y
- **THEN** the clip is at 10 s after Ctrl+Z and at 20 s after Ctrl+Y

#### Scenario: Group delete is one step

- **WHEN** the user deletes 3 selected clips and presses Ctrl+Z once
- **THEN** all 3 clips are back

#### Scenario: New change clears redo

- **WHEN** the user undoes a move, adds a track, then presses Ctrl+Y
- **THEN** the project does not change

#### Scenario: Undo restores previous audio

- **WHEN** the user replaces audio A with audio B and presses Ctrl+Z
- **THEN** the waveform and playback use audio A


<!-- @trace
source: timeline-shortcuts
updated: 2026-12-07
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - src/app/clipOps.ts
  - src/app/store.ts
  - src/app/storyboardCommands.ts
  - src/timeline/ops.ts
  - src/ui/app.ts
  - src/ui/clipDrag.ts
  - src/ui/clipInteractions.ts
  - src/ui/flowchartView.ts
  - src/ui/keys.ts
  - src/ui/marquee.ts
  - src/ui/settingsDialog.ts
  - src/ui/theme.css
  - src/ui/timeline.ts
tests:
  - src/app/clipOps.test.ts
  - src/app/history.test.ts
  - src/app/storyboardCommands.test.ts
  - src/timeline/ops.test.ts
  - src/ui/appShortcuts.test.ts
  - src/ui/clipDrag.test.ts
  - src/ui/flowchartView.test.ts
  - src/ui/marquee.test.ts
  - src/ui/timeline.test.ts
-->

---
### Requirement: Shortcuts respect text editing

WHEN focus is in a text field, Ctrl+Z and Ctrl+Y SHALL act on the text only. WHEN a dialog is open, Ctrl+Z, Ctrl+Y and Ctrl+K SHALL NOT change the project. WHEN an undo or redo would remove the clip whose editor holds unsaved edits, the system SHALL first ask to save, discard or cancel.

#### Scenario: Typing in the editor

- **WHEN** the cursor is in the storyboard body and the user presses Ctrl+Z
- **THEN** the typed text is undone and the timeline does not change

#### Scenario: Cancel keeps the clip

- **WHEN** the editor of a newly added clip holds unsaved edits, the user presses Ctrl+Z outside a text field and chooses cancel
- **THEN** the project does not change

<!-- @trace
source: timeline-shortcuts
updated: 2026-12-07
code:
  - MV-Planner.html
  - docs/manual-checklist.md
  - src/app/clipOps.ts
  - src/app/store.ts
  - src/app/storyboardCommands.ts
  - src/timeline/ops.ts
  - src/ui/app.ts
  - src/ui/clipDrag.ts
  - src/ui/clipInteractions.ts
  - src/ui/flowchartView.ts
  - src/ui/keys.ts
  - src/ui/marquee.ts
  - src/ui/settingsDialog.ts
  - src/ui/theme.css
  - src/ui/timeline.ts
tests:
  - src/app/clipOps.test.ts
  - src/app/history.test.ts
  - src/app/storyboardCommands.test.ts
  - src/timeline/ops.test.ts
  - src/ui/appShortcuts.test.ts
  - src/ui/clipDrag.test.ts
  - src/ui/flowchartView.test.ts
  - src/ui/marquee.test.ts
  - src/ui/timeline.test.ts
-->