import type { LLMAdapter } from '../adapters/index.js';
import type { ProjectMap, EncodedFiles, DistillerArtifacts } from '../types.js';
import { encodeProject } from '../encoder/index.js';

export interface DistillerAdapters {
  encoder: LLMAdapter;
  critic: LLMAdapter;
  distiller: LLMAdapter;
}

const CRITIC_SYSTEM = `You are an expert code reviewer and software architect. You are given a draft specification file extracted from a web application.

Your job is to critique the draft for:
- Missing logic, endpoints, or behavior
- Ambiguous or incorrect descriptions
- Incomplete schemas or data structures
- Gaps between what the code does and what is documented

Be specific and actionable. Identify exactly what is missing or wrong.`;

const DISTILLER_SYSTEM = `You are an expert software architect and technical writer. You are given:
1. A draft specification file extracted from a web application
2. A critique of that draft

Your job is to produce a final, improved version of the specification that:
- Incorporates all valid critique points
- Fixes identified gaps and ambiguities
- Remains accurate to the original source code
- Is complete enough to fully reconstruct the application

Output only the final specification file content, no commentary.`;

async function critiqueFiles(
  draft: EncodedFiles,
  critic: LLMAdapter
): Promise<Record<keyof EncodedFiles, string>> {
  const [agents, design, content, secrets] = await Promise.all([
    critic.complete(`Critique this AGENTS.md draft:\n\n${draft.agents}`, CRITIC_SYSTEM),
    critic.complete(`Critique this DESIGN.md draft:\n\n${draft.design}`, CRITIC_SYSTEM),
    critic.complete(`Critique this CONTENT.md draft:\n\n${draft.content}`, CRITIC_SYSTEM),
    critic.complete(`Critique this SECRETS.md draft:\n\n${draft.secrets}`, CRITIC_SYSTEM),
  ]);
  return { agents, design, content, secrets };
}

async function distillFiles(
  draft: EncodedFiles,
  critique: Record<keyof EncodedFiles, string>,
  distiller: LLMAdapter
): Promise<EncodedFiles> {
  const makePrompt = (key: keyof EncodedFiles) =>
    `## Draft\n${draft[key]}\n\n## Critique\n${critique[key]}`;

  const [agents, design, content, secrets] = await Promise.all([
    distiller.complete(makePrompt('agents'), DISTILLER_SYSTEM),
    distiller.complete(makePrompt('design'), DISTILLER_SYSTEM),
    distiller.complete(makePrompt('content'), DISTILLER_SYSTEM),
    distiller.complete(makePrompt('secrets'), DISTILLER_SYSTEM),
  ]);
  return { agents, design, content, secrets };
}

export async function distillProject(
  projectMap: ProjectMap,
  adapters: DistillerAdapters
): Promise<DistillerArtifacts> {
  const draft = await encodeProject(projectMap, adapters.encoder);
  const critique = await critiqueFiles(draft, adapters.critic);
  const final = await distillFiles(draft, critique, adapters.distiller);
  return { draft, critique, final };
}
