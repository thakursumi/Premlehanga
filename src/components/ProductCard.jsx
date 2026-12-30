import { ArrowUpRight, Eye } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useQuickView } from '../context/QuickViewContext'
import { formatProductPrice, getProductImages } from '../data/productSchema'
import ImageCanvas from './ImageCanvas'
import ImageAsset from './ImageAsset'
import WishlistButton from './WishlistButton'

/**
 * Redesigned editorial luxury ProductCard (Phase 08).
 * - Removes decorative product numbering.
 * - Supports verified secondary image crossfade only when a second image actually exists.
 * - Exposes touch-friendly Quick View and Wishlist controls outside the product Link.
 * - Displays optional badges/swatches only when backed by verified attributes.
 */
export default function ProductCard({
  product,
  index = 0,
  sizes = '(max-width: 420px) 92vw, (max-width: 1120px) 46vw, 22vw',
}) {
  const { openQuickView } = useQuickView()
  const images = getProductImages(product)
  const primary = images[0]
  const secondary = images[1] || null
  const verifiedColors = Array.isArray(product?.attributes?.colors) ? product.attributes.colors : []
  const isNew = product?.publication?.isNew === true
  const availability = product?.attributes?.availability

  return (
    <article className={`product-card product-card--${index % 2 ? 'raised' : 'rest'}`}>
      <div className="product-card__image-wrap">
        <Link to={`/product/${product.slug}`} aria-label={`View ${product.title}`} className="product-card__media-link">
          {primary ? (
            <>
              <ImageAsset
                src={primary.src}
                alt={primary.alt}
                className="product-card__img-primary"
                width={primary.responsive?.width || 640}
                height={primary.responsive?.height || 1138}
                sizes={sizes}
                avifSrcSet={primary.responsive?.avifSrcSet}
                webpSrcSet={primary.responsive?.webpSrcSet}
                jpgSrcSet={primary.responsive?.jpgSrcSet}
              />
              {secondary && (
                <ImageAsset
                  src={secondary.src}
                  alt=""
                  className="product-card__img-secondary"
                  width={secondary.responsive?.width || 640}
                  height={secondary.responsive?.height || 1138}
                  sizes={sizes}
                  avifSrcSet={secondary.responsive?.avifSrcSet}
                  webpSrcSet={secondary.responsive?.webpSrcSet}
                  jpgSrcSet={secondary.responsive?.jpgSrcSet}
                  loading="lazy"
                />
              )}
            </>
          ) : (
            <ImageCanvas variant={product.variant} label="Illustrative placeholder · studio image pending" />
          )}
        </Link>

        {(isNew || availability) && (
          <div className="product-card__badges">
            {isNew && <span className="product-card__badge">New Arrival</span>}
            {availability && <span className="product-card__badge">{availability}</span>}
          </div>
        )}

        <WishlistButton slug={product.slug} title={product.title} className="product-card__heart" />

        <button
          type="button"
          className="product-card__quickview"
          onClick={(event) => openQuickView(product, event.currentTarget)}
          aria-label={`Quick view ${product.title}`}
        >
          <Eye size={15} aria-hidden="true" />
          <span>Quick view</span>
        </button>
      </div>

      <div className="product-card__meta">
        <p className="eyebrow">{product.category}</p>
        <h3><Link to={`/product/${product.slug}`}>{product.title}</Link></h3>
        {verifiedColors.length > 0 && (
          <div className="product-card__swatches" aria-label="Available colours">
            {verifiedColors.map((color) => (
              <span
                key={color.key}
                className="product-card__swatch"
                style={{ backgroundColor: color.hex }}
                title={color.label}
              />
            ))}
          </div>
        )}
      </div>

      <div className="product-card__bottom">
        <span className="product-card__price">{formatProductPrice(product)}</span>
        <Link to={`/product/${product.slug}`} className="text-link">
          Discover <ArrowUpRight size={14} />
        </Link>
      </div>
    </article>
  )
}
