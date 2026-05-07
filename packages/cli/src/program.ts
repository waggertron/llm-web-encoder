import { Command } from 'commander';
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'fs';
import { resolve, join } from 'path';
import {
  analyzeProject,
  createAdapter,
  distillProject,
  decodeFiles,
  reviewFidelity,
  evaluateStructural,
  computeCompositeScore,
} from '@llm-web-encoder/core';
import type { EncodedFiles, LLMConfig } from '@llm-web-encoder/core';

function makeAdapters(provider: string, model?: string, apiKey?: string) {
  const cfg: LLMConfig = {
    provider,
    model: model ?? defaultModel(provider),
    apiKey: apiKey ?? process.env[`${provider.toUpperCase()}_API_KEY`],
  };
  const adapter = createAdapter(cfg);
  return { encoder: adapter, critic: adapter, distiller: adapter };
}

function defaultModel(provider: string): string {
  switch (provider) {
    case 'anthropic': return 'claude-sonnet-4-6';
    case 'openai': return 'gpt-4o';
    case 'ollama': return 'llama3';
    default: return 'default';
  }
}

function writeEncodedFiles(dir: string, files: EncodedFiles) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'AGENTS.md'), files.agents);
  writeFileSync(join(dir, 'DESIGN.md'), files.design);
  writeFileSync(join(dir, 'CONTENT.md'), files.content);
  writeFileSync(join(dir, 'SECRETS.md'), files.secrets);
}

function readEncodedFiles(dir: string): EncodedFiles {
  const read = (name: string) => {
    const p = join(dir, name);
    return existsSync(p) ? readFileSync(p, 'utf-8') : '';
  };
  return {
    agents: read('AGENTS.md'),
    design: read('DESIGN.md'),
    content: read('CONTENT.md'),
    secrets: read('SECRETS.md'),
  };
}

export function buildProgram(): Command {
  const program = new Command();

  program
    .name('llm-web-encoder')
    .description('Encode and decode web apps to/from a portable 4-file scaffold')
    .version('0.0.1');

  program
    .command('encode <path>')
    .description('Encode a web project into AGENTS.md, DESIGN.md, CONTENT.md, SECRETS.md')
    .option('-p, --provider <name>', 'LLM provider (anthropic|openai|ollama)', 'anthropic')
    .option('-m, --model <name>', 'Model name')
    .option('-k, --api-key <key>', 'API key (defaults to env var)')
    .option('-o, --out <dir>', 'Output directory', '.')
    .action(async (projectPath: string, opts: { provider: string; model?: string; apiKey?: string; out: string }) => {
      const absPath = resolve(projectPath);
      console.log(`Analyzing ${absPath}...`);
      const projectMap = await analyzeProject(absPath);
      console.log(`Found ${projectMap.files.length} files. Encoding...`);

      const adapters = makeAdapters(opts.provider, opts.model, opts.apiKey);
      const artifacts = await distillProject(projectMap, adapters);

      writeEncodedFiles(opts.out, artifacts.final);
      console.log(`Encoded to ${opts.out} (AGENTS.md, DESIGN.md, CONTENT.md, SECRETS.md)`);
    });

  program
    .command('decode <path>')
    .description('Decode a 4-file scaffold directory into a project')
    .option('-p, --provider <name>', 'LLM provider', 'anthropic')
    .option('-m, --model <name>', 'Model name')
    .option('-k, --api-key <key>', 'API key')
    .option('-s, --stack <hint>', 'Target stack hint (e.g. "Next.js + Prisma")')
    .option('-o, --out <dir>', 'Output directory', './decoded')
    .action(async (scaffoldPath: string, opts: { provider: string; model?: string; apiKey?: string; stack?: string; out: string }) => {
      const absPath = resolve(scaffoldPath);
      const files = readEncodedFiles(absPath);
      const cfg: LLMConfig = { provider: opts.provider, model: opts.model ?? defaultModel(opts.provider), apiKey: opts.apiKey };
      const adapter = createAdapter(cfg);

      console.log('Decoding...');
      const fileTree = await decodeFiles(files, adapter, { stack: opts.stack });

      const outDir = resolve(opts.out);
      mkdirSync(outDir, { recursive: true });
      for (const [filePath, content] of Object.entries(fileTree)) {
        const abs = join(outDir, filePath);
        mkdirSync(abs.substring(0, abs.lastIndexOf('/')), { recursive: true });
        writeFileSync(abs, content);
      }
      console.log(`Decoded ${Object.keys(fileTree).length} files to ${outDir}`);
    });

  program
    .command('compare <path>')
    .description('Encode+decode across multiple providers and score fidelity')
    .option('--providers <list>', 'Comma-separated providers', 'anthropic,openai')
    .option('-m, --model <name>', 'Model name (applied to all providers)')
    .option('-o, --out <dir>', 'Output directory for artifacts', './compare-results')
    .action(async (projectPath: string, opts: { providers: string; model?: string; out: string }) => {
      const providers = opts.providers.split(',').map((p: string) => p.trim());
      const absPath = resolve(projectPath);
      const outDir = resolve(opts.out);
      mkdirSync(outDir, { recursive: true });

      console.log(`Comparing ${providers.length} providers on ${absPath}...\n`);

      const projectMap = await analyzeProject(absPath);
      const originalFileTree = Object.fromEntries(projectMap.files.map((f) => [f.path, f.content]));

      const results: { provider: string; structural: number; fidelity: number; composite: number }[] = [];

      for (const provider of providers) {
        process.stdout.write(`[${provider}] Encoding... `);
        const adapters = makeAdapters(provider, opts.model);
        const artifacts = await distillProject(projectMap, adapters);

        const providerDir = join(outDir, provider);
        writeEncodedFiles(providerDir, artifacts.final);

        process.stdout.write('Decoding... ');
        const adapter = createAdapter({ provider, model: opts.model ?? defaultModel(provider) });
        const decoded = await decodeFiles(artifacts.final, adapter);

        process.stdout.write('Reviewing... ');
        const fidelityReport = await reviewFidelity(originalFileTree, decoded, adapter);
        const structural = evaluateStructural(originalFileTree, decoded);
        const composite = computeCompositeScore({ visual: 0, functional: 0, structural }, { visual: 0, functional: 0, structural: 1 });

        results.push({ provider, structural, fidelity: fidelityReport.score, composite });
        console.log('done');
      }

      console.log('\n┌─────────────┬────────────┬─────────────┬───────────┐');
      console.log('│ Provider    │ Structural │ LLM Fidelity│ Composite │');
      console.log('├─────────────┼────────────┼─────────────┼───────────┤');
      for (const r of results) {
        console.log(
          `│ ${r.provider.padEnd(11)} │ ${r.structural.toFixed(2).padStart(10)} │ ${r.fidelity.toFixed(2).padStart(11)} │ ${r.composite.toFixed(2).padStart(9)} │`
        );
      }
      console.log('└─────────────┴────────────┴─────────────┴───────────┘');
    });

  return program;
}
