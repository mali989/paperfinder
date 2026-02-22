import React, { useState } from 'react'

const GAP_LABELS = {
  future_work:  { label: 'Future Work', cls: 'badge-gap-future' },
  limitation:   { label: 'Limitation',  cls: 'badge-gap-limit'  },
  open_problem: { label: 'Open Problem', cls: 'badge-gap-open'  },
}

function truncate(text, maxLen = 300) {
  if (!text) return ''
  return text.length > maxLen ? text.slice(0, maxLen) + '…' : text
}

export default function PaperCard({ paper, index }) {
  const [expanded, setExpanded] = useState(false)
  const hasGaps = paper.research_gaps?.length > 0
  const delay = `${index * 0.07}s`

  const pubBadge = paper.publication_type === 'journal'
    ? 'badge-journal'
    : paper.publication_type === 'conference'
      ? 'badge-conference'
      : 'badge-other'

  const pubLabel = paper.publication_type === 'journal'
    ? '◆ Journal'
    : paper.publication_type === 'conference'
      ? '◇ Conference'
      : '· Other'

  return (
    <article
      className="fade-up"
      style={{
        animationDelay: delay,
        opacity: 0,
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-lg)',
        padding: '24px',
        boxShadow: 'var(--shadow-card)',
        transition: 'border-color 0.2s, box-shadow 0.2s',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = 'var(--border-lt)'
        e.currentTarget.style.boxShadow = 'var(--shadow-card), var(--shadow-glow)'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = 'var(--border)'
        e.currentTarget.style.boxShadow = 'var(--shadow-card)'
      }}
    >
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 12 }}>
        <div style={{ flex: 1 }}>
          {/* Venue + badges */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8, alignItems: 'center' }}>
            <span className={`badge ${pubBadge}`}>{pubLabel}</span>
            {paper.year && (
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: '0.75rem',
                color: 'var(--text-muted)', padding: '2px 8px',
                background: 'var(--bg-card2)', borderRadius: 'var(--r-sm)',
                border: '1px solid var(--border)',
              }}>
                {paper.year}
              </span>
            )}
            {paper.venue && (
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {paper.venue.length > 50 ? paper.venue.slice(0, 50) + '…' : paper.venue}
              </span>
            )}
          </div>

          {/* Title */}
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, lineHeight: 1.35, color: 'var(--text)' }}>
            <a href={paper.url} target="_blank" rel="noopener noreferrer"
               style={{ color: 'inherit', transition: 'color 0.15s' }}
               onMouseEnter={e => e.target.style.color = 'var(--accent)'}
               onMouseLeave={e => e.target.style.color = 'inherit'}
            >
              {paper.title}
            </a>
          </h3>
        </div>

        {/* Citations */}
        {paper.citation_count !== null && paper.citation_count !== undefined && (
          <div style={{ textAlign: 'center', flexShrink: 0 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.3rem', fontWeight: 700, color: 'var(--accent)', lineHeight: 1 }}>
              {paper.citation_count.toLocaleString()}
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: 2 }}>
              citations
            </div>
          </div>
        )}
      </div>

      {/* Authors */}
      {paper.authors?.length > 0 && (
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 12 }}>
          {paper.authors.slice(0, 4).map(a => a.name).join(', ')}
          {paper.authors.length > 4 && ` + ${paper.authors.length - 4} more`}
        </p>
      )}

      {/* Abstract */}
      <div style={{ marginBottom: 16 }}>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.7 }}>
          {expanded ? paper.abstract : truncate(paper.abstract, 280)}
        </p>
        {paper.abstract?.length > 280 && (
          <button
            onClick={() => setExpanded(!expanded)}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--accent2)', fontSize: '0.8rem', fontWeight: 600,
              padding: 0, marginTop: 6, fontFamily: 'var(--font-sans)',
            }}
          >
            {expanded ? '↑ Show less' : '↓ Read more'}
          </button>
        )}
      </div>

      {/* Research Gaps */}
      {hasGaps && (
        <div style={{
          background: 'var(--bg-card2)', border: '1px solid var(--border)',
          borderRadius: 'var(--r-md)', padding: '16px', marginBottom: 16,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <span style={{ fontSize: '0.85rem' }}>🔍</span>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Research Gaps Identified
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {paper.research_gaps.map((gap, i) => {
              const meta = GAP_LABELS[gap.category] || GAP_LABELS.future_work
              return (
                <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <span className={`badge ${meta.cls}`} style={{ marginTop: 2, flexShrink: 0 }}>
                    {meta.label}
                  </span>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text)', lineHeight: 1.5 }}>
                    "{gap.snippet}"
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Fields + Footer */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        {/* Fields of study chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {(paper.fields_of_study || []).slice(0, 4).map(f => (
            <span key={f} style={{
              display: 'inline-block', padding: '2px 8px', borderRadius: 20,
              background: 'var(--bg-card2)', border: '1px solid var(--border)',
              fontSize: '0.72rem', color: 'var(--text-muted)',
            }}>
              {f}
            </span>
          ))}
        </div>

        {/* Link */}
        <a
          href={paper.url} target="_blank" rel="noopener noreferrer"
          className="btn btn-ghost"
          style={{ fontSize: '0.8rem', padding: '7px 16px' }}
        >
          View Paper →
        </a>
      </div>

      {/* DOI */}
      {paper.doi && (
        <p style={{ marginTop: 10, fontSize: '0.73rem', fontFamily: 'var(--font-mono)', color: 'var(--text-dim)' }}>
          DOI: {paper.doi}
        </p>
      )}
    </article>
  )
}
