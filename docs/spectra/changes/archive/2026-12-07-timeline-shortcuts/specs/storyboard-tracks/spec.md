## MODIFIED Requirements

### Requirement: Move a clip

Dragging a clip's body SHALL move it in time and, when dragged vertically onto another storyboard track, to that track. The clip's length SHALL stay unchanged. WHEN the target position would overlap a neighbour, the clip SHALL stop against that neighbour's edge; WHEN the target track has no gap long enough for the clip near the pointer, the clip SHALL stay on its original track. The clip SHALL stay within 0 and the timeline length. WHEN the dragged clip is one of several selected clips, all selected clips SHALL move by the same time offset and track offset, and the group SHALL stop as a whole when any member cannot move further; WHEN the track offset cannot be applied to every member, the group SHALL stay on its original tracks.

#### Scenario: Move stops at a neighbour

- **WHEN** clips A 0–10 s and B 20–30 s share a track and the user drags B left by 15 s
- **THEN** B spans 10–20 s

#### Scenario: Group stops together

- **WHEN** track 1 holds A 0–5 s and B 20–25 s, track 2 holds C 20–25 s, B and C are selected, and the user drags C left by 18 s
- **THEN** B spans 5–10 s and C spans 5–10 s

### Requirement: Snapping

While moving or resizing, a moving edge SHALL snap to the playhead, to 0, and to the edges of other clips on any storyboard track, WHEN it comes within 8 screen pixels of them. Holding Alt during a resize SHALL disable snapping. Pressing Alt after a move drag has started SHALL disable snapping while Alt is held. A copy drag SHALL always snap.

#### Scenario: Snap to the playhead

- **WHEN** the playhead is at 32 s, zoom is 100 pixels per second, and a right edge is dragged to 32.05 s (5 pixels away)
- **THEN** the edge lands on 32 s

#### Scenario: Alt disables snapping

- **WHEN** the same drag is made while holding Alt
- **THEN** the edge lands on 32.05 s

### Requirement: Select and delete clips

Clicking a clip SHALL select only that clip. Ctrl + click SHALL add an unselected clip to the selection or remove a selected one. Pressing Delete or Backspace (WHEN focus is not in a text field) SHALL remove all selected clips from the project and SHALL leave their `.md` files on disk.

#### Scenario: Delete keeps the file

- **WHEN** clip S02 is selected and the user presses Delete
- **THEN** the clip leaves the timeline and `storyboards/S02.md` still exists

#### Scenario: Ctrl click toggles

- **WHEN** S01 is selected and the user Ctrl + clicks S02, then Ctrl + clicks S01
- **THEN** only S02 is selected

## ADDED Requirements

### Requirement: Marquee selection

Dragging with the left button from an empty part of a storyboard track SHALL draw a rectangle and select every clip it touches, across tracks, replacing the previous selection. Clicking an empty part of a storyboard track SHALL clear the selection. Dragging on the ruler SHALL still move the playhead.

#### Scenario: Select across tracks

- **WHEN** the user drags a rectangle from empty space over S01 on track 1 and S02 on track 2
- **THEN** S01 and S02 are selected

### Requirement: Split clips at the playhead

Ctrl+K on the timeline tab SHALL split at the playhead the selected clips under it, or, with no selection, every clip under it. The first part SHALL keep the original `.md`; the second part SHALL use a new `storyboards/S<NN>.md` with the next free number, copying the original content and setting its `id` when it has one. Unsaved editor edits of a clip being split SHALL be saved first. A clip SHALL NOT be split when either part would be shorter than 0.5 s, with the message `切開後長度不足 0.5 秒`. WHEN no clip is eligible because none is under the playhead, the system SHALL show `播放頭下沒有可切開的分鏡`.

#### Scenario: Split one clip

- **WHEN** S01 spans 10–20 s, S02.md does not exist, the playhead is at 14 s and the user presses Ctrl+K
- **THEN** S01 spans 10–14 s, a clip using `storyboards/S02.md` spans 14–20 s, and S02 has the content of S01 with `id: S02`

#### Scenario: Too close to an edge

- **WHEN** a clip spans 10–20 s and the playhead is at 10.2 s
- **THEN** the clip is not split and `切開後長度不足 0.5 秒` is shown

### Requirement: Copy clips by Alt drag

Holding Alt when pressing on a clip body and dragging SHALL leave the original in place and show a copy that follows the pointer, including onto other tracks. When the pressed clip is part of a multiple selection, the whole selection SHALL be copied with the same offsets. On release the system SHALL create each copy with a new `storyboards/S<NN>.md` holding the source content, and select the copies. No file SHALL be written before release. WHEN any copy would overlap a clip or leave the range from 0 to the timeline length, the system SHALL create nothing and show `此位置空間不足`.

#### Scenario: Copy to free space

- **WHEN** S01 spans 0–5 s and the user Alt drags it to start at 10 s
- **THEN** S01 stays at 0–5 s and a copy using a new file spans 10–15 s

#### Scenario: Drop on an occupied range

- **WHEN** the user releases the copy overlapping another clip
- **THEN** no clip and no file is created and `此位置空間不足` is shown
