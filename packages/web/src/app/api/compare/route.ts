import { NextRequest, NextResponse } from 'next/server';
import {
  analyzeProject, createAdapter, distillProject,
  decodeFiles, reviewFidelity, evaluateStructural,
} from '@llm-web-encoder/core';
import { createJob, updateJob } from '@/lib/jobs';
import type { LLMConfig } from '@llm-web-encoder/core';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { projectPath, providers = ['anthropic', 'openai'], model } = body;

  if (!projectPath) {
    return NextResponse.json({ error: 'projectPath is required' }, { status: 400 });
  }

  const job = createJob({ type: 'compare', providers });
  updateJob(job.id, { status: 'running' });

  (async () => {
    try {
      const projectMap = await analyzeProject(projectPath);
      const originalFileTree = Object.fromEntries(
        projectMap.files.map((f) => [f.path, f.content])
      );

      const results = await Promise.all(
        providers.map(async (provider: string) => {
          const cfg: LLMConfig = {
            provider,
            model: model ?? (provider === 'openai' ? 'gpt-4o' : 'claude-sonnet-4-6'),
            apiKey: process.env[`${provider.toUpperCase()}_API_KEY`],
          };
          const adapter = createAdapter(cfg);
          const adapters = { encoder: adapter, critic: adapter, distiller: adapter };

          const artifacts = await distillProject(projectMap, adapters);
          const decoded = await decodeFiles(artifacts.final, adapter);
          const fidelity = await reviewFidelity(originalFileTree, decoded, adapter);
          const structural = evaluateStructural(originalFileTree, decoded);

          return { provider, artifacts, decoded, fidelity, structural };
        })
      );

      updateJob(job.id, { status: 'done', results });
    } catch (e) {
      updateJob(job.id, { status: 'error', error: String(e) });
    }
  })();

  return NextResponse.json({ jobId: job.id });
}
