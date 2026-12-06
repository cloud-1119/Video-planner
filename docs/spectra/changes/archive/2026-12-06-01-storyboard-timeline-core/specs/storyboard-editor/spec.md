## Purpose

The storyboard editor capability opens one clip's Markdown file in a side panel for writing its shot description, with voice dictation, and saves it back to the same file so the file stays the single source of that description.

## ADDED Requirements

### Requirement: Open the editor panel

Double-clicking a clip SHALL open the editor panel on the right side of the timeline, showing the clip's label, time range, a title field bound to the frontmatter `title`, and a text area holding the Markdown body. The system SHALL read the file from disk each time the editor opens.

#### Scenario: Open a clip

- **WHEN** the user double-clicks clip S03 spanning 01:02.000–01:20.500
- **THEN** the right panel shows `S03`, `01:02.000 – 01:20.500`, the file's title and its Markdown body

### Requirement: Save back to the Markdown file

The editor SHALL show an unsaved marker after any edit. The editor's save button, and Ctrl+S while the editor holds unsaved edits, SHALL write the title into the frontmatter and the body into the same `.md` file, preserving all other frontmatter keys and their order, then clear the marker and update the clip label. Ctrl+S SHALL also save the project file WHEN the project is unsaved.

#### Scenario: Save preserves other frontmatter

- **WHEN** a file has frontmatter `id: S03`, `title: 舊標題`, `mood: dark` and the user changes the title to `新標題` and saves
- **THEN** the file's frontmatter is `id: S03`, `title: 新標題`, `mood: dark` in that order and the body equals the text area content

### Requirement: Detect external modification before saving

The editor SHALL remember the file's last-modified time when it reads the file. WHEN saving and the file's current last-modified time differs, the system SHALL ask `檔案已在外部被修改，要覆蓋嗎？` and SHALL write only after the user confirms.

#### Scenario: File changed by an AI agent while editing

- **WHEN** the editor is open on S03, Claude Code rewrites `storyboards/S03.md`, and the user presses save
- **THEN** the overwrite question appears; choosing cancel leaves the file as Claude Code wrote it

### Requirement: Unsaved edits when switching or closing

WHEN the editor holds unsaved edits and the user double-clicks another clip, closes the panel, or deletes the edited clip, the system SHALL ask whether to save, discard, or cancel. Save SHALL write the file and then continue; discard SHALL drop the edits and continue; cancel SHALL keep the editor unchanged.

#### Scenario: Switch with unsaved edits and cancel

- **WHEN** the editor holds unsaved edits on S03, the user double-clicks S04 and chooses cancel
- **THEN** the editor still shows S03 with the edits and the unsaved marker

### Requirement: Voice input

The editor SHALL offer a microphone button that dictates text through the Web Speech API in a selectable language (`zh-TW` by default, also `en-US` and `ja-JP`). While listening, the button SHALL show a listening state and interim text SHALL be previewed; each final result SHALL be inserted into the field that last held focus (title or body) at its caret position, marking the editor unsaved. Clicking the button again SHALL stop listening. WHEN the API is unavailable the button SHALL be disabled with the tooltip `此瀏覽器不支援語音輸入，可改用 Windows 的 Win+H`. WHEN recognition fails, the system SHALL show the reason (`麥克風權限被拒絕` for `not-allowed`, `語音辨識需要網路連線` for `network`, otherwise the error code) and leave the text unchanged.

#### Scenario: Dictate into the body

- **WHEN** the caret is after `## 行為` in the body and the user dictates `鏡頭緩慢推進`
- **THEN** `鏡頭緩慢推進` is inserted at the caret and the editor shows the unsaved marker

#### Scenario: Microphone denied

- **WHEN** the user clicks the microphone button and denies microphone permission
- **THEN** the message `麥克風權限被拒絕` appears and the body is unchanged
