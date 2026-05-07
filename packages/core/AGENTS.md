# AGENTS.md — @llm-web-encoder/core

## Purpose

Framework-agnostic TypeScript library providing all encode/decode/distill/evaluate logic for the LLM Web Encoder system. All other packages (`cli`, `web`) are thin shells over this library.

## Module Map

```
src/
  adapters/    LLM provider abstraction
  analyzer/    Static project analyzer
  encoder/     Project → 4 files (draft pass)
  distiller/   3-pass adversarial distillation
  decoder/     4 files → project file tree
  fidelity/    LLM-based input→output semantic review
  evaluator/   Metric-based quality scoring
  secrets/     Secret schema parsing + resolution
  types.ts     Shared TypeScript interfaces
  index.ts     Barrel export of all modules
```

## Key Interfaces

### LLMAdapter (adapters/)
```typescript
interface LLMAdapter {
  provider: string;
  complete(prompt: string, systemPrompt?: string): Promise<string>;
}
```
Factory: `createAdapter(config: LLMConfig): LLMAdapter`
Implementations: `AnthropicAdapter`, `OpenAIAdapter`, `OllamaAdapter`
- Anthropic: uses `@anthropic-ai/sdk`, static import
- OpenAI: uses `openai` SDK, static import
- Ollama: uses `fetch` to `/api/chat`, no SDK needed

### analyzeProject (analyzer/)
```typescript
analyzeProject(projectRoot: string): Promise<ProjectMap>
```
- Walks tree with `glob('**/*', { ignore: ['**/node_modules/**', ...] })`
- Classifies each file by role using path/dir heuristics (no AST)
- File roles: `route | component | model | migration | config | style | test | other`
- Classification order (first match wins): test → style → config → migration (dir) → migration (filename pattern) → model → route → component → other

### encodeProject (encoder/)
```typescript
encodeProject(projectMap: ProjectMap, adapter: LLMAdapter): Promise<EncodedFiles>
```
- Builds context string from ProjectMap (grouped by role, truncated at 4000 chars/file)
- Fires 4 parallel `adapter.complete()` calls with distinct system prompts
- Returns `{ agents, design, content, secrets }`

### distillProject (distiller/)
```typescript
distillProject(projectMap: ProjectMap, adapters: DistillerAdapters): Promise<DistillerArtifacts>
```
- Pass 1 (encoder): `encodeProject(projectMap, adapters.encoder)` → draft
- Pass 2 (critic): 4 parallel critic calls with draft content in prompt → critique per file
- Pass 3 (distiller): 4 parallel distiller calls with draft + critique in prompt → final
- Returns `{ draft, critique, final }`

### decodeFiles (decoder/)
```typescript
decodeFiles(files: EncodedFiles, adapter: LLMAdapter, options?: { stack?: string }): Promise<FileTree>
```
- Builds prompt concatenating all 4 files with headers
- Appends optional `stack` hint
- Parses JSON response: strips markdown fences, `JSON.parse`, returns `{}` on failure

### reviewFidelity (fidelity/)
```typescript
reviewFidelity(original: FileTree, reconstructed: FileTree, adapter: LLMAdapter): Promise<FidelityReport>
```
- Formats both trees as markdown with file headers
- Asks LLM for structured JSON: `{ critique, preserved, lost, changed, score }`
- Parses JSON response, returns safe defaults on failure

### evaluateStructural (evaluator/)
```typescript
evaluateStructural(original: FileTree, reconstructed: FileTree): number
```
- Per original file: if path present in reconstructed → 0.6 + 0.4×contentSimilarity, else 0
- contentSimilarity: character-level overlap (not edit distance)
- Returns `totalScore / origKeys.length`, clamped to [0,1]

### computeCompositeScore (evaluator/)
```typescript
computeCompositeScore(scores, weights?): number
```
- Default weights: `{ visual: 0.33, functional: 0.33, structural: 0.34 }`
- Returns `Σ(score×weight)` clamped to [0,1]

### parseSecretsSchema / DotenvResolver (secrets/)
```typescript
parseSecretsSchema(markdown: string): SecretsSchema
resolveSecrets(schema: SecretsSchema, resolver: SecretResolver): Promise<Record<string, string>>
```
- Parses first YAML block as secrets, block after `## Sources` heading as sources
- `DotenvResolver`: reads `.env` file line by line, handles quotes, returns `{}` for missing file
