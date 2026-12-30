/**
 * Single unified category navigation & filter bar.
 * Preserves `role="group" aria-label="Filter by collection"` and exact accessible button names
 * while rendering clean numeric counts visually for sighted users (`aria-hidden`).
 */
export default function CollectionNav({ collections, activeCategory, countsBySlug, totalProducts, onSelect }) {
  return (
    <div className="col-nav-strip">
      <div className="col-nav-strip__inner" role="group" aria-label="Filter by collection">
        <button
          type="button"
          className={`col-nav-tab${activeCategory === 'all' ? ' is-active' : ''}`}
          aria-pressed={activeCategory === 'all'}
          onClick={() => onSelect('all')}
        >
          <span>All edits</span>
          <span className="col-nav-tab__count" aria-hidden="true">{String(totalProducts).padStart(2, '0')}</span>
        </button>

        {collections.map((item) => {
          const active = activeCategory === item.slug
          const count = countsBySlug[item.slug] || 0
          return (
            <button
              key={item.slug}
              type="button"
              className={`col-nav-tab${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={() => onSelect(item.slug)}
            >
              <span>{item.title}</span>
              <span className="col-nav-tab__count" aria-hidden="true">{String(count).padStart(2, '0')}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
