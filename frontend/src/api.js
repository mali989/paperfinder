import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || ''

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000, // 60s for AI processing
  headers: { 'Content-Type': 'application/json' },
})

// ── Health Check ─────────────────────────────────────────────────────────────
export async function checkHealth() {
  const { data } = await api.get('/health')
  return data
}

// ── Search Papers ─────────────────────────────────────────────────────────────
/**
 * @param {Object} params
 * @param {string} params.domain
 * @param {string} [params.skills]
 * @param {string} [params.keywords]
 * @param {number} [params.year_from]
 * @param {number} [params.year_to]
 * @param {string} [params.publication_type]  'all' | 'journal' | 'conference'
 * @param {number} [params.max_results]
 * @returns {Promise<SearchResponse>}
 */
export async function searchPapers(params) {
  const { data } = await api.post('/api/search', params)
  return data
}

// ── List Domains ──────────────────────────────────────────────────────────────
export async function fetchDomains() {
  const { data } = await api.get('/api/domains')
  return data.domains
}

export default api
