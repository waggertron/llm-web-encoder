import { describe, it, expect, vi, beforeEach } from 'vitest';
import { encodeProject } from './index.js';
import type { LLMAdapter } from '../adapters/index.js';
import type { ProjectMap } from '../types.js';

const SAMPLE_PROJECT: ProjectMap = {
  root: '/tmp/sample-app',
  files: [
    { path: '/tmp/sample-app/pages/index.tsx', role: 'route', content: 'export default function Home() { return <h1>Hello</h1>; }' },
    { path: '/tmp/sample-app/components/Button.tsx', role: 'component', content: 'export function Button({ label }: { label: string }) { return <button>{label}</button>; }' },
    { path: '/tmp/sample-app/models/User.ts', role: 'model', content: 'export interface User { id: string; email: string; }' },
    { path: '/tmp/sample-app/next.config.js', role: 'config', content: 'module.exports = {};' },
  ],
};

function makeMockAdapter(response = 'mock LLM response'): LLMAdapter {
  return {
    provider: 'mock',
    complete: vi.fn().mockResolvedValue(response),
  };
}

describe('encodeProject', () => {
  it('returns an EncodedFiles object with all four keys', async () => {
    const adapter = makeMockAdapter();
    const result = await encodeProject(SAMPLE_PROJECT, adapter);

    expect(result).toHaveProperty('agents');
    expect(result).toHaveProperty('design');
    expect(result).toHaveProperty('content');
    expect(result).toHaveProperty('secrets');
  });

  it('calls the adapter once per file type (4 calls)', async () => {
    const adapter = makeMockAdapter();
    await encodeProject(SAMPLE_PROJECT, adapter);

    expect(adapter.complete).toHaveBeenCalledTimes(4);
  });

  it('sends project context in each LLM prompt', async () => {
    const adapter = makeMockAdapter();
    await encodeProject(SAMPLE_PROJECT, adapter);

    const calls = (adapter.complete as ReturnType<typeof vi.fn>).mock.calls;
    for (const [prompt] of calls) {
      expect(typeof prompt).toBe('string');
      expect(prompt.length).toBeGreaterThan(0);
    }
  });

  it('uses different system prompts for each file', async () => {
    const adapter = makeMockAdapter();
    await encodeProject(SAMPLE_PROJECT, adapter);

    const systemPrompts = (adapter.complete as ReturnType<typeof vi.fn>).mock.calls.map(
      ([, sys]) => sys
    );
    const unique = new Set(systemPrompts);
    expect(unique.size).toBe(4);
  });

  it('returns the LLM response as file content', async () => {
    const adapter = makeMockAdapter('# AGENTS\nLogic here');
    const result = await encodeProject(SAMPLE_PROJECT, adapter);

    expect(result.agents).toBe('# AGENTS\nLogic here');
    expect(result.design).toBe('# AGENTS\nLogic here');
  });

  it('includes file roles in the prompt context', async () => {
    const adapter = makeMockAdapter();
    await encodeProject(SAMPLE_PROJECT, adapter);

    const calls = (adapter.complete as ReturnType<typeof vi.fn>).mock.calls;
    const allPrompts = calls.map(([p]) => p).join('\n');
    expect(allPrompts).toContain('ROUTE');
    expect(allPrompts).toContain('COMPONENT');
  });

  it('handles empty project gracefully', async () => {
    const adapter = makeMockAdapter('empty');
    const emptyMap: ProjectMap = { root: '/tmp/empty', files: [] };
    const result = await encodeProject(emptyMap, adapter);

    expect(result.agents).toBe('empty');
    expect(result.secrets).toBe('empty');
  });
});
