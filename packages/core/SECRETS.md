# SECRETS.md — @llm-web-encoder/core

## Secrets

The core library holds no secrets itself. API keys are passed through `LLMConfig.apiKey` by callers.

```yaml
ANTHROPIC_API_KEY:
  description: Anthropic API key for Claude adapter
  required: false
  service: anthropic
  example: sk-ant-...
  note: "Passed as LLMConfig.apiKey. Falls back to process.env.ANTHROPIC_API_KEY in CLI/web."

OPENAI_API_KEY:
  description: OpenAI API key for OpenAI adapter
  required: false
  service: openai
  example: sk-...
  note: "Same pattern — passed via LLMConfig.apiKey"
```

## Sources

```yaml
local: .env
note: "API keys are resolved by the caller (cli or web), not by core"
```
