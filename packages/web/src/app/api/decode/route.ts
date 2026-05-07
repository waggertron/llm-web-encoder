import { NextRequest, NextResponse } from 'next/server';
import { createAdapter, decodeFiles } from '@llm-web-encoder/core';
import { createJob, updateJob } from '@/lib/jobs';
import type { LLMConfig, EncodedFiles } from '@llm-web-encoder/core';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { files, provider = 'anthropic', model, apiKey, stack } = body as {
    files: EncodedFiles;
    provider?: string;
    model?: string;
    apiKey?: string;
    stack?: string;
  };

  if (!files?.agents) {
    return NextResponse.json({ error: 'files.agents is required' }, { status: 400 });
  }

  const job = createJob({ type: 'decode', provider });
  updateJob(job.id, { status: 'running' });

  (async () => {
    try {
      const cfg: LLMConfig = {
        provider,
        model: model ?? (provider === 'openai' ? 'gpt-4o' : 'claude-sonnet-4-6'),
        apiKey: apiKey ?? process.env[`${provider.toUpperCase()}_API_KEY`],
      };
      const adapter = createAdapter(cfg);
      const decoded = await decodeFiles(files, adapter, { stack });
      updateJob(job.id, { status: 'done', files: decoded });
    } catch (e) {
      updateJob(job.id, { status: 'error', error: String(e) });
    }
  })();

  return NextResponse.json({ jobId: job.id });
}
