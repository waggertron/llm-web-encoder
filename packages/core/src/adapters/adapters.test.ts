import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createAdapter } from './index.js';
import type { LLMConfig } from '../types.js';

const mockAnthropicCreate = vi.fn();
const mockOpenAICreate = vi.fn();

vi.mock('@anthropic-ai/sdk', () => ({
  default: vi.fn().mockImplementation(() => ({
    messages: { create: mockAnthropicCreate },
  })),
}));

vi.mock('openai', () => ({
  default: vi.fn().mockImplementation(() => ({
    chat: { completions: { create: mockOpenAICreate } },
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('createAdapter', () => {
  it('returns an adapter with a complete method', () => {
    const config: LLMConfig = { provider: 'anthropic', model: 'claude-3-haiku-20240307', apiKey: 'test' };
    const adapter = createAdapter(config);
    expect(typeof adapter.complete).toBe('function');
  });

  it('throws for unknown provider', () => {
    const config: LLMConfig = { provider: 'unknown-provider', model: 'model' };
    expect(() => createAdapter(config)).toThrow('Unknown LLM provider: unknown-provider');
  });

  it('creates an Anthropic adapter', () => {
    const config: LLMConfig = { provider: 'anthropic', model: 'claude-3-haiku-20240307', apiKey: 'test' };
    const adapter = createAdapter(config);
    expect(adapter.provider).toBe('anthropic');
  });

  it('creates an OpenAI adapter', () => {
    const config: LLMConfig = { provider: 'openai', model: 'gpt-4o', apiKey: 'test' };
    const adapter = createAdapter(config);
    expect(adapter.provider).toBe('openai');
  });

  it('creates an Ollama adapter', () => {
    const config: LLMConfig = { provider: 'ollama', model: 'llama3', baseUrl: 'http://localhost:11434' };
    const adapter = createAdapter(config);
    expect(adapter.provider).toBe('ollama');
  });
});

describe('AnthropicAdapter.complete', () => {
  it('calls the Anthropic SDK and returns the text response', async () => {
    mockAnthropicCreate.mockResolvedValue({
      content: [{ type: 'text', text: 'Hello from Claude' }],
    });

    const config: LLMConfig = { provider: 'anthropic', model: 'claude-3-haiku-20240307', apiKey: 'test' };
    const adapter = createAdapter(config);
    const result = await adapter.complete('Say hello', 'You are helpful');

    expect(result).toBe('Hello from Claude');
  });
});

describe('OpenAIAdapter.complete', () => {
  it('calls the OpenAI SDK and returns the message content', async () => {
    mockOpenAICreate.mockResolvedValue({
      choices: [{ message: { content: 'Hello from GPT' } }],
    });

    const config: LLMConfig = { provider: 'openai', model: 'gpt-4o', apiKey: 'test' };
    const adapter = createAdapter(config);
    const result = await adapter.complete('Say hello', 'You are helpful');

    expect(result).toBe('Hello from GPT');
  });
});

describe('OllamaAdapter.complete', () => {
  it('calls the Ollama HTTP endpoint and returns the response', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: { content: 'Hello from Ollama' } }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const config: LLMConfig = {
      provider: 'ollama',
      model: 'llama3',
      baseUrl: 'http://localhost:11434',
    };
    const adapter = createAdapter(config);
    const result = await adapter.complete('Say hello', 'You are helpful');

    expect(result).toBe('Hello from Ollama');
    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:11434/api/chat',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('throws when Ollama returns a non-ok response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));

    const config: LLMConfig = { provider: 'ollama', model: 'llama3', baseUrl: 'http://localhost:11434' };
    const adapter = createAdapter(config);

    await expect(adapter.complete('hello')).rejects.toThrow('Ollama request failed: 500');
  });
});
