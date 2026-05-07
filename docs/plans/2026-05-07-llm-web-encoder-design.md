# LLM Web Encoder — Design Document

**Date:** 2026-05-07

## Overview

An autoencoder-inspired tool that converts any web application (frontend, backend, logic) into a portable 4-file scaffold, and reconstructs it back as faithfully as possible. The 4 files form a provider-neutral, LLM-readable spec. A hybrid static analysis + LLM encoding pipeline produces the files; an adversarial distillation step hardens them; a multi-dimensional evaluator scores reconstruction fidelity.

Primary use cases:
- **LLM consumption** — an agent reads 4 files and can reconstruct or modify the app
- **Portability/migration** — encode app A, decode into a new stack or different architecture

---

## The 4-File Format

Each file uses consistent Markdown with embedded YAML blocks for structured data. This keeps all files human-readable, LLM-parseable, and portable across providers.

| File | Layer | Contains |
|------|-------|----------|
| `AGENTS.md` | Logic/behavior | Business logic, API endpoints, auth rules, state management, data validation, external integrations, background jobs |
| `DESIGN.md` | Presentation | Component hierarchy, routing/nav map, layout, styling system, component states, responsive breakpoints, animations |
| `CONTENT.md` | Data | Data models/schemas (YAML blocks), database structure, seed/example data, user-facing copy and text |
| `SECRETS.md` | Config | Secret key names, descriptions, types, owning service, placeholder values — never real values. Includes a `sources` section declaring where to resolve actual values (`.env`, AWS Secrets Manager, Vault, 1Password) |

### Example `CONTENT.md` structure

```markdown
## Data Models

\```yaml
User:
  id: uuid
  email: string
  created_at: timestamp
\```

## Seed Data

\```yaml
users:
  - id: 1
    email: example@example.com
\```

## Copy

### Homepage
- headline: "Welcome to the app"
- cta: "Get started"
```

### Example `SECRETS.md` structure

```markdown
## Secrets

\```yaml
DATABASE_URL:
  description: PostgreSQL connection string
  required: true
  service: database
  example: postgres://user:pass@host:5432/db

STRIPE_SECRET_KEY:
  description: Stripe API secret key
  required: true
  service: payments
  example: sk_test_...
\```

## Sources

\```yaml
local: .env
production: aws-secrets-manager
\```
```

---

## Architecture

### Package Structure

```
llm-web-encoder/
  packages/
    core/        # encoder, decoder, evaluator, LLM adapters, secret resolvers
    cli/         # CLI shell
    web/         # Next.js web UI
```

### Three Layers

**1. Core Library** (`packages/core`)

- **Static Analyzer** — walks a project tree, identifies file roles (route, component, model, migration, config, etc.) using path/extension heuristics and import graph analysis. Framework-agnostic.
- **LLM Adapter** — provider-agnostic interface with pluggable backends (Anthropic, OpenAI, Gemini, Ollama, etc.). Each provider implements a common `LLMAdapter` interface.
- **Encoder** — static analyzer maps structure; LLM annotates semantics and intent into the 4 files.
- **Decoder** — reads 4 files, LLM generates a new codebase scaffold.
- **Adversarial Distiller** — multi-pass pipeline that hardens encoded output (see below).
- **Quality Evaluator** — visual, functional, and structural scoring of reconstructed app vs original.
- **Secret Resolvers** — pluggable adapters: `dotenv`, AWS Secrets Manager, Vault, 1Password.

**2. CLI** (`packages/cli`)

```
encode <path>           # project → 4 files
decode <path>           # 4 files → project
compare <path>          # encode+decode across multiple providers, score each
```

**3. Web UI** (`packages/web`) — Next.js App Router

- Upload project or paste repo URL
- View and edit the 4 generated files
- Decode back to a project
- Side-by-side provider comparison with diff viewer
- Full intermediate artifact inspection (encoder draft, critic notes, distilled output)

---

## Adversarial Distillation Pipeline

Hardens the encoded 4 files before they are used for decoding.

### Default flow (same provider, different prompts)

1. **Encoder pass** — LLM + encoder system prompt reads the project, generates draft 4 files
2. **Critic pass** — same LLM + critic system prompt reviews each file for: missing logic, ambiguous descriptions, incomplete schemas, cross-file gaps
3. **Distillation pass** — LLM + distiller prompt synthesizes encoder output + critic feedback → final 4 files
4. **Quality score** — evaluator runs on the distilled output

### Multi-provider flow (configurable)

- Encoder: Provider A
- Critic: Provider B (different provider challenges assumptions)
- Distiller: Provider A or C (configurable)

The critic is always a different provider by default in multi-provider mode, ensuring genuine adversarial perspective. All intermediate artifacts (draft, critique, distilled) are saved for inspection.

---

## Quality Evaluation

Scores how faithfully the reconstructed app matches the original across 3 dimensions.

### Visual (screenshot diff)
- Spin up original and reconstructed app via Playwright (headless)
- Screenshot key routes
- Pixel diff per route using `pixelmatch`
- Aggregate visual fidelity score

### Functional (behavior)
- Static analysis extracts user flows from original (routes, forms, interactions)
- LLM generates smoke tests from those flows
- Run smoke tests against reconstructed app
- Pass rate = functional fidelity score

### Structural (code diff)
- Parse both codebases into ASTs
- Compare component tree, data model shape, route structure
- Similarity score based on structural overlap (not line-by-line diff)

### Composite Score

```
fidelity = (visual × 0.33) + (functional × 0.33) + (structural × 0.34)
```

Weights are configurable. Score is shown in CLI output and web UI, and used for cross-provider comparison to rank which provider encodes/decodes most faithfully.

---

## Tech Stack

| Concern | Choice | Reason |
|---------|--------|--------|
| Core + CLI language | TypeScript/Node.js | Best ecosystem for file system tooling, AST parsing, web tooling |
| JS/TS AST parsing | `ts-morph`, `@babel/parser` | Framework-agnostic JS/TS analysis |
| CLI framework | `commander` | Lightweight, well-maintained |
| Web UI | Next.js (App Router) | Shares TS with core, API routes for server-side jobs |
| Headless browser | Playwright | Screenshot capture + smoke test runner |
| Pixel diff | `pixelmatch` | Fast, accurate visual comparison |
| Secret sources | `dotenv` + official provider SDKs | Pluggable adapter pattern |

---

## Key Design Principles

- **Provider-neutral format** — the 4 files must be decodable by any LLM provider, not tuned to one
- **Framework-agnostic analysis** — static analyzer uses heuristics that work across React, Vue, Django, Rails, etc.
- **YAGNI** — no features beyond encode, decode, compare, and distill in v1
- **Pluggable everything** — LLM providers, secret sources, and evaluator weights are all configurable
- **Artifacts preserved** — every intermediate step (draft, critique, distilled) is saved so the encoding process is fully inspectable
