'use client';

import { useEffect, useState } from 'react';
import type { EncodeJob } from '@/lib/jobs';

const FILE_COLORS: Record<string, string> = {
  'AGENTS.md': 'var(--cyan)',
  'DESIGN.md': 'var(--amber)',
  'CONTENT.md': 'var(--green)',
  'SECRETS.md': 'var(--red)',
};

export default function EncodeResultPage({ params }: { params: { jobId: string } }) {
  const [job, setJob] = useState<EncodeJob | null>(null);
  const [activeFile, setActiveFile] = useState('AGENTS.md');
  const [showDraft, setShowDraft] = useState(false);

  useEffect(() => {
    const poll = async () => {
      const res = await fetch(`/api/job/${params.jobId}`);
      const data = await res.json();
      setJob(data);
      if (data.status === 'pending' || data.status === 'running') {
        setTimeout(poll, 1500);
      }
    };
    poll();
  }, [params.jobId]);

  const fileMap: Record<string, string> = job?.artifacts?.final
    ? {
        'AGENTS.md': job.artifacts.final.agents,
        'DESIGN.md': job.artifacts.final.design,
        'CONTENT.md': job.artifacts.final.content,
        'SECRETS.md': job.artifacts.final.secrets,
      }
    : {};

  const draftMap: Record<string, string> = job?.artifacts?.draft
    ? {
        'AGENTS.md': job.artifacts.draft.agents,
        'DESIGN.md': job.artifacts.draft.design,
        'CONTENT.md': job.artifacts.draft.content,
        'SECRETS.md': job.artifacts.draft.secrets,
      }
    : {};

  return (
    <div style={{ padding: '32px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <a href="/" style={{ color: 'var(--text-dim)', fontSize: '12px' }}>← home</a>
        <span style={{ color: 'var(--border)' }}>/</span>
        <span className="label">ENCODE JOB</span>
        <code style={{ fontSize: '11px', color: 'var(--text-dim)', background: 'var(--bg-3)', padding: '2px 8px' }}>{params.jobId}</code>
        <span className={`badge ${
          job?.status === 'done' ? 'badge-green' :
          job?.status === 'error' ? 'badge-red' :
          job?.status === 'running' ? 'badge-amber' : 'badge-cyan'
        }`}>{job?.status ?? 'loading'}</span>
      </div>

      {job?.status === 'running' || job?.status === 'pending' ? (
        <div className="panel" style={{ padding: '48px', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', marginBottom: '16px', animation: 'blink 1s infinite' }}>◈</div>
          <div className="label">Encoding project with adversarial distillation...</div>
          <div style={{ marginTop: '8px', color: 'var(--text-dim)', fontSize: '11px' }}>
            Pass 1: Encode → Pass 2: Critique → Pass 3: Distill
          </div>
        </div>
      ) : job?.status === 'error' ? (
        <div className="panel" style={{ padding: '32px', border: '1px solid var(--red)' }}>
          <div style={{ color: 'var(--red)', marginBottom: '8px', fontWeight: 700 }}>ENCODE FAILED</div>
          <code style={{ fontSize: '12px', color: 'var(--text-dim)' }}>{job.error}</code>
        </div>
      ) : job?.status === 'done' ? (
        <div style={{ display: 'grid', gridTemplateRows: 'auto 1fr', gap: '16px', height: 'calc(100vh - 160px)' }}>
          {/* File tabs */}
          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
            {Object.keys(fileMap).map((name) => (
              <button key={name} onClick={() => setActiveFile(name)} style={{
                padding: '8px 20px',
                background: activeFile === name ? 'var(--bg-3)' : 'transparent',
                border: `1px solid ${activeFile === name ? FILE_COLORS[name] : 'var(--border)'}`,
                borderBottom: activeFile === name ? `2px solid ${FILE_COLORS[name]}` : '1px solid var(--border)',
                color: activeFile === name ? FILE_COLORS[name] : 'var(--text-dim)',
                fontFamily: 'var(--mono)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}>{name}</button>
            ))}
            <div style={{ flex: 1 }} />
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: 'var(--text-dim)', fontSize: '11px' }}>
              <input type="checkbox" checked={showDraft} onChange={(e) => setShowDraft(e.target.checked)}
                style={{ accentColor: 'var(--cyan)', width: '14px', height: '14px' }} />
              Show draft
            </label>
            <button
              onClick={() => {
                const el = document.createElement('a');
                const blob = new Blob([fileMap[activeFile]], { type: 'text/markdown' });
                el.href = URL.createObjectURL(blob);
                el.download = activeFile;
                el.click();
              }}
              style={{
                padding: '6px 16px', background: 'transparent',
                border: '1px solid var(--border)', color: 'var(--text-dim)',
                fontFamily: 'var(--mono)', fontSize: '11px', cursor: 'pointer',
              }}
            >↓ Download</button>
          </div>

          {/* File content */}
          <div style={{ display: 'grid', gridTemplateColumns: showDraft ? '1fr 1fr' : '1fr', gap: '16px', overflow: 'hidden' }}>
            <div className="panel" style={{ overflow: 'auto', padding: '0' }}>
              <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-3)' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: FILE_COLORS[activeFile], display: 'inline-block' }} />
                <span className="label">{activeFile} — DISTILLED</span>
              </div>
              <pre style={{ padding: '20px', fontSize: '12px', lineHeight: '1.7', whiteSpace: 'pre-wrap', color: 'var(--text)', margin: 0 }}>
                {fileMap[activeFile]}
              </pre>
            </div>
            {showDraft && (
              <div className="panel" style={{ overflow: 'auto', padding: '0', opacity: 0.7 }}>
                <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-3)' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--text-dim)', display: 'inline-block' }} />
                  <span className="label">{activeFile} — DRAFT</span>
                </div>
                <pre style={{ padding: '20px', fontSize: '12px', lineHeight: '1.7', whiteSpace: 'pre-wrap', color: 'var(--text-dim)', margin: 0 }}>
                  {draftMap[activeFile]}
                </pre>
              </div>
            )}
          </div>

          {/* Decode button */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={async () => {
                const res = await fetch('/api/decode', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ files: job.artifacts!.final, provider: job.provider }),
                });
                const { jobId } = await res.json();
                window.location.href = `/decode/${jobId}`;
              }}
              style={{
                padding: '10px 28px', background: 'rgba(0,200,255,0.08)',
                border: '1px solid var(--cyan)', color: 'var(--cyan)',
                fontFamily: 'var(--mono)', fontSize: '12px', fontWeight: 700,
                letterSpacing: '0.1em', textTransform: 'uppercase', cursor: 'pointer',
              }}
            >▶ Decode back</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
