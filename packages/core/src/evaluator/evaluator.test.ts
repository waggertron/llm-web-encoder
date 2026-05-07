import { describe, it, expect, vi } from 'vitest';
import { evaluateStructural, computeCompositeScore } from './index.js';
import type { FileTree, QualityWeights } from '../types.js';

const ORIGINAL: FileTree = {
  'pages/index.tsx': 'export default function Home() { return <h1>Hello</h1>; }',
  'pages/about.tsx': 'export default function About() { return <h1>About</h1>; }',
  'components/Button.tsx': 'export function Button({ label }: { label: string }) {}',
  'models/User.ts': 'export interface User { id: string; email: string; role: string; }',
  'api/users.ts': 'export async function getUsers() { return db.query("SELECT * FROM users"); }',
};

const IDENTICAL: FileTree = { ...ORIGINAL };

const PARTIAL: FileTree = {
  'pages/index.tsx': 'export default function Home() { return <h1>Hello</h1>; }',
  'pages/about.tsx': 'export default function About() {}',
  'components/Button.tsx': 'export function Button({ label }: { label: string }) {}',
};

const EMPTY: FileTree = {};

describe('evaluateStructural', () => {
  it('returns 1.0 for identical file trees', () => {
    const score = evaluateStructural(ORIGINAL, IDENTICAL);
    expect(score).toBe(1.0);
  });

  it('returns 0 for empty reconstructed tree', () => {
    const score = evaluateStructural(ORIGINAL, EMPTY);
    expect(score).toBe(0);
  });

  it('returns a value between 0 and 1 for partial reconstruction', () => {
    const score = evaluateStructural(ORIGINAL, PARTIAL);
    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThan(1);
  });

  it('scores higher when more original paths are present in reconstructed', () => {
    const moreComplete: FileTree = {
      ...PARTIAL,
      'models/User.ts': 'export interface User { id: string; email: string; }',
    };
    const partialScore = evaluateStructural(ORIGINAL, PARTIAL);
    const moreScore = evaluateStructural(ORIGINAL, moreComplete);
    expect(moreScore).toBeGreaterThan(partialScore);
  });

  it('returns 0 for empty original tree (edge case)', () => {
    const score = evaluateStructural(EMPTY, PARTIAL);
    expect(score).toBe(0);
  });
});

describe('computeCompositeScore', () => {
  it('uses default weights of 0.33/0.33/0.34', () => {
    const score = computeCompositeScore({ visual: 1, functional: 1, structural: 1 });
    expect(score).toBeCloseTo(1.0, 2);
  });

  it('computes weighted average correctly', () => {
    const score = computeCompositeScore(
      { visual: 0, functional: 0, structural: 1 },
      { visual: 0.33, functional: 0.33, structural: 0.34 }
    );
    expect(score).toBeCloseTo(0.34, 2);
  });

  it('clamps result to [0, 1]', () => {
    const score = computeCompositeScore({ visual: 2, functional: 2, structural: 2 });
    expect(score).toBeLessThanOrEqual(1);
    expect(score).toBeGreaterThanOrEqual(0);
  });

  it('respects custom weights', () => {
    const weights: QualityWeights = { visual: 0.5, functional: 0.3, structural: 0.2 };
    const score = computeCompositeScore({ visual: 1, functional: 0, structural: 0 }, weights);
    expect(score).toBeCloseTo(0.5, 2);
  });
});
