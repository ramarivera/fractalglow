## Purpose

Defines the inference engine so fractalglow streams assistant text from a
stripped OMP agent session while tests can substitute a fake engine.

## ADDED Requirements

### Requirement: Stream contract
A `ChatEngine` SHALL yield `text_delta` events then a terminal `done`
or `error` event. It MUST NOT yield tool-call events in the default
Chatoy configuration.

#### Scenario: fake engine hello
- **WHEN** a fake engine is asked to stream `hi`
- **THEN** callers receive one or more `text_delta` events followed by `done`

### Requirement: Stripped OMP session
The OMP adapter SHALL create a session with `restrictToolNames: true`,
empty `toolNames`, `enableMCP: false`, `disableExtensionDiscovery: true`,
`enableLsp: false`, and `discoverAuthStorage` plus `ModelRegistry` from
the local OMP agent dir.

#### Scenario: stripped options
- **WHEN** the OMP adapter builds session options
- **THEN** those restrict/MCP/extension flags are set as specified

### Requirement: Model and thinking
The engine SHALL use the parsed `--model` and `--thinking`. Missing
model defaults to `omp-gateway/openai-codex/gpt-5.6-luna`. Missing
thinking defaults to `low`.

#### Scenario: defaults
- **WHEN** the user omits `--model` and `--thinking`
- **THEN** the request uses luna/o and thinking `low`
