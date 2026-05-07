import { describe, it, expect, vi } from 'vitest';
import { decodeFiles } from './index.js';
import type { LLMAdapter } from '../adapters/index.js';
import type { EncodedFiles } from '../types.js';

const SAMPLE_FILES: EncodedFiles = {
  agents: '# AGENTS\n## API\n- GET /users returns list of users',
  design: '# DESIGN\n## Components\n- UserList: displays a list of users',
  content: '# CONTENT\n## Models\n```yaml\nUser:\n  id: uuid\n  email: string\n```',
  secrets: '# SECRETS\n```yaml\nDATABASE_URL:\n  description: DB connection\n  required: true\n```',
};

function makeAdapter(response: string): LLMAdapter {
  return { provider: 'mock', complete: vi.fn().mockResolvedValue(response) };
}

describe('decodeFiles', () => {
  it('returns a FileTree object', async () => {
    const adapter = makeAdapter(
      JSON.stringify({ 'pages/index.tsx': 'export default function Home() {}' })
    );
    const result = await decodeFiles(SAMPLE_FILES, adapter);
    expect(typeof result).toBe('object');
    expect(result).not.toBeNull();
  });

  it('includes the 4 encoded files in the prompt', async () => {
    const adapter = makeAdapter(JSON.stringify({ 'index.ts': 'code' }));
    await decodeFiles(SAMPLE_FILES, adapter);

    const calls = (adapter.complete as ReturnType<typeof vi.fn>).mock.calls;
    const prompt = calls[0][0] as string;
    expect(prompt).toContain('AGENTS');
    expect(prompt).toContain('DESIGN');
    expect(prompt).toContain('CONTENT');
    expect(prompt).toContain('SECRETS');
  });

  it('parses JSON file tree from LLM response', async () => {
    const fileTree = {
      'src/index.ts': 'console.log("hello")',
      'package.json': '{"name": "app"}',
    };
    const adapter = makeAdapter(JSON.stringify(fileTree));
    const result = await decodeFiles(SAMPLE_FILES, adapter);

    expect(result['src/index.ts']).toBe('console.log("hello")');
    expect(result['package.json']).toBe('{"name": "app"}');
  });

  it('handles LLM response wrapped in markdown code block', async () => {
    const fileTree = { 'app.ts': 'code here' };
    const adapter = makeAdapter('```json\n' + JSON.stringify(fileTree) + '\n```');
    const result = await decodeFiles(SAMPLE_FILES, adapter);

    expect(result['app.ts']).toBe('code here');
  });

  it('includes optional stack hints in the prompt', async () => {
    const adapter = makeAdapter(JSON.stringify({}));
    await decodeFiles(SAMPLE_FILES, adapter, { stack: 'Next.js + Prisma + PostgreSQL' });

    const calls = (adapter.complete as ReturnType<typeof vi.fn>).mock.calls;
    const prompt = calls[0][0] as string;
    expect(prompt).toContain('Next.js + Prisma + PostgreSQL');
  });

  it('returns empty object when LLM response is unparseable', async () => {
    const adapter = makeAdapter('Sorry, I cannot do that.');
    const result = await decodeFiles(SAMPLE_FILES, adapter);
    expect(result).toEqual({});
  });
});
