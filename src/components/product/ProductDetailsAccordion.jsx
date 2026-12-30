import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, ChevronDown, Ruler, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { COUTURE_TRANSITION } from '../../lib/motion'

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

function AccordionRow({ id, title, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="pd-accordion__item">
      <button
        type="button"
        className="pd-accordion__trigger"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>{title}</span>
        <ChevronDown size={16} className={open ? 'is-open' : ''} aria-hidden="true" />
      </button>
      {open && (
        <div id={id} className="pd-accordion__panel">
          {children}
        </div>
      )}
    </div>
  )
}

function SizeGuideDialog({ isOpen, onClose, triggerRef, product }) {
  const reduce = useReducedMotion()
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    if (!isOpen) return undefined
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
      document.removeEventListener('keydown', onKeyDown)
      document.body.classList.remove('has-modal')
    }
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="quick-view-backdrop"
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
            className="pd-size-dialog"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: 10 }}
            transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.modalPanel}
          >
            <div className="pd-size-dialog__head">
              <div>
                <p className="eyebrow">Sizing & fit</p>
                <h2 id={titleId}>Size guidance</h2>
              </div>
              <button
                ref={closeRef}
                type="button"
                className="icon-button"
                onClick={() => onClose(true)}
                aria-label="Close size guide"
              >
                <X size={20} />
              </button>
            </div>
            <p className="pd-size-dialog__body">
              Official size charts and garment measurements for <strong>{product.title}</strong> are not yet published in this preview. We do not display placeholder measurements — please request verified sizing and fitting details directly from Prem Lehanga Studio.
            </p>
            <div className="pd-size-dialog__actions">
              <Link
                className="button button--burgundy"
                to={`/contact?product=${encodeURIComponent(product.slug)}`}
                onClick={() => onClose(false)}
              >
                Enquire about sizing <ArrowUpRight size={15} />
              </Link>
              <button type="button" className="button button--outline-dark" onClick={() => onClose(true)}>
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default function ProductDetailsAccordion({ product, specs }) {
  const idBase = useId()
  const sizeBtnRef = useRef(null)
  const [sizeOpen, setSizeOpen] = useState(false)

  function closeSizeGuide(restore = true) {
    setSizeOpen(false)
    if (restore) window.requestAnimationFrame(() => sizeBtnRef.current?.focus())
  }

  return (
    <div className="pd-accordion">
      <AccordionRow id={`${idBase}-specs`} title="Overview & details" defaultOpen>
        <dl className="pd-spec-list">
          {specs.map((row) => (
            <div key={row.label} className="pd-spec-row">
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
        <p className="pd-accordion__note">
          Fabric composition, embroidery details, blouse/dupatta inclusions, and pricing should be confirmed directly with the studio.
        </p>
      </AccordionRow>

      <AccordionRow id={`${idBase}-sizing`} title="Sizing & customisation">
        <p>
          Standard size charts and tailoring options are not verified in this preview. Reach out to confirm available sizing or fitting arrangements.
        </p>
        <button
          ref={sizeBtnRef}
          type="button"
          className="text-link pd-size-trigger"
          onClick={() => setSizeOpen(true)}
        >
          <Ruler size={15} aria-hidden="true" /> Open size guidance
        </button>
      </AccordionRow>

      <AccordionRow id={`${idBase}-care`} title="Availability & care">
        <p>
          Availability, lead times, and garment care guidance are confirmed directly with Prem Lehanga Studio prior to any order or viewing.
        </p>
      </AccordionRow>

      <SizeGuideDialog isOpen={sizeOpen} onClose={closeSizeGuide} triggerRef={sizeBtnRef} product={product} />
    </div>
  )
}
