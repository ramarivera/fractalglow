## Purpose

Turns a natural-language request into a shell command and optionally
runs it after an explicit confirmation, matching aichat `-e`.

## ADDED Requirements

### Requirement: Execute flags
The CLI SHALL accept `--execute`/`-e` and `--dry-run`. `-e` SHALL set
`execute` true. `--dry-run` SHALL set `dryRun` true.

#### Scenario: execute flag
- **WHEN** the user passes `-e`
- **THEN** parsed `execute` is true

### Requirement: Generate a command only
When `-e` is set, the engine request SHALL use an execute system prompt
that asks for a single command for this OS and shell, and the displayed
result SHALL be the extracted command text.

#### Scenario: fenced command
- **WHEN** the model replies with a fenced `ls -la` block
- **THEN** the extracted command is `ls -la`

### Requirement: Confirm before spawn
On a TTY without `--dry-run` and without `-c`, the CLI SHALL wait for
an explicit run action before spawning the command. `y` and a click on
the run chip SHALL share the same action id.

#### Scenario: skip
- **WHEN** the user chooses skip
- **THEN** `runCommand` is not called

#### Scenario: non-tty
- **WHEN** stdin is not a TTY
- **THEN** the extracted command is printed and `runCommand` is not called

### Requirement: Dry-run and code do not spawn
`--dry-run` or `-e -c` SHALL print the command and MUST NOT spawn.

#### Scenario: dry-run
- **WHEN** `-e --dry-run` completes a turn
- **THEN** no shell process is started
