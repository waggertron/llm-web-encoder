import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import type { LLMConfig } from '../types.js';

export interface LLMAdapter {
  provider: string;
  complete(prompt: string, systemPrompt?: string): Promise<string>;
}

class AnthropicAdapter implements LLMAdapter {
  readonly provider = 'anthropic';
  private client: Anthropic;

  constructor(private config: LLMConfig) {
    this.client = new Anthropic({ apiKey: config.apiKey });
  }

  async complete(prompt: string, systemPrompt?: string): Promise<string> {
    const response = await this.client.messages.create({
      model: this.config.model,
      max_tokens: 8192,
      ...(systemPrompt ? { system: systemPrompt } : {}),
      messages: [{ role: 'user', content: prompt }],
    });
    const block = response.content[0];
    if (block.type !== 'text') throw new Error('Unexpected response type from Anthropic');
    return block.text;
  }
}

class OpenAIAdapter implements LLMAdapter {
  readonly provider = 'openai';
  private client: OpenAI;

  constructor(private config: LLMConfig) {
    this.client = new OpenAI({ apiKey: config.apiKey });
  }

  async complete(prompt: string, systemPrompt?: string): Promise<string> {
    const messages: { role: 'system' | 'user'; content: string }[] = [];
    if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
    messages.push({ role: 'user', content: prompt });
    const response = await this.client.chat.completions.create({
      model: this.config.model,
      messages,
    });
    return response.choices[0].message.content ?? '';
  }
}

class OllamaAdapter implements LLMAdapter {
  readonly provider = 'ollama';

  constructor(private config: LLMConfig) {}

  async complete(prompt: string, systemPrompt?: string): Promise<string> {
    const baseUrl = this.config.baseUrl ?? 'http://localhost:11434';
    const messages: { role: string; content: string }[] = [];
    if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
    messages.push({ role: 'user', content: prompt });

    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: this.config.model, messages, stream: false }),
    });

    if (!res.ok) throw new Error(`Ollama request failed: ${res.status}`);
    const data = await res.json();
    return data.message.content;
  }
}

export function createAdapter(config: LLMConfig): LLMAdapter {
  switch (config.provider) {
    case 'anthropic':
      return new AnthropicAdapter(config);
    case 'openai':
      return new OpenAIAdapter(config);
    case 'ollama':
      return new OllamaAdapter(config);
    default:
      throw new Error(`Unknown LLM provider: ${config.provider}`);
  }
}
