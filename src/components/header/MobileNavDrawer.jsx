import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, ChevronDown, Heart, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { useCatalog } from '../../context/CatalogContext'
import { useWishlist } from '../../context/WishlistContext'
import { COUTURE_TRANSITION } from '../../lib/motion'
import InstagramMark from '../InstagramMark'

export default function MobileNavDrawer({ isOpen, onClose, triggerRef }) {
  const reduce = useReducedMotion()
  const { brand, collections } = useCatalog()
  const wishlist = useWishlist()
  const closeBtnRef = useRef(null)
  const drawerRef = useRef(null)
  const shouldRestoreFocusRef = useRef(true)
  const [collectionsOpen, setCollectionsOpen] = useState(false)

  useEffect(() => {
    if (!isOpen) return undefined
    shouldRestoreFocusRef.current = true
    setCollectionsOpen(false)
    document.body.classList.add('has-modal')
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 40)

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        if (!focusables.length) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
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
      if (shouldRestoreFocusRef.current) triggerRef?.current?.focus?.()
    }
  }, [isOpen, onClose, triggerRef])

  function closeForNavigation() {
    shouldRestoreFocusRef.current = false
    onClose()
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={drawerRef}
          className="mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          initial={reduce ? false : { opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
          animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }}
          exit={reduce ? undefined : { opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
          transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.drawer}
        >
          <div className="mobile-drawer__bar">
            <Link className="wordmark wordmark--drawer" to="/" onClick={closeForNavigation} aria-label="Prem Lehanga Studio home">
              <img src="/assets/brand/prem-logo.svg" alt="" />
              <span className="wordmark__text">
                <span>PREM</span>
                <small>LEHANGA STUDIO</small>
              </span>
            </Link>
            <button
              ref={closeBtnRef}
              type="button"
              className="icon-button mobile-drawer__close"
              onClick={onClose}
              aria-label="Close navigation menu"
            >
              <X />
            </button>
          </div>

          <nav id="mobile-navigation" className="mobile-navigation" aria-label="Mobile navigation">
            <p className="eyebrow">The world of Prem</p>

            <NavLink to="/" end onClick={closeForNavigation}>
              <span>01</span>Home<ArrowUpRight size={17} />
            </NavLink>

            <div className="mobile-accordion">
              <button
                type="button"
                className="mobile-accordion__trigger"
                aria-expanded={collectionsOpen}
                aria-controls="mobile-collections-panel"
                onClick={() => setCollectionsOpen((open) => !open)}
              >
                <span>02</span>
                Collections
                <ChevronDown size={18} className={collectionsOpen ? 'is-rotated' : ''} />
              </button>
              <AnimatePresence initial={false}>
                {collectionsOpen && (
                  <motion.div
                    id="mobile-collections-panel"
                    className="mobile-accordion__panel"
                    initial={reduce ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={reduce ? undefined : { opacity: 0, height: 0 }}
                    transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.micro}
                  >
                    <Link to="/collections" onClick={closeForNavigation}>Explore All Collections</Link>
                    {collections.map((collection) => (
                      <Link key={collection.slug} to={`/collections/${collection.slug}`} onClick={closeForNavigation}>
                        {collection.title}
                      </Link>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <NavLink to="/collections/bridal-lehengas" onClick={closeForNavigation}>
              <span>03</span>Bridal Couture<ArrowUpRight size={17} />
            </NavLink>
            <NavLink to="/our-story" onClick={closeForNavigation}>
              <span>04</span>Our Story<ArrowUpRight size={17} />
            </NavLink>
            <NavLink to="/lookbook" onClick={closeForNavigation}>
              <span>05</span>Lookbook<ArrowUpRight size={17} />
            </NavLink>
            <NavLink to="/contact" onClick={closeForNavigation}>
              <span>06</span>Visit Studio<ArrowUpRight size={17} />
            </NavLink>

            <div className="mobile-drawer__footer">
              <Link className="button button--gold mobile-drawer__cta" to="/contact" onClick={closeForNavigation}>
                Private Viewing <ArrowUpRight size={15} />
              </Link>
              <div className="mobile-drawer__utility">
                <Link to="/wishlist" onClick={closeForNavigation}>
                  <Heart size={16} /> Saved Designs ({wishlist.count})
                </Link>
                <a href={brand.instagramUrl} target="_blank" rel="noreferrer">
                  <InstagramMark size={16} /> {brand.instagramHandle}
                </a>
              </div>
            </div>
          </nav>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
