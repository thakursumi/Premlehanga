import { getNumericPrice } from '../data/productSchema.js'

export const DEFAULT_PAGE_SIZE = 12

/**
 * Lightweight bounded Damerau-Levenshtein (OSA) edit distance for local typo-tolerant search.
 * Treats adjacent character transpositions (e.g. "brdail" -> "bridal") as 1 edit.
 */
export function editDistance(a, b, maxAllowed = 2) {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > maxAllowed) return maxAllowed + 1
  const m = a.length
  const n = b.length
  let prev2 = null
  let prev = Array.from({ length: n + 1 }, (_, i) => i)
  for (let i = 1; i <= m; i++) {
    const curr = [i]
    let rowMin = i
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] && prev2) {
        val = Math.min(val, prev2[j - 2] + 1)
      }
      curr[j] = val
      if (val < rowMin) rowMin = val
    }
    if (rowMin > maxAllowed) return maxAllowed + 1
    prev2 = prev
    prev = curr
  }
  return prev[n]
}

export function normalizeQueryText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function getSearchableCorpus(product) {
  const attrs = product?.attributes || {}
  const colorLabels = Array.isArray(attrs.colors) ? attrs.colors.map((c) => c.label).join(' ') : ''
  const occasions = Array.isArray(attrs.occasion) ? attrs.occasion.join(' ') : (attrs.occasion || '')
  const sizes = Array.isArray(attrs.sizes) ? attrs.sizes.join(' ') : ''
  return normalizeQueryText([
    product?.title,
    product?.category,
    product?.description,
    colorLabels,
    occasions,
    attrs.fabric,
    attrs.embroidery,
    sizes,
  ].filter(Boolean).join(' '))
}

/**
 * Matches exact substring first, then lightweight per-token typo tolerance
 * (distance <= 1 for tokens >= 4 chars, <= 2 for tokens >= 7 chars).
 * Rejects pure punctuation gracefully without throwing or returning false positives.
 */
export function matchesSmartSearch(product, rawQuery) {
  const trimmed = String(rawQuery || '').trim().toLowerCase()
  if (!trimmed) return true

  const rawCorpus = [
    product?.title,
    product?.category,
    product?.description,
  ].filter(Boolean).join(' ').toLowerCase()
  if (rawCorpus.includes(trimmed)) return true
  // Do not strip regex/syntax characters into single-letter fragments (prevents "[a](b).*" matching "a" and "b").
  if (/[\[\](){}*+?^$\\|]/.test(trimmed)) return false

  const normalizedQuery = normalizeQueryText(trimmed)
  if (!normalizedQuery) return false

  const corpus = getSearchableCorpus(product)
  if (corpus.includes(normalizedQuery)) return true

  const queryTokens = normalizedQuery.split(' ').filter(Boolean)
  const corpusTokens = corpus.split(' ').filter(Boolean)
  if (!queryTokens.length || !corpusTokens.length) return false

  return queryTokens.every((token) => {
    if (corpusTokens.some((word) => word.includes(token))) return true
    if (token.length < 4) return false
    const maxDist = token.length >= 7 ? 2 : 1
    return corpusTokens.some((word) => word.length >= 3 && editDistance(token, word, maxDist) <= maxDist)
  })
}

/**
 * Dynamically derives filter facets strictly from real attribute values present in `items`.
 * Dimensions without verified data return empty arrays and are hidden in the UI.
 */
export function deriveFilterFacets(items, collections = []) {
  const counts = {
    collection: new Map(),
    occasion: new Map(),
    color: new Map(),
    fabric: new Map(),
    embroidery: new Map(),
    size: new Map(),
    availability: new Map(),
  }
  const colorMeta = new Map()
  let hasCustomizable = false
  let numericPrices = []

  for (const product of items) {
    if (product.collection) {
      counts.collection.set(product.collection, (counts.collection.get(product.collection) || 0) + 1)
    }
    const attrs = product.attributes || {}
    if (Array.isArray(attrs.occasion)) {
      for (const occ of attrs.occasion) counts.occasion.set(occ, (counts.occasion.get(occ) || 0) + 1)
    } else if (attrs.occasion) {
      counts.occasion.set(attrs.occasion, (counts.occasion.get(attrs.occasion) || 0) + 1)
    }
    if (Array.isArray(attrs.colors)) {
      for (const c of attrs.colors) {
        if (!c?.key) continue
        counts.color.set(c.key, (counts.color.get(c.key) || 0) + 1)
        if (!colorMeta.has(c.key)) colorMeta.set(c.key, { label: c.label || c.key, hex: c.hex || '#3B0C1D' })
      }
    }
    if (attrs.fabric) counts.fabric.set(attrs.fabric, (counts.fabric.get(attrs.fabric) || 0) + 1)
    if (attrs.embroidery) counts.embroidery.set(attrs.embroidery, (counts.embroidery.get(attrs.embroidery) || 0) + 1)
    if (Array.isArray(attrs.sizes)) {
      for (const s of attrs.sizes) counts.size.set(s, (counts.size.get(s) || 0) + 1)
    }
    if (attrs.availability) counts.availability.set(attrs.availability, (counts.availability.get(attrs.availability) || 0) + 1)
    if (attrs.customizable === true) hasCustomizable = true
    const price = getNumericPrice(product)
    if (price !== null) numericPrices.push(price)
  }

  const colMap = new Map(collections.map((c) => [c.slug, c.title]))
  const toOptions = (map, labelFn = (k) => k) =>
    [...map.entries()].map(([value, count]) => ({ value, label: labelFn(value), count }))

  return {
    collection: toOptions(counts.collection, (slug) => colMap.get(slug) || slug),
    occasion: toOptions(counts.occasion),
    color: [...counts.color.entries()].map(([value, count]) => ({
      value,
      label: colorMeta.get(value).label,
      hex: colorMeta.get(value).hex,
      count,
    })),
    fabric: toOptions(counts.fabric),
    embroidery: toOptions(counts.embroidery),
    size: toOptions(counts.size),
    availability: toOptions(counts.availability),
    hasCustomizable,
    priceRange: numericPrices.length >= 2 ? { min: Math.min(...numericPrices), max: Math.max(...numericPrices) } : null,
  }
}

