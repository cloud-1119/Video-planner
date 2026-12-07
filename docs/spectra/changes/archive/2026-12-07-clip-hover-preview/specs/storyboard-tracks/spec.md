## ADDED Requirements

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
