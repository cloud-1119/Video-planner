## Purpose

The storyboard tracks capability lays storyboard clips — each backed by one Markdown file — on one or more tracks under the audio track, and lets the user place, move and resize them like clips in a video editor, so each description covers an exact time range of the music.

## ADDED Requirements

### Requirement: Multiple storyboard tracks

The system SHALL allow any number of storyboard tracks, displayed in project order below the audio track. The user SHALL be able to add a track (named `分鏡 N` with the next unused number), rename a track, and delete a track. Deleting a track that holds clips SHALL require confirmation and SHALL remove those clips from the project while leaving their `.md` files on disk. The last remaining track SHALL NOT be deletable.

#### Scenario: Add a track

- **WHEN** the project has tracks `分鏡 1` and `分鏡 2` and the user adds a track
- **THEN** a third track named `分鏡 3` appears at the bottom and the project is marked unsaved

#### Scenario: Delete a track with clips

- **WHEN** the user deletes a track holding 2 clips and confirms
- **THEN** the track and its 2 clips leave the project and both `.md` files still exist in `storyboards/`

### Requirement: No overlap within a track

Clips on the same track SHALL NOT overlap. Two clips SHALL be allowed to touch, where one clip's `end` equals the next clip's `start`. Every clip SHALL be at least 0.5 seconds long and SHALL start at or after 0.

#### Scenario: Touching clips are allowed

- **WHEN** clip A spans 0–10 s and clip B is moved to start at 10 s on the same track
- **THEN** B starts at 10 s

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

### Requirement: Create a clip from the template

The system SHALL create a new storyboard through a "new storyboard" button. The system SHALL copy `templates/storyboard.md` to `storyboards/S<NN>.md`, where `<NN>` is the smallest two-digit number not used by an existing file, set the frontmatter `id` to `S<NN>`, and place the clip with the same start and length rules as a button import.

#### Scenario: Next free number

- **WHEN** `storyboards/S01.md` and `storyboards/S03.md` exist and the user creates a new storyboard
- **THEN** `storyboards/S02.md` is created with frontmatter `id: S02`

### Requirement: Move a clip

Dragging a clip's body SHALL move it in time and, when dragged vertically onto another storyboard track, to that track. The clip's length SHALL stay unchanged. WHEN the target position would overlap a neighbour, the clip SHALL stop against that neighbour's edge; WHEN the target track has no gap long enough for the clip near the pointer, the clip SHALL stay on its original track. The clip SHALL stay within 0 and the timeline length.

#### Scenario: Move stops at a neighbour

- **WHEN** clips A 0–10 s and B 20–30 s share a track and the user drags B left by 15 s
- **THEN** B spans 10–20 s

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

### Requirement: Snapping

While moving or resizing, a moving edge SHALL snap to the playhead, to 0, and to the edges of other clips on any storyboard track, WHEN it comes within 8 screen pixels of them. Holding Alt during the drag SHALL disable snapping.

#### Scenario: Snap to the playhead

- **WHEN** the playhead is at 32 s, zoom is 100 pixels per second, and a right edge is dragged to 32.05 s (5 pixels away)
- **THEN** the edge lands on 32 s

#### Scenario: Alt disables snapping

- **WHEN** the same drag is made while holding Alt
- **THEN** the edge lands on 32.05 s

### Requirement: Select and delete clips

Clicking a clip SHALL select it. Pressing Delete or Backspace (WHEN focus is not in a text field) SHALL remove the selected clip from the project and SHALL leave its `.md` file on disk.

#### Scenario: Delete keeps the file

- **WHEN** clip S02 is selected and the user presses Delete
- **THEN** the clip leaves the timeline and `storyboards/S02.md` still exists

### Requirement: Clip labels and refresh

Each clip SHALL show its label (see the storyboard template capability) and its time range. WHEN the browser window regains focus, the system SHALL re-read every clip's `.md` file and update labels and missing markings, so edits made by other tools appear without reopening the project.

#### Scenario: External edit updates the label

- **WHEN** an AI agent changes `title` in `storyboards/S01.md` to `副歌爆發` and the user returns to the tool window
- **THEN** clip S01 shows the label `副歌爆發`
