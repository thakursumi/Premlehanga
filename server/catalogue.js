/**
 * Canonical server-side catalogue allow-list.
 * Mirrors existing public routes/slugs without importing browser image assets.
 * Never trusts client-supplied prices, titles, or product descriptions.
 */
export const SERVER_COLLECTIONS = [
  { slug: 'bridal-lehengas', title: 'Bridal Lehengas' },
  { slug: 'wedding-couture', title: 'Wedding Couture' },
  { slug: 'reception-edits', title: 'Reception Edits' },
  { slug: 'sarees-occasion-wear', title: 'Sarees & Occasion Wear' },
]

export const SERVER_PRODUCTS = [
  { slug: 'crimson-bridal-ensemble', title: 'Crimson Bridal Ensemble', collection: 'bridal-lehengas', category: 'Bridal Lehengas' },
  { slug: 'ivory-embroidered-lehenga', title: 'Ivory Embroidered Lehenga', collection: 'wedding-couture', category: 'Wedding Couture' },
  { slug: 'rose-gold-occasion-edit', title: 'Rose Gold Occasion Edit', collection: 'reception-edits', category: 'Reception Edits' },
  { slug: 'midnight-wedding-ensemble', title: 'Midnight Wedding Ensemble', collection: 'sarees-occasion-wear', category: 'Sarees & Occasion Wear' },
  { slug: 'blush-reception-ensemble', title: 'Blush Reception Ensemble', collection: 'reception-edits', category: 'Reception Edits' },
]

const COLLECTION_BY_SLUG = new Map(SERVER_COLLECTIONS.map((c) => [c.slug, c]))
const COLLECTION_BY_TITLE = new Map(SERVER_COLLECTIONS.map((c) => [c.title.toLowerCase(), c]))
const PRODUCT_BY_SLUG = new Map(SERVER_PRODUCTS.map((p) => [p.slug, p]))

export function resolveCollection(input) {
  if (!input || typeof input !== 'string') return null
  const trimmed = input.trim()
  if (!trimmed) return null
  return COLLECTION_BY_SLUG.get(trimmed.toLowerCase()) || COLLECTION_BY_TITLE.get(trimmed.toLowerCase()) || null
}

export function resolveProducts(slugs) {
  if (!Array.isArray(slugs)) return { valid: [], invalid: [] }
  const seen = new Set()
  const valid = []
  const invalid = []
  for (const raw of slugs) {
    if (typeof raw !== 'string') {
      invalid.push(String(raw))
      continue
    }
    const slug = raw.trim()
    if (!slug || seen.has(slug)) continue
    seen.add(slug)
    const found = PRODUCT_BY_SLUG.get(slug)
    if (found) valid.push(found)
    else invalid.push(slug)
  }
  return { valid, invalid }
}
