import React, { useState } from 'react'
import SearchForm from './SearchForm'
import PaperCard from './PaperCard'
import { searchPapers } from './api'

// ── Skeleton loaders ────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border)',
      borderRadius: 'var(--r-lg)', padding: 24,
    }}>
      <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
        <div className="skeleton" style={{ width: 70, height: 22, borderRadius: 20 }} />
        <div className="skeleton" style={{ width: 50, height: 22, borderRadius: 20 }} />
      </div>
      <div className="skeleton" style={{ height: 22, width: '80%', marginBottom: 8 }} />
      <div className="skeleton" style={{ height: 14, width: '40%', marginBottom: 16 }} />
      <div className="skeleton" style={{ height: 12, width: '100%', marginBottom: 6 }} />
      <div className="skeleton" style={{ height: 12, width: '90%', marginBottom: 6 }} />
      <div className="skeleton" style={{ height: 12, width: '70%', marginBottom: 18 }} />
      <div style={{ display: 'flex', gap: 8 }}>
        <div className="skeleton" style={{ width: 60, height: 22, borderRadius: 20 }} />
        <div className="skeleton" style={{ width: 80, height: 22, borderRadius: 20 }} />
      </div>
    </div>
  )
}

// ── Stats bar ────────────────────────────────────────────────────────────────

function StatsBar({ result }) {
  const journals = result.papers.filter(p => p.publication_type === 'journal').length
  const conferences = result.papers.filter(p => p.publication_type === 'conference').length
  const withGaps = result.papers.filter(p => p.research_gaps?.length > 0).length
  const avgCitations = result.papers.length
    ? Math.round(result.papers.reduce((acc, p) => acc + (p.citation_count || 0), 0) / result.papers.length)
    : 0

  const stats = [
    { label: 'Papers Found', value: result.total_found },
    { label: 'Journals', value: journals },
    { label: 'Conferences', value: conferences },
    { label: 'With Gaps', value: withGaps },
    { label: 'Avg Citations', value: avgCitations.toLocaleString() },
    { label: 'Search Time', value: `${result.search_duration_ms}ms` },
  ]

  return (
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
      gap: 1, background: 'var(--border)', borderRadius: 'var(--r-md)',
      overflow: 'hidden', marginBottom: 32,
    }}>
      {stats.map(s => (
        <div key={s.label} style={{
          background: 'var(--bg-card)', padding: '14px 20px', textAlign: 'center',
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent)' }}>
            {s.value}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 2 }}>
            {s.label}
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Empty state ──────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
      <div style={{ fontSize: '3rem', marginBottom: 16 }}>🔭</div>
      <h3 style={{ fontSize: '1.2rem', marginBottom: 8, color: 'var(--text-muted)' }}>No papers found</h3>
      <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem' }}>
        Try broadening your search terms or adjusting the year range.
      </p>
    </div>
  )
}

// ── Hero ─────────────────────────────────────────────────────────────────────

function Hero() {
  return (
    <div style={{ textAlign: 'center', paddingBottom: 40 }}>
      {/* Logo mark */}
      <div style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 60, height: 60, borderRadius: 18,
        background: 'var(--accent-dim)', border: '1px solid rgba(240,180,41,0.25)',
        marginBottom: 20, fontSize: '1.8rem',
      }}>
        ◈
      </div>

      <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3.2rem)', fontWeight: 800, letterSpacing: '-0.04em', marginBottom: 14 }}>
        Research<span style={{ color: 'var(--accent)' }}>Lens</span>
      </h1>
      <p style={{ fontSize: '1.05rem', color: 'var(--text-muted)', maxWidth: 520, margin: '0 auto 8px' }}>
        AI-powered discovery of high-impact Computer Science papers.
        Pinpoints research gaps so you know exactly where to focus.
      </p>
      <p style={{ fontSize: '0.82rem', color: 'var(--text-dim)' }}>
        Powered by Semantic Scholar · OpenAlex · Claude AI
      </p>
    </div>
  )
}

// ── Error Banner ─────────────────────────────────────────────────────────────

