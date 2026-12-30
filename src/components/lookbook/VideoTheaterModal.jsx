import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, RotateCcw, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { COUTURE_TRANSITION } from '../../lib/motion'

const FOCUSABLE_SELECTOR = 'button:not([disabled]), a[href], video, [tabindex]:not([tabindex="-1"])'

export default function VideoTheaterModal({ clip, onClose, triggerRef }) {
  const reduce = useReducedMotion()
  const titleId = useId()
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const videoRef = useRef(null)
  const [hasError, setHasError] = useState(false)
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    setHasError(false)
    setRetryKey(0)
  }, [clip?.id])

  useEffect(() => {
    if (!clip) return undefined
    document.body.classList.add('has-modal')
    const timer = window.setTimeout(() => closeRef.current?.focus(), 30)

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose(true)
        return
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
      window.clearTimeout(timer)
      if (videoRef.current && !videoRef.current.paused) videoRef.current.pause()
      document.removeEventListener('keydown', onKeyDown)
      document.body.classList.remove('has-modal')
    }
  }, [clip, onClose, triggerRef])

  return (
    <AnimatePresence>
      {clip && (
        <motion.div
          className="theater-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
          transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.modal}
          onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(true) }}
        >
          <motion.div
            ref={panelRef}
            className="theater-panel"
            initial={reduce ? false : { opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, scale: 0.99 }}
            transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.modalPanel}
          >
            <button
              ref={closeRef}
              type="button"
              className="theater-close"
              onClick={() => onClose(true)}
              aria-label="Close video theater"
            >
              <X size={20} />
            </button>

            <div className="theater-media">
              {hasError ? (
                <div className="video-card__error" role="alert">
                  <p>Unable to play this video clip in your browser right now.</p>
                  <button
                    type="button"
                    className="button button--outline-light"
                    onClick={() => {
                      setHasError(false)
                      setRetryKey((k) => k + 1)
                    }}
                  >
                    <RotateCcw size={14} aria-hidden="true" /> Retry video
                  </button>
                </div>
              ) : (
                <video
                  key={retryKey}
                  ref={videoRef}
                  controls
                  playsInline
                  preload="metadata"
                  poster={clip.poster}
                  aria-label={`${clip.title}. ${clip.alt}`}
                  onError={() => setHasError(true)}
                >
                  <source src={clip.src} type="video/mp4" />
                  Your browser does not support embedded video.
                </video>
              )}
            </div>

            <div className="theater-meta">
              <div>
                <p className="eyebrow">Studio reel · {clip.id} · {clip.duration}</p>
                <h2 id={titleId}>{clip.title}</h2>
                <p>{clip.caption}</p>
              </div>
              {clip.collectionSlug && (
                <Link
                  className="button button--gold"
                  to={`/collections/${clip.collectionSlug}`}
                  onClick={() => onClose(false)}
                >
                  Explore {clip.collectionLabel} <ArrowUpRight size={15} />
                </Link>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
