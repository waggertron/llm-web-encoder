'use client';

import { useEffect, useState } from 'react';
import type { CompareJob, CompareResult } from '@/lib/jobs';

const FILE_KEYS = ['agents', 'design', 'content', 'secrets'] as const;
const FILE_NAMES: Record<string, string> = {
  agents: 'AGENTS.md', design: 'DESIGN.md', content: 'CONTENT.md', secrets: 'SECRETS.md',
};
const FILE_COLORS: Record<string, string> = {
  agents: 'var(--cyan)', design: 'var(--amber)', content: 'var(--green)', secrets: 'var(--red)',
};

function ScoreBar({ score, color }: { score: number; color: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      <div style={{ flex: 1, height: '4px', background: 'var(--bg-3)', position: 'relative' }}>
        <div style={{
          position: 'absolute', left: 0, top: 0, bottom: 0,
          width: `${score * 100}%`,
          background: color,
          transition: 'width 1s ease',
        }} />
      </div>
      <span style={{ fontSize: '11px', color, minWidth: '36px', textAlign: 'right' }}>
        {(score * 100).toFixed(0)}%
      </span>
    </div>
  );
}

export default function CompareResultPage({ params }: { params: { jobId: string } }) {
  const [job, setJob] = useState<CompareJob | null>(null);
  const [activeFile, setActiveFile] = useState<typeof FILE_KEYS[number]>('agents');
  const [selectedProviders, setSelectedProviders] = useState<string[]>([]);

  useEffect(() => {
    const poll = async () => {
      const res = await fetch(`/api/job/${params.jobId}`);
      const data = await res.json();
      setJob(data);
      if (data.results?.length) {
        setSelectedProviders(data.results.map((r: CompareResult) => r.provider));
      }
      if (data.status === 'pending' || data.status === 'running') {
        setTimeout(poll, 2000);
      }
    };
    poll();
  }, [params.jobId]);

  const results = job?.results ?? [];
  const visibleResults = results.filter((r) => selectedProviders.includes(r.provider));

  return (
    <div style={{ padding: '32px', maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <a href="/" style={{ color: 'var(--text-dim)', fontSize: '12px' }}>← home</a>
        <span style={{ color: 'var(--border)' }}>/</span>
        <span className="label">COMPARE JOB</span>
        <code style={{ fontSize: '11px', color: 'var(--text-dim)', background: 'var(--bg-3)', padding: '2px 8px' }}>{params.jobId}</code>
        <span className={`badge ${job?.status === 'done' ? 'badge-green' : job?.status === 'error' ? 'badge-red' : 'badge-amber'}`}>
          {job?.status ?? 'loading'}
        </span>
      </div>

      {(job?.status === 'running' || job?.status === 'pending') && (
        <div className="panel" style={{ padding: '48px', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', marginBottom: '16px', animation: 'blink 1s infinite' }}>◈</div>
          <div className="label">Running encode → distill → decode → review across {job?.providers?.length} providers...</div>
        </div>
      )}

      {job?.status === 'done' && results.length > 0 && (
        <div>
          {/* Scores table */}
          <div className="panel" style={{ marginBottom: '24px', padding: '24px' }}>
            <div className="label" style={{ marginBottom: '16px' }}>Fidelity Scores</div>
            <div style={{ display: 'grid', gridTemplateColumns: `160px repeat(${results.length}, 1fr)`, gap: '8px 24px', alignItems: 'center' }}>
              <div />
              {results.map((r) => (
                <div key={r.provider} style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-bright)', textAlign: 'center' }}>
                  {r.provider}
                </div>
              ))}
              {['Structural', 'LLM Fidelity'].map((label, i) => (
                <>
                  <div key={label} className="label">{label}</div>
                  {results.map((r) => (
                    <ScoreBar
                      key={r.provider}
                      score={i === 0 ? r.structural : r.fidelity.score}
                      color={i === 0 ? 'var(--cyan)' : 'var(--green)'}
                    />
                  ))}
                </>
              ))}
            </div>
          </div>

          {/* Critique summaries */}
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${results.length}, 1fr)`, gap: '16px', marginBottom: '24px' }}>
            {results.map((r) => (
              <div key={r.provider} className="panel" style={{ padding: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <span className="label">{r.provider}</span>
                  <span className="badge badge-green">{(r.fidelity.score * 100).toFixed(0)}%</span>
                </div>
                <p style={{ fontSize: '11px', color: 'var(--text-dim)', lineHeight: 1.7, marginBottom: '12px' }}>
                  {r.fidelity.critique}
                </p>
                {r.fidelity.lost.length > 0 && (
                  <div>
                    <div style={{ fontSize: '10px', color: 'var(--red)', fontWeight: 700, marginBottom: '4px' }}>LOST</div>
                    {r.fidelity.lost.map((item) => (
                      <div key={item} style={{ fontSize: '11px', color: 'var(--text-dim)', paddingLeft: '8px' }}>· {item}</div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Side-by-side file view */}
          <div>
            <div style={{ display: 'flex', gap: '4px', marginBottom: '16px' }}>
              {FILE_KEYS.map((key) => (
                <button key={key} onClick={() => setActiveFile(key)} style={{
                  padding: '6px 16px',
                  background: activeFile === key ? 'var(--bg-3)' : 'transparent',
                  border: `1px solid ${activeFile === key ? FILE_COLORS[key] : 'var(--border)'}`,
                  borderBottom: activeFile === key ? `2px solid ${FILE_COLORS[key]}` : '1px solid var(--border)',
                  color: activeFile === key ? FILE_COLORS[key] : 'var(--text-dim)',
                  fontFamily: 'var(--mono)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}>{FILE_NAMES[key]}</button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${visibleResults.length}, 1fr)`, gap: '12px' }}>
              {visibleResults.map((r) => (
                <div key={r.provider} className="panel" style={{ overflow: 'auto', maxHeight: '480px' }}>
                  <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', background: 'var(--bg-3)', display: 'flex', alignItems: 'center', gap: '8px', position: 'sticky', top: 0 }}>
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: FILE_COLORS[activeFile], display: 'inline-block' }} />
                    <span className="label">{r.provider} / {FILE_NAMES[activeFile]}</span>
                  </div>
                  <pre style={{ padding: '16px', fontSize: '11px', lineHeight: '1.7', whiteSpace: 'pre-wrap', color: 'var(--text)', margin: 0 }}>
                    {r.artifacts.final[activeFile]}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
