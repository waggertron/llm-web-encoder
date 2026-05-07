import { NextRequest, NextResponse } from 'next/server';
import { analyzeProject, createAdapter, distillProject } from '@llm-web-encoder/core';
import { createJob, updateJob } from '@/lib/jobs';
import type { LLMConfig } from '@llm-web-encoder/core';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { projectPath, provider = 'anthropic', model, apiKey } = body;

  if (!projectPath) {
    return NextResponse.json({ error: 'projectPath is required' }, { status: 400 });
  }

  const job = createJob({ type: 'encode', provider });
  updateJob(job.id, { status: 'running' });

  (async () => {
    try {
      const projectMap = await analyzeProject(projectPath);
      const cfg: LLMConfig = {
        provider,
        model: model ?? defaultModel(provider),
        apiKey: apiKey ?? process.env[`${provider.toUpperCase()}_API_KEY`],
      };
      const adapter = createAdapter(cfg);
      const adapters = { encoder: adapter, critic: adapter, distiller: adapter };
      const artifacts = await distillProject(projectMap, adapters);
      updateJob(job.id, { status: 'done', artifacts });
    } catch (e) {
      updateJob(job.id, { status: 'error', error: String(e) });
    }
  })();

  return NextResponse.json({ jobId: job.id });
}

function defaultModel(provider: string) {
  return provider === 'openai' ? 'gpt-4o' : provider === 'ollama' ? 'llama3' : 'claude-sonnet-4-6';
}
