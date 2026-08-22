## Context

aichat is a Rust CLI on OpenRouter. OMP already has models and OAuth.
A Bun `createAgentSession` one-shot is ~1s vs `omp -p` at 6–18s.
Charm's Lip Gloss / Harmonica / Glow are Go; this CLI is Bun, so we
match the look with ANSI + a `glow` subprocess + an in-repo spring.

## Goals / Non-Goals

**Goals:**

- aichat-shaped flags for everyday chat
- OMP auth and `luna/o` without wrapping `omp -p`
- Test-first pure renderer and CLI parser
- Inline output only (no alt-screen)

**Non-Goals:**

- aichat `-e` execute, RAG, macros, HTTP `--serve`, roles catalog
- Importing Charm Go libraries or spawning Gum
- Full Bubble Tea program
- golden-project Copier (fullstack) or Ink as the stream renderer
- Entire checkpoint remote (deferred; needs `fractalglow-entire-history`)

## Decisions

1. **Engine.** `createAgentSession` with `restrictToolNames: true`,
   `enableMCP: false`, `disableExtensionDiscovery: true`,
   `SessionManager.inMemory()` for `--no-session`. Named sessions use a
   Chatoy JSONL store, not OMP's `~/.omp/agent/sessions`.
2. **Default model.** `omp-gateway/openai-codex/gpt-5.6-luna` (romp `luna/o`).
   Default thinking `low` (romp's luna default is high; override with
   `--thinking`).
3. **Markdown.** Call `glow` on the finished turn (and on paragraph
   commits only when not inside a fence). Do not Glamour every token.
4. **Fade.** Harmonica-style spring `t` in `[0,1]` lerps cell RGB from
   rainbow to glow output. If glow reflow changes line count, snap.
5. **Chips.** Layout boxes + SGR mouse + digit keys share one action
   table. Mouse tracking on after the turn, off on exit.
6. **Star-compass deviations.** Not Copier fullstack. Not Ink. Not
   ratatui. Secrets: reuse OMP; `.env.example` only documents
   `OMP_AUTH_GATEWAY_TOKEN`.

## Risks / Trade-offs

- Glow subprocess adds a few ms at rest; acceptable vs stream latency.
- Incomplete markdown (open fences) must not be sent to glow.
- Live OMP tests cost tokens; default suite is fake-engine only.
