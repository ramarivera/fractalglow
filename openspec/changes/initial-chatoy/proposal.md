## Why

Ramiro wants a fast aichat-shaped CLI that reuses OMP logins instead of
aichat's OpenRouter catalog, with inline glamorous rendering (rainbow
stream, glow markdown at rest, clickable chips) and no alt-screen TUI.

## What Changes

- New `fractalglow` CLI with the useful aichat surface: prompt args, stdin,
  `--model`, `--thinking`, `--prompt` (system), sessions, `--no-stream`,
  `--code`, `--file`, `--list-models`, `--list-sessions`, `--info`.
- Inference engine is OMP `createAgentSession` (stripped: no MCP, no
  extensions, in-memory or file session store we own).
- Renderer: rainbow gradient on the in-flight line, glow on turn complete
  when line counts match a cross-fade, else snap. Chips after a turn
  accept the same actions from keys or mouse hits.

## Capabilities

### New Capabilities

- `cli`: aichat-like argument surface and process I/O
- `engine`: stripped OMP agent session streaming
- `render`: rainbow, spring fade, glow markdown, chips
- `sessions`: named local conversation files

### Modified Capabilities

- (none)

## Impact

New repo `ramarivera/fractalglow` (private). Depends on `@oh-my-pi/pi-coding-agent`
17.4.2, OMP auth in `~/.omp/agent`, optional `OMP_AUTH_GATEWAY_TOKEN` for
`luna/o`, and `glow` 2.1.2 on PATH for markdown. No Postgres, no Ink, no
Charm Go imports.
