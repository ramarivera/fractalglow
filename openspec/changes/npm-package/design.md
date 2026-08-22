## Context

The CLI is Bun TypeScript (`Bun.spawn`, `Bun.sleep`, `import.meta.dir`).
Node cannot run it. npm and mise `npm:` both install from package.json
`bin` and put those names on PATH (mise via shims).

## Goals / Non-Goals

**Goals:**

- Scoped name `@ramarivera/fractalglow`
- `bin.fractalglow` so the command is `fractalglow`, not the scope
- Metadata npm/mise need: description, repository, files, engines, license
- Launcher that execs bun on `src/main.ts` after resolving symlinks
- Pack excludes tests, OpenSpec, beads

**Non-Goals:**

- Publishing from this change
- A Node-compatible rewrite
- Compiling a native `bun build --compile` binary
- Bundling the `glow` OS binary

## Decisions

1. **Runtime is bun.** Shebang and launcher require bun >= 1.3.14 on PATH.
   mise users should also `mise use -g bun`.
2. **Launcher, not compiled JS.** Avoid a prepare/build for git installs.
3. **files field** is the publish allowlist: `bin/`, `src/` minus tests,
   `styles/`, README, LICENSE.
4. **publishConfig.access = public** so `npm publish` can hit npmjs if
   Ramiro wants. The GitHub repo can stay private; the tarball would not.

## Risks / Trade-offs

First mise `npm:` install via aube may refuse a new package for low
weekly downloads. README documents `allow_low_downloads = true`.
Without bun on PATH the command prints that error and exits 1.
