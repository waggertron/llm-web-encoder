'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const PROVIDERS = ['anthropic', 'openai', 'ollama'];

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<'encode' | 'decode' | 'compare'>('encode');
  const [projectPath, setProjectPath] = useState('');
  const [provider, setProvider] = useState('anthropic');
  const [providers, setProviders] = useState(['anthropic', 'openai']);
  const [agents, setAgents] = useState('');
  const [design, setDesign] = useState('');
  const [content, setContent] = useState('');
  const [secrets, setSecrets] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    setLoading(true);
    setError('');
    try {
      if (mode === 'encode') {
        const res = await fetch('/api/encode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectPath, provider }),
        });
        const { jobId } = await res.json();
        router.push(`/encode/${jobId}`);
      } else if (mode === 'decode') {
        const res = await fetch('/api/decode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ files: { agents, design, content, secrets }, provider }),
        });
        const { jobId } = await res.json();
        router.push(`/decode/${jobId}`);
      } else {
        const res = await fetch('/api/compare', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectPath, providers }),
        });
        const { jobId } = await res.json();
        router.push(`/compare/${jobId}`);
      }
    } catch (e) {
      setError(String(e));
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', padding: '48px 32px', maxWidth: '960px', margin: '0 auto' }}>

      {/* Hero */}
      <div style={{ marginBottom: '64px', animation: 'fade-up 0.6s ease forwards' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px' }}>
          <div style={{
            width: '48px', height: '2px',
            background: 'linear-gradient(90deg, var(--cyan), transparent)',
          }} />
          <span className="label">Signal Processing System</span>
        </div>
        <h1 style={{
          fontFamily: 'var(--display)',
          fontSize: 'clamp(48px, 8vw, 96px)',
          lineHeight: '0.95',
          letterSpacing: '0.03em',
          color: 'var(--text-bright)',
          marginBottom: '24px',
        }}>
          LLM WEB<br />
          <span style={{ color: 'var(--cyan)' }}>ENCODER</span>
        </h1>
        <p style={{ maxWidth: '560px', color: 'var(--text-dim)', lineHeight: '1.7' }}>
          Compress any web application into a portable 4-file scaffold — then reconstruct it with any LLM.
          Adversarial distillation hardens the output. Cross-provider comparison scores fidelity.
        </p>
      </div>

      {/* Mode selector */}
      <div style={{
        display: 'flex', gap: '2px', marginBottom: '32px',
        borderBottom: '1px solid var(--border)',
        paddingBottom: '0',
      }}>
        {(['encode', 'decode', 'compare'] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} style={{
            background: mode === m ? 'var(--bg-3)' : 'transparent',
            color: mode === m ? 'var(--cyan)' : 'var(--text-dim)',
            border: '1px solid transparent',
            borderBottom: mode === m ? '2px solid var(--cyan)' : '2px solid transparent',
            padding: '10px 24px',
            fontFamily: 'var(--mono)',
            fontSize: '12px',
            fontWeight: 700,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            transition: 'all 0.15s',
            cursor: 'pointer',
            marginBottom: '-1px',
          }}>
            {m === 'encode' ? '→ Encode' : m === 'decode' ? '← Decode' : '⇄ Compare'}
          </button>
        ))}
      </div>

      {/* Form */}
      <div className="panel" style={{ padding: '32px', animation: 'fade-up 0.5s ease 0.1s forwards', opacity: 0 }}>

        {(mode === 'encode' || mode === 'compare') && (
          <div style={{ marginBottom: '24px' }}>
            <div className="label" style={{ marginBottom: '8px' }}>Project Path</div>
            <input
              value={projectPath}
              onChange={(e) => setProjectPath(e.target.value)}
              placeholder="/absolute/path/to/your/project"
              style={{ width: '100%', fontSize: '13px', padding: '10px 14px' }}
            />
            <div style={{ marginTop: '6px', color: 'var(--text-dim)', fontSize: '11px' }}>
              Absolute path to the project directory on this machine.
            </div>
          </div>
        )}

        {mode === 'decode' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
            {[
              { label: 'AGENTS.md', value: agents, set: setAgents },
              { label: 'DESIGN.md', value: design, set: setDesign },
              { label: 'CONTENT.md', value: content, set: setContent },
              { label: 'SECRETS.md', value: secrets, set: setSecrets },
            ].map(({ label, value, set }) => (
              <div key={label}>
                <div className="label" style={{ marginBottom: '8px', color: 'var(--cyan)' }}>{label}</div>
                <textarea
                  value={value}
                  onChange={(e) => set(e.target.value)}
                  placeholder={`Paste ${label} content here...`}
                  style={{ width: '100%', height: '160px', fontSize: '12px', resize: 'vertical', padding: '10px 12px' }}
                />
              </div>
            ))}
          </div>
        )}

        {mode !== 'compare' && (
          <div style={{ marginBottom: '24px' }}>
            <div className="label" style={{ marginBottom: '8px' }}>Provider</div>
            <div style={{ display: 'flex', gap: '8px' }}>
              {PROVIDERS.map((p) => (
                <button key={p} onClick={() => setProvider(p)} style={{
                  padding: '6px 16px',
                  background: provider === p ? 'rgba(0,200,255,0.1)' : 'transparent',
                  border: `1px solid ${provider === p ? 'var(--cyan)' : 'var(--border)'}`,
                  color: provider === p ? 'var(--cyan)' : 'var(--text-dim)',
                  fontFamily: 'var(--mono)',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}>
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'compare' && (
          <div style={{ marginBottom: '24px' }}>
            <div className="label" style={{ marginBottom: '8px' }}>Providers to Compare</div>
            <div style={{ display: 'flex', gap: '8px' }}>
              {PROVIDERS.map((p) => (
                <button key={p} onClick={() => setProviders(prev =>
                  prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]
                )} style={{
                  padding: '6px 16px',
                  background: providers.includes(p) ? 'rgba(0,200,255,0.1)' : 'transparent',
                  border: `1px solid ${providers.includes(p) ? 'var(--cyan)' : 'var(--border)'}`,
                  color: providers.includes(p) ? 'var(--cyan)' : 'var(--text-dim)',
                  fontFamily: 'var(--mono)',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}>
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div style={{ marginBottom: '16px', padding: '10px 14px', border: '1px solid var(--red)', color: 'var(--red)', fontSize: '12px' }}>
            ⚠ {error}
          </div>
        )}

        <button onClick={submit} disabled={loading} style={{
          padding: '12px 32px',
          background: loading ? 'var(--bg-3)' : 'rgba(0,200,255,0.1)',
          border: `1px solid ${loading ? 'var(--border)' : 'var(--cyan)'}`,
          color: loading ? 'var(--text-dim)' : 'var(--cyan)',
          fontFamily: 'var(--mono)',
          fontSize: '12px',
          fontWeight: 700,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          cursor: loading ? 'not-allowed' : 'pointer',
          transition: 'all 0.2s',
        }}>
          {loading ? '▶ PROCESSING...' : mode === 'encode' ? '▶ ENCODE PROJECT' : mode === 'decode' ? '▶ DECODE FILES' : '▶ RUN COMPARISON'}
        </button>
      </div>

      {/* Explainer */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginTop: '48px' }}>
        {[
          { file: 'AGENTS.md', role: 'Logic', desc: 'Business logic, API behavior, auth rules, state management', color: 'var(--cyan)' },
          { file: 'DESIGN.md', role: 'Presentation', desc: 'Component hierarchy, routing, layout, styles, responsive behavior', color: 'var(--amber)' },
          { file: 'CONTENT.md', role: 'Data', desc: 'Schemas, seed data, user-facing copy — markdown with embedded YAML', color: 'var(--green)' },
          { file: 'SECRETS.md', role: 'Config', desc: 'Secret key structure and source resolution. Never stores real values.', color: 'var(--red)' },
        ].map(({ file, role, desc, color }, i) => (
          <div key={file} className="panel" style={{ padding: '20px', animation: `fade-up 0.5s ease ${0.15 + i * 0.08}s forwards`, opacity: 0 }}>
            <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', color, marginBottom: '8px' }}>{file}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>{role} layer</div>
            <div style={{ fontSize: '11px', color: 'var(--text-dim)', lineHeight: 1.6 }}>{desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
