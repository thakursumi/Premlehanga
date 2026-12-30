export const WISHLIST_STORAGE_KEY = 'prem-lehanga-studio-wishlist'
export const WISHLIST_META_KEY = 'prem-lehanga-studio-wishlist-meta'

/**
 * Defensively parses the legacy string[] wishlist stored under WISHLIST_STORAGE_KEY.
 * Preserves all valid unique string IDs; never wipes the list because one entry is malformed.
 */
export function parseWishlistItems(raw) {
  if (!raw || typeof raw !== 'string') return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const unique = []
    const seen = new Set()
    for (const entry of parsed) {
      if (typeof entry !== 'string') continue
      const slug = entry.trim()
      if (!slug || seen.has(slug)) continue
      seen.add(slug)
      unique.push(slug)
    }
    return unique
  } catch {
    return []
  }
}

/**
 * Parses optional save-timestamp metadata (only populated for saves made after Phase 10).
 * Never fabricates historical timestamps for legacy saved items.
 */
export function parseWishlistMeta(raw) {
  if (!raw || typeof raw !== 'string') return { version: 1, savedAt: {} }
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { version: 1, savedAt: {} }
    }
    const savedAt = {}
    if (parsed.savedAt && typeof parsed.savedAt === 'object' && !Array.isArray(parsed.savedAt)) {
      for (const [slug, ts] of Object.entries(parsed.savedAt)) {
        if (typeof slug === 'string' && typeof ts === 'string' && Number.isFinite(Date.parse(ts))) {
          savedAt[slug] = ts
        }
      }
    }
    return { version: 1, savedAt }
  } catch {
    return { version: 1, savedAt: {} }
  }
}

/**
 * Splits stored slugs into catalog-valid products and orphaned/unavailable slugs.
 */
export function partitionWishlistSlugs(slugs, catalogProducts) {
  const bySlug = new Map(catalogProducts.map((item) => [item.slug, item]))
  const validProducts = []
  const unavailableSlugs = []
  for (const slug of slugs) {
    const found = bySlug.get(slug)
    if (found) validProducts.push(found)
    else unavailableSlugs.push(slug)
  }
  return { validProducts, unavailableSlugs }
}

/**
 * Builds a privacy-safe formatted enquiry message containing only public product metadata.
 * Never includes customer names, phone numbers, session IDs, or private notes.
 */
export function buildMultiProductEnquiry(brandName, selectedProducts, origin = '') {
  if (!Array.isArray(selectedProducts) || selectedProducts.length === 0) return ''
  const lines = [
    `Hello ${brandName}, I would like to enquire about ${selectedProducts.length} saved ${selectedProducts.length === 1 ? 'design' : 'designs'}:`,
    '',
  ]
  selectedProducts.forEach((product, idx) => {
    const url = origin ? `${origin}/product/${product.slug}` : `/product/${product.slug}`
    lines.push(`${idx + 1}. ${product.title} (${product.category}) — ${url}`)
  })
  lines.push('', 'Please share availability and private viewing options.')
  return lines.join('\n')
}

export function buildShortlistLinksText(selectedProducts, origin = '') {
  if (!Array.isArray(selectedProducts) || selectedProducts.length === 0) return ''
  return selectedProducts
    .map((product) => `${product.title}: ${origin ? `${origin}/product/${product.slug}` : `/product/${product.slug}`}`)
    .join('\n')
}
