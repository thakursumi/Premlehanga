import { useCallback, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCatalog } from '../context/CatalogContext'
import { generatedImages } from '../data/generatedImages'
import { lookbookFrames } from '../data/lookbook'
import { editorialStills, mediaNote, videoClips } from '../data/videos'
import ImageAsset from '../components/ImageAsset'
import VideoGallery from '../components/VideoGallery'
import Lightbox from '../components/Lightbox'
import VideoTheaterModal from '../components/lookbook/VideoTheaterModal'
import PageMeta from '../components/PageMeta'

export default function LookbookPage() {
  const { brand } = useCatalog()
  const [filter, setFilter] = useState('all')
  const [lightboxItems, setLightboxItems] = useState(lookbookFrames)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [theaterClip, setTheaterClip] = useState(null)
  const theaterTriggerRef = useRef(null)

  const filterTabs = useMemo(() => {
    const base = [
      { key: 'all', label: 'All media', count: videoClips.length + editorialStills.length },
      { key: 'films', label: 'Studio films', count: videoClips.length },
      { key: 'stills', label: 'Editorial photography', count: editorialStills.length },
    ]
    const knownCollections = [
      { key: 'bridal-lehengas', label: 'Bridal Lehengas' },
      { key: 'wedding-couture', label: 'Wedding Couture' },
      { key: 'reception-edits', label: 'Reception Edits' },
      { key: 'sarees-occasion-wear', label: 'Sarees & Occasion Wear' },
    ]
    for (const col of knownCollections) {
      const count = videoClips.filter((c) => c.collectionSlug === col.key).length
        + editorialStills.filter((s) => s.collectionSlug === col.key).length
      if (count > 0) base.push({ ...col, count })
    }
    return base
  }, [])

  const visibleClips = useMemo(() => {
    if (filter === 'stills') return []
    if (filter === 'all' || filter === 'films') return videoClips
    return videoClips.filter((c) => c.collectionSlug === filter)
  }, [filter])

  const visibleStills = useMemo(() => {
    if (filter === 'films') return []
    if (filter === 'all' || filter === 'stills') return editorialStills
    return editorialStills.filter((s) => s.collectionSlug === filter)
  }, [filter])

  const editorialLightboxFrames = useMemo(
    () => editorialStills.map((s, idx) => ({
      title: s.title,
      variant: 'carmine',
      number: String(idx + 1).padStart(2, '0'),
      image: s.image,
      responsive: s.responsive,
      alt: s.alt,
    })),
    [],
  )

  const change = useCallback((index) => setActiveIndex(index), [])
  const closeLightbox = useCallback(() => setActiveIndex(-1), [])

  const openVideoStill = useCallback((clip) => {
    setLightboxItems(lookbookFrames)
    const index = videoClips.findIndex((item) => item.id === clip.id)
    setActiveIndex(index >= 0 ? index : 0)
  }, [])

  const openEditorialStill = useCallback((idx) => {
    setLightboxItems(editorialLightboxFrames)
    setActiveIndex(idx)
  }, [editorialLightboxFrames])

  const openTheater = useCallback((clip, triggerEl) => {
    theaterTriggerRef.current = triggerEl || document.activeElement
    setTheaterClip(clip)
  }, [])

  const closeTheater = useCallback((restore = true) => {
    setTheaterClip(null)
    if (restore && theaterTriggerRef.current?.focus) {
      window.requestAnimationFrame(() => theaterTriggerRef.current?.focus())
    }
  }, [])

  const heroImg = generatedImages['editorial-world-drape']

  return (
    <div className="lb-page">
      <PageMeta
        title="The Prem Edit"
        description="Five user-supplied studio videos paired with editorial campaign imagery in an interactive fashion journal for Prem Lehanga Studio."
        ogImage={heroImg.src}
      />

      {/* 01. Compact Cinematic Lookbook Hero */}
      <section className="lb-hero">
        <div className="lb-hero__inner">
          <div className="lb-hero__copy">
            <p className="eyebrow"><span className="gold-dot" /> The Prem edit · Vol. 01</p>
            <h1>A celebration of<br /><em>colour and occasion.</em></h1>
            <p>
              Five supplied studio films paired with original editorial studies. Start playback only when a look catches your eye — never autoplayed.
            </p>
            <div className="lb-hero__meta">
              <span>{String(videoClips.length).padStart(2, '0')} Studio Films</span>
              <span aria-hidden="true">·</span>
              <span>{String(editorialStills.length).padStart(2, '0')} Editorial Studies</span>
            </div>
            <div className="lb-hero__actions">
              <a className="button button--gold" href="#lookbook-media">
                Explore the journal <ArrowDown size={15} />
              </a>
              <Link className="button button--outline-light" to="/contact">
                Private viewing <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>

          <figure className="lb-hero__visual">
            <div className="lb-hero__frame">
              <ImageAsset
                src={heroImg.src}
                alt="Editorial concept portrait of a model in a deep rose-mauve embroidered silk lehenga inside a sunlit heritage corridor."
                width={heroImg.width}
                height={heroImg.height}
                sizes="(max-width: 760px) 84vw, 330px"
                avifSrcSet={heroImg.avifSrcSet}
                webpSrcSet={heroImg.webpSrcSet}
                jpgSrcSet={heroImg.jpgSrcSet}
                loading="eager"
                fetchPriority="high"
              />
            </div>
            <figcaption>Editorial concept visual · Vol. 01</figcaption>
          </figure>
        </div>
      </section>

      {/* 02. Populated-Only Media Filter Bar */}
      <div className="col-nav-strip" id="lookbook-media">
        <div className="col-nav-strip__inner" role="group" aria-label="Filter lookbook media">
          {filterTabs.map((tab) => {
            const active = filter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                className={`col-nav-tab${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => setFilter(tab.key)}
              >
                <span>{tab.label}</span>
                <span className="col-nav-tab__count" aria-hidden="true">
                  {String(tab.count).padStart(2, '0')}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 03. Studio Films */}
      {visibleClips.length > 0 && (
        <section className="lb-section lb-section--ivory" aria-label="Supplied studio videos">
          <div className="lb-section__inner">
            <div className="lb-section__head">
              <div>
                <p className="eyebrow">Studio in motion</p>
                <h2>Supplied <em>studio films.</em></h2>
              </div>
              <p className="lb-section__note">User-initiated playback · preload none</p>
            </div>

            <VideoGallery
              clips={visibleClips}
              className="video-gallery--lookbook"
              onOpenStill={openVideoStill}
              onOpenTheater={openTheater}
              showCollectionLink
            />

            <p className="lb-disclosure">{mediaNote}</p>
          </div>
        </section>
      )}

      {/* 04. Curated Editorial Photography */}
      {visibleStills.length > 0 && (
        <section className="lb-section lb-section--parchment" aria-label="Editorial photography">
          <div className="lb-section__inner">
            <div className="lb-section__head">
              <div>
                <p className="eyebrow">Editorial concept gallery</p>
                <h2>Studies in <em>light & drape.</em></h2>
              </div>
              <p className="lb-section__note">Original Phase 03 concept visuals</p>
            </div>

            <div className={`lb-editorial-grid${visibleStills.length === 1 ? ' lb-editorial-grid--single' : ''}`}>
              {visibleStills.map((still) => {
                const origIndex = editorialStills.findIndex((item) => item.id === still.id)
                return (
                  <figure key={still.id} className="lb-still-card">
                    <button
                      type="button"
                      className="lb-still-card__media"
                      onClick={() => openEditorialStill(origIndex)}
                      aria-label={`Open editorial still ${still.title}`}
                    >
                      <ImageAsset
                        src={still.image}
                        alt={still.alt}
                        width={still.responsive.width}
                        height={still.responsive.height}
                        sizes="(max-width: 480px) 92vw, (max-width: 960px) 46vw, 24vw"
                        avifSrcSet={still.responsive.avifSrcSet}
                        webpSrcSet={still.responsive.webpSrcSet}
                        jpgSrcSet={still.responsive.jpgSrcSet}
                        loading="lazy"
                      />
                    </button>
                    <figcaption className="lb-still-card__meta">
                      <span className="eyebrow">{still.collectionLabel}</span>
                      <h3>{still.title}</h3>
                      <p>{still.caption}</p>
                      <Link className="text-link" to={`/collections/${still.collectionSlug}`}>
                        View collection <ArrowUpRight size={14} />
                      </Link>
                    </figcaption>
                  </figure>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* 05. Closing Studio Note & CTA */}
      <section className="lb-note">
        <div className="lb-note__inner">
          <div>
            <p className="eyebrow">A note on this visual journal</p>
            <h2>Original looks,<br /><em>thoughtfully framed.</em></h2>
          </div>
          <div className="lb-note__copy">
            <p>
              Studio video clips were supplied directly for this concept, paired with original conceptual campaign stills. Illustrative captions help visitors browse and are not verified SKU listings.
            </p>
            <div className="lb-note__actions">
              <Link className="button button--gold" to="/contact">
                Request a private viewing <ArrowUpRight size={15} />
              </Link>
              <a className="button button--outline-light" href={brand.instagramUrl} target="_blank" rel="noreferrer">
                Visit Instagram <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
        </div>
      </section>

      <Lightbox
        items={lightboxItems}
        activeIndex={activeIndex}
        onClose={closeLightbox}
        onChange={change}
      />

      <VideoTheaterModal
        clip={theaterClip}
        onClose={closeTheater}
        triggerRef={theaterTriggerRef}
      />
    </div>
  )
}
