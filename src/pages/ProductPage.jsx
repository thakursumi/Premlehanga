import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Check, ChevronRight, Copy, Share2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useCatalog } from '../context/CatalogContext'
import { formatProductPrice, getProductImages } from '../data/productSchema'
import {
  buildProductEnquiryMessage,
  clearRecentlyViewed,
  getRelatedProducts,
  getVerifiedSpecRows,
  readRecentlyViewed,
  recordRecentlyViewed,
} from '../utils/productDiscovery'
import ProductGallery from '../components/product/ProductGallery'
import ProductDetailsAccordion from '../components/product/ProductDetailsAccordion'
import RecentlyViewedStrip from '../components/product/RecentlyViewedStrip'
import WishlistButton from '../components/WishlistButton'
import ProductCard from '../components/ProductCard'
import Lightbox from '../components/Lightbox'
import PageMeta from '../components/PageMeta'
import InstagramMark from '../components/InstagramMark'
import WhatsAppEnquiryButton from '../components/WhatsAppEnquiryButton'

function SplitProductTitle({ title }) {
  const words = String(title).trim().split(/\s+/)
  if (words.length <= 1) return <em>{title}</em>
  return (
    <>
      {words.slice(0, -1).join(' ')} <em>{words[words.length - 1]}</em>
    </>
  )
}

