import { describe, it, expect, vi } from 'vitest';
import { reviewFidelity } from './index.js';
import type { LLMAdapter } from '../adapters/index.js';
import type { FileTree } from '../types.js';

const ORIGINAL: FileTree = {
  'pages/index.tsx': 'export default function Home() { return <h1>Hello</h1>; }',
  'models/User.ts': 'export interface User { id: string; email: string; role: "admin" | "user"; }',
  'api/users.ts': 'export async function getUsers() { return db.query("SELECT * FROM users"); }',
};

const RECONSTRUCTED: FileTree = {
  'pages/index.tsx': 'export default function Home() { return <h1>Hello</h1>; }',
  'models/User.ts': 'export interface User { id: string; email: string; }',
  'api/users.ts': 'export async function getUsers() { return []; }',
};

const MOCK_CRITIQUE_RESPONSE = JSON.stringify({
  critique: 'The role field was lost from the User model. The getUsers function lost its DB query.',
  preserved: ['Home page component', 'User model base structure'],
  lost: ['User.role field', 'database query in getUsers'],
  changed: ['getUsers implementation returns empty array instead of DB results'],
  score: 0.65,
});

function makeAdapter(response: string): LLMAdapter {
  return { provider: 'mock', complete: vi.fn().mockResolvedValue(response) };
}

describe('reviewFidelity', () => {
  it('returns a FidelityReport', async () => {
    const adapter = makeAdapter(MOCK_CRITIQUE_RESPONSE);
    const result = await reviewFidelity(ORIGINAL, RECONSTRUCTED, adapter);

    expect(result).toHaveProperty('critique');
    expect(result).toHaveProperty('preserved');
    expect(result).toHaveProperty('lost');
    expect(result).toHaveProperty('changed');
    expect(result).toHaveProperty('score');
  });

  it('includes original and reconstructed files in the prompt', async () => {
    const adapter = makeAdapter(MOCK_CRITIQUE_RESPONSE);
    await reviewFidelity(ORIGINAL, RECONSTRUCTED, adapter);

    const prompt = (adapter.complete as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(prompt).toContain('ORIGINAL');
    expect(prompt).toContain('RECONSTRUCTED');
  });

  it('parses preserved, lost, changed arrays from LLM response', async () => {
    const adapter = makeAdapter(MOCK_CRITIQUE_RESPONSE);
    const result = await reviewFidelity(ORIGINAL, RECONSTRUCTED, adapter);

    expect(result.preserved).toContain('Home page component');
    expect(result.lost).toContain('User.role field');
    expect(result.changed.length).toBeGreaterThan(0);
  });

  it('parses the numeric score from LLM response', async () => {
    const adapter = makeAdapter(MOCK_CRITIQUE_RESPONSE);
    const result = await reviewFidelity(ORIGINAL, RECONSTRUCTED, adapter);

    expect(result.score).toBe(0.65);
  });

  it('handles LLM response wrapped in markdown code block', async () => {
    const adapter = makeAdapter('```json\n' + MOCK_CRITIQUE_RESPONSE + '\n```');
    const result = await reviewFidelity(ORIGINAL, RECONSTRUCTED, adapter);

    expect(result.critique).toBeTruthy();
    expect(result.score).toBe(0.65);
  });

  it('returns score 0 and empty arrays when LLM response is unparseable', async () => {
    const adapter = makeAdapter('I cannot analyze this.');
    const result = await reviewFidelity(ORIGINAL, RECONSTRUCTED, adapter);

    expect(result.score).toBe(0);
    expect(result.preserved).toEqual([]);
    expect(result.lost).toEqual([]);
    expect(result.changed).toEqual([]);
  });

  it('returns score 1 for identical original and reconstructed', async () => {
    const perfectResponse = JSON.stringify({
      critique: 'Perfect reconstruction.',
      preserved: ['everything'],
      lost: [],
      changed: [],
      score: 1.0,
    });
    const adapter = makeAdapter(perfectResponse);
    const result = await reviewFidelity(ORIGINAL, ORIGINAL, adapter);

    expect(result.score).toBe(1.0);
  });
});
