import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, ArrowUpRight, Search, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useCatalog } from '../../context/CatalogContext'
import { matchesSmartSearch } from '../../utils/catalogue'
import { COUTURE_TRANSITION } from '../../lib/motion'
import ImageAsset from '../ImageAsset'

export default function SearchOverlay({ isOpen, onClose, triggerRef }) {
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const { collections, products } = useCatalog()
  const inputRef = useRef(null)
  const shouldRestoreFocusRef = useRef(true)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [searchError, setSearchError] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 120)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    if (!isOpen) return undefined
    shouldRestoreFocusRef.current = true
    setSearchError('')
    document.body.classList.add('has-modal')
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 40)
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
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

  const term = debouncedQuery.trim().toLowerCase()

  const matchingCollections = useMemo(() => {
    if (!term) return []
    return collections.filter((item) =>
      `${item.title} ${item.short}`.toLowerCase().includes(term),
    )
  }, [term, collections])

  const matchingProducts = useMemo(() => {
    if (!term) return []
    return products.filter((item) => matchesSmartSearch(item, term))
  }, [term, products])

  const totalMatches = matchingCollections.length + matchingProducts.length

  function submitSearch(event) {
    event.preventDefault()
    const value = query.trim()
    if (!value) {
      setSearchError('Enter a word or collection to search.')
      inputRef.current?.focus()
      return
    }
    closeForNavigation()
    navigate(`/collections?search=${encodeURIComponent(value)}`)
  }

  function clearQuery() {
    setQuery('')
    setDebouncedQuery('')
    setSearchError('')
    inputRef.current?.focus()
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="search-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Search collections and designs"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
          transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.modal}
          onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
        >
          <motion.div
            className="search-overlay__panel"
            initial={reduce ? false : { opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -10 }}
            transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.modalPanel}
          >
            <div className="search-overlay__top">
              <p className="eyebrow">Search the Prem archive</p>
              <button
                type="button"
                className="icon-button"
                onClick={onClose}
                aria-label="Close search"
              >
                <X />
              </button>
            </div>

            <form className="search-overlay__form" onSubmit={submitSearch} role="search">
              <Search size={20} aria-hidden="true" className="search-overlay__icon" />
              <label className="sr-only" htmlFor="site-search">
                Search illustrative collections
              </label>
              <input
                ref={inputRef}
                id="site-search"
                type="search"
                autoComplete="off"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setSearchError('')
                }}
                placeholder="Search collections, silhouettes, or descriptions"
              />
              {query && (
                <button
                  type="button"
                  className="search-overlay__clear"
                  onClick={clearQuery}
                  aria-label="Clear search query"
                >
                  <X size={16} />
                </button>
              )}
              <button type="submit" className="button button--burgundy search-overlay__submit">
                Search <ArrowUpRight size={14} />
              </button>
            </form>

            {searchError && (
              <p className="search-overlay__error" role="alert">
                {searchError}
              </p>
            )}

            <div className="search-overlay__body">
              {!term ? (
                <div className="search-overlay__empty-prompt">
                  <p className="eyebrow">Browse collections</p>
                  <div className="search-overlay__chips">
                    {collections.map((collection) => (
                      <Link
                        key={collection.slug}
                        to={`/collections/${collection.slug}`}
                        className="filter-chip"
                        onClick={closeForNavigation}
                      >
                        {collection.title}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <p className="search-overlay__count" aria-live="polite">
                    {totalMatches === 0
                      ? `No results found for “${debouncedQuery.trim()}”.`
                      : `${totalMatches} illustrative ${totalMatches === 1 ? 'result' : 'results'} for “${debouncedQuery.trim()}”`}
                  </p>

                  {matchingCollections.length > 0 && (
                    <div className="search-overlay__section">
                      <p className="eyebrow">Collections ({matchingCollections.length})</p>
                      <div className="search-overlay__chips">
                        {matchingCollections.map((collection) => (
                          <Link
                            key={collection.slug}
                            to={`/collections/${collection.slug}`}
                            className="filter-chip"
                            onClick={closeForNavigation}
                          >
                            {collection.title}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {matchingProducts.length > 0 && (
                    <div className="search-overlay__section">
                      <p className="eyebrow">Designs ({matchingProducts.length})</p>
                      <div className="search-results-grid">
                        {matchingProducts.map((product) => (
                          <Link
                            key={product.slug}
                            to={`/product/${product.slug}`}
                            className="search-result-card"
                            onClick={closeForNavigation}
                          >
                            <div className="search-result-card__media">
                              <ImageAsset
                                src={product.image}
                                alt={product.imageAlt}
                                width={product.responsive?.width || 640}
                                height={product.responsive?.height || 1138}
                                sizes="90px"
                                avifSrcSet={product.responsive?.avifSrcSet}
                                webpSrcSet={product.responsive?.webpSrcSet}
                                jpgSrcSet={product.responsive?.jpgSrcSet}
                                loading="lazy"
                              />
                            </div>
                            <div className="search-result-card__info">
                              <span className="eyebrow">{product.category}</span>
                              <strong>{product.title}</strong>
                              <small>Price on Enquiry</small>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {totalMatches === 0 ? (
                    <div className="search-overlay__no-results">
                      <p>Try searching for “Bridal”, “Ivory”, “Rose Gold”, “Sarees”, or clear your query to browse all edits.</p>
                      <button type="button" className="button button--outline-dark" onClick={clearQuery}>
                        Clear search
                      </button>
                    </div>
                  ) : (
                    <div className="search-overlay__footer">
                      <button type="submit" className="text-link" onClick={submitSearch}>
                        View all results for “{query.trim()}” <ArrowRight size={14} />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
