## 1. CLI parser

- [x] 1.1 Parse aichat-like flags in `src/cli.ts` with tests in `src/cli.test.ts`
- [x] 1.2 Join positional args and optional stdin into the user prompt

## 2. Engine

- [x] 2.1 Define `ChatEngine` stream contract in `src/engine.ts`
- [x] 2.2 Fake engine for tests in `src/engine-fake.ts`
- [x] 2.3 OMP `createAgentSession` adapter in `src/engine-omp.ts`

## 3. Render

- [x] 3.1 Rainbow truecolor in `src/rainbow.ts` + tests
- [x] 3.2 Spring stepper in `src/spring.ts` + tests
- [x] 3.3 Glow markdown adapter in `src/markdown.ts` + tests
- [x] 3.4 Line ingest / fence tracker in `src/stream.ts` + tests
- [x] 3.5 Chip layout, key map, mouse hit-test in `src/chips.ts` + tests

## 4. Sessions and run loop

- [x] 4.1 JSONL session store in `src/sessions.ts` + tests
- [x] 4.2 `runChat` orchestration in `src/run.ts` with fake engine tests
- [x] 4.3 `src/main.ts` wiring + `mise.toml` tasks

## 5. Discipline

- [x] 5.1 Validate OpenSpec change
- [x] 5.2 Create bead epic/issues mapped to tasks
- [x] 5.3 Private GitHub repo `ramarivera/fractalglow`
