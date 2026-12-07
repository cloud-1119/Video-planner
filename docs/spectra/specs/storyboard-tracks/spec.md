# storyboard-tracks Specification

## Purpose

The storyboard tracks capability lays storyboard clips — each backed by one Markdown file — on one or more tracks under the audio track, and lets the user place, move and resize them like clips in a video editor, so each description covers an exact time range of the music.

## Requirements

### Requirement: Multiple storyboard tracks

The system SHALL allow any number of storyboard tracks, displayed in project order below the audio track. The user SHALL be able to add a track (named `分鏡 N` with the next unused number), rename a track, and delete a track. Deleting a track that holds clips SHALL require confirmation and SHALL remove those clips from the project while leaving their `.md` files on disk. The last remaining track SHALL NOT be deletable.

#### Scenario: Add a track

- **WHEN** the project has tracks `分鏡 1` and `分鏡 2` and the user adds a track
- **THEN** a third track named `分鏡 3` appears at the bottom and the project is marked unsaved

#### Scenario: Delete a track with clips

- **WHEN** the user deletes a track holding 2 clips and confirms
- **THEN** the track and its 2 clips leave the project and both `.md` files still exist in `storyboards/`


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
### Requirement: No overlap within a track

Clips on the same track SHALL NOT overlap. Two clips SHALL be allowed to touch, where one clip's `end` equals the next clip's `start`. Every clip SHALL be at least 0.5 seconds long and SHALL start at or after 0.

#### Scenario: Touching clips are allowed

- **WHEN** clip A spans 0–10 s and clip B is moved to start at 10 s on the same track
- **THEN** B starts at 10 s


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
### Requirement: Import a Markdown file as a clip

The system SHALL import `.md` files as clips by dropping them on a storyboard track or through an "open storyboard file" button. The system SHALL copy each file into `storyboards/`; WHEN a file with the same name exists there, the copy SHALL receive the first free suffix `-2`, `-3`, and so on. A dropped clip SHALL start at the drop time on the drop track; a clip opened by button SHALL start at the playhead on the selected track, or on the first track when no track is selected. The clip length SHALL be 5 seconds, shortened to fit the free gap after the start time. WHEN the free gap is shorter than 0.5 seconds, the system SHALL show `此位置空間不足` and import nothing. Files without the `.md` extension SHALL be rejected with `只接受 .md 檔`.

#### Scenario: Drop into open space

- **WHEN** the user drops `intro.md` at 3 s on an empty track
- **THEN** `storyboards/intro.md` is created and a clip spans 3–8 s

#### Scenario: Placement fits the gap

- **WHEN** the start time and existing clips leave limited room
- **THEN** the new clip follows the table below

##### Example: placement outcomes

