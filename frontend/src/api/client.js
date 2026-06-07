import axios from 'axios'

// Base URL resolves to the Vite dev proxy (/api/v1) by default, or to a full
// URL in production via VITE_API_BASE_URL. See .env.example.
const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1'

const api = axios.create({
  baseURL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

// The AI assistant calls a (possibly local) LLM, which can be slow — local
// CPU inference via Ollama, plus first-request model load, easily exceeds the
// default 30s. Give chat requests a much longer ceiling.
const CHAT_TIMEOUT_MS = 180000

/**
 * Translate any error (network, timeout, or the backend's JSON error envelope)
 * into a single human-friendly message. The backend returns errors shaped as:
 *   { "error": { "code": "...", "message": "...", "detail": ... } }
 */
function toFriendlyMessage(error) {
  if (axios.isCancel?.(error)) return 'Request cancelled.'

  if (error.code === 'ECONNABORTED') {
    return 'The request timed out. The server may be busy — please try again.'
  }

  // No response at all => network / server-down / CORS.
  if (!error.response) {
    return 'Cannot reach the server. Check that the backend is running and try again.'
  }

  const { status, data } = error.response
  const backendMessage = data?.error?.message

  if (backendMessage) return backendMessage
  if (status === 404) return 'We could not find what you were looking for.'
  if (status >= 500) return 'The server ran into a problem. Please try again shortly.'
  return 'Something went wrong. Please try again.'
}

/** Fetch the list of supported categories from the backend. */
export async function fetchCategories() {
  try {
    const { data } = await api.get('/news/categories')
    return data.categories // [{ id, label }]
  } catch (error) {
    throw new Error(toFriendlyMessage(error))
  }
}

/**
 * Fetch the top headlines for a category.
 * @param {string} category - one of the backend's NewsCategory values.
 * @param {number} limit - number of articles (backend caps at 1..20).
 */
export async function fetchHeadlines(category, limit = 3, options = {}) {
  try {
    const { data } = await api.get(`/news/${category}/headlines`, {
      params: { limit },
      signal: options.signal,
    })
    return data // { category, count, articles: [...] }
  } catch (error) {
    if (axios.isCancel?.(error)) throw error
    throw new Error(toFriendlyMessage(error))
  }
}

/**
 * Ask the AI assistant a question, optionally grounded in a category/topic.
 * @param {{ question: string, category?: string, query?: string }} payload
 * @returns {Promise<{ answer, model, provider, sources }>}
 */
export async function askAssistant(payload, options = {}) {
  try {
    const { data } = await api.post('/chat/ask', payload, {
      signal: options.signal,
      timeout: CHAT_TIMEOUT_MS,
    })
    return data
  } catch (error) {
    if (axios.isCancel?.(error)) throw error
    throw new Error(toFriendlyMessage(error))
  }
}

export default api
