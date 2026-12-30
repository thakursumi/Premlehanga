import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ZoomIn } from 'lucide-react'
import ImageAsset from '../ImageAsset'
import ImageCanvas from '../ImageCanvas'

/**
 * Reusable HD product gallery supporting 1 or N verified images.
 * - Single-image mode hides prev/next controls and redundant thumbnails.
 * - Multi-image mode adds thumbnail strip, arrows, keyboard nav, and touch swipe.
 * - Fine-pointer desktop offers restrained 1.45× pointer-tracking zoom preview.
 * - Clicking the main frame opens fullscreen Lightbox.
 */
export default function ProductGallery({ product, images, activeIndex, onChangeIndex, onOpenLightbox }) {
  const hasMultiple = images.length > 1
  const current = images[activeIndex] || images[0]
  const touchStartX = useRef(null)
  const [zoomOrigin, setZoomOrigin] = useState(null)

  function handlePointerMove(event) {
    if (event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * 100
    const y = ((event.clientY - rect.top) / rect.height) * 100
    setZoomOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`)
  }

  function handleTouchStart(event) {
    if (!hasMultiple) return
    touchStartX.current = event.touches[0]?.clientX ?? null
  }

  function handleTouchEnd(event) {
    if (!hasMultiple || touchStartX.current === null) return
    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current
    const dx = endX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(dx) > 48) {
      const next = dx < 0
        ? (activeIndex + 1) % images.length
        : (activeIndex - 1 + images.length) % images.length
      onChangeIndex(next)
    }
  }

  function handleKeyDown(event) {
    if (!hasMultiple) return
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      onChangeIndex((activeIndex + 1) % images.length)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      onChangeIndex((activeIndex - 1 + images.length) % images.length)
    }
  }

  return (
    <div
      className="pd-gallery"
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="pd-gallery__stage">
        <button
          type="button"
          className={`pd-gallery__main${zoomOrigin ? ' is-zooming' : ''}`}
          onClick={(event) => onOpenLightbox(event.currentTarget)}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setZoomOrigin(null)}
          aria-label={`Enlarge preview for ${product.title}`}
          style={zoomOrigin ? { '--zoom-origin': zoomOrigin } : undefined}
        >
          {current ? (
            <ImageAsset
              src={current.src}
              alt={current.alt}
              width={current.responsive?.width || 640}
              height={current.responsive?.height || 1138}
              sizes="(max-width: 760px) 92vw, 48vw"
              avifSrcSet={current.responsive?.avifSrcSet}
              webpSrcSet={current.responsive?.webpSrcSet}
              jpgSrcSet={current.responsive?.jpgSrcSet}
              loading="eager"
              fetchPriority="high"
            />
          ) : (
            <ImageCanvas variant={product.variant} label="Preview artwork pending" />
          )}
          <span className="pd-gallery__zoom-pill" aria-hidden="true">
            <ZoomIn size={15} /> Inspect full view
          </span>
        </button>

        {hasMultiple && (
          <div className="pd-gallery__arrows">
            <button
              type="button"
              className="carousel-arrow"
              onClick={() => onChangeIndex((activeIndex - 1 + images.length) % images.length)}
              aria-label="Previous product image"
            >
              <ArrowLeft size={16} />
            </button>
            <button
              type="button"
              className="carousel-arrow"
              onClick={() => onChangeIndex((activeIndex + 1) % images.length)}
              aria-label="Next product image"
            >
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>

      <div className="pd-gallery__meta">
        <span className="pd-gallery__count">
          {String(activeIndex + 1).padStart(2, '0')} / {String(Math.max(images.length, 1)).padStart(2, '0')}
        </span>
        <span className="pd-gallery__caption">
          {product.conceptMedia
            ? 'Editorial concept portrait awaiting studio photography'
            : hasMultiple
              ? 'Supplied product gallery views'
              : 'Single supplied video frame in this preview'}
        </span>
      </div>

      {hasMultiple && (
        <div className="pd-gallery__thumbs" role="group" aria-label="Product image thumbnails">
          {images.map((img, idx) => (
            <button
              key={img.src}
              type="button"
              className={`pd-gallery__thumb${idx === activeIndex ? ' is-active' : ''}`}
              onClick={() => onChangeIndex(idx)}
              aria-label={`View image ${idx + 1} of ${product.title}`}
              aria-pressed={idx === activeIndex}
            >
              <ImageAsset
                src={img.src}
                alt=""
                width={120}
                height={160}
                sizes="72px"
                avifSrcSet={img.responsive?.avifSrcSet}
                webpSrcSet={img.responsive?.webpSrcSet}
                jpgSrcSet={img.responsive?.jpgSrcSet}
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
