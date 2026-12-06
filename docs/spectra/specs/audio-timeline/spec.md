# audio-timeline Specification

## Purpose

The audio timeline capability places the song or soundtrack on a track with its waveform and a time ruler, and plays it with a moving playhead, so storyboard clips can be positioned against the music.

## Requirements

### Requirement: Load audio

The system SHALL load one audio file per project, through an "open audio" button or by dropping a file on the audio track. The system SHALL copy the file into the project's `audio/` folder, decode it, and set the project's `audio` to its relative path and duration. Loading a new audio file SHALL replace the previous one in the project. WHEN the browser cannot decode the file, the system SHALL show `無法解碼音訊檔：<file name>` and SHALL keep the previous audio unchanged.

#### Scenario: Load an MP3

- **WHEN** the user drops `song.mp3` (222.5 s) on the audio track
- **THEN** `audio/song.mp3` exists in the project folder, the waveform appears, the project is marked unsaved and its audio duration is 222.5

#### Scenario: Undecodable file

- **WHEN** the user drops `notes.txt` on the audio track
- **THEN** the message `無法解碼音訊檔：notes.txt` appears and the audio track is unchanged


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
### Requirement: Waveform peaks

The system SHALL draw the waveform from peaks computed per horizontal bucket: for each bucket the minimum and maximum sample value across all channels. The peaks function SHALL be a pure function of the sample data and the bucket count.

#### Scenario: Peaks of a known signal

- **WHEN** peaks are computed for the samples below
- **THEN** the result matches the example

##### Example: two buckets

- **GIVEN** one channel with samples `[0, 0.5, -0.25, 1, -1, 0.1]` and bucket count 2
- **WHEN** peaks are computed
- **THEN** the result is `[{min:-0.25,max:0.5},{min:-1,max:1}]`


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
### Requirement: Timeline length

The timeline length SHALL equal the audio duration WHEN audio is loaded, and SHALL be 180 seconds WHEN no audio is loaded. WHEN a clip ends beyond the timeline length (for example after loading a shorter audio file), the system SHALL keep the clip's stored times, extend the drawn timeline to the clip's end, and mark the part beyond the audio end as out of range.

#### Scenario: Shorter audio replaces longer audio

- **WHEN** a clip ends at 200 s and the user loads audio of 150 s
- **THEN** the clip keeps `end` 200, the timeline scrolls to 200 s, and the range 150–200 s is marked out of range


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
### Requirement: Playback and playhead

The system SHALL play and pause the audio with a play button and with the Space key (WHEN focus is not in a text field). During playback the playhead SHALL move with the audio position and the time display SHALL show `mm:ss.mmm / mm:ss.mmm` (current / total). Clicking the time ruler SHALL move the playhead and the audio position to the clicked time. WHEN no audio is loaded, play SHALL be disabled while ruler clicks still move the playhead.

#### Scenario: Seek by clicking the ruler

- **WHEN** the user clicks the ruler at the 32.4 s position
- **THEN** the playhead moves to 32.4 s and the display shows `00:32.400 / 03:42.500`

#### Scenario: Space while editing text

- **WHEN** the editor text area has focus and the user presses Space
- **THEN** a space is typed and playback state does not change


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
### Requirement: Zoom and scroll

The system SHALL zoom the timeline horizontally with Ctrl + mouse wheel, keeping the time under the pointer fixed on screen, between 10 and 400 pixels per second. The system SHALL scroll horizontally with the mouse wheel and with the scrollbar. All tracks and the ruler SHALL share the same zoom and scroll position.

#### Scenario: Zoom keeps the pointer time fixed

- **WHEN** the pointer is over 60 s and the user zooms in with Ctrl + wheel
- **THEN** the 60 s point stays under the pointer and the zoom level increases, capped at 400 pixels per second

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