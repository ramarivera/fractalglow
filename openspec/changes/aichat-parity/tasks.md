## 1. Version, style, roles

- [x] 1.1 `-V`/`--version` in `src/cli.ts` + `src/cli.test.ts`
- [x] 1.2 `resolveStyle` in `src/style.ts` + `src/style.test.ts`; GlowMarkdown takes style
- [x] 1.3 Bundled `styles/fractalglow.json` accepted by `glow -s`
- [x] 1.4 `parseRole`/`listRoles`/`loadRole` in `src/roles.ts` + `src/roles.test.ts`
- [x] 1.5 `-r`/`--list-roles` parse and apply in `src/run.ts` + tests

## 2. Execute revise

- [x] 2.1 Revise chip + loop in `src/execute.ts` / `src/run.ts` + `src/run.test.ts`

## 3. REPL

- [x] 3.1 Line editor (tab, history, Ctrl+R, `:::`) in `src/editor.ts` + tests
- [x] 3.2 Command parse/complete/apply in `src/repl.ts` + `src/repl.test.ts`
- [x] 3.3 Wire bare TTY in `src/main.ts`; `.file` `.undo` `.copy` `.set`
