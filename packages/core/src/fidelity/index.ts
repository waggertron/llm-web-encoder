import type { LLMAdapter } from '../adapters/index.js';
import type { FileTree, FidelityReport } from '../types.js';

const FIDELITY_SYSTEM = `You are an expert software engineer performing a fidelity audit.

You are given:
1. ORIGINAL: the source files of the original web application
2. RECONSTRUCTED: the files produced by decoding a compressed specification of the original

Your job is to compare them and produce a structured fidelity report.

Output a JSON object with this exact shape:
{
  "critique": "A paragraph describing the overall fidelity and key differences",
  "preserved": ["list of features/structures faithfully preserved"],
  "lost": ["list of features/structures that were lost"],
  "changed": ["list of features/structures that were changed or approximated"],
  "score": 0.0-1.0
}

Score guide: 1.0 = perfect, 0.8+ = minor gaps, 0.5-0.8 = significant gaps, <0.5 = major loss.
Output ONLY the JSON object.`;

function buildFidelityPrompt(original: FileTree, reconstructed: FileTree): string {
  const fmt = (tree: FileTree, label: string) => {
    const lines = [`# ${label}`];
    for (const [path, content] of Object.entries(tree)) {
      lines.push(`\n## ${path}\n\`\`\`\n${content.slice(0, 2000)}\n\`\`\``);
    }
    return lines.join('\n');
  };
  return `${fmt(original, 'ORIGINAL')}\n\n${fmt(reconstructed, 'RECONSTRUCTED')}`;
}

function parseFidelityResponse(response: string): FidelityReport {
  const stripped = response
    .replace(/^```(?:json)?\n?/, '')
    .replace(/\n?```$/, '')
    .trim();
  try {
    const parsed = JSON.parse(stripped);
    return {
      critique: parsed.critique ?? '',
      preserved: Array.isArray(parsed.preserved) ? parsed.preserved : [],
      lost: Array.isArray(parsed.lost) ? parsed.lost : [],
      changed: Array.isArray(parsed.changed) ? parsed.changed : [],
      score: typeof parsed.score === 'number' ? parsed.score : 0,
    };
  } catch {
    return { critique: '', preserved: [], lost: [], changed: [], score: 0 };
  }
}

export async function reviewFidelity(
  original: FileTree,
  reconstructed: FileTree,
  adapter: LLMAdapter
): Promise<FidelityReport> {
  const prompt = buildFidelityPrompt(original, reconstructed);
  const response = await adapter.complete(prompt, FIDELITY_SYSTEM);
  return parseFidelityResponse(response);
}
