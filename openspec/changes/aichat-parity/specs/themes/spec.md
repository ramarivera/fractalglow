## Purpose

Glow styles are selectable: built-in names, a JSON path, or a bundled
magma theme.

## ADDED Requirements

### Requirement: Style flag
The CLI SHALL accept `--style` and `--theme` as aliases. The value SHALL
be forwarded to `glow -s` after resolution.

#### Scenario: theme alias
- **WHEN** the user passes `--theme dark`
- **THEN** parsed `style` is `dark`

### Requirement: Style resolution
`resolveStyle` SHALL map, in order: a glow built-in name (`auto`,
`dark`, `light`, `ascii`, `dracula`, `notty`, `pink`, `tokyo-night`);
an existing filesystem path; `configDir/styles/<name>.json`; bundled
`styles/<name>.json`. Unknown names pass through unchanged.

#### Scenario: bundled fractalglow
- **WHEN** the name is `fractalglow` and the bundled JSON exists
- **THEN** the resolved value is that file's absolute path

### Requirement: Glow invocation
`GlowMarkdown` SHALL pass the resolved style as `glow -s <style>`.

#### Scenario: custom json
- **WHEN** style is `/tmp/theme.json` and width is 80
- **THEN** the glow argv is `["glow", "-s", "/tmp/theme.json", "-w", "80"]`
