import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { HERO_AUTOPLAY_MS, heroCampaigns } from '../data/heroCampaigns'
import { COUTURE_EASE } from '../lib/motion'
import ImageAsset from './ImageAsset'

export default function HeroCampaign() {
  const reduce = useReducedMotion()
  const total = heroCampaigns.length
  const [activeIndex, setActiveIndex] = useState(0)
  const [pausedByUser, setPausedByUser] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [hasInteracted, setHasInteracted] = useState(false)
  const touchStartRef = useRef(null)

  const current = heroCampaigns[activeIndex]
  const isPlaying = !reduce && !pausedByUser && !hovered && !focused

  const goTo = useCallback((index) => {
    setHasInteracted(true)
    setActiveIndex(((index % total) + total) % total)
  }, [total])

  const next = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo])
  const prev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo])

  useEffect(() => {
    if (!isPlaying || total <= 1) return undefined
    const timer = window.setTimeout(() => {
      setActiveIndex((currentIdx) => (currentIdx + 1) % total)
    }, HERO_AUTOPLAY_MS)
    return () => window.clearTimeout(timer)
  }, [activeIndex, isPlaying, total])

  function handleKeyDown(event) {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      next()
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      prev()
    }
  }

  function handleTouchStart(event) {
    const touch = event.touches[0]
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }

  function handleTouchEnd(event) {
    if (!touchStartRef.current) return
    const touch = event.changedTouches[0]
    const dx = touch.clientX - touchStartRef.current.x
    const dy = touch.clientY - touchStartRef.current.y
    touchStartRef.current = null
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next()
      else prev()
    }
  }

  const counterLabel = `${String(activeIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`
  const initialImage = heroCampaigns[0].image

  return (
    <section
      className="hero-stage"
      aria-roledescription="carousel"
      aria-label="Prem Lehanga Studio featured bridal campaigns"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <link
        rel="preload"
        as="image"
        type="image/avif"
        imageSrcSet={initialImage.avifSrcSet}
        imageSizes="(max-width: 700px) 90vw, (max-width: 1120px) 46vw, 520px"
        fetchPriority="high"
      />
      <div className="hero-stage__inner">
        <div className="hero-stage__copy">
          <div className="hero-stage__meta">
            <p className="eyebrow hero-stage__eyebrow">
              <span className="gold-dot" /> {current.eyebrow}
            </p>
            <span className="hero-stage__counter" aria-live="polite">
              <span className="hero-stage__counter-label">Campaign</span> {counterLabel}
            </span>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={current.id}
              className="hero-stage__text-block"
              initial={reduce || !hasInteracted ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: reduce ? 0 : 0.42, ease: COUTURE_EASE }}
            >
              <h1 id="hero-title" className="hero-stage__title">
                {current.titleLine1}
                <br />
                <em>{current.titleEmphasis}</em>
              </h1>
              <p className="hero-stage__description">{current.description}</p>
              <div className="hero-stage__actions">
                <Link className="button button--gold" to={current.primaryCta.to}>
                  {current.primaryCta.label} <ArrowUpRight size={15} />
                </Link>
                <Link className="button button--text-light" to={current.secondaryCta.to}>
                  {current.secondaryCta.label} <ArrowRight size={15} />
                </Link>
              </div>
              <p className="hero-stage__disclosure">
                <span className="hero-stage__rule" aria-hidden="true" />
                <span>{current.disclosure}</span>
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="hero-stage__controls" aria-label="Hero campaign controls">
            <div className="hero-stage__nav-buttons">
              <button
                type="button"
                className="hero-ctrl"
                onClick={prev}
                aria-label="Previous campaign slide"
              >
                <ArrowLeft size={16} />
              </button>
              <button
                type="button"
                className="hero-ctrl"
                onClick={next}
                aria-label="Next campaign slide"
              >
                <ArrowRight size={16} />
              </button>
              {!reduce && (
                <button
                  type="button"
                  className="hero-ctrl"
                  onClick={() => setPausedByUser((p) => !p)}
                  aria-label={pausedByUser ? 'Play campaign slideshow' : 'Pause campaign slideshow'}
                  aria-pressed={pausedByUser}
                >
                  {pausedByUser ? <Play size={14} /> : <Pause size={14} />}
                </button>
              )}
            </div>

            <div className="hero-stage__tabs" role="tablist" aria-label="Select campaign slide">
              {heroCampaigns.map((slide, idx) => {
                const isActive = idx === activeIndex
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Slide ${idx + 1}: ${slide.eyebrow}`}
                    className={`hero-tab${isActive ? ' is-active' : ''}`}
                    onClick={() => goTo(idx)}
                  >
                    <span className="hero-tab__track" aria-hidden="true">
                      {isActive && (
                        <span
                          key={`${activeIndex}-${isPlaying ? 'play' : 'pause'}`}
                          className={`hero-tab__fill${isPlaying ? ' is-animating' : ''}`}
                          style={{ animationDuration: `${HERO_AUTOPLAY_MS}ms` }}
                        />
                      )}
                    </span>
                    <span className="hero-tab__num">{slide.index}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div className="hero-stage__visual">
          <div className="hero-stage__portrait">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current.id}
                className="hero-stage__slide-frame"
                initial={reduce || !hasInteracted ? false : { opacity: 0, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.65, ease: COUTURE_EASE }}
              >
                <ImageAsset
                  className="hero-stage__img"
                  src={current.image.src}
                  alt={current.alt}
                  width={current.image.width}
                  height={current.image.height}
                  sizes="(max-width: 700px) 90vw, (max-width: 1120px) 46vw, 520px"
                  avifSrcSet={current.image.avifSrcSet}
                  webpSrcSet={current.image.webpSrcSet}
                  jpgSrcSet={current.image.jpgSrcSet}
                  loading="eager"
                  fetchPriority={activeIndex === 0 ? 'high' : 'auto'}
                  decoding={activeIndex === 0 ? 'sync' : 'async'}
                />
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="hero-stage__frame-outline" aria-hidden="true" />
          <span className="hero-stage__side-note" aria-hidden="true">{current.sideNote}</span>
        </div>
      </div>

      <a href="#world" className="hero-stage__scroll">
        <span>Scroll to discover</span>
        <ArrowDown size={14} />
      </a>
    </section>
  )
}
