# SECRETS.md — LLM Web Encoder: Web UI

## Secrets

```yaml
ANTHROPIC_API_KEY:
  description: Anthropic API key for Claude models
  required: false
  service: anthropic
  example: sk-ant-...
  note: "Required when provider=anthropic is used in encode/decode/compare"

OPENAI_API_KEY:
  description: OpenAI API key for GPT models
  required: false
  service: openai
  example: sk-...
  note: "Required when provider=openai is used"

OLLAMA_BASE_URL:
  description: Base URL for local Ollama instance
  required: false
  service: ollama
  example: "http://localhost:11434"
  note: "Only needed if Ollama is not running on default localhost:11434"
```

## Sources

```yaml
local: .env.local
production: "Set as environment variables in your deployment platform (Vercel, Fly, etc.)"
```

## Notes

- At least one provider API key must be set for the application to function
- API keys are read server-side only (Next.js API routes) — never exposed to the browser
- The `ANTHROPIC_API_KEY` env var is also checked as `process.env.ANTHROPIC_API_KEY` in core adapters
- Ollama requires no key — just a running local instance
