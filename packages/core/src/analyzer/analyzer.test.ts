import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { analyzeProject } from './index.js';
import { mkdirSync, writeFileSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

const FIXTURE_ROOT = join(tmpdir(), 'llm-web-encoder-test-fixture');

function createFixture(files: Record<string, string>) {
  for (const [rel, content] of Object.entries(files)) {
    const abs = join(FIXTURE_ROOT, rel);
    mkdirSync(abs.substring(0, abs.lastIndexOf('/')), { recursive: true });
    writeFileSync(abs, content);
  }
}

beforeAll(() => {
  mkdirSync(FIXTURE_ROOT, { recursive: true });
  createFixture({
    'pages/index.tsx': 'export default function Home() { return <div>Home</div>; }',
    'pages/about.tsx': 'export default function About() {}',
    'components/Button.tsx': 'export function Button() { return <button />; }',
    'components/Card.tsx': 'export function Card() {}',
    'models/User.ts': 'export interface User { id: string; email: string; }',
    'migrations/20240101_create_users.sql': 'CREATE TABLE users (id uuid PRIMARY KEY);',
    'styles/globals.css': 'body { margin: 0; }',
    'styles/theme.scss': '$primary: #000;',
    'app.config.ts': 'export default { port: 3000 };',
    'next.config.js': 'module.exports = {};',
    '__tests__/home.test.tsx': 'it("renders", () => {});',
    'utils/format.ts': 'export function format(s: string) { return s; }',
    '.env.example': 'DATABASE_URL=',
  });
});

afterAll(() => {
  rmSync(FIXTURE_ROOT, { recursive: true, force: true });
});

describe('analyzeProject', () => {
  it('returns a ProjectMap with root set', async () => {
    const map = await analyzeProject(FIXTURE_ROOT);
    expect(map.root).toBe(FIXTURE_ROOT);
  });

  it('includes all files in the project', async () => {
    const map = await analyzeProject(FIXTURE_ROOT);
    expect(map.files.length).toBeGreaterThan(0);
    const paths = map.files.map((f) => f.path);
    expect(paths.some((p) => p.includes('pages/index.tsx'))).toBe(true);
  });

  it('classifies pages as routes', async () => {
    const map = await analyzeProject(FIXTURE_ROOT);
    const routes = map.files.filter((f) => f.role === 'route');
    expect(routes.some((f) => f.path.includes('pages/index.tsx'))).toBe(true);
    expect(routes.some((f) => f.path.includes('pages/about.tsx'))).toBe(true);
  });

  it('classifies components directory files as components', async () => {
    const map = await analyzeProject(FIXTURE_ROOT);
    const components = map.files.filter((f) => f.role === 'component');
    expect(components.some((f) => f.path.includes('components/Button.tsx'))).toBe(true);
    expect(components.some((f) => f.path.includes('components/Card.tsx'))).toBe(true);
  });

  it('classifies models directory files as models', async () => {
    const map = await analyzeProject(FIXTURE_ROOT);
    const models = map.files.filter((f) => f.role === 'model');
    expect(models.some((f) => f.path.includes('models/User.ts'))).toBe(true);
  });

  it('classifies migration files', async () => {
    const map = await analyzeProject(FIXTURE_ROOT);
    const migrations = map.files.filter((f) => f.role === 'migration');
    expect(migrations.some((f) => f.path.includes('migrations/'))).toBe(true);
  });

  it('classifies css and scss files as styles', async () => {
    const map = await analyzeProject(FIXTURE_ROOT);
    const styles = map.files.filter((f) => f.role === 'style');
    expect(styles.some((f) => f.path.endsWith('.css'))).toBe(true);
    expect(styles.some((f) => f.path.endsWith('.scss'))).toBe(true);
  });

  it('classifies config files', async () => {
    const map = await analyzeProject(FIXTURE_ROOT);
    const configs = map.files.filter((f) => f.role === 'config');
    expect(configs.some((f) => f.path.includes('next.config.js'))).toBe(true);
    expect(configs.some((f) => f.path.includes('app.config.ts'))).toBe(true);
  });

  it('classifies .env files as config', async () => {
    const map = await analyzeProject(FIXTURE_ROOT);
    const configs = map.files.filter((f) => f.role === 'config');
    expect(configs.some((f) => f.path.includes('.env.example'))).toBe(true);
  });

  it('classifies test files', async () => {
    const map = await analyzeProject(FIXTURE_ROOT);
    const tests = map.files.filter((f) => f.role === 'test');
    expect(tests.some((f) => f.path.includes('.test.'))).toBe(true);
  });

  it('includes file content', async () => {
    const map = await analyzeProject(FIXTURE_ROOT);
    const button = map.files.find((f) => f.path.includes('components/Button.tsx'));
    expect(button?.content).toContain('Button');
  });

  it('excludes node_modules', async () => {
    const map = await analyzeProject(FIXTURE_ROOT);
    const paths = map.files.map((f) => f.path);
    expect(paths.every((p) => !p.includes('node_modules'))).toBe(true);
  });
});
