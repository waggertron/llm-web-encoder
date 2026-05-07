# CONTENT.md — LLM Web Encoder: Web UI

## Data Models

```yaml
JobStatus:
  type: enum
  values: [pending, running, done, error]

EncodeJob:
  id: string              # random 8-char alphanumeric
  type: "encode"
  status: JobStatus
  provider: string
  createdAt: number       # Unix ms timestamp
  artifacts?: DistillerArtifacts
  error?: string

DecodeJob:
  id: string
  type: "decode"
  status: JobStatus
  provider: string
  createdAt: number
  files?: FileTree        # Record<relativePath, fileContent>
  error?: string

CompareJob:
  id: string
  type: "compare"
  status: JobStatus
  providers: string[]
  createdAt: number
  results?: CompareResult[]
  error?: string

CompareResult:
  provider: string
  artifacts: DistillerArtifacts
  decoded: FileTree
  fidelity: FidelityReport
  structural: number      # 0.0–1.0

DistillerArtifacts:
  draft: EncodedFiles
  critique: Record<agents|design|content|secrets, string>
  final: EncodedFiles

EncodedFiles:
  agents: string          # AGENTS.md content
  design: string          # DESIGN.md content
  content: string         # CONTENT.md content
  secrets: string         # SECRETS.md content

FidelityReport:
  critique: string
  preserved: string[]
  lost: string[]
  changed: string[]
  score: number           # 0.0–1.0

FileTree:
  type: Record<string, string>
  description: "relative file path → file content"
```

## Runtime State

```yaml
jobs_store:
  type: "Map<string, Job>"
  scope: "process-local — lost on server restart"
  persistence: none
  note: "Suitable for dev/demo. Production would use Redis or a database."
```

## UI Copy

### Home Page

```yaml
hero:
  eyebrow: "Signal Processing System"
  title_line1: "LLM WEB"
  title_line2: "ENCODER"   # rendered in cyan
  description: >
    Compress any web application into a portable 4-file scaffold — then reconstruct it with any LLM.
    Adversarial distillation hardens the output. Cross-provider comparison scores fidelity.

mode_tabs:
  encode: "→ Encode"
  decode: "← Decode"
  compare: "⇄ Compare"

ctas:
  encode: "▶ ENCODE PROJECT"
  decode: "▶ DECODE FILES"
  compare: "▶ RUN COMPARISON"

file_explainer:
  - file: AGENTS.md
    role: "Logic layer"
    desc: "Business logic, API behavior, auth rules, state management"
  - file: DESIGN.md
    role: "Presentation layer"
    desc: "Component hierarchy, routing, layout, styles, responsive behavior"
  - file: CONTENT.md
    role: "Data layer"
    desc: "Schemas, seed data, user-facing copy — markdown with embedded YAML"
  - file: SECRETS.md
    role: "Config layer"
    desc: "Secret key structure and source resolution. Never stores real values."

fields:
  project_path:
    label: "Project Path"
    placeholder: "/absolute/path/to/your/project"
    hint: "Absolute path to the project directory on this machine."
  provider_label: "Provider"
  providers_label: "Providers to Compare"
```

### Encode Result Page

```yaml
loading:
  icon: "◈"
  label: "Encoding project with adversarial distillation..."
  sublabel: "Pass 1: Encode → Pass 2: Critique → Pass 3: Distill"

error:
  heading: "ENCODE FAILED"

tabs: [AGENTS.md, DESIGN.md, CONTENT.md, SECRETS.md]
draft_toggle: "Show draft"
download_btn: "↓ Download"
decode_cta: "▶ Decode back"
```

### Decode Result Page

```yaml
loading:
  icon: "◈"
  label: "Decoding scaffold to project files..."

sidebar_label: "File Tree"
```

### Compare Result Page

```yaml
loading:
  icon: "◈"
  label: "Running encode → distill → decode → review across {n} providers..."

scores_heading: "Fidelity Scores"
score_dimensions: [Structural, LLM Fidelity]
lost_label: "LOST"
```

## Providers

```yaml
supported_providers:
  - id: anthropic
    default_model: claude-sonnet-4-6
    api_key_env: ANTHROPIC_API_KEY
  - id: openai
    default_model: gpt-4o
    api_key_env: OPENAI_API_KEY
  - id: ollama
    default_model: llama3
    api_key_env: null
    note: "No API key required. Uses baseUrl defaulting to http://localhost:11434"
```
