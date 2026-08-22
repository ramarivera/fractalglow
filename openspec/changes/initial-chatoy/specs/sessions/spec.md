## Purpose

Defines local fractalglow session files so conversations can be resumed
without writing into OMP's own session directory.

## ADDED Requirements

### Requirement: Named JSONL sessions
`--session <name>` SHALL append user and assistant turns to
`$FRACTALGLOW_DATA_DIR/sessions/<name>.jsonl` (default data dir
`~/.local/share/fractalglow`). `--no-session` SHALL not write files.

#### Scenario: persist a turn
- **WHEN** a session named `demo` completes a turn
- **THEN** the jsonl file contains a user record and an assistant record

#### Scenario: ephemeral
- **WHEN** `--no-session` is set
- **THEN** no session file is created

### Requirement: List sessions
`--list-sessions` SHALL print session names from the data dir and exit 0.

#### Scenario: empty dir
- **WHEN** the data dir has no sessions
- **THEN** the command prints nothing and exits 0
