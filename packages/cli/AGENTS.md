# AGENTS.md — @llm-web-encoder/cli

## Purpose

CLI shell over `@llm-web-encoder/core`. Provides `encode`, `decode`, and `compare` commands via `commander`. Entry point: `packages/cli/src/index.ts` (shebang `#!/usr/bin/env node`).

## Commands

### encode \<path\>
```
encode <projectPath> [--provider <name>] [--model <name>] [--api-key <key>] [--out <dir>]
```
1. `analyzeProject(absPath)` → ProjectMap
2. `distillProject(projectMap, adapters)` → DistillerArtifacts
3. Writes `AGENTS.md`, `DESIGN.md`, `CONTENT.md`, `SECRETS.md` to `--out` dir (default: `.`)

### decode \<path\>
```
decode <scaffoldPath> [--provider <name>] [--model <name>] [--api-key <key>] [--stack <hint>] [--out <dir>]
```
1. Reads 4 files from `scaffoldPath` directory (missing files default to `''`)
2. `decodeFiles(files, adapter, { stack })` → FileTree
3. Writes each entry in FileTree to `--out` dir (default: `./decoded`), creating subdirectories

### compare \<path\>
```
compare <projectPath> [--providers <a,b,c>] [--model <name>] [--out <dir>]
```
1. `analyzeProject(absPath)` → ProjectMap
2. For each provider sequentially: encode → decode → `reviewFidelity` + `evaluateStructural`
3. Writes encoded files per provider to `<out>/<provider>/`
4. Prints ASCII table: Provider | Structural | LLM Fidelity | Composite

## API Key Resolution

`process.env[<PROVIDER>_API_KEY]` — e.g. `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`. Can be overridden with `--api-key`.

## Default Models

```
anthropic → claude-sonnet-4-6
openai    → gpt-4o
ollama    → llama3
```

## Architecture

- `src/program.ts`: exports `buildProgram(): Command` — testable without executing
- `src/index.ts`: imports `buildProgram`, calls `.parse()` — entry point only
- All core logic delegated to `@llm-web-encoder/core`
- File I/O: `fs.writeFileSync`, `fs.readFileSync`, `fs.mkdirSync` — no streaming
