## MODIFIED Requirements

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
