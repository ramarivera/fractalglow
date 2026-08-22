## Purpose

aichat `-e` lets you type a correction and regenerate the command.
fractalglow SHALL do the same via a revise chip.

## ADDED Requirements

### Requirement: Revise chip
On a TTY execute confirm row, the chips SHALL include `revise` with
key `r`, alongside `run`/`skip`.

#### Scenario: r is revise
- **WHEN** the user types `r` on the execute chips
- **THEN** the action id is `revise` and `runCommand` is not called

### Requirement: Revision regenerates
When the action is `revise` and `readLine` returns non-empty text, the
CLI SHALL append that text to the original request, generate again, and
show a new confirm row. Empty or missing `readLine` SHALL skip spawn
without regenerating.

#### Scenario: typed revision
- **WHEN** the first command is `ls` and the revision is `all files`
- **THEN** the second engine prompt contains both the original request
  and `all files`, and `turns` is 2
