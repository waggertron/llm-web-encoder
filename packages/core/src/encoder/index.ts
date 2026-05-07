import type { LLMAdapter } from '../adapters/index.js';
import type { ProjectMap, EncodedFiles } from '../types.js';
import {
  AGENTS_SYSTEM,
  DESIGN_SYSTEM,
  CONTENT_SYSTEM,
  SECRETS_SYSTEM,
  buildProjectContext,
} from './prompts.js';

export async function encodeProject(
  projectMap: ProjectMap,
  adapter: LLMAdapter
): Promise<EncodedFiles> {
  const context = buildProjectContext(projectMap);

  const [agents, design, content, secrets] = await Promise.all([
    adapter.complete(context, AGENTS_SYSTEM),
    adapter.complete(context, DESIGN_SYSTEM),
    adapter.complete(context, CONTENT_SYSTEM),
    adapter.complete(context, SECRETS_SYSTEM),
  ]);

  return { agents, design, content, secrets };
}
