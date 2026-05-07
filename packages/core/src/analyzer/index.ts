import { readFileSync } from 'fs';
import { join, relative, extname, basename, dirname } from 'path';
import { glob } from 'glob';
import type { ProjectMap, ProjectFile, FileRole } from '../types.js';

const IGNORE_PATTERNS = [
  '**/node_modules/**',
  '**/.git/**',
  '**/dist/**',
  '**/.next/**',
  '**/__pycache__/**',
  '**/*.pyc',
];

const ROUTE_DIRS = ['pages', 'app', 'routes', 'views', 'controllers'];
const COMPONENT_DIRS = ['components', 'ui', 'widgets'];
const MODEL_DIRS = ['models', 'entities', 'schemas', 'domain'];
const MIGRATION_DIRS = ['migrations', 'migrate', 'db/migrate', 'database/migrations'];
const STYLE_EXTS = new Set(['.css', '.scss', '.sass', '.less', '.styl']);
const TEST_PATTERNS = ['.test.', '.spec.', '__tests__', '__snapshots__'];
const CONFIG_PATTERNS = [
  /\.config\.(ts|js|mjs|cjs)$/,
  /^\.env/,
  /^(vite|next|nuxt|webpack|babel|jest|vitest|tailwind|postcss|rollup)\./,
  /^(tsconfig|jsconfig)/,
  /\.(yaml|yml|toml|json)$/,
];
const MIGRATION_PATTERNS = [
  /^\d{4,}/,
  /^V\d+__/,
  /(create|alter|drop|add|remove).*\.(sql|ts|js)$/i,
];

function classifyFile(filePath: string, projectRoot: string): FileRole {
  const rel = relative(projectRoot, filePath).replace(/\\/g, '/');
  const parts = rel.split('/');
  const name = basename(filePath);
  const ext = extname(filePath);
  const dir = dirname(rel);

  if (TEST_PATTERNS.some((p) => rel.includes(p))) return 'test';

  if (STYLE_EXTS.has(ext)) return 'style';

  if (CONFIG_PATTERNS.some((p) => (typeof p === 'string' ? name === p : p.test(name)))) {
    return 'config';
  }

  const topDir = parts[0];

  if (MIGRATION_DIRS.some((d) => rel.startsWith(d + '/'))) return 'migration';
  if (MIGRATION_PATTERNS.some((p) => p.test(name))) return 'migration';

  if (MODEL_DIRS.some((d) => rel.startsWith(d + '/') || topDir === d)) return 'model';

  if (ROUTE_DIRS.some((d) => rel.startsWith(d + '/') || topDir === d)) return 'route';

  if (COMPONENT_DIRS.some((d) => rel.startsWith(d + '/') || topDir === d)) return 'component';

  return 'other';
}

export async function analyzeProject(projectRoot: string): Promise<ProjectMap> {
  const files = await glob('**/*', {
    cwd: projectRoot,
    nodir: true,
    ignore: IGNORE_PATTERNS,
    dot: true,
  });

  const projectFiles: ProjectFile[] = files.map((rel) => {
    const abs = join(projectRoot, rel);
    let content = '';
    try {
      content = readFileSync(abs, 'utf-8');
    } catch {
      content = '';
    }
    return {
      path: abs,
      role: classifyFile(abs, projectRoot),
      content,
    };
  });

  return { root: projectRoot, files: projectFiles };
}
