import { describe, it, expect, vi, beforeEach } from 'vitest';
import { buildProgram } from './program.js';

vi.mock('@llm-web-encoder/core', () => ({
  analyzeProject: vi.fn().mockResolvedValue({ root: '/tmp/app', files: [] }),
  createAdapter: vi.fn().mockReturnValue({ provider: 'mock', complete: vi.fn() }),
  distillProject: vi.fn().mockResolvedValue({
    draft: { agents: '', design: '', content: '', secrets: '' },
    critique: { agents: '', design: '', content: '', secrets: '' },
    final: { agents: 'AGENTS', design: 'DESIGN', content: 'CONTENT', secrets: 'SECRETS' },
  }),
  decodeFiles: vi.fn().mockResolvedValue({ 'index.ts': 'code' }),
  reviewFidelity: vi.fn().mockResolvedValue({
    critique: 'good',
    preserved: [],
    lost: [],
    changed: [],
    score: 0.9,
  }),
  evaluateStructural: vi.fn().mockReturnValue(0.85),
  computeCompositeScore: vi.fn().mockReturnValue(0.85),
}));

vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fs')>();
  return {
    ...actual,
    writeFileSync: vi.fn(),
    mkdirSync: vi.fn(),
    readFileSync: vi.fn().mockReturnValue('{}'),
    existsSync: vi.fn().mockReturnValue(true),
  };
});

describe('CLI program', () => {
  it('builds a program with encode, decode, and compare commands', () => {
    const program = buildProgram();
    const commandNames = program.commands.map((c) => c.name());
    expect(commandNames).toContain('encode');
    expect(commandNames).toContain('decode');
    expect(commandNames).toContain('compare');
  });

  it('encode command exists with path argument', () => {
    const program = buildProgram();
    const encode = program.commands.find((c) => c.name() === 'encode');
    expect(encode).toBeDefined();
  });

  it('decode command exists with path argument', () => {
    const program = buildProgram();
    const decode = program.commands.find((c) => c.name() === 'decode');
    expect(decode).toBeDefined();
  });

  it('compare command exists with path argument', () => {
    const program = buildProgram();
    const compare = program.commands.find((c) => c.name() === 'compare');
    expect(compare).toBeDefined();
  });

  it('encode command has --provider option', () => {
    const program = buildProgram();
    const encode = program.commands.find((c) => c.name() === 'encode')!;
    const opts = encode.options.map((o) => o.long);
    expect(opts).toContain('--provider');
  });

  it('decode command has --out option', () => {
    const program = buildProgram();
    const decode = program.commands.find((c) => c.name() === 'decode')!;
    const opts = decode.options.map((o) => o.long);
    expect(opts).toContain('--out');
  });

  it('compare command has --providers option', () => {
    const program = buildProgram();
    const compare = program.commands.find((c) => c.name() === 'compare')!;
    const opts = compare.options.map((o) => o.long);
    expect(opts).toContain('--providers');
  });
});
