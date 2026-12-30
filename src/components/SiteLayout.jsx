import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowDown, ArrowUpRight, ChevronDown, Heart, Menu, Search } from 'lucide-react'
import { Link, NavLink, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { useCatalog } from '../context/CatalogContext'
import { mainNavItems, NON_BRIDAL_COLLECTION_SLUGS } from '../data/navigation'
import { useWishlist } from '../context/WishlistContext'
import { getPageTransitionProps } from '../lib/motion'
import HomePage from '../pages/HomePage'
import CollectionsPage from '../pages/CollectionsPage'
import ProductPage from '../pages/ProductPage'
import LookbookPage from '../pages/LookbookPage'
import StoryPage from '../pages/StoryPage'
import ContactPage from '../pages/ContactPage'
import WishlistPage from '../pages/WishlistPage'
import FaqPage from '../pages/FaqPage'
import PolicyPage from '../pages/PolicyPage'
import NotFoundPage from '../pages/NotFoundPage'
import AnnouncementBar from './header/AnnouncementBar'
import CollectionsMegaMenu from './header/CollectionsMegaMenu'
import SearchOverlay from './header/SearchOverlay'
import MobileNavDrawer from './header/MobileNavDrawer'
import QuickViewDialog from './QuickViewDialog'
import WishlistToast from './WishlistToast'
import InstagramMark from './InstagramMark'

const AdminApp = lazy(() => import('../admin/AdminApp'))

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  const navType = useNavigationType()

  useEffect(() => {
    if (navType === 'POP') return
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' })
        return
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash, navType])

  return null
}

