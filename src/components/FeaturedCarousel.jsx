import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import ProductCard from './ProductCard'

/**
 * Balanced horizontal scroll-snap showcase for Featured Creations.
 * Eliminates the 4+1 orphan grid row on desktop while keeping all products
 * accessible in the DOM, touch-swipeable on mobile, and keyboard-navigable.
 */
export default function FeaturedCarousel({ products }) {
  const trackRef = useRef(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(true)

  const syncScrollState = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    const maxScroll = el.scrollWidth - el.clientWidth
    setCanPrev(el.scrollLeft > 4)
    setCanNext(maxScroll > 4 && el.scrollLeft < maxScroll - 4)
  }, [])

  useEffect(() => {
    syncScrollState()
    const onResize = () => syncScrollState()
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [syncScrollState, products.length])

  function scrollByCard(direction) {
    const el = trackRef.current
    if (!el) return
    const firstCard = el.querySelector('.featured-carousel__item')
    const step = firstCard ? firstCard.getBoundingClientRect().width + 24 : el.clientWidth * 0.75
    el.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  return (
    <div className="featured-carousel">
      <div className="featured-carousel__bar">
        <p className="featured-carousel__hint">Swipe or use controls to explore all {products.length} illustrative creations</p>
        <div className="featured-carousel__controls" aria-label="Featured creations carousel controls">
          <button
            type="button"
            className="carousel-arrow"
            onClick={() => scrollByCard(-1)}
            disabled={!canPrev}
            aria-label="Scroll to previous creations"
          >
            <ArrowLeft size={16} />
          </button>
          <button
            type="button"
            className="carousel-arrow"
            onClick={() => scrollByCard(1)}
            disabled={!canNext}
            aria-label="Scroll to next creations"
          >
            <ArrowRight size={16} />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="featured-carousel__track"
        onScroll={syncScrollState}
        role="region"
        aria-label="Featured creations slider"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') {
            event.preventDefault()
            scrollByCard(1)
          } else if (event.key === 'ArrowLeft') {
            event.preventDefault()
            scrollByCard(-1)
          }
        }}
      >
        {products.map((product) => (
          <div key={product.slug} className="featured-carousel__item">
            <ProductCard product={product} index={0} />
          </div>
        ))}
      </div>
    </div>
  )
}
