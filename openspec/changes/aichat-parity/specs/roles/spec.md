## Purpose

Named roles are markdown files with optional YAML frontmatter, matching
aichat `-r` at the prompt + model layer.

## ADDED Requirements

### Requirement: Role flags
The CLI SHALL accept `-r`/`--role <name>` and `--list-roles`.

#### Scenario: role flag
- **WHEN** the user passes `-r shell`
- **THEN** parsed `role` is `shell`

### Requirement: Role parse
A role file MAY start with `---` YAML `---` frontmatter. Keys `model`
and `thinking` SHALL override those settings. The remaining body SHALL
be the system prompt. If the body contains `__INPUT__`, the user prompt
SHALL be interpolated there and no system prompt is sent.

#### Scenario: frontmatter
- **WHEN** the file is `---\nmodel: x\nthinking: high\n---\nBe brief.\n`
- **THEN** `model` is `x`, `thinking` is `high`, `prompt` is `Be brief.`

### Requirement: Role listing
`--list-roles` SHALL print role names from `configDir/roles/*.md`, one
per line, sorted.

#### Scenario: two roles
- **WHEN** `roles/a.md` and `roles/b.md` exist
- **THEN** output lines are `a` then `b`