| Existing clips on track | Start time | Result |
| --- | --- | --- |
| none | 3 | clip 3–8 |
| 10–20 | 7 | clip 7–10 |
| 10–20 | 9.8 | rejected: `此位置空間不足` (gap 0.2 s) |
| 10–20 | 12 | clip 20–25 (start inside a clip moves to that clip's end) |
| none, timeline length 180 | 178 | clip 178–180 |

#### Scenario: Name collision on import

- **WHEN** `storyboards/intro.md` and `storyboards/intro-2.md` exist and the user imports another `intro.md`
- **THEN** the copy is saved as `storyboards/intro-3.md`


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
### Requirement: Create a clip from the template

The system SHALL create a new storyboard through a "new storyboard" button. The system SHALL copy `templates/storyboard.md` to `storyboards/S<NN>.md`, where `<NN>` is the smallest two-digit number not used by an existing file, set the frontmatter `id` to `S<NN>`, and place the clip with the same start and length rules as a button import.

#### Scenario: Next free number

- **WHEN** `storyboards/S01.md` and `storyboards/S03.md` exist and the user creates a new storyboard
- **THEN** `storyboards/S02.md` is created with frontmatter `id: S02`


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
### Requirement: Move a clip

Dragging a clip's body SHALL move it in time and, when dragged vertically onto another storyboard track, to that track. The clip's length SHALL stay unchanged. WHEN the target position would overlap a neighbour, the clip SHALL stop against that neighbour's edge; WHEN the target track has no gap long enough for the clip near the pointer, the clip SHALL stay on its original track. The clip SHALL stay within 0 and the timeline length. WHEN the dragged clip is one of several selected clips, all selected clips SHALL move by the same time offset and track offset, and the group SHALL stop as a whole when any member cannot move further; WHEN the track offset cannot be applied to every member, the group SHALL stay on its original tracks.

#### Scenario: Move stops at a neighbour

- **WHEN** clips A 0–10 s and B 20–30 s share a track and the user drags B left by 15 s
- **THEN** B spans 10–20 s

#### Scenario: Group stops together

- **WHEN** track 1 holds A 0–5 s and B 20–25 s, track 2 holds C 20–25 s, B and C are selected, and the user drags C left by 18 s
- **THEN** B spans 5–10 s and C spans 5–10 s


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
### Requirement: Resize a clip by its edges

Dragging a clip's left edge SHALL change its `start` and keep its `end`; dragging its right edge SHALL change its `end` and keep its `start`. A resize SHALL stop at a neighbouring clip's edge, at 0, at the timeline length, and at the 0.5-second minimum length. The pointer SHALL change to a horizontal-resize cursor within 6 pixels of either edge.

#### Scenario: Resize boundaries

- **WHEN** the user drags an edge past a limit
- **THEN** the edge stops at the limit shown in the table

##### Example: resize limits

| Clip | Neighbours | Drag | Result |
| --- | --- | --- | --- |
| 10–20 | none | right edge to 25 | 10–25 |
| 10–20 | 22–30 | right edge to 25 | 10–22 |
| 10–20 | 4–8 | left edge to 2 | 8–20 |
| 10–20 | none | left edge to 19.8 | 19.5–20 (minimum length) |
| 10–20 | none | left edge to -3 | 0–20 |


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
### Requirement: Snapping

While moving or resizing, a moving edge SHALL snap to the playhead, to 0, and to the edges of other clips on any storyboard track, WHEN it comes within 8 screen pixels of them. Holding Alt during a resize SHALL disable snapping. Pressing Alt after a move drag has started SHALL disable snapping while Alt is held. A copy drag SHALL always snap.

#### Scenario: Snap to the playhead

- **WHEN** the playhead is at 32 s, zoom is 100 pixels per second, and a right edge is dragged to 32.05 s (5 pixels away)
- **THEN** the edge lands on 32 s

#### Scenario: Alt disables snapping

- **WHEN** the same drag is made while holding Alt
- **THEN** the edge lands on 32.05 s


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
### Requirement: Select and delete clips

Clicking a clip SHALL select only that clip. Ctrl + click SHALL add an unselected clip to the selection or remove a selected one. Pressing Delete or Backspace (WHEN focus is not in a text field) SHALL remove all selected clips from the project and SHALL leave their `.md` files on disk.

#### Scenario: Delete keeps the file

- **WHEN** clip S02 is selected and the user presses Delete
- **THEN** the clip leaves the timeline and `storyboards/S02.md` still exists

#### Scenario: Ctrl click toggles

- **WHEN** S01 is selected and the user Ctrl + clicks S02, then Ctrl + clicks S01
- **THEN** only S02 is selected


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
### Requirement: Clip labels and refresh

Each clip SHALL show its label (see the storyboard template capability) and its time range. WHEN the browser window regains focus, the system SHALL re-read every clip's `.md` file and update labels and missing markings, so edits made by other tools appear without reopening the project.

#### Scenario: External edit updates the label

- **WHEN** an AI agent changes `title` in `storyboards/S01.md` to `副歌爆發` and the user returns to the tool window
- **THEN** clip S01 shows the label `副歌爆發`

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
### Requirement: Marquee selection

Dragging with the left button from an empty part of a storyboard track SHALL draw a rectangle and select every clip it touches, across tracks, replacing the previous selection. Clicking an empty part of a storyboard track SHALL clear the selection. Dragging on the ruler SHALL still move the playhead.

#### Scenario: Select across tracks

- **WHEN** the user drags a rectangle from empty space over S01 on track 1 and S02 on track 2
- **THEN** S01 and S02 are selected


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
### Requirement: Split clips at the playhead

Ctrl+K on the timeline tab SHALL split at the playhead the selected clips under it, or, with no selection, every clip under it. The first part SHALL keep the original `.md`; the second part SHALL use a new `storyboards/S<NN>.md` with the next free number, copying the original content and setting its `id` when it has one. Unsaved editor edits of a clip being split SHALL be saved first. A clip SHALL NOT be split when either part would be shorter than 0.5 s, with the message `切開後長度不足 0.5 秒`. WHEN no clip is eligible because none is under the playhead, the system SHALL show `播放頭下沒有可切開的分鏡`.

#### Scenario: Split one clip

- **WHEN** S01 spans 10–20 s, S02.md does not exist, the playhead is at 14 s and the user presses Ctrl+K
- **THEN** S01 spans 10–14 s, a clip using `storyboards/S02.md` spans 14–20 s, and S02 has the content of S01 with `id: S02`

#### Scenario: Too close to an edge

- **WHEN** a clip spans 10–20 s and the playhead is at 10.2 s
- **THEN** the clip is not split and `切開後長度不足 0.5 秒` is shown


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
### Requirement: Copy clips by Alt drag

Holding Alt when pressing on a clip body and dragging SHALL leave the original in place and show a copy that follows the pointer, including onto other tracks. When the pressed clip is part of a multiple selection, the whole selection SHALL be copied with the same offsets. On release the system SHALL create each copy with a new `storyboards/S<NN>.md` holding the source content, and select the copies. No file SHALL be written before release. WHEN any copy would overlap a clip or leave the range from 0 to the timeline length, the system SHALL create nothing and show `此位置空間不足`.

#### Scenario: Copy to free space

- **WHEN** S01 spans 0–5 s and the user Alt drags it to start at 10 s
- **THEN** S01 stays at 0–5 s and a copy using a new file spans 10–15 s

#### Scenario: Drop on an occupied range

- **WHEN** the user releases the copy overlapping another clip
- **THEN** no clip and no file is created and `此位置空間不足` is shown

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
### Requirement: Clip hover summary

WHEN the mouse pointer rests over one clip on the timeline for 1.5 seconds with no mouse button pressed, the system SHALL show a summary box above the pointer. The box SHALL show the same lines, in the same order, as that clip's flowchart node (see the Node content requirement of the storyboard flowchart capability): the label, the time range as `mm:ss.mmm–mm:ss.mmm`, then the `場景`, `特效` and `轉場` summary lines that have content, with the same 16-character cut; for a missing file, the label, the time range and `檔案遺失`. The lines SHALL reflect the clip's position and the last read of its `.md` file at the moment the box appears.

Moving the pointer within the same clip SHALL keep the box shown and make it follow the pointer, without restarting the delay. The box SHALL be centred horizontally on the pointer with its bottom edge 12 px above the pointer; WHEN that placement would put the box's top edge less than 4 px from the top of the browser window, the box SHALL instead be placed with its top edge 12 px below the pointer; WHEN the box would come within 4 px of the left or right edge of the window, it SHALL be shifted inward to keep a 4 px margin.

The system SHALL hide the box and cancel any pending delay WHEN the pointer leaves the clip, WHEN any mouse button is pressed, WHEN the timeline scrolls or zooms, WHEN the browser window loses focus, or WHEN the user switches to the flowchart tab. The delay SHALL NOT start or continue while a mouse button is held, so dragging, resizing and marquee selection never show the box. Clips SHALL NOT carry a native browser tooltip.

#### Scenario: Summary appears after resting

- **GIVEN** clip S01 at 0–12.4 s whose `.md` file has frontmatter `id: S01` and `title: 前奏`, a `### 場景` section whose first line is `霓虹街道，雨夜反光的柏油路面與招牌`, and a `### 特效` section whose first line is `鏡頭緩慢推進`
- **WHEN** the pointer rests over S01 for 1.5 seconds
- **THEN** a box above the pointer shows the lines `S01 前奏`, `00:00.000–00:12.400`, `場景：霓虹街道，雨夜反光的柏油路面與招…`, `特效：鏡頭緩慢推進`

#### Scenario: No summary before the delay

- **WHEN** the pointer rests over a clip for 1.4 seconds and then leaves it
- **THEN** no summary box appears

#### Scenario: Missing file

- **WHEN** the pointer rests for 1.5 seconds over clip S03 at 31–40 s whose `.md` file is missing
- **THEN** the box shows `S03`, `00:31.000–00:40.000` and `檔案遺失`

#### Scenario: Hidden on press and leave

- **WHEN** the summary box is shown for a clip and the user presses the mouse button on it, or moves the pointer off it
- **THEN** the box disappears

#### Scenario: No summary while dragging

- **WHEN** the user drags a clip and holds the pointer still over it for 2 seconds without releasing the button
- **THEN** no summary box appears

#### Scenario: Flip below near the top edge

- **WHEN** the pointer rests over a clip so close to the top of the window that a box placed above the pointer would leave less than 4 px to the window's top edge
- **THEN** the box appears below the pointer

##### Example: placement

| Pointer (x, y) | Box size (w × h) | Window (w × h) | Box top-left | Notes |
| -------------- | ---------------- | -------------- | ------------ | ----- |
| (500, 400) | 200 × 80 | 1200 × 800 | (400, 308) | centred, 12 px gap above |
| (500, 60) | 200 × 80 | 1200 × 800 | (400, 72) | no room above: 12 px below |
| (50, 400) | 200 × 80 | 1200 × 800 | (4, 308) | pushed in from the left, 4 px margin |
| (1180, 400) | 200 × 80 | 1200 × 800 | (996, 308) | pushed in from the right, 4 px margin |

#### Scenario: No native tooltip

- **WHEN** the timeline shows any clip, present or missing
- **THEN** the clip element has no `title` attribute

<!-- @trace
source: clip-hover-preview
updated: 2026-12-07
code:
  - docs/manual-checklist.md
  - src/flowchart/model.ts
  - src/ui/app.ts
  - src/ui/clipHover.ts
  - src/ui/clipsLane.ts
  - src/ui/theme.css
tests:
  - src/flowchart/clipLines.test.ts
  - src/ui/clipHover.test.ts
  - src/ui/timeline.test.ts
-->