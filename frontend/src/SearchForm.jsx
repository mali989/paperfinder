import React, { useState, useEffect } from 'react'
import { fetchDomains } from './api'

const CURRENT_YEAR = new Date().getFullYear()

const QUICK_DOMAINS = [
  'Machine Learning', 'NLP', 'Computer Vision', 'Cybersecurity',
  'Federated Learning', 'Graph Neural Networks', 'Quantum Computing', 'Robotics',
]

export default function SearchForm({ onSearch, loading }) {
  const [domains, setDomains] = useState([])
  const [form, setForm] = useState({
    domain: '',
    skills: '',
    keywords: '',
    year_from: 2020,
    year_to: CURRENT_YEAR,
    publication_type: 'all',
    max_results: 10,
  })
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    fetchDomains().then(setDomains).catch(() => setDomains(QUICK_DOMAINS))
  }, [])

  function set(key, value) {
    setForm(f => ({ ...f, [key]: value }))
  }

  function handleQuickDomain(d) {
    set('domain', d)
  }

  function handleSubmit() {
    if (!form.domain.trim()) return
    onSearch({ ...form, year_from: Number(form.year_from), year_to: Number(form.year_to) })
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleSubmit()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Main search row */}
      <div style={{ display: 'flex', gap: 10 }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <span style={{
            position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
            color: 'var(--text-dim)', fontSize: '1rem', pointerEvents: 'none',
          }}>
            ⬡
          </span>
          <input
            className="input"
            style={{ paddingLeft: 38 }}
            placeholder="Research domain (e.g. Deep Learning, Cybersecurity)"
            value={form.domain}
            onChange={e => set('domain', e.target.value)}
            onKeyDown={handleKeyDown}
            list="domain-list"
          />
          <datalist id="domain-list">
            {domains.map(d => <option key={d} value={d} />)}
          </datalist>
        </div>
        <button
          className="btn btn-primary"
          onClick={handleSubmit}
          disabled={loading || !form.domain.trim()}
          style={{ whiteSpace: 'nowrap', minWidth: 120 }}
        >
          {loading ? (
            <>
              <span className="spin" style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid #0a0d14', borderTopColor: 'transparent', borderRadius: '50%' }} />
              Searching…
            </>
          ) : '⌕ Search'}
        </button>
      </div>

      {/* Quick domain chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {QUICK_DOMAINS.map(d => (
          <span
            key={d}
            className={`chip ${form.domain === d ? 'active' : ''}`}
            onClick={() => handleQuickDomain(d)}
          >
            {d}
          </span>
        ))}
      </div>

      {/* Skills + Keywords */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div className="field">
          <label className="label">Your Skills / Technologies</label>
          <input
            className="input"
            placeholder="e.g. Python, PyTorch, Transformers"
            value={form.skills}
            onChange={e => set('skills', e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>
        <div className="field">
          <label className="label">Extra Keywords</label>
          <input
            className="input"
            placeholder="e.g. attention mechanism, few-shot"
            value={form.keywords}
            onChange={e => set('keywords', e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>
      </div>

      {/* Advanced Filters toggle */}
      <div>
        <button
          className="btn btn-ghost"
          onClick={() => setFiltersOpen(!filtersOpen)}
          style={{ fontSize: '0.82rem', padding: '7px 14px' }}
        >
          {filtersOpen ? '▲ Hide filters' : '▼ Advanced filters'}
        </button>

        {filtersOpen && (
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 12, marginTop: 14, padding: '16px', background: 'var(--bg-card2)',
            borderRadius: 'var(--r-md)', border: '1px solid var(--border)',
          }}>
            <div className="field">
              <label className="label">Year From</label>
              <input
                className="input"
                type="number" min="1990" max={CURRENT_YEAR}
                value={form.year_from}
                onChange={e => set('year_from', e.target.value)}
              />
            </div>
            <div className="field">
              <label className="label">Year To</label>
              <input
                className="input"
                type="number" min="1990" max={CURRENT_YEAR}
                value={form.year_to}
                onChange={e => set('year_to', e.target.value)}
              />
            </div>
            <div className="field">
              <label className="label">Publication Type</label>
              <select
                className="select"
                value={form.publication_type}
                onChange={e => set('publication_type', e.target.value)}
              >
                <option value="all">All Types</option>
                <option value="journal">Journal Only</option>
                <option value="conference">Conference Only</option>
              </select>
            </div>
            <div className="field">
              <label className="label">Results Count</label>
              <select
                className="select"
                value={form.max_results}
                onChange={e => set('max_results', Number(e.target.value))}
              >
                {[5, 10, 15, 20, 25].map(n => (
                  <option key={n} value={n}>{n} papers</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
