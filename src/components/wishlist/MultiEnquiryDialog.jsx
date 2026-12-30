import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, Check, Copy, Link2, Share2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCatalog } from '../../context/CatalogContext'
import { buildMultiProductEnquiry, buildShortlistLinksText } from '../../utils/wishlistStorage'
import { COUTURE_TRANSITION } from '../../lib/motion'
import InstagramMark from '../InstagramMark'
import WhatsAppEnquiryButton from '../WhatsAppEnquiryButton'

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function MultiEnquiryDialog({ isOpen, onClose, triggerRef, selectedProducts }) {
  const { brand } = useCatalog()
  const reduce = useReducedMotion()
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const titleId = useId()
  const [copiedNote, setCopiedNote] = useState(false)
  const [copiedLinks, setCopiedLinks] = useState(false)
  const [copyError, setCopyError] = useState(false)

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const enquiryText = buildMultiProductEnquiry(brand.name, selectedProducts, origin)
  const linksText = buildShortlistLinksText(selectedProducts, origin)
  const slugsParam = selectedProducts.map((p) => p.slug).join(',')

  useEffect(() => {
    if (!isOpen) return undefined
    setCopiedNote(false)
    setCopiedLinks(false)
    setCopyError(false)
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

  async function handleCopy(text, kind) {
    try {
      await navigator.clipboard.writeText(text)
      setCopyError(false)
      if (kind === 'note') setCopiedNote(true)
      else setCopiedLinks(true)
    } catch {
      setCopyError(true)
    }
  }

  async function handleNativeShare() {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `My Saved Designs | ${brand.name}`,
          text: linksText,
        })
        return
      } catch (err) {
        if (err?.name === 'AbortError') return
      }
    }
    await handleCopy(linksText, 'links')
  }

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
            className="wl-enquiry-dialog"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: 10 }}
            transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.modalPanel}
          >
            <div className="wl-enquiry-dialog__head">
              <div>
                <p className="eyebrow">Personal shortlist enquiry</p>
                <h2 id={titleId}>
                  {selectedProducts.length} saved {selectedProducts.length === 1 ? 'design' : 'designs'}
                </h2>
              </div>
              <button
                ref={closeRef}
                type="button"
                className="icon-button"
                onClick={() => onClose(true)}
                aria-label="Close shortlist enquiry"
              >
                <X size={20} />
              </button>
            </div>

            <p className="wl-enquiry-dialog__disclosure">
              Only public design names, categories, and links are included — never your personal details. No message is sent automatically in this preview.
            </p>

            <pre className="wl-enquiry-dialog__pre">{enquiryText}</pre>

            {copyError && (
              <p className="field-error" role="alert">
                Unable to copy automatically. Select the text above and copy it manually.
              </p>
            )}

            <div className="wl-enquiry-dialog__copy-row">
              <button type="button" className="button button--outline-dark" onClick={() => handleCopy(enquiryText, 'note')}>
                {copiedNote ? <Check size={15} /> : <Copy size={15} />}
                {copiedNote ? 'Note copied' : 'Copy enquiry note'}
              </button>
              <button type="button" className="button button--outline-dark" onClick={() => handleCopy(linksText, 'links')}>
                {copiedLinks ? <Check size={15} /> : <Link2 size={15} />}
                {copiedLinks ? 'Links copied' : 'Copy links only'}
              </button>
              <button type="button" className="button button--outline-dark" onClick={handleNativeShare}>
                <Share2 size={15} /> Share
              </button>
            </div>

            <div className="wl-enquiry-dialog__cta-row">
              <Link
                className="button button--burgundy"
                to={`/contact?products=${encodeURIComponent(slugsParam)}`}
                onClick={() => onClose(false)}
              >
                Continue to private viewing <ArrowUpRight size={15} />
              </Link>
              <a
                className="button button--gold"
                href={brand.instagramUrl}
                target="_blank"
                rel="noreferrer"
              >
                <InstagramMark size={15} /> Open Instagram <ArrowUpRight size={14} />
              </a>
              <WhatsAppEnquiryButton message={enquiryText} label="WhatsApp" />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
