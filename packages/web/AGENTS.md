# AGENTS.md — LLM Web Encoder: Web UI

## Application Purpose

Next.js 14 App Router web application providing a browser interface for encoding and decoding web projects via the `@llm-web-encoder/core` library. Three core operations: encode (project → 4 files), decode (4 files → project), compare (encode+decode across multiple LLM providers and score fidelity).

## Architecture

- **Framework**: Next.js 14 App Router (React Server Components + Client Components)
- **Package**: `@llm-web-encoder/web` in the monorepo
- **Core dependency**: `@llm-web-encoder/core` for all encode/decode/distill/evaluate logic
- **Job system**: In-memory `Map<string, Job>` in `src/lib/jobs.ts` — ephemeral, process-scoped

## API Routes

### POST /api/encode
- **Input**: `{ projectPath: string, provider: string, model?: string, apiKey?: string }`
- **Logic**: Creates job → fires async `analyzeProject` → `distillProject` (3-pass adversarial) → stores `DistillerArtifacts` on job
- **Output**: `{ jobId: string }` — client polls `/api/job/[id]`

### POST /api/decode
- **Input**: `{ files: EncodedFiles, provider: string, model?: string, stack?: string }`
- **Logic**: Creates job → fires async `decodeFiles` → stores `FileTree` on job
- **Output**: `{ jobId: string }`

### POST /api/compare
- **Input**: `{ projectPath: string, providers: string[], model?: string }`
- **Logic**: Creates job → fires async pipeline per provider in parallel: `analyzeProject` → `distillProject` → `decodeFiles` → `reviewFidelity` + `evaluateStructural` → stores `CompareResult[]`
- **Output**: `{ jobId: string }`

### GET /api/job/[id]
- **Logic**: Reads job from in-memory Map, returns full job object including status and artifacts
- **Polling**: Clients poll every 1500ms until status is `done` or `error`

## Job Lifecycle

```
pending → running → done | error
```

Jobs are created synchronously, then processed async in fire-and-forget closures. No queue, no persistence, no retries.

## State Management

- All state is client-side React (`useState`) — no global store
- Job polling uses `useEffect` + `setTimeout` recursion
- No auth, no sessions, no user state

## Navigation

```
/ (home)
  → /encode/[jobId]   (encode result + draft/distilled diff + decode button)
  → /decode/[jobId]   (file tree browser + content viewer)
  → /compare/[jobId]  (score table + critique cards + side-by-side file diff)
```

## Error Handling

- API routes return `{ error: string }` with 4xx status for validation failures
- Async job errors are caught and stored on job as `{ status: 'error', error: string }`
- Client displays error state when job status is `error`
- Unparseable LLM responses in core return empty FileTree — decoder reports 0 files
