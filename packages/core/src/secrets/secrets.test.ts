import { describe, it, expect, vi, beforeEach } from 'vitest';
import { resolveSecrets, parseSecretsSchema, DotenvResolver } from './index.js';
import { writeFileSync, mkdirSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

const SAMPLE_SECRETS_MD = `# Secrets

\`\`\`yaml
DATABASE_URL:
  description: PostgreSQL connection string
  required: true
  service: database
  example: postgres://user:pass@host:5432/db

STRIPE_SECRET_KEY:
  description: Stripe API secret key
  required: true
  service: payments
  example: sk_test_...

OPTIONAL_FEATURE_FLAG:
  description: Optional feature toggle
  required: false
  service: config
  example: "true"
\`\`\`

## Sources

\`\`\`yaml
local: .env
\`\`\`
`;

describe('parseSecretsSchema', () => {
  it('extracts secret key definitions from SECRETS.md', () => {
    const schema = parseSecretsSchema(SAMPLE_SECRETS_MD);

    expect(schema.secrets).toHaveProperty('DATABASE_URL');
    expect(schema.secrets).toHaveProperty('STRIPE_SECRET_KEY');
    expect(schema.secrets['DATABASE_URL'].required).toBe(true);
    expect(schema.secrets['DATABASE_URL'].description).toBe('PostgreSQL connection string');
  });

  it('parses the sources section', () => {
    const schema = parseSecretsSchema(SAMPLE_SECRETS_MD);
    expect(schema.sources.local).toBe('.env');
  });

  it('returns empty secrets for empty input', () => {
    const schema = parseSecretsSchema('');
    expect(schema.secrets).toEqual({});
    expect(schema.sources).toEqual({});
  });
});

describe('DotenvResolver', () => {
  const TMP_DIR = join(tmpdir(), 'llm-web-encoder-secrets-test');

  beforeEach(() => {
    mkdirSync(TMP_DIR, { recursive: true });
  });

  it('reads key-value pairs from a .env file', async () => {
    writeFileSync(
      join(TMP_DIR, '.env'),
      'DATABASE_URL=postgres://localhost/mydb\nSTRIPE_SECRET_KEY=sk_test_abc\n'
    );
    const resolver = new DotenvResolver(join(TMP_DIR, '.env'));
    const result = await resolver.resolve(['DATABASE_URL', 'STRIPE_SECRET_KEY']);

    expect(result['DATABASE_URL']).toBe('postgres://localhost/mydb');
    expect(result['STRIPE_SECRET_KEY']).toBe('sk_test_abc');
  });

  it('returns undefined for missing keys', async () => {
    writeFileSync(join(TMP_DIR, '.env.sparse'), 'DATABASE_URL=postgres://localhost\n');
    const resolver = new DotenvResolver(join(TMP_DIR, '.env.sparse'));
    const result = await resolver.resolve(['DATABASE_URL', 'MISSING_KEY']);

    expect(result['DATABASE_URL']).toBe('postgres://localhost');
    expect(result['MISSING_KEY']).toBeUndefined();
  });

  it('returns empty object when .env file does not exist', async () => {
    const resolver = new DotenvResolver(join(TMP_DIR, 'nonexistent.env'));
    const result = await resolver.resolve(['DATABASE_URL']);
    expect(result).toEqual({});
  });
});

describe('resolveSecrets', () => {
  it('merges resolved values with schema keys', async () => {
    const schema = parseSecretsSchema(SAMPLE_SECRETS_MD);
    const mockResolver = {
      resolve: vi.fn().mockResolvedValue({
        DATABASE_URL: 'postgres://localhost/test',
        STRIPE_SECRET_KEY: 'sk_test_live',
      }),
    };

    const result = await resolveSecrets(schema, mockResolver);

    expect(result['DATABASE_URL']).toBe('postgres://localhost/test');
    expect(result['STRIPE_SECRET_KEY']).toBe('sk_test_live');
  });

  it('omits optional keys that could not be resolved', async () => {
    const schema = parseSecretsSchema(SAMPLE_SECRETS_MD);
    const mockResolver = {
      resolve: vi.fn().mockResolvedValue({
        DATABASE_URL: 'postgres://localhost',
        STRIPE_SECRET_KEY: 'sk_test',
      }),
    };

    const result = await resolveSecrets(schema, mockResolver);
    expect(result['OPTIONAL_FEATURE_FLAG']).toBeUndefined();
  });
});
