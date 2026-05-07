# DESIGN.md — @llm-web-encoder/core

## API Design Philosophy

The core library is a pure function library — no singletons, no global state, no side effects except file I/O in `analyzeProject` and `DotenvResolver`. Every operation takes explicit inputs and returns explicit outputs.

## Interface Surface

### Adapter Layer
- `createAdapter(config: LLMConfig): LLMAdapter` — factory, single entry point for all providers
- `LLMAdapter` interface: minimal (`provider: string`, `complete(prompt, systemPrompt?) → Promise<string>`)
- No streaming support in v1 — full response only

### Analyzer
- `analyzeProject(root: string): Promise<ProjectMap>` — single entry point
- Classification is deterministic — same file always gets same role
- `ProjectMap` is read-only after construction (no mutation)

### Encoder
- `encodeProject(map, adapter): Promise<EncodedFiles>` — 4 parallel LLM calls
- `buildProjectContext(map): string` — exported helper for testing and prompt inspection

### Distiller
- `distillProject(map, adapters): Promise<DistillerArtifacts>` — 3 sequential passes, each pass is 4 parallel calls
- `DistillerAdapters` is a plain object `{ encoder, critic, distiller }` — allows same adapter for all 3

### Decoder
- `decodeFiles(files, adapter, options?): Promise<FileTree>` — single LLM call
- `DecodeOptions.stack` is optional free text — not validated

### Fidelity
- `reviewFidelity(original, reconstructed, adapter): Promise<FidelityReport>` — single LLM call
- Returns safe defaults (`score: 0`, empty arrays) on LLM parse failure

### Evaluator
- `evaluateStructural(original, reconstructed): number` — pure function, no LLM, no I/O
- `computeCompositeScore(scores, weights?): number` — pure function
- `evaluateQuality(input): Promise<QualityScore>` — orchestrates the above
- `captureVisualScore(originalUrl, reconstructedUrl, routes?): Promise<number>` — Playwright, only call when apps are running

### Secrets
- `parseSecretsSchema(markdown): SecretsSchema` — pure function
- `DotenvResolver` — implements `SecretResolver` interface
- `resolveSecrets(schema, resolver): Promise<Record<string, string>>` — orchestrates schema + resolver

## Prompt Design

Each encoder/distiller/fidelity function uses a distinct system prompt designed for a specific role:
- Encoder prompts are exhaustive and role-specific (one per output file)
- Critic prompt is adversarial — designed to find gaps and errors
- Distiller prompt synthesizes draft + critique into a canonical output
- Fidelity prompt asks for structured JSON output with a defined schema

## Error Handling

- LLM calls propagate errors (network, rate limit, invalid key) — callers handle
- JSON parse failures in decoder and fidelity return safe empty values — never throw
- File read errors in analyzer are caught per-file — content defaults to `''`
- Missing `.env` file in DotenvResolver returns `{}` silently
