import { useState } from 'react'

/**
 * Responsive luxury image component.
 * Supports `<picture>` with AVIF / WebP / JPEG `srcSet` when `sources` is provided,
 * intrinsic width/height for zero CLS, lazy/eager control, and a graceful fallback state.
 */
export default function ImageAsset({
  src,
  alt,
  className = '',
  loading = 'lazy',
  width,
  height,
  fetchPriority,
  sizes,
  avifSrcSet,
  webpSrcSet,
  jpgSrcSet,
  decoding = 'async',
}) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <div
        className={`image-asset image-asset--fallback ${className}`}
        role="img"
        aria-label={alt || 'Editorial image unavailable'}
        style={width && height ? { aspectRatio: `${width} / ${height}` } : undefined}
      >
        <span>Prem Lehanga Studio · Preview visual unavailable</span>
      </div>
    )
  }

  const img = (
    <img
      className={`image-asset ${className}`}
      src={src}
      srcSet={jpgSrcSet}
      sizes={jpgSrcSet || avifSrcSet || webpSrcSet ? sizes : undefined}
      alt={alt}
      loading={loading}
      decoding={decoding}
      width={width}
      height={height}
      fetchPriority={fetchPriority}
      onError={() => setFailed(true)}
    />
  )

  if (!avifSrcSet && !webpSrcSet) return img

  return (
    <picture className="image-picture">
      {avifSrcSet && <source type="image/avif" srcSet={avifSrcSet} sizes={sizes} />}
      {webpSrcSet && <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />}
      {img}
    </picture>
  )
}
