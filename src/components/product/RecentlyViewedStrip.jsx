import { RotateCcw } from 'lucide-react'
import ProductCard from '../ProductCard'

export default function RecentlyViewedStrip({ items, onClear }) {
  if (!items || items.length === 0) return null
  return (
    <section className="pd-recent" aria-label="Recently viewed designs">
      <div className="pd-recent__inner">
        <div className="pd-recent__head">
          <div>
            <p className="eyebrow">Your browsing history</p>
            <h2>Recently <em>viewed.</em></h2>
          </div>
          <button type="button" className="reset-filters" onClick={onClear}>
            <RotateCcw size={13} aria-hidden="true" /> Clear history
          </button>
        </div>
        <div className="pd-related-grid">
          {items.map((product) => (
            <ProductCard
              key={product.slug}
              product={product}
              index={0}
              sizes="(max-width: 420px) 92vw, (max-width: 760px) 46vw, 24vw"
            />
          ))}
        </div>
      </div>
    </section>
  )
}
