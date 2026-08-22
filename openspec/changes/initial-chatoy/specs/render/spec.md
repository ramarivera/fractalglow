## Purpose

Defines inline rendering: rainbow while a line is open, glow markdown
when a turn (or safe paragraph) settles, spring cross-fade, and chips
that keys and mouse hits both activate.

## ADDED Requirements

### Requirement: Fractal wait and live-line coloring
While waiting for the first token on a TTY, the CLI SHALL animate a
Julia-set half-block field. The in-flight line SHALL be colored by
Julia iteration at that column, not a flat hue ramp. It MUST NOT send
the open line to glow.

#### Scenario: open line stays fractal-colored
- **WHEN** the engine emits `hel` with no newline
- **THEN** output for that line is truecolor-styled `hel` and glow is not invoked

#### Scenario: wait animation is Julia
- **WHEN** a fractal wait frame is rendered at two different times
- **THEN** the two frames differ and each has the requested row count

### Requirement: Fence-aware glow
Glow SHALL run on the full finished assistant text at turn end. Glow
MUST NOT run on a line that sits inside an open markdown fence.

#### Scenario: fence blocks premature glow
- **WHEN** the buffer is "```ts\nconst x ="
- **THEN** glow is not invoked until the fence closes or the turn ends
  with a documented snap (still no glow on the incomplete fence body
  as a committed paragraph)

### Requirement: Cross-fade or snap
When glow output has the same line count as the painted rainbow
buffer, the renderer SHALL lerp cell colors with a spring `t` from 0
to 1. When line counts differ, it SHALL snap to glow output.

#### Scenario: reflow snaps
- **WHEN** rainbow occupied 2 lines and glow occupies 4
- **THEN** the display replaces with glow output without a color lerp

### Requirement: Chips share an action table
After a non-`--code` turn, the CLI SHALL show numbered chips. Digit
keys and mouse press inside a chip box MUST dispatch the same action
id.

#### Scenario: key and click
- **WHEN** chip 1 is `retry` and the user types `1` or clicks its box
- **THEN** the dispatched action id is `retry` in both cases
