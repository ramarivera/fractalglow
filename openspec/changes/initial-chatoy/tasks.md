## 1. CLI parser

- [ ] 1.1 Parse aichat-like flags in `src/cli.ts` with tests in `src/cli.test.ts`
- [ ] 1.2 Join positional args and optional stdin into the user prompt

## 2. Engine

- [ ] 2.1 Define `ChatEngine` stream contract in `src/engine.ts`
- [ ] 2.2 Fake engine for tests in `src/engine-fake.ts`
- [ ] 2.3 OMP `createAgentSession` adapter in `src/engine-omp.ts`

## 3. Render

- [ ] 3.1 Rainbow truecolor in `src/rainbow.ts` + tests
- [ ] 3.2 Spring stepper in `src/spring.ts` + tests
- [ ] 3.3 Glow markdown adapter in `src/markdown.ts` + tests
- [ ] 3.4 Line ingest / fence tracker in `src/stream.ts` + tests
- [ ] 3.5 Chip layout, key map, mouse hit-test in `src/chips.ts` + tests

## 4. Sessions and run loop

- [ ] 4.1 JSONL session store in `src/sessions.ts` + tests
- [ ] 4.2 `runChat` orchestration in `src/run.ts` with fake engine tests
- [ ] 4.3 `src/main.ts` wiring + `mise.toml` tasks

## 5. Discipline

- [ ] 5.1 Validate OpenSpec change
- [ ] 5.2 Create bead epic/issues mapped to tasks
- [ ] 5.3 Private GitHub repo `ramarivera/fractalglow`
