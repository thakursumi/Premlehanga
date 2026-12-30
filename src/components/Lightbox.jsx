import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { COUTURE_TRANSITION } from '../lib/motion'
import ImageCanvas from './ImageCanvas'
import ImageAsset from './ImageAsset'

const FOCUSABLE_SELECTOR = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'

export default function Lightbox({ items, activeIndex, onClose, onChange }) {
  const reduce = useReducedMotion()
  const dialogRef = useRef(null)
  const closeBtnRef = useRef(null)
  const returnFocusRef = useRef(null)
  const touchStartX = useRef(null)
  const current = items[activeIndex]
  const hasMultiple = items.length > 1

  function handleTouchStart(event) {
    if (!hasMultiple) return
    touchStartX.current = event.touches[0]?.clientX ?? null
  }

  function handleTouchEnd(event) {
    if (!hasMultiple || touchStartX.current === null) return
    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current
    const dx = endX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(dx) > 48) {
      const next = dx < 0
        ? (activeIndex + 1) % items.length
        : (activeIndex - 1 + items.length) % items.length
      onChange(next)
    }
  }

  useEffect(() => {
    if (activeIndex < 0) return undefined
    if (!returnFocusRef.current) returnFocusRef.current = document.activeElement
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 20)

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (hasMultiple && event.key === 'ArrowRight') {
        onChange((activeIndex + 1) % items.length)
        return
      }
      if (hasMultiple && event.key === 'ArrowLeft') {
        onChange((activeIndex - 1 + items.length) % items.length)
        return
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = [...dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR)]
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
    document.body.classList.add('has-modal')
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKeyDown)
      document.body.classList.remove('has-modal')
    }
  }, [activeIndex, hasMultiple, items.length, onChange, onClose])

  // Restore focus cleanly once dialog closes
  useEffect(() => {
    if (activeIndex < 0 && returnFocusRef.current) {
      const target = returnFocusRef.current
      returnFocusRef.current = null
      if (typeof target.focus === 'function') {
        window.requestAnimationFrame(() => target.focus())
      }
    }
  }, [activeIndex])

  return (
    <AnimatePresence>
      {activeIndex >= 0 && current && (
        <motion.div
          ref={dialogRef}
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Lookbook image preview"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.modal}
          onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <button
            ref={closeBtnRef}
            className="lightbox__close"
            type="button"
            onClick={onClose}
            aria-label="Close image preview"
          >
            <X />
          </button>
          {hasMultiple && (
            <button
              className="lightbox__arrow lightbox__arrow--left"
              type="button"
              onClick={() => onChange((activeIndex - 1 + items.length) % items.length)}
              aria-label="Previous image"
            >
              <ArrowLeft />
            </button>
          )}
          <motion.div
            className="lightbox__body"
            key={current.image || current.number || activeIndex}
            initial={reduce ? false : { opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.modalPanel}
          >
            {current.image ? (
              <ImageAsset
                className="lightbox__image"
                src={current.image}
                alt={current.alt || current.title}
                width={current.responsive?.width || 640}
                height={current.responsive?.height || 1138}
                sizes="(max-width: 700px) 92vw, 640px"
                avifSrcSet={current.responsive?.avifSrcSet}
                webpSrcSet={current.responsive?.webpSrcSet}
                jpgSrcSet={current.responsive?.jpgSrcSet}
                loading="eager"
              />
            ) : (
              <ImageCanvas variant={current.variant} number={current.number} label="Illustrative textile-inspired artwork" />
            )}
            <div className="lightbox__caption">
              <span>{current.title}</span>
              <small>{String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</small>
            </div>
          </motion.div>
          {hasMultiple && (
            <button
              className="lightbox__arrow lightbox__arrow--right"
              type="button"
              onClick={() => onChange((activeIndex + 1) % items.length)}
              aria-label="Next image"
            >
              <ArrowRight />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
