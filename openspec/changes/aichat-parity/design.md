## Context

aichat 0.30.0 is the parity target. Glow 2.1.2 already takes
`-s name|json`. fractalglow is Bun, no Charm Go, no reedline.

## Goals / Non-Goals

**Goals:**

- Custom glow styles (built-in names, JSON path, bundled magma theme)
- REPL on a TTY with no prompt: tab complete, `:::` multiline,
  `.file` / `.undo` / `.copy` / `.set`, history search
- `-e` revise loop: type a correction, regenerate, confirm again
- `-r` roles as markdown + YAML frontmatter (`model`, `thinking`)
- `-V` / `--version`

**Non-Goals:**

- aichat RAG, agents, macros, `--serve`
- Full reedline/emacs (no vi mode, no Ctrl+O external editor)
- `.file` directories/URLs/`cmd` substitution (still files only)
- Auto-run execute on pipes

## Decisions

1. **Style.** `--style`/`--theme` resolve in order: glow built-in name,
   existing path, `~/.config/fractalglow/styles/<name>.json`, bundled
   `styles/<name>.json`. Default `fractalglow` then `dark`.
2. **Roles.** `~/.config/fractalglow/roles/<name>.md`. Frontmatter keys
   `model` and `thinking` only. Body is the system prompt. `__INPUT__`
   embeds the user text instead of a system prompt.
3. **REPL.** Injected `readLine` in tests. Real TTY uses an in-repo
   line editor (not Node readline) so Ctrl+R and tab are testable.
   Chat turns reuse `runChat` without post-turn chips.
4. **Revise.** New chip `r`. `readLine` collects the revision; it
   appends to the original request and loops. `y`/`n` unchanged.
5. **Version.** `package.json` `version` via `fractalglow 0.1.0`.

## Risks / Trade-offs

The line editor is smaller than reedline. Bracketed paste and vi
bindings stay out. Clipboard uses `wl-copy` / `pbcopy` / `xclip`.