function IntroScreen() {
  const reduce = useReducedMotion()
  const [visible, setVisible] = useState(() => {
    if (reduce || typeof window === 'undefined') return false
    try { return !window.sessionStorage.getItem('prem-intro-seen') } catch { return false }
  })

  useEffect(() => {
    if (!visible) return undefined
    const timer = window.setTimeout(() => {
      setVisible(false)
      try { window.sessionStorage.setItem('prem-intro-seen', '1') } catch { /* Continue without session storage. */ }
    }, 620)
    return () => window.clearTimeout(timer)
  }, [visible])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div className="intro-screen" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.42, ease: 'easeInOut' }} aria-hidden="true">
          <motion.span className="intro-screen__rule" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.3 }} />
          <motion.img className="intro-screen__logo" src="/assets/brand/prem-logo.svg" alt="" />
          <small>PREM LEHANGA STUDIO</small>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Header() {
  const { brand } = useCatalog()
  const location = useLocation()
  const wishlist = useWishlist()
  const headerRef = useRef(null)
  const searchBtnRef = useRef(null)
  const menuBtnRef = useRef(null)
  const megaTriggerRef = useRef(null)
  const closeTimerRef = useRef(null)

  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [megaOpen, setMegaOpen] = useState(false)

  const isCollectionsActive = location.pathname === '/collections'
    || NON_BRIDAL_COLLECTION_SLUGS.some((slug) => location.pathname === `/collections/${slug}`)

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  const openMega = useCallback(() => {
    clearCloseTimer()
    setMegaOpen(true)
  }, [clearCloseTimer])

  const scheduleCloseMega = useCallback(() => {
    clearCloseTimer()
    closeTimerRef.current = window.setTimeout(() => setMegaOpen(false), 140)
  }, [clearCloseTimer])

  const closeMega = useCallback(() => {
    clearCloseTimer()
    setMegaOpen(false)
  }, [clearCloseTimer])

  useEffect(() => () => clearCloseTimer(), [clearCloseTimer])

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 20)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
    setSearchOpen(false)
    setMegaOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    if (!megaOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeMega()
        megaTriggerRef.current?.focus()
      }
    }
    const onPointerDown = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        closeMega()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [megaOpen, closeMega])

  const closeSearch = useCallback(() => setSearchOpen(false), [])
  const closeMobile = useCallback(() => setMobileOpen(false), [])

  return (
    <>
      <AnnouncementBar />
      <header ref={headerRef} className={`site-header${scrolled ? ' site-header--scrolled' : ''}${megaOpen ? ' site-header--menu-open' : ''}`}>
        <div className="site-header__inner">
          <button
            ref={menuBtnRef}
            className="icon-button mobile-menu-toggle"
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
          >
            <Menu />
          </button>

          <Link className="wordmark" to="/" aria-label="Prem Lehanga Studio home">
            <img src="/assets/brand/prem-logo.svg" alt="" />
            <span className="wordmark__text"><span>PREM</span><small>LEHANGA STUDIO</small></span>
          </Link>

          <nav className="desktop-navigation" aria-label="Main navigation">
            {mainNavItems.map((item) => {
              if (item.megaMenu) {
                return (
                  <div
                    key={item.to}
                    className={`nav-dropdown${megaOpen ? ' is-open' : ''}`}
                    onPointerEnter={openMega}
                    onPointerLeave={scheduleCloseMega}
                  >
                    <NavLink
                      to={item.to}
                      end
                      className={`nav-link${isCollectionsActive ? ' is-active' : ''}`}
                      onKeyDown={(event) => {
                        if (event.key === 'ArrowDown') {
                          event.preventDefault()
                          openMega()
                        }
                      }}
                    >
                      {item.label}
                    </NavLink>
                    <button
                      ref={megaTriggerRef}
                      type="button"
                      className={`nav-dropdown__toggle${isCollectionsActive ? ' is-active' : ''}`}
                      aria-label={megaOpen ? 'Close collections menu' : 'Open collections menu'}
                      aria-expanded={megaOpen}
                      aria-controls="collections-mega-menu"
                      onClick={() => (megaOpen ? closeMega() : openMega())}
                    >
                      <ChevronDown size={14} className={megaOpen ? 'is-rotated' : ''} />
                    </button>
                  </div>
                )
              }

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
                >
                  {item.label}
                </NavLink>
              )
            })}
          </nav>

          <div className="header-actions">
            <button
              ref={searchBtnRef}
              className="icon-button header-search-toggle"
              type="button"
              onClick={() => {
                closeMega()
                setSearchOpen(true)
              }}
              aria-label={searchOpen ? 'Close search' : 'Open collection search'}
              aria-expanded={searchOpen}
            >
              <Search />
            </button>
            <Link
              className="icon-button header-wishlist"
              to="/wishlist"
              aria-label={`Wishlist, ${wishlist.count} saved ${wishlist.count === 1 ? 'item' : 'items'}`}
            >
              <Heart />
              <span className="wishlist-count">{wishlist.count}</span>
            </Link>
            <a
              className="header-instagram icon-button"
              href={brand.instagramUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="Visit Prem Lehanga Studio on Instagram"
            >
              <InstagramMark />
            </a>
            <Link className="header-appointment" to="/contact">
              Private viewing <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>

        <CollectionsMegaMenu
          isOpen={megaOpen}
          onClose={closeMega}
          onPointerEnter={openMega}
          onPointerLeave={scheduleCloseMega}
        />
      </header>

      <SearchOverlay isOpen={searchOpen} onClose={closeSearch} triggerRef={searchBtnRef} />
      <MobileNavDrawer isOpen={mobileOpen} onClose={closeMobile} triggerRef={menuBtnRef} />
    </>
  )
}

