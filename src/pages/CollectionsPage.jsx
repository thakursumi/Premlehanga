import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useCatalog } from '../context/CatalogContext'
import { collectionNote } from '../data/collections'
import { getCollectionTheme } from '../data/collectionThemes'
import {
  DEFAULT_PAGE_SIZE,
  deriveFilterFacets,
  filterAndSortProducts,
  getAvailableSortOptions,
  paginateItems,
  parseListParam,
  sanitizeSortParam,
} from '../utils/catalogue'
import ProductCard from '../components/ProductCard'
import PageMeta from '../components/PageMeta'
import CollectionHero from '../components/collections/CollectionHero'
import CollectionNav from '../components/collections/CollectionNav'
import { DesktopFilterPanel, MobileFilterDrawer } from '../components/collections/FilterPanel'
import {
  CollectionEmptyState,
  CollectionErrorBoundary,
  CollectionNotFoundState,
} from '../components/collections/CollectionStates'

const EMPTY_FACET_STATE = {
  collections: [],
  occasions: [],
  colors: [],
  fabrics: [],
  embroidery: [],
  sizes: [],
}

function getGridClass(count) {
  if (count === 2) return 'catalogue-grid catalogue-grid--pair'
  if (count === 3 || count === 5) return 'catalogue-grid catalogue-grid--trio'
  return 'catalogue-grid catalogue-grid--quad'
}

function useIsMobileDrawer() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 900px)').matches : false,
  )
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px)')
    const onChange = (event) => setIsMobile(event.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return isMobile
}

