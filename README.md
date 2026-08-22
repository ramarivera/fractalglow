# chatoy

Glamorous OMP-backed chat. aichat-shaped CLI, `createAgentSession` engine,
rainbow while a line is open, [glow](https://github.com/charmbracelet/glow)
when the turn settles, Lip-Gloss-like chips you can type or click.

Other name ideas that lost: **afterglow**, **gumball**.

## Why not aichat / omp -p

aichat talks to OpenRouter. Chatoy reuses `~/.omp/agent` auth (romp `luna/o`
by default). `omp -p` is a 192MB coding agent; stripped `createAgentSession`
one-shots are ~1s.

Charm's Go libraries are not imported. Glow is the markdown binary. Spring
physics is a tiny Harmonica equivalent in `src/spring.ts`.

## Setup

```bash
mise install
bun install
mise run test
```

```bash
mise run start -- "Reply with exactly the word pong"
# or
bun run src/main.ts -m omp-gateway/openai-codex/gpt-5.6-luna --thinking low "hello"
```

`luna/o` needs `OMP_AUTH_GATEWAY_TOKEN` (see `.env.example`). Direct Codex
models use OMP AuthStorage only.

## Star-compass exceptions

| Default | Deviation | Rationale | Accepted |
| --- | --- | --- | --- |
| golden-project Copier fullstack | Bun CLI | not a product web app | 2026-08-22 |
| Ink TUI | line-oriented ANSI + glow | stream/fade must stay testable without React | 2026-08-22 |
| Charm Go imports | glow binary + in-repo spring | engine is Bun OMP | 2026-08-22 |
| Entire `{repo}-entire-history` | deferred | extra private repo not created this pass | 2026-08-22 |
