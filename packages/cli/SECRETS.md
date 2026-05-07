# SECRETS.md — @llm-web-encoder/cli

## Secrets

```yaml
ANTHROPIC_API_KEY:
  description: Anthropic API key
  required: false
  service: anthropic
  example: sk-ant-...
  note: "Used when --provider anthropic (default)"

OPENAI_API_KEY:
  description: OpenAI API key
  required: false
  service: openai
  example: sk-...
  note: "Used when --provider openai"
```

## Sources

```yaml
local: .env
note: "The CLI reads env vars from the shell environment. Use a .env file with direnv or dotenv-cli."
```

## Notes

- At least one provider key must be available for any command to succeed
- Keys can also be passed directly via `--api-key` flag
- Ollama requires no API key
