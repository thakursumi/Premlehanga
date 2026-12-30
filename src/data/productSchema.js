/**
 * Scalable product schema helpers for Prem Lehanga Studio.
 * Preserves existing slugs/routes and never fabricates missing business data.
 *
 * Future verified fields supported by schema (omit when unverified):
 * - id, slug, title, collection, category, description
 * - image, imageAlt, responsive, secondaryImage, media[]
 * - pricing: { mode: 'enquiry' | 'fixed', amount?: number, currency?: string }
 * - attributes?: {
 *     colors?: Array<{ key: string, label: string, hex: string }>,
 *     fabric?: string,
 *     occasion?: string[],
 *     embroidery?: string,
 *     sizes?: string[],
 *     availability?: 'available' | 'made-to-order' | 'sold-out',
 *     customizable?: boolean,
 *   }
 * - publication?: { status: 'published' | 'concept' | 'draft', createdAt?: string, isNew?: boolean }
 */

export function getProductImages(product) {
  if (!product) return []
  const list = []
  if (Array.isArray(product.media) && product.media.length > 0) {
    for (const item of product.media) {
      if (item?.src) {
        list.push({
          src: item.src,
          alt: item.alt || product.imageAlt || product.title,
          responsive: item.responsive || null,
        })
      }
    }
    return list
  }
  if (product.image) {
    list.push({
      src: product.image,
      alt: product.imageAlt || product.title,
      responsive: product.responsive || null,
    })
  }
  if (product.secondaryImage) {
    list.push({
      src: product.secondaryImage,
      alt: product.secondaryImageAlt || `${product.title} alternate view`,
      responsive: product.secondaryResponsive || null,
    })
  }
  return list
}

export function getNumericPrice(product) {
  if (!product) return null
  if (product.pricing?.mode === 'fixed' && Number.isFinite(product.pricing.amount) && product.pricing.amount > 0) {
    return product.pricing.amount
  }
  if (Number.isFinite(product.price) && product.price > 0) {
    return product.price
  }
  return null
}

export function formatProductPrice(product) {
  const amount = getNumericPrice(product)
  if (amount === null) return 'Price on Enquiry'
  const currency = product.pricing?.currency || 'INR'
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)
  } catch {
    return `${currency} ${amount}`
  }
}

export function getProductId(product) {
  return product?.id || product?.slug || ''
}
