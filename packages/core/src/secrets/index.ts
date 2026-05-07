import { readFileSync, existsSync } from 'fs';
import yaml from 'js-yaml';

export interface SecretDefinition {
  description: string;
  required: boolean;
  service: string;
  example: string;
}

export interface SecretsSchema {
  secrets: Record<string, SecretDefinition>;
  sources: Record<string, string>;
}

export interface SecretResolver {
  resolve(keys: string[]): Promise<Record<string, string | undefined>>;
}

function extractYamlBlock(markdown: string, afterHeading?: string): string | null {
  const blocks: string[] = [];
  const fenceRe = /```ya?ml\n([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  while ((match = fenceRe.exec(markdown)) !== null) {
    blocks.push(match[1]);
  }

  if (blocks.length === 0) return null;
  if (!afterHeading) return blocks[0];

  const headingIdx = markdown.indexOf(afterHeading);
  if (headingIdx === -1) return blocks[0];

  fenceRe.lastIndex = 0;
  while ((match = fenceRe.exec(markdown)) !== null) {
    if (match.index > headingIdx) return match[1];
  }
  return blocks[0];
}

export function parseSecretsSchema(markdown: string): SecretsSchema {
  if (!markdown.trim()) return { secrets: {}, sources: {} };

  const secretsYaml = extractYamlBlock(markdown);
  const sourcesYaml = extractYamlBlock(markdown, '## Sources');

  const secrets = secretsYaml
    ? ((yaml.load(secretsYaml) as Record<string, SecretDefinition>) ?? {})
    : {};

  const sources = sourcesYaml
    ? ((yaml.load(sourcesYaml) as Record<string, string>) ?? {})
    : {};

  return { secrets, sources };
}

export class DotenvResolver implements SecretResolver {
  constructor(private envPath: string) {}

  async resolve(keys: string[]): Promise<Record<string, string | undefined>> {
    if (!existsSync(this.envPath)) return {};

    const content = readFileSync(this.envPath, 'utf-8');
    const parsed: Record<string, string> = {};

    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const value = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      parsed[key] = value;
    }

    return Object.fromEntries(keys.map((k) => [k, parsed[k]]));
  }
}

export async function resolveSecrets(
  schema: SecretsSchema,
  resolver: SecretResolver
): Promise<Record<string, string>> {
  const keys = Object.keys(schema.secrets);
  const resolved = await resolver.resolve(keys);

  const result: Record<string, string> = {};
  for (const key of keys) {
    if (resolved[key] !== undefined) {
      result[key] = resolved[key]!;
    }
  }
  return result;
}
