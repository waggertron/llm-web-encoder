'use client';

import { useEffect, useState } from 'react';
import type { DecodeJob } from '@/lib/jobs';

export default function DecodeResultPage({ params }: { params: { jobId: string } }) {
  const [job, setJob] = useState<DecodeJob | null>(null);
  const [activeFile, setActiveFile] = useState<string | null>(null);

  useEffect(() => {
    const poll = async () => {
      const res = await fetch(`/api/job/${params.jobId}`);
      const data = await res.json();
      setJob(data);
      if (data.files) {
        const first = Object.keys(data.files)[0];
        if (first) setActiveFile(first);
      }
      if (data.status === 'pending' || data.status === 'running') {
        setTimeout(poll, 1500);
      }
    };
    poll();
  }, [params.jobId]);

  const files = job?.files ?? {};
  const filePaths = Object.keys(files).sort();

  return (
    <div style={{ padding: '32px', maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <a href="/" style={{ color: 'var(--text-dim)', fontSize: '12px' }}>← home</a>
        <span style={{ color: 'var(--border)' }}>/</span>
        <span className="label">DECODE JOB</span>
        <code style={{ fontSize: '11px', color: 'var(--text-dim)', background: 'var(--bg-3)', padding: '2px 8px' }}>{params.jobId}</code>
        <span className={`badge ${job?.status === 'done' ? 'badge-green' : job?.status === 'error' ? 'badge-red' : 'badge-amber'}`}>
          {job?.status ?? 'loading'}
        </span>
        {job?.status === 'done' && (
          <span style={{ color: 'var(--text-dim)', fontSize: '11px' }}>{filePaths.length} files reconstructed</span>
        )}
      </div>

      {(job?.status === 'running' || job?.status === 'pending') && (
        <div className="panel" style={{ padding: '48px', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', marginBottom: '16px', animation: 'blink 1s infinite' }}>◈</div>
          <div className="label">Decoding scaffold to project files...</div>
        </div>
      )}

      {job?.status === 'error' && (
        <div className="panel" style={{ padding: '32px', border: '1px solid var(--red)' }}>
          <div style={{ color: 'var(--red)', fontWeight: 700, marginBottom: '8px' }}>DECODE FAILED</div>
          <code style={{ fontSize: '12px', color: 'var(--text-dim)' }}>{job.error}</code>
        </div>
      )}

      {job?.status === 'done' && (
        <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '16px', height: 'calc(100vh - 160px)' }}>
          {/* File tree */}
          <div className="panel" style={{ overflow: 'auto' }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
              <span className="label">File Tree</span>
            </div>
            <div style={{ padding: '8px 0' }}>
              {filePaths.map((path) => (
                <button key={path} onClick={() => setActiveFile(path)} style={{
                  display: 'block', width: '100%', textAlign: 'left',
                  padding: '6px 16px',
                  background: activeFile === path ? 'rgba(0,200,255,0.08)' : 'transparent',
                  border: 'none',
                  borderLeft: `2px solid ${activeFile === path ? 'var(--cyan)' : 'transparent'}`,
                  color: activeFile === path ? 'var(--cyan)' : 'var(--text-dim)',
                  fontFamily: 'var(--mono)',
                  fontSize: '11px',
                  cursor: 'pointer',
                  transition: 'all 0.1s',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}>{path}</button>
              ))}
            </div>
          </div>

          {/* File viewer */}
          <div className="panel" style={{ overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
            {activeFile ? (
              <>
                <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', background: 'var(--bg-3)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className="label" style={{ color: 'var(--cyan)' }}>{activeFile}</span>
                  <div style={{ flex: 1 }} />
                  <button
                    onClick={() => {
                      const blob = new Blob([files[activeFile]], { type: 'text/plain' });
                      const el = document.createElement('a');
                      el.href = URL.createObjectURL(blob);
                      el.download = activeFile.split('/').pop()!;
                      el.click();
                    }}
                    style={{
                      padding: '4px 12px', background: 'transparent',
                      border: '1px solid var(--border)', color: 'var(--text-dim)',
                      fontFamily: 'var(--mono)', fontSize: '11px', cursor: 'pointer',
                    }}
                  >↓ Download</button>
                </div>
                <pre style={{ padding: '20px', fontSize: '12px', lineHeight: '1.7', whiteSpace: 'pre-wrap', color: 'var(--text)', margin: 0, flex: 1 }}>
                  {files[activeFile]}
                </pre>
              </>
            ) : (
              <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-dim)' }}>Select a file</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