export default function ProductPage() {
  const { slug } = useParams()
  const { brand, getProduct, products } = useCatalog()
  const product = getProduct(slug)
  const validSlugs = useMemo(() => products.map((item) => item.slug), [products])

  const [galleryIndex, setGalleryIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [copiedEnquiry, setCopiedEnquiry] = useState(false)
  const [copyEnquiryFailed, setCopyEnquiryFailed] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [shareError, setShareError] = useState(false)
  const [recentSlugs, setRecentSlugs] = useState([])

  useEffect(() => {
    setGalleryIndex(0)
    setLightboxOpen(false)
    setCopiedEnquiry(false)
    setCopyEnquiryFailed(false)
    setCopiedLink(false)
    setShareError(false)
  }, [slug])

  useEffect(() => {
    if (!product) return
    const before = readRecentlyViewed(validSlugs).filter((item) => item !== product.slug)
    setRecentSlugs(before)
    recordRecentlyViewed(product.slug, validSlugs)
  }, [product, validSlugs])

  if (!product) {
    return (
      <section className="not-found">
        <PageMeta title="Design Not Found" description="This design is not part of the Prem Lehanga Studio preview." />
        <div className="not-found__number">04</div>
        <p className="eyebrow">Design not found</p>
        <h1>That look is<br /><em>not in this edit.</em></h1>
        <p>The design you requested is not in this preview catalogue. Explore all active edits or contact the studio.</p>
        <div className="not-found__actions">
          <Link className="button button--burgundy" to="/collections">
            Return to collections <ArrowLeft size={15} />
          </Link>
          <Link className="button button--outline-dark" to="/contact">
            Contact the studio <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>
    )
  }

  const images = getProductImages(product)
  const specs = getVerifiedSpecRows(product)
  const related = getRelatedProducts(product, products, 3)
  const recentItems = recentSlugs.map((itemSlug) => getProduct(itemSlug)).filter(Boolean)
  const pageUrl = typeof window !== 'undefined' ? `${window.location.origin}/product/${product.slug}` : ''
  const enquiryMessage = buildProductEnquiryMessage(brand.name, product, pageUrl)

  async function copyEnquiry() {
    try {
      await navigator.clipboard.writeText(enquiryMessage)
      setCopiedEnquiry(true)
      setCopyEnquiryFailed(false)
    } catch {
      setCopiedEnquiry(false)
      setCopyEnquiryFailed(true)
    }
  }

  async function shareProduct() {
    setShareError(false)
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: `${product.title} | ${brand.name}`, url: pageUrl })
        return
      } catch (err) {
        if (err?.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(pageUrl)
      setCopiedLink(true)
    } catch {
      setCopiedLink(false)
      setShareError(true)
    }
  }

  function handleClearHistory() {
    clearRecentlyViewed()
    setRecentSlugs([])
  }

  const lightboxItems = images.map((img, idx) => ({
    title: product.title,
    variant: product.variant,
    number: String(idx + 1).padStart(2, '0'),
    image: img.src,
    responsive: img.responsive,
    alt: img.alt,
  }))

  return (
    <div className="pd-page">
      <PageMeta
        title={product.title}
        description={`${product.title} — an illustrative design preview in the Prem Lehanga Studio concept. Contact the studio for confirmed garment details.`}
        ogImage={images[0]?.src}
      />

      <div className="pd-topbar">
        <nav className="pd-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <ChevronRight size={13} aria-hidden="true" />
          <Link to="/collections">Collections</Link>
          <ChevronRight size={13} aria-hidden="true" />
          <Link to={`/collections/${product.collection}`}>{product.category}</Link>
          <ChevronRight size={13} aria-hidden="true" />
          <span aria-current="page">{product.title}</span>
        </nav>
      </div>

      <section className="pd-main">
        <div className="pd-main__inner">
          <ProductGallery
            product={product}
            images={images}
            activeIndex={galleryIndex}
            onChangeIndex={setGalleryIndex}
            onOpenLightbox={() => setLightboxOpen(true)}
          />

          <div className="pd-info">
            <p className="eyebrow"><span className="gold-dot" /> {product.category} · Illustrative preview</p>
            <h1><SplitProductTitle title={product.title} /></h1>
            <p className="pd-price">{formatProductPrice(product)}</p>
            <div className="gold-rule" />
            <p className="pd-description">{product.description}</p>
            <p className="pd-disclaimer">
              {product.conceptMedia
                ? 'This image is an original editorial concept visual — not a verified product photograph. Names, specifications, availability, and pricing should be confirmed with the studio.'
                : 'This image is a still from a supplied video preview. The descriptive title and collection grouping are illustrative; availability and garment specifics await studio confirmation.'}
            </p>

            <div className="pd-primary-actions">
              <Link className="button button--burgundy" to={`/contact?product=${encodeURIComponent(product.slug)}`}>
                Private viewing <ArrowUpRight size={15} />
              </Link>
              <a className="button button--outline-dark" href={brand.instagramUrl} target="_blank" rel="noreferrer">
                <InstagramMark size={15} /> Enquire on Instagram
              </a>
              <WhatsAppEnquiryButton message={enquiryMessage} label="WhatsApp" />
            </div>

            <div className="pd-utility-row">
              <div className="pd-utility-item">
                <WishlistButton slug={product.slug} title={product.title} className="pd-round-btn" />
                <span>Save to wishlist</span>
              </div>
              <button type="button" className="pd-utility-btn" onClick={shareProduct}>
                <span className="pd-round-btn" aria-hidden="true">
                  {copiedLink ? <Check size={16} /> : <Share2 size={16} />}
                </span>
                <span>{copiedLink ? 'Link copied' : 'Share design'}</span>
              </button>
            </div>
            {shareError && (
              <p className="field-error" role="alert">
                Unable to copy automatically. Copy the URL directly from your browser address bar.
              </p>
            )}

            <div className="pd-enquiry-box">
              <p className="eyebrow">Prepared enquiry note</p>
              <pre>{enquiryMessage}</pre>
              <div className="pd-enquiry-box__actions">
                <button type="button" className="text-link" onClick={copyEnquiry}>
                  <Copy size={14} aria-hidden="true" />
                  {copiedEnquiry ? 'Copied' : 'Copy enquiry note'}
                  {copiedEnquiry && <Check size={13} aria-hidden="true" />}
                </button>
                <a className="text-link" href={brand.instagramUrl} target="_blank" rel="noreferrer">
                  Open Instagram <ArrowUpRight size={14} />
                </a>
              </div>
              {copyEnquiryFailed && (
                <p className="field-error" role="alert">
                  Unable to copy automatically. Select the message above and copy it manually.
                </p>
              )}
            </div>

            <ProductDetailsAccordion product={product} specs={specs} />

            <Link className="pd-back-link" to={`/collections/${product.collection}`}>
              <ArrowLeft size={14} aria-hidden="true" /> Back to {product.category}
            </Link>
          </div>
        </div>
      </section>

      <section className="pd-related" aria-label="Related designs">
        <div className="pd-related__inner">
          <div className="pd-related__head">
            <div>
              <p className="eyebrow">Continue the edit</p>
              <h2>More to <em>discover.</em></h2>
            </div>
            <Link className="text-link" to="/collections">
              All collections <ArrowUpRight size={15} />
            </Link>
          </div>
          <div className="pd-related-grid">
            {related.map((item) => (
              <ProductCard
                key={item.slug}
                product={item}
                index={0}
                sizes="(max-width: 420px) 92vw, (max-width: 760px) 46vw, 31vw"
              />
            ))}
          </div>
        </div>
      </section>

      <RecentlyViewedStrip items={recentItems} onClear={handleClearHistory} />

      <div className="pd-mobile-bar" aria-label="Quick enquiry actions">
        <Link className="button button--burgundy" to={`/contact?product=${encodeURIComponent(product.slug)}`}>
          Private viewing <ArrowUpRight size={14} />
        </Link>
        <a className="button button--outline-dark" href={brand.instagramUrl} target="_blank" rel="noreferrer">
          Instagram
        </a>
      </div>

      <Lightbox
        items={lightboxItems}
        activeIndex={lightboxOpen ? galleryIndex : -1}
        onClose={() => setLightboxOpen(false)}
        onChange={setGalleryIndex}
      />
    </div>
  )
}
