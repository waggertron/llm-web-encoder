# LLM Web Encoder

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen)](https://github.com/weylinwagnon/llm-web-encoder)
[![Tests](https://img.shields.io/badge/tests-73%20passing-brightgreen)](https://github.com/weylinwagnon/llm-web-encoder)
[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![TypeScript](https://img.shields.io/badge/language-TypeScript-blue)](https://www.typescriptlang.org/)
[![pnpm](https://img.shields.io/badge/package_manager-pnpm-blue)](https://pnpm.io/)

An autoencoder-inspired tool that compresses any web application into a portable 4-file **latent space**, then reconstructs it using any LLM. Think of it as extracting the semantic essence of a codebase into LLM-readable markdown, then using that spec to rebuild the app in a new stack or provider.

[**Live Demo**](#) · [**Documentation**](#architecture) · [**Examples**](#examples)

---

## Table of Contents

- [The Big Idea](#the-big-idea)
- [The 4-File Format](#the-4-file-format)
- [Quick Start](#quick-start)
  - [Installation](#installation)
  - [Basic Commands](#basic-commands)
  - [Environment Setup](#environment-setup)
- [Core Pipeline](#core-pipeline)
- [Usage](#usage)
  - [CLI Reference](#cli-reference)
  - [Web UI](#web-ui)
  - [Adversarial Distillation](#adversarial-distillation)
  - [Quality Evaluation](#quality-evaluation)
- [Architecture](#architecture)
  - [Monorepo Structure](#monorepo-structure)
  - [Package Overview](#package-overview)
  - [Supported Providers](#supported-providers)
- [Examples](#examples)
- [Contributing](#contributing)
- [License](#license)

---

## The Big Idea

**LLM Web Encoder** solves a fundamental problem: how do you hand off a web application to an LLM (or migrate it to a new stack) when codebases are sprawling, interdependent, and context-window-hostile?

Our answer: **compress the app into 4 semantic markdown files**.

These files form a provider-neutral specification that any LLM can read. The encoder uses static analysis + LLM reasoning to extract:

- **Business logic, integrations, and rules** → `AGENTS.md`
- **UI components, routing, and layout** → `DESIGN.md`
- **Data models and seed data** → `CONTENT.md`
- **Configuration and secrets** → `SECRETS.md`

The result is portable: encode once, decode into React, Vue, Django, Rails, or any framework. Compare encoding fidelity across Claude, GPT-4, and Ollama. Inspect every step of the encoding process.

**Use cases:**

- **LLM-powered app modification** — An agent reads the 4 files and can patch, extend, or refactor your app
- **Multi-provider comparison** — See which LLM provider encodes/decodes your app most faithfully
- **Stack migration** — Encode in Node.js, decode into Python + FastAPI (or vice versa)
- **Documentation as code** — The 4 files serve as living, LLM-verified documentation of your app
- **Adversarial testing** — Use multi-provider distillation to harden your app's specification

---

## The 4-File Format

Each file is human-readable markdown with embedded YAML for structured data. This keeps files scannable, editable, and portable across LLM providers.

| File | Layer | Contains |
|------|-------|----------|
| **`AGENTS.md`** | Logic & Behavior | Business logic, API endpoints, auth rules, state management, data validation, external integrations, background jobs, error handling |
| **`DESIGN.md`** | Presentation | Component hierarchy, routing/navigation map, layout patterns, styling system, component states, responsive breakpoints, animations |
| **`CONTENT.md`** | Data & Copy | Data models/schemas (YAML), database structure, seed/example data, user-facing text and labels |
| **`SECRETS.md`** | Configuration | Secret key names, descriptions, types, owning service, placeholder values (never real values). Declares secret sources (`.env`, AWS Secrets Manager, Vault, 1Password) |

### Example: AGENTS.md

```markdown
# AGENTS.md

## API Endpoints

### POST /api/auth/login
- **Purpose**: Authenticate user with email and password
- **Auth**: None (public endpoint)
- **Request body**:
  - `email` (string, required): User email
  - `password` (string, required): User password
- **Response** (200): `{ token, user: { id, email, name } }`
- **Errors**: 401 Invalid credentials, 404 User not found
- **Integration**: Calls `hashPassword()`, validates against `users` table

### POST /api/posts
- **Purpose**: Create a new post
- **Auth**: JWT required (role: user)
- **Request body**:
  - `title` (string, required): Post title
  - `content` (string, required): Post body
- **Response** (201): `{ id, title, content, authorId, createdAt }`
```

### Example: DESIGN.md

```markdown
# DESIGN.md

## Component Hierarchy

```
<App>
  <Header>
    <Nav>
      <Logo />
      <NavLink />
    </Nav>
    <AuthWidget />
  </Header>
  <MainContent>
    <Sidebar />
    <PageContent />
  </MainContent>
  <Footer />
```

## Routing

| Route | Component | Auth | Params |
|-------|-----------|------|--------|
| `/` | HomePage | Public | — |
| `/posts` | PostsList | Public | `?sort=date&page=1` |
| `/posts/:id` | PostDetail | Public | `id` (UUID) |
| `/dashboard` | Dashboard | JWT | — |

## Responsive Breakpoints

- **Mobile** (< 640px): Single column, hamburger menu
- **Tablet** (640px–1024px): Two-column layout
- **Desktop** (> 1024px): Three-column layout
```

### Example: CONTENT.md

```markdown
# CONTENT.md

## Data Models

\```yaml
User:
  id: uuid
  email: string (unique)
  passwordHash: string
  name: string
  createdAt: timestamp
  updatedAt: timestamp

Post:
  id: uuid
  title: string (max 200 chars)
  content: string
  authorId: uuid (FK → User.id)
  createdAt: timestamp
  updatedAt: timestamp
\```

## Seed Data

\```yaml
users:
  - id: "00000000-0000-0000-0000-000000000001"
    email: "alice@example.com"
    name: "Alice"

posts:
  - id: "10000000-0000-0000-0000-000000000001"
    title: "Getting Started"
    authorId: "00000000-0000-0000-0000-000000000001"
    content: "Welcome to our blog!"
\```

## UI Copy

### Homepage
- **Hero Headline**: "Share your thoughts with the world"
- **CTA Button**: "Get Started Free"
- **Subheading**: "Fast, simple, no ads."
```

### Example: SECRETS.md

```markdown
# SECRETS.md

## Secret Keys

\```yaml
DATABASE_URL:
  description: "PostgreSQL connection string"
  type: "string"
  required: true
  service: "database"
  example: "postgres://user:pass@localhost:5432/app_dev"

JWT_SECRET:
  description: "Secret key for signing JWT tokens"
  type: "string"
  required: true
  service: "auth"
  length: "32+ bytes"

STRIPE_SECRET_KEY:
  description: "Stripe API secret key for payments"
  type: "string"
  required: true
  service: "payments"
  example: "sk_test_..."
\```

## Secret Sources

| Environment | Provider | Location |
|-------------|----------|----------|
| Development | `.env.local` | Local file |
| Production | AWS Secrets Manager | `llm-web-encoder/prod` |
| Staging | `.env.staging` | Git-ignored file |
```

---

## Quick Start

### Installation

**Prerequisites:** Node.js 18+ and pnpm

```bash
# Clone the repository
git clone https://github.com/weylinwagnon/llm-web-encoder.git
cd llm-web-encoder

# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run tests (73 tests total)
pnpm test
```

### Environment Setup

Set your LLM provider API keys:

```bash
# Anthropic Claude (default)
export ANTHROPIC_API_KEY=sk-ant-...

# OpenAI GPT
export OPENAI_API_KEY=sk-...

# Ollama (local, no key needed)
# Just ensure ollama is running at localhost:11434
```

### Basic Commands

```bash
# Encode a project into 4 files
pnpm --filter @llm-web-encoder/cli -- encode ./my-app --provider anthropic

# Decode the 4 files back into a project
pnpm --filter @llm-web-encoder/cli -- decode ./my-app-encoded --provider anthropic

# Compare encoding fidelity across providers
pnpm --filter @llm-web-encoder/cli -- compare ./my-app --providers anthropic,openai

# Start the web UI (Next.js dev server)
pnpm --filter @llm-web-encoder/web dev
# Open http://localhost:3000
```

---

## Core Pipeline

The full encode→decode→evaluate flow uses adversarial distillation to harden the encoded output:

```
┌─────────────────────────────────────────────────────────────────┐
│                        Original Application                     │
│                 (React/Vue/Django/Rails/etc.)                   │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                     STATIC ANALYZER                             │
│   • File role classification (route, component, config, etc.)  │
│   • Dependency graph extraction                                │
│   • Framework detection (React, Vue, Django, Rails)            │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ▼
         ┌─────────────────────────────────────────┐
         │   ENCODER PASS (LLM)                    │
         │ Generates draft AGENTS.md, DESIGN.md,  │
         │ CONTENT.md, SECRETS.md                 │
         └────────────┬────────────────────────────┘
                      │
                      ▼
         ┌─────────────────────────────────────────┐
         │   CRITIC PASS (LLM)                     │
         │ Reviews each file for gaps, ambiguity,  │
         │ missing logic, cross-file consistency   │
         └────────────┬────────────────────────────┘
                      │
                      ▼
         ┌─────────────────────────────────────────┐
         │   DISTILLATION PASS (LLM)               │
         │ Synthesizes draft + critique feedback   │
         │ into hardened final 4 files             │
         └────────────┬────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│              ENCODED 4 FILES (Latent Space)                    │
│         ┌──────────────────────────────────────┐              │
│         │ AGENTS.md   DESIGN.md                │              │
│         │ CONTENT.md  SECRETS.md               │              │
│         └──────────────────────────────────────┘              │
│              (LLM-readable, provider-neutral)                 │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ▼
         ┌─────────────────────────────────────────┐
         │   DECODER PASS (LLM)                    │
         │ Reads 4 files, generates new codebase  │
         │ in target framework/language            │
         └────────────┬────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│              RECONSTRUCTED APPLICATION                         │
│           (React/Vue/Django/Rails/etc.)                        │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ▼
    ┌──────────────────────────────────────────────────┐
    │    QUALITY EVALUATION                            │
    │  • Visual fidelity (Playwright screenshot diff)  │
    │  • Functional fidelity (smoke tests)             │
    │  • Structural fidelity (AST comparison)          │
    │  → Composite score (0–1)                         │
    └──────────────────────────────────────────────────┘
```

---

## Usage

### CLI Reference

#### `encode` — Project → 4 Files

```bash
llm-web-encoder encode <path> [options]

Options:
  --provider <provider>       LLM provider: anthropic|openai|ollama (default: anthropic)
  --model <model>            Model name (default: claude-sonnet-4-6 for Anthropic)
  --out <dir>                Output directory for 4 files (default: ./encoded)
  --critic-provider <p>      Use different provider for critic pass (default: same as encoder)
  --config <file>            Path to config JSON (distillation weights, etc.)
```

**Example:**

```bash
# Encode using Anthropic Claude
llm-web-encoder encode ./my-nextjs-app --provider anthropic --out ./encoded

# Output:
# ✓ Analyzed 127 files
# ✓ Encoder pass (Claude): 4 files drafted
# ✓ Critic pass (Claude): reviewed for gaps
# ✓ Distillation pass (Claude): hardened output
# ✓ Saved AGENTS.md, DESIGN.md, CONTENT.md, SECRETS.md to ./encoded
```

The encoder outputs a manifest file (`encode.manifest.json`) with metadata about the encoding process, including model versions, token usage, and distillation artifacts (draft, critique, final).

#### `decode` — 4 Files → Project

```bash
llm-web-encoder decode <path> [options]

Options:
  --provider <provider>       LLM provider: anthropic|openai|ollama (default: anthropic)
  --model <model>            Model name
  --out <dir>                Output directory for reconstructed project
  --stack <stack>            Target stack (optional: "react", "vue", "django", "rails", etc.)
  --secrets-source <source>  Secret resolution: dotenv|aws|vault|1password (default: dotenv)
  --secrets-file <path>      Path to .env file for secret resolution
```

**Example:**

```bash
# Decode into React + TypeScript
llm-web-encoder decode ./encoded --provider anthropic --stack "react-typescript" --out ./decoded-app

# Output:
# ✓ Read 4 files from ./encoded
# ✓ Decoder pass (Claude): generating codebase
# ✓ Resolved 8 secrets from .env.local
# ✓ Generated 42 files in ./decoded-app
# ✓ Project structure:
#   ├── pages/
#   ├── components/
#   ├── lib/
#   ├── styles/
#   └── package.json
```

#### `compare` — Encoding Fidelity Across Providers

```bash
llm-web-encoder compare <path> [options]

Options:
  --providers <p1,p2,p3>     Comma-separated: anthropic,openai,ollama
  --out <dir>                Output directory for comparison report
  --evaluate                 Run quality evaluation (requires running apps)
```

**Example:**

```bash
llm-web-encoder compare ./my-app --providers anthropic,openai --out ./compare-results --evaluate

# Output:
# Comparing across 2 providers...
#
# ANTHROPIC (claude-sonnet-4-6)
#   Encoder: 3.2 tokens/file
#   Distilled files: AGENTS.md (4.1K), DESIGN.md (2.8K), CONTENT.md (5.2K), SECRETS.md (1.1K)
#   Quality Score: 0.87 (visual: 0.85, functional: 0.89, structural: 0.87)
#
# OPENAI (gpt-4o)
#   Encoder: 2.8 tokens/file
#   Distilled files: AGENTS.md (3.9K), DESIGN.md (2.6K), CONTENT.md (4.8K), SECRETS.md (1.0K)
#   Quality Score: 0.84 (visual: 0.82, functional: 0.86, structural: 0.84)
#
# Winner: ANTHROPIC (by fidelity, 3% higher structural score)
```

### Web UI

Start the Next.js dev server:

```bash
pnpm --filter @llm-web-encoder/web dev
# Open http://localhost:3000
```

**Features:**

- **Upload & Encode** — Choose a local project, upload project files, or paste a GitHub URL; watch the encoding pipeline in real-time
- **View 4 Files** — Browse AGENTS.md, DESIGN.md, CONTENT.md, SECRETS.md with syntax highlighting; toggle between draft and distilled versions
- **Decode** — Specify target framework/language, download reconstructed codebase as ZIP
- **Compare Providers** — Side-by-side encoding results (Claude vs GPT vs Ollama); visual diff of files; quality score comparison
- **Inspect Artifacts** — View intermediate artifacts: encoder draft, critic notes, distillation feedback

### Adversarial Distillation

By default, the encoder uses a 3-pass pipeline to harden the 4 files:

1. **Encoder pass** — Primary LLM reads the project, generates draft 4 files
2. **Critic pass** — Same or different LLM reviews each file for: missing logic, ambiguous descriptions, incomplete schemas, cross-file gaps
3. **Distillation pass** — LLM synthesizes encoder output + critic feedback into final 4 files

**Configure multi-provider distillation:**

```bash
# Use Claude to encode, GPT to critique, Claude to distill
llm-web-encoder encode ./my-app \
  --provider anthropic \
  --critic-provider openai \
  --out ./encoded
```

All intermediate artifacts (draft, critique, distilled) are saved in the output directory for inspection and debugging.

### Quality Evaluation

After decoding, scores reconstruction fidelity across 3 dimensions:

#### Visual Fidelity (0–1)

Uses Playwright to screenshot key routes of both original and reconstructed apps, then compares pixel-by-pixel:

```bash
# Requires both apps running
llm-web-encoder evaluate ./my-app ./decoded-app \
  --original-url http://localhost:3000 \
  --reconstructed-url http://localhost:3001 \
  --routes "/,/dashboard,/posts"
```

#### Functional Fidelity (0–1)

Extracts user workflows from the original app, generates smoke tests, and runs them against the reconstructed app. Pass rate = functional score.

#### Structural Fidelity (0–1)

Parses both codebases into ASTs; compares component tree, data model shape, and route structure. Similarity score based on structural overlap.

#### Composite Score

```
fidelity = (visual × 0.33) + (functional × 0.33) + (structural × 0.34)
```

Weights are configurable via `--weights "0.25,0.35,0.40"`.

---

## Architecture

### Monorepo Structure

```
llm-web-encoder/
├── packages/
│   ├── core/          TypeScript library (encoder, decoder, distiller, evaluator)
│   ├── cli/           Command-line interface (commander)
│   └── web/           Next.js 14 web UI
├── docs/
│   └── plans/         Design documents and planning
├── pnpm-workspace.yaml
├── tsconfig.json
└── README.md (this file)
```

### Package Overview

#### `@llm-web-encoder/core`

Pure TypeScript library with no side effects (except file I/O). Exports:

- **Adapters** — `createAdapter(config)` returns an `LLMAdapter` for Anthropic, OpenAI, or Ollama
- **Analyzer** — `analyzeProject(path)` → `ProjectMap` with file roles and dependency graph
- **Encoder** — `encodeProject(map, adapter)` → draft 4 files
- **Distiller** — `distillProject(map, adapters)` → hardened 4 files + artifacts
- **Decoder** — `decodeFiles(files, adapter)` → reconstructed file tree
- **Evaluator** — `evaluateStructural()`, `captureVisualScore()`, `evaluateFunctional()` → quality scores
- **Secrets** — `resolveSecrets(secretsFile, source)` → real secret values from various sources

**Size:** ~1.2 MB compiled, 73 passing tests

#### `@llm-web-encoder/cli`

Thin CLI shell built with `commander` and `chalk`. Commands:

- `encode <path>` — Entry point to `core.encodeProject()`
- `decode <path>` — Entry point to `core.decodeFiles()`
- `compare <path>` — Orchestrates encode/decode across multiple providers
- `evaluate <original> <reconstructed>` — Runs quality metrics

**Size:** ~400 KB compiled

#### `@llm-web-encoder/web`

Next.js 14 App Router web UI. Pages:

- `/` — Mode selector (encode / decode / compare)
- `/encode` — Upload project, view 4 files with draft/final toggle, download
- `/decode` — Paste 4 files, generate codebase, download as ZIP
- `/compare` — Select providers, compare encoding results side-by-side
- `/artifacts` — Inspect intermediate artifacts from distillation pipeline

**Tech:** React 18, TypeScript, CSS Modules, Playwright (client-side)

**Size:** ~2.1 MB compiled

### Supported Providers

| Provider | Model | Key Required |
|----------|-------|--------------|
| **Anthropic** | `claude-sonnet-4-6` (default) | `ANTHROPIC_API_KEY` |
| **OpenAI** | `gpt-4o` (default) | `OPENAI_API_KEY` |
| **Ollama** | `llama3` (default) | None (local) |

All three implement the same `LLMAdapter` interface. The 4-file format is provider-agnostic, so you can encode with one provider and decode with another.

---

## Examples

### Example 1: Encode a Next.js App, Decode into Django

```bash
# Step 1: Encode the Next.js app using Claude
llm-web-encoder encode ./my-nextjs-app --provider anthropic --out ./encoded

# Step 2: Decode into Django using the same Claude
llm-web-encoder decode ./encoded --provider anthropic --stack django --out ./my-django-app

# Step 3: Inspect the encoded specification
cat ./encoded/AGENTS.md      # Django-agnostic business logic
cat ./encoded/DESIGN.md       # UI routing, layout
cat ./encoded/CONTENT.md      # Data models
cat ./encoded/SECRETS.md      # Configuration
```

### Example 2: Compare Encoding Fidelity

```bash
# Encode the same app with Claude, GPT, and Ollama
llm-web-encoder compare ./my-app \
  --providers anthropic,openai,ollama \
  --out ./compare-results \
  --evaluate

# Compare the results
cat ./compare-results/summary.json
# {
#   "anthropic": { "score": 0.87, "size_bytes": 18240 },
#   "openai": { "score": 0.84, "size_bytes": 17890 },
#   "ollama": { "score": 0.71, "size_bytes": 16500 }
# }
```

### Example 3: Adversarial Distillation

```bash
# Use Claude to encode, GPT to critique (adversarial challenge)
llm-web-encoder encode ./my-app \
  --provider anthropic \
  --critic-provider openai \
  --out ./encoded

# Inspect the critic feedback
cat ./encoded/encode.manifest.json
# {
#   "passes": {
#     "encoder": { ... },
#     "critic": {
#       "provider": "openai",
#       "feedback": {
#         "AGENTS.md": "Missing error handling for rate limits...",
#         "DESIGN.md": "Component lifecycle not fully specified...",
#         ...
#       }
#     },
#     "distiller": { ... }
#   }
# }
```

### Example 4: Resolve Secrets at Decode Time

```bash
# The 4 files contain only secret key names, never values
cat ./encoded/SECRETS.md
# DATABASE_URL: <secret>
# JWT_SECRET: <secret>

# Decode and resolve secrets from AWS Secrets Manager
llm-web-encoder decode ./encoded \
  --provider anthropic \
  --out ./my-app \
  --secrets-source aws \
  --secrets-region us-east-1

# Real values are fetched from AWS and injected into .env
```

---

## Contributing

We welcome contributions! Please follow these steps:

1. **Fork and clone** the repository
2. **Create a feature branch** from `main`
3. **Write tests first** (TDD) — all code must have passing tests
4. **Run the test suite** before submitting:
   ```bash
   pnpm test
   pnpm lint
   ```
5. **Submit a pull request** with a clear description of the changes

### Development Setup

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run tests in watch mode
pnpm --filter @llm-web-encoder/core test:watch
pnpm --filter @llm-web-encoder/cli test:watch
pnpm --filter @llm-web-encoder/web test:watch

# Run linter
pnpm lint
```

### Architecture Guidelines

- **Keep core library pure** — no side effects except file I/O in dedicated modules
- **Provider-agnostic format** — the 4 files must work with any LLM provider
- **Pluggable adapters** — new LLM providers are simple: implement `LLMAdapter` interface
- **Test everything** — all encoder, decoder, and evaluator logic must be unit tested
- **Document with AGENTS.md/DESIGN.md** — every package maintains its own 4-file spec

### Dogfooding

Every package in this repo maintains its own `AGENTS.md`, `DESIGN.md`, `CONTENT.md`, and `SECRETS.md` files. The project encodes itself! Use these as reference examples.

---

## License

MIT License — see [LICENSE](LICENSE) for details.

**Summary:** You are free to use, modify, and distribute this software for commercial and private purposes, provided that you include the original license notice.

---

## Acknowledgments

Built with:

- **TypeScript/Node.js** — Type-safe, performant runtime
- **Anthropic Claude** — Default primary LLM
- **OpenAI GPT** — Multi-provider support
- **Ollama** — Local LLM option
- **Playwright** — Browser automation for visual evaluation
- **pixelmatch** — Fast, accurate pixel-diff comparison
- **ts-morph / @babel/parser** — Framework-agnostic AST parsing
- **Next.js 14** — Modern React web UI

---

**Questions or feedback?** Open an issue on GitHub or contact the maintainers.

**Ready to encode your app?** Start with `pnpm install && pnpm build && pnpm --filter @llm-web-encoder/cli -- encode ./my-app`.
