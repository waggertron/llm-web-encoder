# CONTENT.md — @llm-web-encoder/cli

## CLI Help Text

```yaml
program:
  name: llm-web-encoder
  description: "Encode and decode web apps to/from a portable 4-file scaffold"
  version: 0.0.1

encode:
  description: "Encode a web project into AGENTS.md, DESIGN.md, CONTENT.md, SECRETS.md"
  options:
    --provider: "LLM provider (anthropic|openai|ollama) [default: anthropic]"
    --model: "Model name"
    --api-key: "API key (defaults to env var)"
    --out: "Output directory [default: .]"

decode:
  description: "Decode a 4-file scaffold directory into a project"
  options:
    --provider: "LLM provider [default: anthropic]"
    --model: "Model name"
    --api-key: "API key"
    --stack: "Target stack hint (e.g. \"Next.js + Prisma\")"
    --out: "Output directory [default: ./decoded]"

compare:
  description: "Encode+decode across multiple providers and score fidelity"
  options:
    --providers: "Comma-separated providers [default: anthropic,openai]"
    --model: "Model name (applied to all providers)"
    --out: "Output directory for artifacts [default: ./compare-results]"
```

## Console Output Messages

```yaml
encode:
  start: "Analyzing {path}..."
  found: "Found {n} files. Encoding..."
  done: "Encoded to {out} (AGENTS.md, DESIGN.md, CONTENT.md, SECRETS.md)"

decode:
  progress: "Decoding..."
  done: "Decoded {n} files to {out}"

compare:
  start: "Comparing {n} providers on {path}...\n"
  provider_steps: "[{provider}] Encoding... Decoding... Reviewing... done"
```

## Default Models

```yaml
anthropic: claude-sonnet-4-6
openai: gpt-4o
ollama: llama3
default: default
```
