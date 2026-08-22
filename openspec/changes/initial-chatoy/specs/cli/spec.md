## Purpose

Defines the fractalglow command-line surface so it behaves like aichat for
everyday one-shot and session chat without execute/RAG/serve modes.

## ADDED Requirements

### Requirement: Flag parse matches aichat for supported options
The CLI SHALL accept positional prompt text plus: `--model`/`-m`,
`--thinking`, `--prompt` (system prompt), `--session`/`-s`,
`--no-session`, `--no-stream`/`-S`, `--code`/`-c`, `--file`/`-f`
(repeatable), `--list-models`, `--list-sessions`, `--info`, `--help`/`-h`.
Unknown flags SHALL fail with a non-zero exit and a message on stderr.

#### Scenario: one-shot prompt
- **WHEN** the user runs `fractalglow "hello"`
- **THEN** the parser yields messages `["hello"]` and default model
  `omp-gateway/openai-codex/gpt-5.6-luna`

#### Scenario: unknown flag
- **WHEN** the user passes `--only-tools`
- **THEN** parse fails with an error naming that flag

### Requirement: Stdin joins the prompt
When stdin is not a TTY and contains non-empty text, the CLI SHALL
append that text to the user prompt.

#### Scenario: piped prompt
- **WHEN** stdin is `explain this` and there are no positionals
- **THEN** the user prompt is `explain this`

### Requirement: Code mode strips to fenced content contract
`--code` SHALL set `codeOnly` on the engine request so the run loop
prints only code content after the turn, not chips.

#### Scenario: code flag
- **WHEN** the user passes `-c`
- **THEN** parsed `code` is true
