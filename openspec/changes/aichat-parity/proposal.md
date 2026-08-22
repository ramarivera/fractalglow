## Why

Ramiro asked for the remaining aichat daily-driver surface: glow
custom themes, a REPL, `-e` revise-by-typing, `-r` roles, and
`-V`/`--version`.

## What Changes

- `--style`/`--theme` passed to `glow -s` (name or JSON path), plus a
  bundled magma `styles/fractalglow.json`.
- Bare TTY `fractalglow` opens a REPL: `.file` `.undo` `.copy` `.set`,
  tab complete, `:::` multiline, history + Ctrl+R search.
- `-e` gains a `revise` chip that appends typed text and regenerates.
- `-r`/`--list-roles` load markdown roles from the config dir.
- `-V`/`--version` prints `fractalglow <version>`.

## Capabilities

### New Capabilities

- `version`: `-V`/`--version`
- `themes`: glow style name or JSON
- `roles`: named prompt + model presets
- `repl`: interactive command loop
- `revise`: execute-mode typed regeneration

### Modified Capabilities

- (none; `cli`/`execute` stay on unarchived changes)

## Impact

`src/cli.ts`, `src/markdown.ts`, `src/run.ts`, `src/main.ts`, plus new
`src/{style,roles,repl,editor,clipboard}.ts` and `styles/fractalglow.json`.
