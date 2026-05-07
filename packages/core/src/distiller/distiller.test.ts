import { describe, it, expect, vi } from 'vitest';
import { distillProject } from './index.js';
import type { LLMAdapter } from '../adapters/index.js';
import type { ProjectMap, DistillerConfig } from '../types.js';

const SAMPLE_MAP: ProjectMap = {
  root: '/tmp/sample',
  files: [
    { path: '/tmp/sample/pages/index.tsx', role: 'route', content: 'export default function Home() {}' },
  ],
};

function makeAdapter(response: string): LLMAdapter {
  return { provider: 'mock', complete: vi.fn().mockResolvedValue(response) };
}

describe('distillProject', () => {
  it('returns DistillerArtifacts with draft, critique, and final', async () => {
    const config: DistillerConfig = {
      encoderConfig: { provider: 'mock', model: 'mock' },
    };
    const adapters = { encoder: makeAdapter('draft content'), critic: makeAdapter('critique content'), distiller: makeAdapter('final content') };
    const result = await distillProject(SAMPLE_MAP, adapters);

    expect(result).toHaveProperty('draft');
    expect(result).toHaveProperty('critique');
    expect(result).toHaveProperty('final');
  });

  it('draft contains output from encoder pass', async () => {
    const adapters = {
      encoder: makeAdapter('DRAFT OUTPUT'),
      critic: makeAdapter('critique'),
      distiller: makeAdapter('final'),
    };
    const result = await distillProject(SAMPLE_MAP, adapters);

    expect(result.draft.agents).toBe('DRAFT OUTPUT');
    expect(result.draft.design).toBe('DRAFT OUTPUT');
  });

  it('critique contains output from critic pass per file', async () => {
    const adapters = {
      encoder: makeAdapter('draft'),
      critic: makeAdapter('CRITIQUE OUTPUT'),
      distiller: makeAdapter('final'),
    };
    const result = await distillProject(SAMPLE_MAP, adapters);

    expect(result.critique.agents).toBe('CRITIQUE OUTPUT');
    expect(result.critique.design).toBe('CRITIQUE OUTPUT');
    expect(result.critique.content).toBe('CRITIQUE OUTPUT');
    expect(result.critique.secrets).toBe('CRITIQUE OUTPUT');
  });

  it('final contains output from distillation pass', async () => {
    const adapters = {
      encoder: makeAdapter('draft'),
      critic: makeAdapter('critique'),
      distiller: makeAdapter('FINAL OUTPUT'),
    };
    const result = await distillProject(SAMPLE_MAP, adapters);

    expect(result.final.agents).toBe('FINAL OUTPUT');
  });

  it('critic receives draft content in its prompt', async () => {
    const critic = makeAdapter('critique');
    const adapters = {
      encoder: makeAdapter('THE DRAFT'),
      critic,
      distiller: makeAdapter('final'),
    };
    await distillProject(SAMPLE_MAP, adapters);

    const criticCalls = (critic.complete as ReturnType<typeof vi.fn>).mock.calls;
    const allCriticPrompts = criticCalls.map(([p]: [string]) => p).join('\n');
    expect(allCriticPrompts).toContain('THE DRAFT');
  });

  it('distiller receives both draft and critique in its prompt', async () => {
    const distiller = makeAdapter('final');
    const adapters = {
      encoder: makeAdapter('THE DRAFT'),
      critic: makeAdapter('THE CRITIQUE'),
      distiller,
    };
    await distillProject(SAMPLE_MAP, adapters);

    const distCalls = (distiller.complete as ReturnType<typeof vi.fn>).mock.calls;
    const allDistPrompts = distCalls.map(([p]: [string]) => p).join('\n');
    expect(allDistPrompts).toContain('THE DRAFT');
    expect(allDistPrompts).toContain('THE CRITIQUE');
  });

  it('uses same adapter for critic when no separate critic provided', async () => {
    const sharedAdapter = makeAdapter('shared response');
    const adapters = { encoder: sharedAdapter, critic: sharedAdapter, distiller: sharedAdapter };
    const result = await distillProject(SAMPLE_MAP, adapters);

    expect(result.final.agents).toBeDefined();
  });
});
