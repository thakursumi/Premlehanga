import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Maximize2, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'

function VideoCard({
  clip,
  index,
  videos,
  onOpenStill,
  onOpenTheater,
  showCollectionLink,
}) {
  const [hasError, setHasError] = useState(false)
  const [retryKey, setRetryKey] = useState(0)

  function retryLoad() {
    setHasError(false)
    setRetryKey((k) => k + 1)
  }

  return (
    <figure className={`video-card video-card--${index + 1}`}>
      <div className="video-card__frame">
        {hasError ? (
          <div className="video-card__error" role="alert">
            <p>Unable to load this film clip right now.</p>
            <button type="button" className="button button--outline-light" onClick={retryLoad}>
              <RotateCcw size={14} aria-hidden="true" /> Retry clip
            </button>
          </div>
        ) : (
          <video
            key={retryKey}
            ref={(element) => { videos.current[index] = element }}
            controls
            playsInline
            preload="none"
            poster={clip.poster}
            aria-label={`${clip.title}. ${clip.alt}`}
            onError={() => setHasError(true)}
            onPlay={() => {
              videos.current.forEach((video, videoIndex) => {
                if (video && videoIndex !== index) video.pause()
              })
            }}
          >
            <source src={clip.src} type="video/mp4" />
            Your browser does not support embedded video.
          </video>
        )}

        <div className="video-card__overlay-actions">
          {onOpenTheater && !hasError && (
            <button
              className="video-card__expand"
              type="button"
              onClick={(event) => {
                videos.current.forEach((video) => video?.pause())
                onOpenTheater(clip, event.currentTarget)
              }}
              aria-label={`Open theater view for ${clip.title}`}
            >
              <Maximize2 size={14} />
            </button>
          )}
          {onOpenStill && (
            <button
              className="video-card__expand"
              type="button"
              onClick={() => onOpenStill(clip)}
              aria-label={`Open still for ${clip.title}`}
            >
              <ArrowUpRight size={15} />
            </button>
          )}
        </div>
      </div>

      <figcaption className="video-card__caption">
        <div>
          <p className="eyebrow">Studio reel · {clip.id}</p>
          <h3>{clip.title}</h3>
          <p>{clip.caption}</p>
          {showCollectionLink && clip.collectionSlug && (
            <Link className="video-card__collection-link" to={`/collections/${clip.collectionSlug}`}>
              Explore {clip.collectionLabel} <ArrowUpRight size={13} />
            </Link>
          )}
        </div>
        <span>{clip.duration}</span>
      </figcaption>
    </figure>
  )
}

export default function VideoGallery({
  clips,
  className = '',
  onOpenStill,
  onOpenTheater,
  showCollectionLink = false,
}) {
  const videos = useRef([])

  // Pause active videos cleanly on unmount / route change so no background audio lingers
  useEffect(() => {
    const list = videos.current
    return () => {
      list.forEach((video) => {
        if (video && !video.paused) video.pause()
      })
    }
  }, [])

  return (
    <div className={`video-gallery ${className}`}>
      {clips.map((clip, index) => (
        <VideoCard
          key={clip.id}
          clip={clip}
          index={index}
          videos={videos}
          onOpenStill={onOpenStill}
          onOpenTheater={onOpenTheater}
          showCollectionLink={showCollectionLink}
        />
      ))}
    </div>
  )
}
