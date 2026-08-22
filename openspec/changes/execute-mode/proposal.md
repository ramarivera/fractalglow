## Why

aichat's `-e` / `--execute` is the shell-assistant switch (toolbox `ai!`).
fractalglow parked it as dangerous; Ramiro asked to add it.

## What Changes

- Add `-e` / `--execute` and `--dry-run`.
- Generate a single shell command via the stripped OMP session, confirm
  on a TTY, then run it in `$SHELL`.
- `-e -c` prints the command only (eval-friendly). `--dry-run` generates
  but never runs.

## Capabilities

### New Capabilities

- `execute`: natural-language shell assistant and `-e`/`--dry-run` flags

### Modified Capabilities

- (none)

## Impact

`src/cli.ts`, `src/execute.ts`, `src/run.ts`, `src/main.ts`. Commands run
in the user's shell after an explicit confirm. Non-TTY does not auto-run.
