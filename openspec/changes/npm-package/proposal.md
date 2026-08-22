## Why

`package.json` is a private unscoped stub. `npm i -g @ramarivera/fractalglow`
and `mise use npm:@ramarivera/fractalglow` cannot expose a `fractalglow`
command until the package is named, has a real bin, and is publishable.

## What Changes

- Scope the name to `@ramarivera/fractalglow` and drop `"private": true`.
- Add description, repository, license, engines, files, and bin metadata.
- Ship `bin/fractalglow` as a bun launcher so the command name is
  `fractalglow` on PATH after npm or mise npm install.
- Keep runtime on bun (not node). Glow stays an OS binary.

## Capabilities

### New Capabilities

- `package`: npm/mise-installable CLI package shape

### Modified Capabilities

- (none)

## Impact

`package.json`, `bin/fractalglow`, README install notes, pack tests.
Does not publish. Ramiro still runs `npm publish` / GitHub Packages.
