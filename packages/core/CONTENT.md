# CONTENT.md — @llm-web-encoder/core

## Type Definitions

```yaml
LLMConfig:
  provider: string         # "anthropic" | "openai" | "ollama"
  model: string            # model identifier
  apiKey?: string          # optional; falls back to env var
  baseUrl?: string         # for ollama; defaults to http://localhost:11434

EncodedFiles:
  agents: string           # AGENTS.md content
  design: string           # DESIGN.md content
  content: string          # CONTENT.md content
  secrets: string          # SECRETS.md content

FileRole:
  values: [route, component, model, migration, config, style, test, other]

ProjectFile:
  path: string             # absolute path
  role: FileRole
  content: string          # utf-8 file content (empty string on read error)

ProjectMap:
  root: string             # absolute project root
  files: ProjectFile[]

FileTree:
  type: Record<string, string>
  note: "relative path → file content"

DistillerAdapters:
  encoder: LLMAdapter
  critic: LLMAdapter
  distiller: LLMAdapter

DistillerArtifacts:
  draft: EncodedFiles
  critique: Record<"agents"|"design"|"content"|"secrets", string>
  final: EncodedFiles

FidelityReport:
  critique: string
  preserved: string[]
  lost: string[]
  changed: string[]
  score: number            # 0.0–1.0

QualityScore:
  visual: number           # 0.0–1.0, from Playwright pixel diff
  functional: number       # 0.0–1.0, from smoke test pass rate
  structural: number       # 0.0–1.0, from file/content overlap
  composite: number        # weighted average

QualityWeights:
  visual: number           # default 0.33
  functional: number       # default 0.33
  structural: number       # default 0.34

SecretDefinition:
  description: string
  required: boolean
  service: string
  example: string

SecretsSchema:
  secrets: Record<string, SecretDefinition>
  sources: Record<string, string>   # e.g. { local: ".env", production: "aws-secrets-manager" }
```

## Prompt System Prompts

```yaml
AGENTS_SYSTEM: >
  You are an expert software architect. Analyze the provided web application source code and produce an AGENTS.md file.
  [documents logic/behavior layer exhaustively]

DESIGN_SYSTEM: >
  You are an expert frontend architect. Analyze the provided web application source code and produce a DESIGN.md file.
  [documents presentation layer exhaustively]

CONTENT_SYSTEM: >
  You are an expert data architect. Analyze the provided web application source code and produce a CONTENT.md file.
  [documents data layer with embedded YAML blocks]

SECRETS_SYSTEM: >
  You are an expert DevOps engineer. Analyze the provided web application source code and produce a SECRETS.md file.
  [documents secrets structure — NEVER real values]

CRITIC_SYSTEM: >
  You are an expert code reviewer and software architect.
  Find: missing logic, ambiguous descriptions, incomplete schemas, cross-file gaps.

DISTILLER_SYSTEM: >
  You are an expert software architect and technical writer.
  Synthesize draft + critique into a final, improved specification.

FIDELITY_SYSTEM: >
  You are an expert software engineer performing a fidelity audit.
  Output JSON: { critique, preserved[], lost[], changed[], score: 0.0–1.0 }

DECODER_SYSTEM: >
  You are an expert software engineer.
  Output a JSON object: { "path/to/file": "content", ... }
```

## Classification Heuristics

```yaml
test:
  patterns: [".test.", ".spec.", "__tests__", "__snapshots__"]
style:
  extensions: [.css, .scss, .sass, .less, .styl]
config:
  patterns: [*.config.ts/js, .env*, tsconfig*, *.yaml, *.json, *.toml]
migration:
  dirs: [migrations/, migrate/, db/migrate/]
  filename_patterns: [/^\d{4,}/, /^V\d+__/, /(create|alter|drop).*\.(sql|ts|js)/i]
model:
  dirs: [models/, entities/, schemas/, domain/]
route:
  dirs: [pages/, app/, routes/, views/, controllers/]
component:
  dirs: [components/, ui/, widgets/]
other: fallback
```
