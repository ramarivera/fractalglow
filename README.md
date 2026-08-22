# fractalglow

Glamorous OMP-backed chat. aichat-shaped CLI, `createAgentSession` engine,
Julia-set wait animation, fractal coloring on the live line,
[glow](https://github.com/charmbracelet/glow) when the turn settles, chips
you can type or click.

Was briefly named chatoy. Also considered: **afterglow**, **gumball**.

## Why not aichat / omp -p

aichat talks to OpenRouter. fractalglow reuses `~/.omp/agent` auth (romp
`luna/o` by default). `omp -p` is a 192MB coding agent; stripped
`createAgentSession` one-shots are ~1s.

Charm's Go libraries are not imported. Glow is the markdown binary. Spring
physics is a tiny Harmonica equivalent in `src/spring.ts`. The fractal is a
rotating Julia set (`src/fractal.ts`) rendered with truecolor half-blocks.

## Setup

```bash
mise install
bun install
mise run test
```

```bash
mise run start -- "Reply with exactly the word pong"
bun run src/main.ts --demo-fractal
bun run src/main.ts -m omp-gateway/openai-codex/gpt-5.6-luna --thinking low "hello"
```

`luna/o` needs `OMP_AUTH_GATEWAY_TOKEN` (see `.env.example`). Direct Codex
models use OMP AuthStorage only.

After a turn, chips accept `1` retry, `2` shorter, `q` quit, or a mouse
click on the same labels. `-s demo` writes `~/.local/share/fractalglow/sessions/demo.jsonl`
and reloads it on the next call.

Bare TTY `fractalglow` is a REPL: `.file`, `.undo`, `.copy`, `.set`, tab
complete, `:::` multiline, Ctrl+R history search.

`-e` generates a command, prints `$ cmd`, then `y` run / `r` revise /
`n` skip. `--dry-run` and `-e -c` print only. Non-TTY never spawns.

`--style`/`--theme` is a glow style name or JSON path. Default
`fractalglow` is `styles/fractalglow.json`. Roles live in
`~/.config/fractalglow/roles/<name>.md`.

## Star-compass exceptions

| Default | Deviation | Rationale | Accepted |
| --- | --- | --- | --- |
| golden-project Copier fullstack | Bun CLI | not a product web app | 2026-08-22 |
| Ink TUI | line-oriented ANSI + glow | stream/fade must stay testable without React | 2026-08-22 |
| Charm Go imports | glow binary + in-repo spring/julia | engine is Bun OMP | 2026-08-22 |
| Entire `{repo}-entire-history` | deferred | extra private repo not created this pass | 2026-08-22 |
