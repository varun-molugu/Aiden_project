// The backend (NewsAPI) supports exactly these category values. We pair each
// with a polished display label for the navigation bar. "Top Stories" maps to
// the backend's "general" category.
//
// NOTE: "Politics" and "International" from the original UI brief are not valid
// NewsAPI categories (they would be rejected by the backend), so they are not
// included here. The app also fetches the live list from /news/categories and
// uses this array as the source of labels + a safe fallback.
export const CATEGORIES = [
  { id: 'general', label: 'Top Stories' },
  { id: 'sports', label: 'Sports' },
  { id: 'technology', label: 'Technology' },
  { id: 'business', label: 'Business' },
  { id: 'science', label: 'Science' },
  { id: 'health', label: 'Health' },
  { id: 'entertainment', label: 'Entertainment' },
]

export const DEFAULT_CATEGORY = 'general'

const LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]))

export function labelFor(id) {
  return LABELS[id] || id.charAt(0).toUpperCase() + id.slice(1)
}
