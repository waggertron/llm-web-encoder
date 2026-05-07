# DESIGN.md — @llm-web-encoder/cli

## Terminal UX Design

### Output Pattern

Inline progress with verb → completion on same conceptual unit:

```
Analyzing /path/to/project...
Found 47 files. Encoding...
Encoded to ./output (AGENTS.md, DESIGN.md, CONTENT.md, SECRETS.md)
```

Compare command uses inline partial status per provider:
```
[anthropic] Encoding... Decoding... Reviewing... done
[openai] Encoding... Decoding... Reviewing... done
```

### Score Table (compare command)

ASCII box-drawing table, fixed column widths:
```
┌─────────────┬────────────┬─────────────┬───────────┐
│ Provider    │ Structural │ LLM Fidelity│ Composite │
├─────────────┼────────────┼─────────────┼───────────┤
│ anthropic   │       0.85 │        0.90 │      0.85 │
│ openai      │       0.79 │        0.83 │      0.79 │
└─────────────┴────────────┴─────────────┴───────────┘
```

### CLI Option Conventions

- `-p, --provider` — provider name (default: anthropic)
- `-m, --model` — model name (default: provider default)
- `-k, --api-key` — API key (default: env var)
- `-o, --out` — output directory
- `-s, --stack` — stack hint (decode only)
- `--providers` — comma-separated list (compare only)

### Error Display

Errors propagate as thrown exceptions — Node.js prints to stderr with stack trace. No custom error formatting in v1.

## Package Structure

```
src/
  program.ts   buildProgram(): Command — all commands defined here, testable without executing
  index.ts     Entry point — calls buildProgram().parse()
```

`buildProgram` is exported to allow unit tests to inspect the program structure without running it.
