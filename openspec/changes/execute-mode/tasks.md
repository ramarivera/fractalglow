## 1. Parser and extract

- [x] 1.1 Parse `-e` / `--execute` / `--dry-run` in `src/cli.ts` + `src/cli.test.ts`
- [x] 1.2 `extractCommand` in `src/execute.ts` + tests

## 2. Run loop

- [x] 2.1 Execute branch in `src/run.ts` with injected `runCommand`
- [x] 2.2 TTY confirm chips; skip spawn on `--dry-run`, `-c`, missing confirm, or non-TTY
