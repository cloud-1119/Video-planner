## Purpose

The audio timeline capability places the song or soundtrack on a track with its waveform and a time ruler, and plays it with a moving playhead, so storyboard clips can be positioned against the music.

## ADDED Requirements

### Requirement: Load audio

The system SHALL load one audio file per project, through an "open audio" button or by dropping a file on the audio track. The system SHALL copy the file into the project's `audio/` folder, decode it, and set the project's `audio` to its relative path and duration. Loading a new audio file SHALL replace the previous one in the project. WHEN the browser cannot decode the file, the system SHALL show `無法解碼音訊檔：<file name>` and SHALL keep the previous audio unchanged.

#### Scenario: Load an MP3

- **WHEN** the user drops `song.mp3` (222.5 s) on the audio track
- **THEN** `audio/song.mp3` exists in the project folder, the waveform appears, the project is marked unsaved and its audio duration is 222.5

#### Scenario: Undecodable file

- **WHEN** the user drops `notes.txt` on the audio track
- **THEN** the message `無法解碼音訊檔：notes.txt` appears and the audio track is unchanged

### Requirement: Waveform peaks

The system SHALL draw the waveform from peaks computed per horizontal bucket: for each bucket the minimum and maximum sample value across all channels. The peaks function SHALL be a pure function of the sample data and the bucket count.

#### Scenario: Peaks of a known signal

- **WHEN** peaks are computed for the samples below
- **THEN** the result matches the example

##### Example: two buckets

- **GIVEN** one channel with samples `[0, 0.5, -0.25, 1, -1, 0.1]` and bucket count 2
- **WHEN** peaks are computed
- **THEN** the result is `[{min:-0.25,max:0.5},{min:-1,max:1}]`

### Requirement: Timeline length

The timeline length SHALL equal the audio duration WHEN audio is loaded, and SHALL be 180 seconds WHEN no audio is loaded. WHEN a clip ends beyond the timeline length (for example after loading a shorter audio file), the system SHALL keep the clip's stored times, extend the drawn timeline to the clip's end, and mark the part beyond the audio end as out of range.

#### Scenario: Shorter audio replaces longer audio

- **WHEN** a clip ends at 200 s and the user loads audio of 150 s
- **THEN** the clip keeps `end` 200, the timeline scrolls to 200 s, and the range 150–200 s is marked out of range

### Requirement: Playback and playhead

The system SHALL play and pause the audio with a play button and with the Space key (WHEN focus is not in a text field). During playback the playhead SHALL move with the audio position and the time display SHALL show `mm:ss.mmm / mm:ss.mmm` (current / total). Clicking the time ruler SHALL move the playhead and the audio position to the clicked time. WHEN no audio is loaded, play SHALL be disabled while ruler clicks still move the playhead.

#### Scenario: Seek by clicking the ruler

- **WHEN** the user clicks the ruler at the 32.4 s position
- **THEN** the playhead moves to 32.4 s and the display shows `00:32.400 / 03:42.500`

#### Scenario: Space while editing text

- **WHEN** the editor text area has focus and the user presses Space
- **THEN** a space is typed and playback state does not change

### Requirement: Zoom and scroll

The system SHALL zoom the timeline horizontally with Ctrl + mouse wheel, keeping the time under the pointer fixed on screen, between 10 and 400 pixels per second. The system SHALL scroll horizontally with the mouse wheel and with the scrollbar. All tracks and the ruler SHALL share the same zoom and scroll position.

#### Scenario: Zoom keeps the pointer time fixed

- **WHEN** the pointer is over 60 s and the user zooms in with Ctrl + wheel
- **THEN** the 60 s point stays under the pointer and the zoom level increases, capped at 400 pixels per second
