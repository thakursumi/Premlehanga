import { Component, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, Check, Heart, RotateCcw, Share2, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCatalog } from '../context/CatalogContext'
import { generatedImages } from '../data/generatedImages'
import { useWishlist } from '../context/WishlistContext'
import { partitionWishlistSlugs } from '../utils/wishlistStorage'
import ProductCard from '../components/ProductCard'
import ImageAsset from '../components/ImageAsset'
import PageMeta from '../components/PageMeta'
import MultiEnquiryDialog from '../components/wishlist/MultiEnquiryDialog'

class WishlistErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) {
      return (
        <section className="not-found" role="alert">
          <p className="eyebrow">Display error</p>
          <h1>Could not display<br /><em>saved designs.</em></h1>
          <p>Reload this view or continue browsing Prem Lehanga Studio collections.</p>
          <div className="not-found__actions">
            <button type="button" className="button button--burgundy" onClick={() => this.setState({ hasError: false })}>
              Try again <RotateCcw size={15} />
            </button>
            <Link className="button button--outline-dark" to="/collections">
              Explore collections <ArrowUpRight size={15} />
            </Link>
          </div>
        </section>
      )
    }
    return this.props.children
  }
}

function WishlistContent() {
  const { brand, collections, products } = useCatalog()
  const wishlist = useWishlist()
  const enquiryTriggerRef = useRef(null)
  const [collectionFilter, setCollectionFilter] = useState('all')
  const [sortBy, setSortBy] = useState('saved')
  const [selectedSlugs, setSelectedSlugs] = useState([])
  const [enquiryOpen, setEnquiryOpen] = useState(false)

  const { validProducts, unavailableSlugs } = useMemo(
    () => partitionWishlistSlugs(wishlist.items, products),
    [wishlist.items, products],
  )

  const presentCollections = useMemo(() => {
    const slugSet = new Set(validProducts.map((p) => p.collection))
    return collections.filter((c) => slugSet.has(c.slug))
  }, [validProducts, collections])

  const hasRealTimestamps = useMemo(
    () => validProducts.some((p) => Boolean(wishlist.savedAt[p.slug])),
    [validProducts, wishlist.savedAt],
  )

  const organized = useMemo(() => {
    let list = collectionFilter === 'all'
      ? validProducts
      : validProducts.filter((p) => p.collection === collectionFilter)

    if (sortBy === 'title') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title))
    } else if (sortBy === 'recent' && hasRealTimestamps) {
      list = [...list].sort((a, b) => {
        const ta = Date.parse(wishlist.savedAt[a.slug] || '') || 0
        const tb = Date.parse(wishlist.savedAt[b.slug] || '') || 0
        return tb - ta
      })
    }
    return list
  }, [validProducts, collectionFilter, sortBy, hasRealTimestamps, wishlist.savedAt])

  const validSelected = useMemo(
    () => validProducts.filter((p) => selectedSlugs.includes(p.slug)),
    [validProducts, selectedSlugs],
  )

  const enquiryTargets = validSelected.length > 0 ? validSelected : validProducts
  const allVisibleSelected = organized.length > 0 && organized.every((p) => selectedSlugs.includes(p.slug))

  function toggleSelection(slug) {
    setSelectedSlugs((current) => (current.includes(slug) ? current.filter((s) => s !== slug) : [...current, slug]))
  }

  function toggleSelectAllVisible() {
    if (allVisibleSelected) {
      const visibleSet = new Set(organized.map((p) => p.slug))
      setSelectedSlugs((current) => current.filter((s) => !visibleSet.has(s)))
    } else {
      const next = new Set([...selectedSlugs, ...organized.map((p) => p.slug)])
      setSelectedSlugs([...next])
    }
  }

  function removeSaved(product) {
    setSelectedSlugs((current) => current.filter((s) => s !== product.slug))
    wishlist.remove(product.slug, product.title)
  }

  const emptyEditorialImg = generatedImages['editorial-world-drape']

  return (
    <div className="wl-page">
      <PageMeta
        title="Saved Designs"
        description="Your locally saved illustrative designs in the Prem Lehanga Studio website concept."
      />

      {/* Compact Luxury Header */}
      <section className="wl-hero">
        <div className="wl-hero__inner">
          <div className="wl-hero__copy">
            <p className="eyebrow"><Heart size={14} aria-hidden="true" /> Your personal bridal edit</p>
            <h1>Held close,<br /><em>for later.</em></h1>
            <p>
              Review your shortlisted looks, compare collections side by side, and prepare a single enquiry for Prem Lehanga Studio. Saved privately in this browser — no account required.
            </p>
          </div>
          <div className="wl-hero__stat">
            <span className="wl-hero__num">{String(validProducts.length).padStart(2, '0')}</span>
            <small>SAVED {validProducts.length === 1 ? 'DESIGN' : 'DESIGNS'}</small>
          </div>
        </div>
      </section>

      {wishlist.storageError && (
        <div className="wl-notice" role="alert">
          Browser storage is currently unavailable. Your shortlist stays active for this visit, though it may not persist after closing this tab.
        </div>
      )}

      {unavailableSlugs.length > 0 && (
        <div className="wl-notice" role="status">
          <span>
            {unavailableSlugs.length} saved {unavailableSlugs.length === 1 ? 'reference is' : 'references are'} no longer part of this preview catalogue.
          </span>
          <button type="button" className="reset-filters" onClick={() => wishlist.removeSlugs(unavailableSlugs)}>
            <Trash2 size={14} aria-hidden="true" /> Clear unavailable
          </button>
        </div>
      )}

      {!wishlist.hydrated ? (
        <section className="wl-section" aria-busy="true" aria-label="Loading saved designs">
          <div className="wl-section__inner">
            <div className="wl-skeleton-row">
              <div className="catalogue-skeleton__media" />
              <div className="catalogue-skeleton__media" />
            </div>
          </div>
        </section>
      ) : validProducts.length === 0 ? (
        <section className="wl-empty">
          <div className="wl-empty__inner">
            <div className="wl-empty__copy">
              <span className="wl-empty__icon" aria-hidden="true"><Heart size={24} strokeWidth={1.2} /></span>
              <p className="eyebrow">A quiet place to begin</p>
              <h2>Your edit is<br /><em>waiting to begin.</em></h2>
              <p>
                Tap the heart icon on any design to gather favourites here for your next studio visit or enquiry.
              </p>
              <Link className="button button--burgundy" to="/collections">
                Explore the collections <ArrowUpRight size={15} />
              </Link>
            </div>
            <div className="wl-empty__visual">
              <ImageAsset
                src={emptyEditorialImg.src}
                alt="Editorial concept portrait in a rose-mauve embroidered silk lehenga inside a sunlit heritage corridor."
                width={emptyEditorialImg.width}
                height={emptyEditorialImg.height}
                sizes="(max-width: 760px) 84vw, 340px"
                avifSrcSet={emptyEditorialImg.avifSrcSet}
                webpSrcSet={emptyEditorialImg.webpSrcSet}
                jpgSrcSet={emptyEditorialImg.jpgSrcSet}
                loading="lazy"
              />
            </div>
          </div>
        </section>
      ) : (
        <section className="wl-section">
          <div className="wl-section__inner">
            {/* Organization & Shortlist Controls */}
            <div className="wl-toolbar">
              <div className="wl-toolbar__left">
                {presentCollections.length > 1 && (
                  <div className="wl-chips" role="group" aria-label="Filter saved designs by collection">
                    <button
                      type="button"
                      className={`filter-chip${collectionFilter === 'all' ? ' is-active' : ''}`}
                      aria-pressed={collectionFilter === 'all'}
                      onClick={() => setCollectionFilter('all')}
                    >
                      All saved
                    </button>
                    {presentCollections.map((col) => (
                      <button
                        key={col.slug}
                        type="button"
                        className={`filter-chip${collectionFilter === col.slug ? ' is-active' : ''}`}
                        aria-pressed={collectionFilter === col.slug}
                        onClick={() => setCollectionFilter(col.slug)}
                      >
                        {col.title}
                      </button>
                    ))}
                  </div>
                )}

                {validProducts.length >= 2 && (
                  <button type="button" className="wl-select-all" onClick={toggleSelectAllVisible}>
                    <span className={`wl-check-box${allVisibleSelected ? ' is-checked' : ''}`} aria-hidden="true">
                      {allVisibleSelected && <Check size={12} />}
                    </span>
                    <span>{allVisibleSelected ? 'Clear selection' : 'Select all shown'}</span>
                  </button>
                )}
              </div>

              {validProducts.length >= 2 && (
                <div className="wl-toolbar__right">
                  <label className="sort-control">
                    <span>Sort</span>
                    <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort saved designs">
                      <option value="saved">Saved order</option>
                      <option value="title">Name A–Z</option>
                      {hasRealTimestamps && <option value="recent">Recently saved</option>}
                    </select>
                  </label>
                </div>
              )}
            </div>

            {/* Shortlist Multi-Enquiry Action Bar */}
            <div className="wl-action-bar">
              <div className="wl-action-bar__summary">
                <strong>
                  {validSelected.length > 0
                    ? `${validSelected.length} ${validSelected.length === 1 ? 'design' : 'designs'} selected`
                    : `${validProducts.length} saved ${validProducts.length === 1 ? 'design' : 'designs'} ready`}
                </strong>
                <span>
                  {validSelected.length > 0
                    ? 'Prepare an enquiry for your selected pieces.'
                    : 'Select specific designs above or enquire about your entire shortlist.'}
                </span>
              </div>
              <div className="wl-action-bar__buttons">
                <button
                  ref={enquiryTriggerRef}
                  type="button"
                  className="button button--outline-dark"
                  onClick={() => setEnquiryOpen(true)}
                >
                  <Share2 size={15} aria-hidden="true" /> Prepare enquiry / share ({enquiryTargets.length})
                </button>
                <Link
                  className="button button--burgundy"
                  to={`/contact?products=${encodeURIComponent(enquiryTargets.map((p) => p.slug).join(','))}`}
                >
                  Private viewing ({enquiryTargets.length}) <ArrowUpRight size={15} />
                </Link>
              </div>
            </div>

            {/* Saved Product Grid */}
            <div className={`wl-grid${organized.length === 1 ? ' wl-grid--single' : organized.length === 2 ? ' wl-grid--pair' : ''}`}>
              {organized.map((product) => {
                const isSelected = selectedSlugs.includes(product.slug)
                return (
                  <div key={product.slug} className={`wl-card-wrap${isSelected ? ' is-selected' : ''}`}>
                    <div className="wl-card-top">
                      <label className="wl-card-select">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelection(product.slug)}
                        />
                        <span className="wl-check-box" aria-hidden="true">
                          {isSelected && <Check size={12} />}
                        </span>
                        <span>{isSelected ? 'Selected' : 'Select for enquiry'}</span>
                      </label>
                      <button
                        type="button"
                        className="wl-remove-btn"
                        onClick={() => removeSaved(product)}
                        aria-label={`Remove ${product.title} from shortlist`}
                      >
                        <Trash2 size={14} aria-hidden="true" /> Remove
                      </button>
                    </div>
                    <ProductCard
                      product={product}
                      index={0}
                      sizes="(max-width: 420px) 92vw, (max-width: 760px) 46vw, 31vw"
                    />
                  </div>
                )
              })}
            </div>

            <div className="wl-foot-note">
              <p>
                Saved locally in this browser — no cross-device sync or account is active in this preview. Illustrative names and images await studio confirmation.
              </p>
              <div className="wl-foot-note__actions">
                <Link className="text-link" to="/collections">
                  Continue exploring <ArrowUpRight size={14} />
                </Link>
                <a className="text-link" href={brand.instagramUrl} target="_blank" rel="noreferrer">
                  Visit Instagram <ArrowUpRight size={14} />
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      <MultiEnquiryDialog
        isOpen={enquiryOpen}
        onClose={(restore = true) => {
          setEnquiryOpen(false)
          if (restore) window.requestAnimationFrame(() => enquiryTriggerRef.current?.focus())
        }}
        triggerRef={enquiryTriggerRef}
        selectedProducts={enquiryTargets}
      />
    </div>
  )
}

export default function WishlistPage() {
  return (
    <WishlistErrorBoundary>
      <WishlistContent />
    </WishlistErrorBoundary>
  )
}
