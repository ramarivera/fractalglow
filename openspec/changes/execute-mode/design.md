## Context

aichat `-e` is a shell assistant: describe a task, get a command, Enter
to run. fractalglow already extracts fenced code for `-c`.

## Goals / Non-Goals

**Goals:**

- `-e` generates one command for this OS/shell
- TTY confirm (`y` or chip) before spawn
- `-c` with `-e` prints only the command
- `--dry-run` never spawns

**Non-Goals:**

- Auto-run on pipes
- aichat's revise-by-typing-a-new-prompt loop (retry chip already exists)
- Privilege escalation, sandboxing, or allowlists

## Decisions

1. System prompt names `process.platform` and `basename($SHELL)`.
2. Command text is `extractCode` then trimmed non-comment lines.
3. Spawn: `[shell, "-c", command]` with inherited stdio when interactive.
4. Tests inject `io.runCommand` and never hit a real shell.

## Risks / Trade-offs

Running model text as a command is inherently dangerous. Confirm-on-TTY
and no auto-run on pipes are the mitigations, not a sandbox.
