## MODIFIED Requirements

### Requirement: Zoom and scroll

The system SHALL zoom the timeline horizontally with Alt + mouse wheel, keeping the time under the pointer fixed on screen, between 10 and 400 pixels per second. The system SHALL scroll horizontally with the mouse wheel and with the scrollbar, and vertically with Ctrl + mouse wheel. Alt + wheel and Ctrl + wheel over the timeline SHALL NOT zoom the browser page. All tracks and the ruler SHALL share the same zoom and horizontal scroll position. Redrawing the timeline SHALL keep both scroll positions.

#### Scenario: Zoom keeps the pointer time fixed

- **WHEN** the pointer is over 60 s and the user zooms in with Alt + wheel
- **THEN** the 60 s point stays under the pointer and the zoom level increases, capped at 400 pixels per second

#### Scenario: Ctrl wheel scrolls vertically

- **WHEN** the tracks are taller than the timeline area and the user turns the wheel down while holding Ctrl
- **THEN** the timeline scrolls down and the zoom level does not change
