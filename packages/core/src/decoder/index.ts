import type { LLMAdapter } from '../adapters/index.js';
import type { EncodedFiles, FileTree } from '../types.js';

export interface DecodeOptions {
  stack?: string;
}

const DECODER_SYSTEM = `You are an expert software engineer. You are given a 4-file specification of a web application:
- AGENTS.md: logic and behavior layer
- DESIGN.md: presentation and UI layer
- CONTENT.md: data models and content layer
- SECRETS.md: secrets and configuration structure

Your job is to reconstruct a complete, runnable web application from these specifications.

Output a JSON object where keys are file paths (relative to project root) and values are the complete file contents. Include all necessary files: source code, config files, package.json, etc.

Output ONLY the JSON object. No commentary, no markdown wrapper.`;

function parseFileTree(response: string): FileTree {
  const stripped = response
    .replace(/^```(?:json)?\n?/, '')
    .replace(/\n?```$/, '')
    .trim();
  try {
    const parsed = JSON.parse(stripped);
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return parsed as FileTree;
    }
    return {};
  } catch {
    return {};
  }
}

export async function decodeFiles(
  files: EncodedFiles,
  adapter: LLMAdapter,
  options: DecodeOptions = {}
): Promise<FileTree> {
  const stackHint = options.stack ? `\n\nTarget stack: ${options.stack}` : '';

  const prompt = `# AGENTS.md\n${files.agents}\n\n# DESIGN.md\n${files.design}\n\n# CONTENT.md\n${files.content}\n\n# SECRETS.md\n${files.secrets}${stackHint}`;

  const response = await adapter.complete(prompt, DECODER_SYSTEM);
  return parseFileTree(response);
}