function Footer() {
  const { brand } = useCatalog()
  const year = new Date().getFullYear()
  const telHref = brand.verifiedPhone ? `tel:${brand.verifiedPhone.replace(/[^\d+]/g, '')}` : ''

  return (
    <footer className="site-footer site-footer--v2">
      <div className="site-footer__top">
        <div className="footer-brand-block">
          <Link className="wordmark wordmark--footer" to="/" aria-label="Prem Lehanga Studio home">
            <img src="/assets/brand/prem-logo.svg" alt="" />
            <span className="wordmark__text"><span>PREM</span><small>LEHANGA STUDIO</small></span>
          </Link>
          <p>{brand.footerTagline || 'Elegance, made unforgettable.'}</p>
          <span className="site-footer__status-pill">Independent concept preview</span>
        </div>

        <div className="footer-column">
          <p className="eyebrow">Collections</p>
          <Link to="/collections/bridal-lehengas">Bridal Lehengas</Link>
          <Link to="/collections/wedding-couture">Wedding Couture</Link>
          <Link to="/collections/reception-edits">Reception Edits</Link>
          <Link to="/collections/sarees-occasion-wear">Sarees & Occasion Wear</Link>
          <Link to="/collections">All Collections</Link>
        </div>

        <div className="footer-column">
          <p className="eyebrow">Explore</p>
          <Link to="/our-story">Our Story</Link>
          <Link to="/lookbook">The Prem Edit</Link>
          <Link to="/wishlist">Saved Designs</Link>
        </div>

        <div className="footer-column">
          <p className="eyebrow">Support</p>
          <Link to="/contact">Contact Studio</Link>
          <Link to="/faq">FAQs</Link>
          <Link to="/contact#appointment">Private Viewing</Link>
          <Link to="/appointment-policy">Appointment Info</Link>
        </div>

        <div className="footer-column">
          <p className="eyebrow">Policies</p>
          <Link to="/privacy-policy">Privacy Policy</Link>
          <Link to="/terms-and-conditions">Terms & Conditions</Link>
          <Link to="/appointment-policy">Appointment Policy</Link>
        </div>

        <div className="footer-column">
          <p className="eyebrow">Business & Social</p>
          <a href={brand.instagramUrl} target="_blank" rel="noreferrer">
            <InstagramMark size={14} /> {brand.instagramHandle} <ArrowUpRight size={13} />
          </a>
          {brand.whatsappEnquiry?.enabled && brand.whatsappEnquiry?.url && (
            <a href={brand.whatsappEnquiry.url} target="_blank" rel="noreferrer">
              WhatsApp <ArrowUpRight size={13} />
            </a>
          )}
          {brand.verifiedPhone && <a href={telHref}>{brand.verifiedPhone}</a>}
          {brand.verifiedEmail && <a href={`mailto:${brand.verifiedEmail}`}>{brand.verifiedEmail}</a>}
          <p className="footer-visit">
            {brand.verifiedAddress || brand.studioVisitCopy}
          </p>
          {brand.businessHours && <p className="footer-visit">{brand.businessHours}</p>}
        </div>
      </div>

      <div className="site-footer__bottom">
        <span>© {year} {brand.name}</span>
        <div className="site-footer__bottom-links">
          <span>Policy pages are drafts pending owner/legal review</span>
          <Link to="/contact">Request an appointment <ArrowDown size={13} /></Link>
        </div>
      </div>
    </footer>
  )
}

function AnimatedRoutes() {
  const location = useLocation()
  const reduce = useReducedMotion()
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.main id="main-content" className="page-shell" key={location.pathname} {...getPageTransitionProps(reduce)}>
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/collections" element={<CollectionsPage />} />
          <Route path="/collections/:slug" element={<CollectionsPage />} />
          <Route path="/product/:slug" element={<ProductPage />} />
          <Route path="/lookbook" element={<LookbookPage />} />
          <Route path="/our-story" element={<StoryPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/privacy-policy" element={<PolicyPage slug="privacy-policy" />} />
          <Route path="/terms-and-conditions" element={<PolicyPage slug="terms-and-conditions" />} />
          <Route path="/appointment-policy" element={<PolicyPage slug="appointment-policy" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </motion.main>
    </AnimatePresence>
  )
}

export default function SiteLayout() {
  const location = useLocation()
  const isAdminRoute = location.pathname === '/admin' || location.pathname.startsWith('/admin/')

  if (isAdminRoute) {
    return (
      <Suspense fallback={<div style={{ padding: '48px', fontFamily: 'Manrope, sans-serif', color: '#3B0C1D' }}>Loading studio admin…</div>}>
        <AdminApp />
      </Suspense>
    )
  }

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <ScrollToTop />
      <IntroScreen />
      <Header />
      <AnimatedRoutes />
      <Footer />
      <QuickViewDialog />
      <WishlistToast />
    </>
  )
}
