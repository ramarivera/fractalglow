## Purpose

Print the package version the way aichat `-V` does.

## ADDED Requirements

### Requirement: Version flags
The CLI SHALL accept `-V` and `--version`. Either flag SHALL set
`version` true.

#### Scenario: long flag
- **WHEN** the user passes `--version`
- **THEN** parsed `version` is true

### Requirement: Version text
When `version` is set, the process SHALL print `fractalglow <semver>`
from `package.json` and exit without chatting.

#### Scenario: prints name and version
- **WHEN** `--version` is handled
- **THEN** output matches `/^fractalglow \d+\.\d+\.\d+/`
