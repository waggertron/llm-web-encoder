import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LLM Web Encoder',
  description: 'Encode and decode web applications to a portable 4-file scaffold',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav style={{
          position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
          borderBottom: '1px solid var(--border)',
          background: 'rgba(6,13,24,0.9)',
          backdropFilter: 'blur(12px)',
          display: 'flex', alignItems: 'center', gap: '32px',
          padding: '0 32px', height: '48px',
        }}>
          <a href="/" style={{ fontFamily: 'var(--display)', fontSize: '20px', letterSpacing: '0.1em', color: 'var(--cyan)' }}>
            LLM-WEB-ENCODER
          </a>
          <div style={{ flex: 1 }} />
          <span className="badge badge-cyan">v0.0.1</span>
        </nav>
        <main style={{ paddingTop: '48px', minHeight: '100vh' }}>
          {children}
        </main>
      </body>
    </html>
  );
}
