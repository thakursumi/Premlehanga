export const RECENTLY_VIEWED_KEY = 'prem-lehanga-studio-recent'
const MAX_RECENT = 4

/**
 * Ranks related products using verified data only:
 * 1) same collection, 2) shared verified occasion/fabric, 3) fallback other items.
 */
export function getRelatedProducts(currentProduct, allProducts, limit = 3) {
  if (!currentProduct || !Array.isArray(allProducts)) return []
  const currentOcc = new Set(
    Array.isArray(currentProduct.attributes?.occasion)
      ? currentProduct.attributes.occasion
      : currentProduct.attributes?.occasion
        ? [currentProduct.attributes.occasion]
        : [],
  )
  const currentFabric = currentProduct.attributes?.fabric || null

  const seen = new Set([currentProduct.slug])
  const scored = []
  for (const item of allProducts) {
    if (!item?.slug || seen.has(item.slug)) continue
    seen.add(item.slug)
    let score = 0
    if (item.collection && item.collection === currentProduct.collection) score += 10
    const itemOcc = Array.isArray(item.attributes?.occasion)
      ? item.attributes.occasion
      : item.attributes?.occasion
        ? [item.attributes.occasion]
        : []
    if (itemOcc.some((occ) => currentOcc.has(occ))) score += 5
    if (currentFabric && item.attributes?.fabric === currentFabric) score += 3
    scored.push({ item, score })
  }

  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map((entry) => entry.item)
}

/**
 * Extracts verified specification rows only; omits unknown fields cleanly.
 */
export function getVerifiedSpecRows(product) {
  if (!product) return []
  const attrs = product.attributes || {}
  const rows = [
    { label: 'Collection', value: product.category },
    { label: 'Reference ID', value: product.id || product.slug },
  ]
  if (attrs.fabric) rows.push({ label: 'Fabric', value: attrs.fabric })
  if (Array.isArray(attrs.colors) && attrs.colors.length) {
    rows.push({ label: 'Colours', value: attrs.colors.map((c) => c.label).join(', ') })
  }
  if (attrs.embroidery) rows.push({ label: 'Surface Detail', value: attrs.embroidery })
  if (attrs.silhouette) rows.push({ label: 'Silhouette', value: attrs.silhouette })
  if (attrs.blouse) rows.push({ label: 'Blouse', value: attrs.blouse })
  if (attrs.dupatta) rows.push({ label: 'Dupatta', value: attrs.dupatta })
  if (attrs.occasion) {
    const occText = Array.isArray(attrs.occasion) ? attrs.occasion.join(', ') : attrs.occasion
    if (occText) rows.push({ label: 'Occasion', value: occText })
  }
  if (Array.isArray(attrs.sizes) && attrs.sizes.length) {
    rows.push({ label: 'Sizes', value: attrs.sizes.join(', ') })
  }
  if (attrs.availability) rows.push({ label: 'Availability', value: attrs.availability })
  if (attrs.customizable === true) rows.push({ label: 'Customisation', value: 'Available — confirm with studio' })
  if (attrs.care) rows.push({ label: 'Care', value: attrs.care })
  if (attrs.delivery) rows.push({ label: 'Delivery', value: attrs.delivery })
  return rows
}

export function buildProductEnquiryMessage(brandName, product, pageUrl = '') {
  if (!product) return ''
  const lines = [
    `Hello ${brandName}, I would like to enquire about ${product.title}.`,
    `Collection: ${product.category}`,
    `Reference: ${product.id || product.slug}`,
  ]
  if (pageUrl) lines.push(`Link: ${pageUrl}`)
  return lines.join('\n')
}

export function readRecentlyViewed(validSlugs) {
  if (typeof window === 'undefined') return []
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RECENTLY_VIEWED_KEY) || '[]')
    if (!Array.isArray(parsed)) return []
    const valid = validSlugs ? new Set(validSlugs) : null
    return [...new Set(parsed.filter((s) => typeof s === 'string' && (!valid || valid.has(s))))].slice(0, MAX_RECENT)
  } catch {
    return []
  }
}

export function recordRecentlyViewed(slug, validSlugs) {
  if (typeof window === 'undefined' || !slug) return []
  const current = readRecentlyViewed(validSlugs).filter((item) => item !== slug)
  const next = [slug, ...current].slice(0, MAX_RECENT)
  try {
    window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
  return next
}

export function clearRecentlyViewed() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(RECENTLY_VIEWED_KEY)
  } catch {
    // Ignore storage errors.
  }
}