function ErrorBanner({ message, onDismiss }) {
  return (
    <div style={{
      background: 'var(--red-dim)', border: '1px solid rgba(248,113,113,0.3)',
      borderRadius: 'var(--r-md)', padding: '14px 18px',
      display: 'flex', alignItems: 'flex-start', gap: 12, marginTop: 20,
    }}>
      <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>⚠</span>
      <div style={{ flex: 1 }}>
        <p style={{ fontWeight: 600, color: 'var(--red)', marginBottom: 4, fontSize: '0.9rem' }}>Search failed</p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>{message}</p>
      </div>
      <button onClick={onDismiss} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '1rem' }}>✕</button>
    </div>
  )
}

// ── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [loading, setLoading]   = useState(false)
  const [result, setResult]     = useState(null)
  const [error, setError]       = useState(null)
  const [lastQuery, setLastQuery] = useState('')

  async function handleSearch(params) {
    setLoading(true)
    setError(null)
    setLastQuery(params.domain)
    try {
      const data = await searchPapers(params)
      setResult(data)
      window.scrollTo({ top: 360, behavior: 'smooth' })
    } catch (err) {
      const msg = err.response?.data?.detail
        || err.message
        || 'An unexpected error occurred. Make sure the backend server is running.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      backgroundImage: `
        radial-gradient(ellipse 80% 50% at 50% -10%, rgba(240,180,41,0.07) 0%, transparent 70%),
        radial-gradient(ellipse 60% 40% at 80% 100%, rgba(79,142,247,0.05) 0%, transparent 70%)
      `,
    }}>
      {/* Subtle grid overlay */}
      <div style={{
        position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
        backgroundImage: `linear-gradient(var(--border) 1px, transparent 1px),
                          linear-gradient(90deg, var(--border) 1px, transparent 1px)`,
        backgroundSize: '48px 48px',
        opacity: 0.25,
      }} />

      <div style={{ position: 'relative', zIndex: 1, maxWidth: 960, margin: '0 auto', padding: '60px 24px 80px' }}>

        <Hero />

        {/* Search panel */}
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 'var(--r-xl)', padding: '28px 32px',
          boxShadow: 'var(--shadow-card)', marginBottom: 40,
        }}>
          <SearchForm onSearch={handleSearch} loading={loading} />

          {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
        </div>

        {/* Loading skeletons */}
        {loading && (
          <div>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24,
              padding: '12px 18px', background: 'var(--accent-dim)',
              borderRadius: 'var(--r-md)', border: '1px solid rgba(240,180,41,0.2)',
            }}>
              <span className="spin" style={{
                display: 'block', width: 16, height: 16,
                border: '2px solid rgba(240,180,41,0.3)', borderTopColor: 'var(--accent)',
                borderRadius: '50%',
              }} />
              <p style={{ fontSize: '0.88rem', color: 'var(--accent)', fontWeight: 600 }}>
                Claude is generating your search query and fetching papers…
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
            </div>
          </div>
        )}

        {/* Results */}
        {!loading && result && (
          <div>
            {/* Query info */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              flexWrap: 'wrap', gap: 12, marginBottom: 20,
            }}>
              <div>
                <h2 style={{ fontSize: '1.1rem', color: 'var(--text)', marginBottom: 4 }}>
                  Results for <span style={{ color: 'var(--accent)' }}>"{lastQuery}"</span>
                </h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  AI query used:&nbsp;
                  <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent2)' }}>
                    {result.query_used}
                  </span>
                </p>
              </div>
            </div>

            <StatsBar result={result} />

            {result.papers.length === 0
              ? <EmptyState />
              : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {result.papers.map((paper, i) => (
                    <PaperCard key={paper.paper_id || i} paper={paper} index={i} />
                  ))}
                </div>
              )
            }
          </div>
        )}

        {/* Footer */}
        <footer style={{
          marginTop: 60, textAlign: 'center', padding: '24px 0',
          borderTop: '1px solid var(--border)',
        }}>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
            ResearchLens — Data from&nbsp;
            <a href="https://www.semanticscholar.org" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-muted)' }}>Semantic Scholar</a>
            &nbsp;&amp;&nbsp;
            <a href="https://openalex.org" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-muted)' }}>OpenAlex</a>
            &nbsp;· AI by&nbsp;
            <a href="https://anthropic.com" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-muted)' }}>Anthropic Claude</a>
          </p>
        </footer>
      </div>
    </div>
  )
}
