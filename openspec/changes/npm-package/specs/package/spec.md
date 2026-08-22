## Purpose

The published package must install a `fractalglow` command for npm global
and mise `npm:` backends.

## ADDED Requirements

### Requirement: Scoped package identity
`package.json` `name` SHALL be `@ramarivera/fractalglow`. `private` SHALL
be absent or false. `bin.fractalglow` SHALL point at the launcher.

#### Scenario: name and bin
- **WHEN** package.json is read
- **THEN** name is `@ramarivera/fractalglow` and `bin.fractalglow` is
  `bin/fractalglow`

### Requirement: Bun launcher
The bin file SHALL exec `bun` on `src/main.ts` after resolving
symlinks to the package root. If bun is missing, it SHALL print an
error to stderr and exit 1.

#### Scenario: missing bun
- **WHEN** PATH has no bun
- **THEN** the launcher exits 1 and stderr mentions bun

### Requirement: Pack allowlist
`npm`/`bun pm pack` SHALL include `bin/fractalglow`, `src/main.ts`, and
`styles/fractalglow.json`, and SHALL omit `src/*.test.ts` and `openspec/`.

#### Scenario: dry pack
- **WHEN** `bun pm pack --dry-run` runs
- **THEN** listed files include the launcher and style JSON and do not
  include `src/cli.test.ts`
