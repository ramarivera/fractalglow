## Purpose

Bare TTY invocation is an aichat-shaped REPL: dot-commands, tab
complete, multiline, history search.

## ADDED Requirements

### Requirement: Bare TTY enters REPL
When stdin is a TTY, there is no prompt text, no stdin body, no
`--file`, and no list/info/version/help/demo/execute/code flags, the
CLI SHALL enter the REPL instead of erroring `prompt required`.

#### Scenario: empty argv
- **WHEN** `wantsRepl` sees empty messages, TTY true, no stdin
- **THEN** it returns true

### Requirement: Dot commands
The REPL SHALL parse lines starting with `.` as commands. Supported:
`.help`, `.exit`/`.quit`, `.file <path> [-- text]`, `.undo`, `.copy`,
`.set [key value]`, `.role [name]`, `.session [name]`, `.model <id>`,
`.history [query]`, `.info`. Unknown commands SHALL print an error and
not call the engine.

#### Scenario: undo drops last turn
- **WHEN** history has two turns and the user enters `.undo`
- **THEN** history contains only the first turn

### Requirement: Tab complete
Tab on a `.` prefix SHALL complete command names. Tab after `.set `
SHALL complete `model`, `thinking`, `style`, `prompt`.

#### Scenario: unique command
- **WHEN** the buffer is `.ex` and Tab is pressed
- **THEN** the buffer becomes `.exit`

### Requirement: Multiline
A line that is exactly `:::` SHALL start multiline collection. Further
lines accumulate until a line that is exactly `:::`, then the inner
text is submitted as one prompt.

#### Scenario: wrapped paragraph
- **WHEN** the user submits `:::`, `hello`, `world`, `:::`
- **THEN** the engine prompt is `hello\nworld`

### Requirement: History search
Ctrl+R SHALL search prior submitted lines. A query of `git` SHALL match
the most recent history entry containing `git`.

#### Scenario: reverse search
- **WHEN** history is `ls`, `git status` and the editor is in search
  mode with query `git`
- **THEN** the buffer is `git status`
