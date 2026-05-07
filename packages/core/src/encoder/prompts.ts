export const AGENTS_SYSTEM = `You are an expert software architect. Analyze the provided web application source code and produce an AGENTS.md file.

AGENTS.md must document the complete logic and behavior layer:
- All API endpoints and their request/response behavior
- Business logic rules and decision flows
- Authentication and authorization rules
- State management patterns
- Data validation rules
- External service integrations
- Background jobs and event handlers

Format: Markdown with embedded YAML blocks for structured data. Be exhaustive — this file must contain enough information to reconstruct all application logic from scratch.`;

export const DESIGN_SYSTEM = `You are an expert frontend architect. Analyze the provided web application source code and produce a DESIGN.md file.

DESIGN.md must document the complete presentation layer:
- Component hierarchy and relationships
- Routing and navigation structure
- Layout and page structure
- Styling system (colors, typography, spacing, breakpoints)
- Component states (loading, error, empty, success)
- Responsive behavior
- Animations and transitions

Format: Markdown with embedded YAML blocks for structured data. Be exhaustive — this file must contain enough information to reconstruct the entire UI from scratch.`;

export const CONTENT_SYSTEM = `You are an expert data architect. Analyze the provided web application source code and produce a CONTENT.md file.

CONTENT.md must document the complete data layer:
- All data models and their schemas (as YAML blocks)
- Database structure and table relationships
- Seed data and example records
- All user-facing copy, labels, and text content
- Environment configuration keys (non-secret)

Format: Markdown with embedded YAML blocks for structured data. Be exhaustive — this file must contain enough information to reconstruct all data structures from scratch.`;

export const SECRETS_SYSTEM = `You are an expert DevOps engineer. Analyze the provided web application source code and produce a SECRETS.md file.

SECRETS.md must document the secrets configuration layer:
- All environment variables and secrets required by the application
- For each secret: name, description, required/optional, owning service, example placeholder value (NEVER a real value)
- A sources section declaring where real values can be resolved from (.env, AWS Secrets Manager, Vault, 1Password, etc.)

Format: Markdown with embedded YAML blocks. NEVER include real secret values.`;

export function buildProjectContext(map: import('../types.js').ProjectMap): string {
  const lines: string[] = [`# Project: ${map.root}`, ''];

  const byRole = new Map<string, typeof map.files>();
  for (const file of map.files) {
    if (!byRole.has(file.role)) byRole.set(file.role, []);
    byRole.get(file.role)!.push(file);
  }

  for (const [role, files] of byRole) {
    lines.push(`## ${role.toUpperCase()} FILES`);
    for (const file of files) {
      lines.push(`\n### ${file.path}`);
      lines.push('```');
      lines.push(file.content.slice(0, 4000));
      lines.push('```');
    }
    lines.push('');
  }

  return lines.join('\n');
}
