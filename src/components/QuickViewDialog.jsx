import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useQuickView } from '../context/QuickViewContext'
import { formatProductPrice, getProductImages } from '../data/productSchema'
import { COUTURE_TRANSITION } from '../lib/motion'
import ImageAsset from './ImageAsset'
import WishlistButton from './WishlistButton'

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function QuickViewDialog() {
  const { product, isOpen, closeQuickView } = useQuickView()
  const reduce = useReducedMotion()
  const panelRef = useRef(null)
  const closeBtnRef = useRef(null)
  const titleId = useId()
  const descId = useId()
  const [imageIndex, setImageIndex] = useState(0)

  const images = getProductImages(product)
  const currentImg = images[imageIndex] || images[0]

  useEffect(() => {
    setImageIndex(0)
  }, [product?.slug])

  useEffect(() => {
    if (!isOpen) return undefined
    document.body.classList.add('has-modal')
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 30)

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeQuickView(true)
        return
      }
      if (images.length > 1) {
        if (event.key === 'ArrowRight') {
          setImageIndex((prev) => (prev + 1) % images.length)
          return
        }
        if (event.key === 'ArrowLeft') {
          setImageIndex((prev) => (prev - 1 + images.length) % images.length)
          return
        }
      }
      if (event.key === 'Tab' && panelRef.current) {
        const focusable = [...panelRef.current.querySelectorAll(FOCUSABLE_SELECTOR)]
        if (!focusable.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKeyDown)
      document.body.classList.remove('has-modal')
    }
  }, [isOpen, closeQuickView, images.length])

  function handleNavigate() {
    closeQuickView(false)
  }

  return (
    <AnimatePresence>
      {isOpen && product && (
        <motion.div
          className="quick-view-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={descId}
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
          transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.modal}
          onMouseDown={(event) => { if (event.target === event.currentTarget) closeQuickView(true) }}
        >
          <motion.div
            ref={panelRef}
            className="quick-view-panel"
            initial={reduce ? false : { opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 12, scale: 0.99 }}
            transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.modalPanel}
          >
            <button
              ref={closeBtnRef}
              type="button"
              className="quick-view-close icon-button"
              onClick={() => closeQuickView(true)}
              aria-label="Close quick view"
            >
              <X size={20} />
            </button>

            <div className="quick-view-media">
              {currentImg && (
                <ImageAsset
                  src={currentImg.src}
                  alt={currentImg.alt}
                  width={currentImg.responsive?.width || 640}
                  height={currentImg.responsive?.height || 853}
                  sizes="(max-width: 760px) 92vw, 440px"
                  avifSrcSet={currentImg.responsive?.avifSrcSet}
                  webpSrcSet={currentImg.responsive?.webpSrcSet}
                  jpgSrcSet={currentImg.responsive?.jpgSrcSet}
                  loading="eager"
                />
              )}

              {images.length > 1 && (
                <div className="quick-view-gallery-nav" aria-label="Product preview images">
                  <button
                    type="button"
                    className="carousel-arrow"
                    onClick={() => setImageIndex((prev) => (prev - 1 + images.length) % images.length)}
                    aria-label="Previous preview image"
                  >
                    <ArrowLeft size={15} />
                  </button>
                  <span className="quick-view-counter">{String(imageIndex + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}</span>
                  <button
                    type="button"
                    className="carousel-arrow"
                    onClick={() => setImageIndex((prev) => (prev + 1) % images.length)}
                    aria-label="Next preview image"
                  >
                    <ArrowRight size={15} />
                  </button>
                </div>
              )}

              {images.length > 1 && (
                <div className="quick-view-thumbs">
                  {images.map((img, idx) => (
                    <button
                      key={img.src}
                      type="button"
                      className={`quick-view-thumb${idx === imageIndex ? ' is-active' : ''}`}
                      onClick={() => setImageIndex(idx)}
                      aria-label={`View image ${idx + 1} of ${product.title}`}
                      aria-pressed={idx === imageIndex}
                    >
                      <img src={img.src} alt="" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="quick-view-info">
              <p className="eyebrow">{product.category}</p>
              <h2 id={titleId}>{product.title}</h2>
              <p className="quick-view-price">{formatProductPrice(product)}</p>
              <p id={descId} className="quick-view-desc">{product.description}</p>

              <p className="quick-view-disclosure">
                {product.conceptMedia
                  ? 'Editorial concept preview · final garment details confirmed by Prem Lehanga Studio.'
                  : 'Supplied studio preview still · final specifications and availability await confirmation.'}
              </p>

              <div className="quick-view-actions">
                <Link
                  className="button button--burgundy"
                  to={`/product/${product.slug}`}
                  onClick={handleNavigate}
                >
                  View full details <ArrowUpRight size={15} />
                </Link>
                <Link
                  className="button button--outline-dark"
                  to="/contact"
                  onClick={handleNavigate}
                >
                  Private viewing <ArrowUpRight size={15} />
                </Link>
              </div>

              <div className="quick-view-wishlist">
                <WishlistButton slug={product.slug} title={product.title} className="quick-view-wishlist__btn" />
                <span>Save to your local wishlist</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