function CollectionsContent() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { collections, products } = useCatalog()
  const [searchParams, setSearchParams] = useSearchParams()
  const isMobileDrawer = useIsMobileDrawer()
  const filterBtnRef = useRef(null)

  const specific = slug ? collections.find((collection) => collection.slug === slug) : null
  const invalidSlug = Boolean(slug && !specific)

  const validCollectionSlugs = useMemo(() => collections.map((c) => c.slug), [collections])
  const sortOptions = useMemo(() => getAvailableSortOptions(products), [products])
  const sortKeys = useMemo(() => sortOptions.map((o) => o.value), [sortOptions])
  const facets = useMemo(() => deriveFilterFacets(products, collections), [products, collections])

  const urlSearch = searchParams.get('search') || ''
  const urlSort = sanitizeSortParam(searchParams.get('sort'), sortKeys)
  const urlCollections = useMemo(
    () => (specific ? [specific.slug] : parseListParam(searchParams.get('collection'), validCollectionSlugs)),
    [specific, searchParams, validCollectionSlugs],
  )
  const urlPage = Number(searchParams.get('page') || '1') || 1

  const [search, setSearch] = useState(urlSearch)
  const [extraFilters, setExtraFilters] = useState(EMPTY_FACET_STATE)
  const [desktopFiltersOpen, setDesktopFiltersOpen] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  useLayoutEffect(() => {
    setSearch(urlSearch)
  }, [urlSearch])

  const appliedSelection = useMemo(() => ({
    ...extraFilters,
    collections: urlCollections,
  }), [extraFilters, urlCollections])

  const countsBySlug = useMemo(() => {
    const map = {}
    for (const item of collections) map[item.slug] = 0
    for (const product of products) {
      map[product.collection] = (map[product.collection] || 0) + 1
    }
    return map
  }, [collections, products])

  const filtered = useMemo(() => filterAndSortProducts(products, {
    ...appliedSelection,
    search,
    sort: urlSort,
  }), [products, appliedSelection, search, urlSort])

  const pagination = useMemo(
    () => paginateItems(filtered, urlPage, DEFAULT_PAGE_SIZE),
    [filtered, urlPage],
  )

  const updateParams = useCallback((mutator, { replace = true } = {}) => {
    const next = new URLSearchParams(searchParams)
    mutator(next)
    next.delete('page')
    setSearchParams(next, { replace })
  }, [searchParams, setSearchParams])

  if (invalidSlug) return <CollectionNotFoundState />

  const current = specific || (urlCollections.length === 1 ? collections.find((item) => item.slug === urlCollections[0]) : null)
  const activeCategory = specific?.slug || (urlCollections.length === 1 ? urlCollections[0] : (urlCollections.length === 0 ? 'all' : 'multi'))
  const theme = getCollectionTheme(current?.slug)
  const activeTerm = search.trim()
  const activeFilterCount =
    (specific ? 0 : urlCollections.length)
    + extraFilters.occasions.length
    + extraFilters.colors.length
    + extraFilters.fabrics.length
    + extraFilters.embroidery.length
    + extraFilters.sizes.length
  const hasFilters = Boolean(activeTerm || urlSort !== 'featured' || urlCollections.length > 0 || activeFilterCount > 0)

  function selectCategory(targetSlug) {
    if (targetSlug === 'all') {
      if (slug) navigate('/collections')
      else updateParams((next) => next.delete('collection'))
      return
    }
    if (slug) {
      navigate(`/collections/${targetSlug}`)
    } else {
      updateParams((next) => next.set('collection', targetSlug))
    }
  }

  function toggleFacet(key, value) {
    if (key === 'collections') {
      if (specific) {
        const nextSlugs = urlCollections.includes(value) ? [] : [value]
        navigate(nextSlugs.length ? `/collections/${nextSlugs[0]}` : '/collections')
        return
      }
      const nextList = urlCollections.includes(value)
        ? urlCollections.filter((item) => item !== value)
        : [...urlCollections, value]
      updateParams((next) => {
        if (nextList.length) next.set('collection', nextList.join(','))
        else next.delete('collection')
      })
      return
    }
    setExtraFilters((currentState) => {
      const list = currentState[key] || []
      return {
        ...currentState,
        [key]: list.includes(value) ? list.filter((item) => item !== value) : [...list, value],
      }
    })
  }

  function applyMobileFilters(pending) {
    const { collections: pendingCollections = [], ...rest } = pending
    setExtraFilters({ ...EMPTY_FACET_STATE, ...rest })
    if (specific) {
      if (pendingCollections.length === 1 && pendingCollections[0] !== specific.slug) {
        navigate(`/collections/${pendingCollections[0]}`)
      } else if (pendingCollections.length === 0 || pendingCollections.length > 1) {
        const params = new URLSearchParams()
        if (activeTerm) params.set('search', activeTerm)
        if (urlSort !== 'featured') params.set('sort', urlSort)
        if (pendingCollections.length) params.set('collection', pendingCollections.join(','))
        navigate(params.toString() ? `/collections?${params.toString()}` : '/collections')
      }
      return
    }
    updateParams((next) => {
      if (pendingCollections.length) next.set('collection', pendingCollections.join(','))
      else next.delete('collection')
    })
  }

  function clearFiltersOnly() {
    setExtraFilters(EMPTY_FACET_STATE)
    if (slug) navigate('/collections', { replace: true })
    else updateParams((next) => next.delete('collection'))
  }

  function resetAll() {
    setSearch('')
    setExtraFilters(EMPTY_FACET_STATE)
    if (slug) navigate('/collections', { replace: true })
    else setSearchParams({}, { replace: true })
  }

  function clearSearchOnly() {
    setSearch('')
    if (urlSearch) updateParams((next) => next.delete('search'))
  }

  function submitSearch(event) {
    event.preventDefault()
    const value = search.trim()
    updateParams((next) => {
      if (value) next.set('search', value)
      else next.delete('search')
    })
  }

  function handleSortChange(event) {
    const nextSort = sanitizeSortParam(event.target.value, sortKeys)
    updateParams((next) => {
      if (nextSort !== 'featured') next.set('sort', nextSort)
      else next.delete('sort')
    })
  }

  function computePreviewCount(pending) {
    return filterAndSortProducts(products, {
      ...pending,
      search,
      sort: urlSort,
    }).length
  }

  const filterOpen = isMobileDrawer ? mobileFiltersOpen : desktopFiltersOpen
  function handleFilterButtonClick() {
    if (isMobileDrawer) setMobileFiltersOpen(true)
    else setDesktopFiltersOpen((prev) => !prev)
  }

  return (
    <div className="collections-page">
      <PageMeta
        title={current ? current.title : 'Explore Collections'}
        description="Browse illustrative bridal and occasion collection groupings from the Prem Lehanga Studio website concept."
      />

      {/* 01. Reusable Compact Editorial Hero */}
      <CollectionHero
        current={current}
        totalCount={filtered.length}
        isFiltered={Boolean(activeTerm || urlCollections.length > 1)}
      />

      {/* 02. Unified Accessible Category Navigation */}
      <CollectionNav
        collections={collections}
        activeCategory={activeCategory}
        countsBySlug={countsBySlug}
        totalProducts={products.length}
        onSelect={selectCategory}
      />

      {/* 03. Browsing Controls & Adaptive Catalogue */}
      <section className="col-browser" id="catalogue" aria-label="Collection catalogue">
        <div className="col-browser__inner">
          <div className="col-toolbar">
            <div className="col-toolbar__left">
              <button
                ref={filterBtnRef}
                type="button"
                className="filter-trigger-btn"
                aria-expanded={filterOpen}
                onClick={handleFilterButtonClick}
              >
                <SlidersHorizontal size={15} aria-hidden="true" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="filter-trigger-btn__badge" aria-label={`${activeFilterCount} active ${activeFilterCount === 1 ? 'filter' : 'filters'}`}>
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <form className="collection-search" onSubmit={submitSearch} role="search">
                <Search size={16} aria-hidden="true" />
                <label className="sr-only" htmlFor="collection-search">Search the collection preview</label>
                <input
                  id="collection-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search this edit"
                />
                {search && (
                  <button
                    type="button"
                    onClick={clearSearchOnly}
                    aria-label="Clear search query"
                  >
                    <X size={15} />
                  </button>
                )}
                <button type="submit" aria-label="Search collections">
                  <ArrowUpRight size={16} />
                </button>
              </form>
            </div>

            <div className="col-toolbar__right">
              <label className="sort-control">
                <span>Sort</span>
                <select
                  value={urlSort}
                  onChange={handleSortChange}
                  aria-label="Sort collection items"
                >
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>

              <button type="button" className="reset-filters" onClick={resetAll}>
                <RotateCcw size={14} aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>

          {!isMobileDrawer && (
            <DesktopFilterPanel
              isOpen={desktopFiltersOpen}
              facets={facets}
              selection={appliedSelection}
              onToggle={toggleFacet}
              onClearAll={clearFiltersOnly}
              activeCount={activeFilterCount}
            />
          )}

          <div className="col-active-bar">
            <p className="col-active-bar__count" aria-live="polite">
              {filtered.length} illustrative {filtered.length === 1 ? 'design' : 'designs'}
              {current ? ` in ${current.title}` : urlCollections.length > 1 ? ` across ${urlCollections.length} edits` : ' across all edits'}
              {activeTerm ? ` matching “${activeTerm}”` : ''}
            </p>
            {hasFilters && (
              <div className="col-active-bar__tags">
                {urlCollections.map((colSlug) => {
                  const colTitle = collections.find((c) => c.slug === colSlug)?.title || colSlug
                  return (
                    <button
                      key={colSlug}
                      type="button"
                      className="col-filter-pill col-filter-pill--btn"
                      onClick={() => toggleFacet('collections', colSlug)}
                      aria-label={`Remove ${colTitle} filter`}
                    >
                      {colTitle} <X size={12} aria-hidden="true" />
                    </button>
                  )
                })}
                {activeTerm && (
                  <button
                    type="button"
                    className="col-filter-pill col-filter-pill--btn"
                    onClick={clearSearchOnly}
                    aria-label="Clear search filter"
                  >
                    Search: {activeTerm} <X size={12} aria-hidden="true" />
                  </button>
                )}
                {urlSort !== 'featured' && (
                  <span className="col-filter-pill">
                    {sortOptions.find((o) => o.value === urlSort)?.label}
                  </span>
                )}
              </div>
            )}
          </div>

          {filtered.length === 0 ? (
            <CollectionEmptyState onReset={resetAll} query={activeTerm} />
          ) : pagination.items.length === 1 ? (
            <div className="catalogue-single">
              <ProductCard
                product={pagination.items[0]}
                index={0}
                sizes="(max-width: 420px) 92vw, (max-width: 760px) 78vw, 38vw"
              />
              <aside className="catalogue-companion" aria-label="Collection guidance">
                <p className="eyebrow">
                  {activeTerm ? 'Filtered preview' : `${current?.title || 'Editorial preview'}`}
                </p>
                <h2>{activeTerm ? 'One matching design.' : theme.companionHeading}</h2>
                <p>
                  {activeTerm
                    ? `“${activeTerm}” matches this illustrative preview. Clear your search to explore all ${products.length} designs across four edits.`
                    : theme.companionCopy}
                </p>
                <div className="catalogue-companion__actions">
                  {activeTerm ? (
                    <button type="button" className="button button--burgundy" onClick={clearSearchOnly}>
                      Clear search <RotateCcw size={14} />
                    </button>
                  ) : (
                    <Link className="button button--burgundy" to="/contact">
                      Request a private viewing <ArrowUpRight size={15} />
                    </Link>
                  )}
                  <button type="button" className="button button--outline-dark" onClick={resetAll}>
                    Explore all edits <ArrowUpRight size={15} />
                  </button>
                </div>
              </aside>
            </div>
          ) : (
            <div className={getGridClass(pagination.items.length)}>
              {pagination.items.map((product) => (
                <ProductCard
                  key={product.slug}
                  product={product}
                  index={0}
                  sizes="(max-width: 420px) 92vw, (max-width: 760px) 46vw, 34vw"
                />
              ))}
              {(pagination.items.length === 2 || pagination.items.length === 5) && (
                <aside className="catalogue-companion catalogue-companion--tile" aria-label="Additional studio preview note">
                  <p className="eyebrow">{current ? current.title : 'Complete archive preview'}</p>
                  <h2>{current ? theme.companionHeading : 'More silhouettes ahead.'}</h2>
                  <p>
                    {current
                      ? theme.companionCopy
                      : 'Additional designs will join this gallery as Prem Lehanga Studio confirms official photography and inventory.'}
                  </p>
                  <div className="catalogue-companion__actions">
                    <Link className="button button--burgundy" to="/contact">
                      Private viewing <ArrowUpRight size={15} />
                    </Link>
                  </div>
                </aside>
              )}
            </div>
          )}

          {pagination.hasPagination && (
            <nav className="col-pagination" aria-label="Catalogue pages">
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  className={`filter-chip${pageNum === pagination.page ? ' is-active' : ''}`}
                  aria-current={pageNum === pagination.page ? 'page' : undefined}
                  onClick={() => updateParams((next) => next.set('page', String(pageNum)))}
                >
                  {pageNum}
                </button>
              ))}
            </nav>
          )}

          <p className="col-note">{collectionNote}</p>
        </div>
      </section>

      {/* 04. Bottom Studio Enquiry & Wishlist Band */}
      <section className="col-enquiry-band">
        <div className="col-enquiry-band__inner">
          <div className="col-enquiry-band__copy">
            <p className="eyebrow">Private viewing</p>
            <h2>Interested in <em>an ensemble?</em></h2>
            <p>
              Save favourites to your wishlist or prepare a private viewing note directly in your browser to share with Prem Lehanga Studio on Instagram. No request is booked automatically in this preview.
            </p>
          </div>
          <div className="col-enquiry-band__actions">
            <Link className="button button--burgundy" to="/contact">
              Prepare viewing note <ArrowUpRight size={15} />
            </Link>
            <Link className="button button--outline-dark" to="/wishlist">
              View saved designs <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {isMobileDrawer && (
        <MobileFilterDrawer
          isOpen={mobileFiltersOpen}
          onClose={() => setMobileFiltersOpen(false)}
          triggerRef={filterBtnRef}
          facets={facets}
          appliedSelection={appliedSelection}
          onApply={applyMobileFilters}
          computePreviewCount={computePreviewCount}
        />
      )}
    </div>
  )
}

export default function CollectionsPage() {
  return (
    <CollectionErrorBoundary>
      <CollectionsContent />
    </CollectionErrorBoundary>
  )
}