export function getAvailableSortOptions(items) {
  const options = [
    { value: 'featured', label: 'Featured' },
    { value: 'title', label: 'Title A–Z' },
    { value: 'title-desc', label: 'Title Z–A' },
  ]
  const hasDates = items.some((p) => Boolean(p?.publication?.createdAt && Number.isFinite(Date.parse(p.publication.createdAt))))
  if (hasDates) options.push({ value: 'newest', label: 'Newest' })
  const hasPrices = items.some((p) => getNumericPrice(p) !== null)
  if (hasPrices) {
    options.push({ value: 'price-asc', label: 'Price: Low to High' })
    options.push({ value: 'price-desc', label: 'Price: High to Low' })
  }
  return options
}

export function filterAndSortProducts(items, state = {}) {
  const {
    collections = [],
    occasions = [],
    colors = [],
    fabrics = [],
    embroidery = [],
    sizes = [],
    search = '',
    sort = 'featured',
  } = state

  let result = items.filter((product) => {
    if (collections.length && !collections.includes(product.collection)) return false
    const attrs = product.attributes || {}
    if (occasions.length) {
      const prodOcc = Array.isArray(attrs.occasion) ? attrs.occasion : (attrs.occasion ? [attrs.occasion] : [])
      if (!occasions.some((val) => prodOcc.includes(val))) return false
    }
    if (colors.length) {
      const prodColors = Array.isArray(attrs.colors) ? attrs.colors.map((c) => c.key) : []
      if (!colors.some((val) => prodColors.includes(val))) return false
    }
    if (fabrics.length && !fabrics.includes(attrs.fabric)) return false
    if (embroidery.length && !embroidery.includes(attrs.embroidery)) return false
    if (sizes.length) {
      const prodSizes = Array.isArray(attrs.sizes) ? attrs.sizes : []
      if (!sizes.some((val) => prodSizes.includes(val))) return false
    }
    if (!matchesSmartSearch(product, search)) return false
    return true
  })

  if (sort === 'title') {
    result = [...result].sort((a, b) => a.title.localeCompare(b.title))
  } else if (sort === 'title-desc') {
    result = [...result].sort((a, b) => b.title.localeCompare(a.title))
  } else if (sort === 'newest') {
    result = [...result].sort((a, b) => {
      const ta = Date.parse(a?.publication?.createdAt || '') || 0
      const tb = Date.parse(b?.publication?.createdAt || '') || 0
      return tb - ta
    })
  } else if (sort === 'price-asc' || sort === 'price-desc') {
    result = [...result].sort((a, b) => {
      const pa = getNumericPrice(a)
      const pb = getNumericPrice(b)
      if (pa === null && pb === null) return 0
      if (pa === null) return 1
      if (pb === null) return -1
      return sort === 'price-asc' ? pa - pb : pb - pa
    })
  }

  return result
}

export function paginateItems(items, page = 1, pageSize = DEFAULT_PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  const safePage = Math.min(Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1), totalPages)
  const start = (safePage - 1) * pageSize
  return {
    items: items.slice(start, start + pageSize),
    page: safePage,
    totalPages,
    hasPagination: totalPages > 1,
  }
}

export function parseListParam(raw, allowedValues) {
  if (!raw) return []
  const list = String(raw).split(',').map((s) => s.trim()).filter(Boolean)
  const unique = [...new Set(list)]
  if (!allowedValues) return unique
  const allowed = new Set(allowedValues)
  return unique.filter((val) => allowed.has(val))
}

export function sanitizeSortParam(raw, allowedSortKeys) {
  if (!raw) return 'featured'
  return allowedSortKeys.includes(raw) ? raw : 'featured'
}
