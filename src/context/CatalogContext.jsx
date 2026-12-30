import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { DEFAULT_FAQS, POLICY_DOCUMENTS } from '../data/businessContent'
import { brand as staticBrand } from '../data/brand'
import { collections as staticCollections } from '../data/collections'
import { announcementConfig as staticAnnouncement } from '../data/navigation'
import { products as staticProducts } from '../data/products'

const staticColBySlug = new Map(staticCollections.map((c) => [c.slug, c]))
const staticProdBySlug = new Map(staticProducts.map((p) => [p.slug, p]))

function mergeCollection(col) {
  const base = staticColBySlug.get(col.slug)
  const keepResponsive = Boolean(base && (!col.image || col.image === base.image))
  return {
    ...(keepResponsive ? base : {}),
    slug: col.slug,
    title: col.title,
    short: col.short ?? base?.short ?? '',
    number: col.number ?? base?.number ?? '01',
    variant: col.variant ?? base?.variant ?? 'carmine',
    image: col.image || base?.image || '',
    imageAlt: col.imageAlt || base?.imageAlt || col.title,
    conceptMedia: col.conceptMedia ?? base?.conceptMedia ?? false,
    seoTitle: col.seoTitle || null,
    seoDescription: col.seoDescription || null,
    ...(keepResponsive
      ? {
          avifSrcSet: base.avifSrcSet,
          webpSrcSet: base.webpSrcSet,
          jpgSrcSet: base.jpgSrcSet,
          width: base.width,
          height: base.height,
        }
      : {
          avifSrcSet: undefined,
          webpSrcSet: undefined,
          jpgSrcSet: undefined,
          width: 864,
          height: 1152,
        }),
  }
}

function mergeProduct(prod) {
  const base = staticProdBySlug.get(prod.slug)
  const keepResponsive = Boolean(base?.responsive && (!prod.image || prod.image === base.image))
  return {
    ...(base ? { demo: base.demo } : {}),
    id: prod.id || prod.slug,
    slug: prod.slug,
    title: prod.title,
    collection: prod.collection,
    category: prod.category,
    description: prod.description ?? base?.description ?? '',
    variant: prod.variant ?? base?.variant ?? 'carmine',
    number: prod.number ?? base?.number ?? '01',
    image: prod.image || base?.image || '',
    imageAlt: prod.imageAlt || base?.imageAlt || prod.title,
    responsive: keepResponsive ? base.responsive : undefined,
    pricing: prod.pricing || { mode: 'enquiry' },
    attributes: prod.attributes || base?.attributes || undefined,
    conceptMedia: prod.conceptMedia ?? base?.conceptMedia ?? false,
    demo: prod.demo ?? base?.demo ?? false,
    seoTitle: prod.seoTitle || null,
    seoDescription: prod.seoDescription || null,
  }
}

const defaultValue = {
  brand: staticBrand,
  announcement: staticAnnouncement,
  faqItems: DEFAULT_FAQS,
  policiesMeta: {},
  policyDocs: POLICY_DOCUMENTS,
  collections: staticCollections,
  products: staticProducts,
  catalogSource: 'static',
  getProduct: (slug) => staticProducts.find((p) => p.slug === slug),
  refreshCatalog: async () => {},
}

const CatalogContext = createContext(defaultValue)

export function CatalogProvider({ children }) {
  const [liveData, setLiveData] = useState(null)

  const refreshCatalog = useCallback(async (signal) => {
    try {
      const res = await fetch('/api/public/catalog', {
        cache: 'no-store',
        signal,
      })
      if (!res.ok) return
      const data = await res.json()
      if (data?.ok && Array.isArray(data.collections) && Array.isArray(data.products)) {
        setLiveData(data)
      }
    } catch {
      // Graceful fallback to static catalogue if API is offline in static-only preview.
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    refreshCatalog(controller.signal)
    return () => controller.abort()
  }, [refreshCatalog])

  const value = useMemo(() => {
    if (!liveData) return defaultValue
    const mergedCollections = liveData.collections.map(mergeCollection)
    const mergedProducts = liveData.products.map(mergeProduct)
    const mergedBrand = liveData.settings
      ? {
          ...staticBrand,
          name: liveData.settings.name || staticBrand.name,
          displayName: (liveData.settings.name || staticBrand.name).toUpperCase(),
          instagramHandle: liveData.settings.instagramHandle || staticBrand.instagramHandle,
          instagramUrl: liveData.settings.instagramUrl || staticBrand.instagramUrl,
          studioVisitCopy: liveData.settings.studioVisitCopy || staticBrand.studioVisitCopy,
          footerTagline: liveData.settings.footerTagline || 'Elegance, made unforgettable.',
          verifiedAddress: liveData.settings.verifiedAddress || '',
          verifiedPhone: liveData.settings.verifiedPhone || '',
          verifiedEmail: liveData.settings.verifiedEmail || '',
          businessHours: liveData.settings.businessHours || '',
          mapsUrl: liveData.settings.mapsUrl || '',
          verifiedContact: Boolean(
            liveData.settings.verifiedAddress || liveData.settings.verifiedPhone || liveData.settings.verifiedEmail,
          ),
          whatsappEnquiry: liveData.settings.whatsappEnquiry?.enabled
            ? liveData.settings.whatsappEnquiry
            : { enabled: false, number: null, url: null },
        }
      : staticBrand
    const mergedAnnouncement = liveData.announcement
      ? {
          enabled: liveData.announcement.enabled !== false,
          items: Array.isArray(liveData.announcement.items) ? liveData.announcement.items : [],
        }
      : staticAnnouncement

    const faqItems = Array.isArray(liveData.faq?.items) && liveData.faq.items.length > 0
      ? liveData.faq.items
      : DEFAULT_FAQS
    const policiesMeta = liveData.policies?.entries || {}

    return {
      brand: mergedBrand,
      announcement: mergedAnnouncement,
      faqItems,
      policiesMeta,
      policyDocs: POLICY_DOCUMENTS,
      collections: mergedCollections,
      products: mergedProducts,
      catalogSource: 'live',
      getProduct: (slug) => mergedProducts.find((p) => p.slug === slug),
      refreshCatalog: () => refreshCatalog(),
    }
  }, [liveData, refreshCatalog])

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export function useCatalog() {
  return useContext(CatalogContext)
}
