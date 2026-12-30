import { ArrowDown, ArrowUpRight, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import ImageAsset from '../ImageAsset'
import { getCollectionTheme } from '../../data/collectionThemes'

function SplitTitle({ title }) {
  const words = String(title).trim().split(/\s+/)
  if (words.length <= 1) return <em>{title}</em>
  return (
    <>
      {words.slice(0, -1).join(' ')}<br />
      <em>{words[words.length - 1]}</em>
    </>
  )
}

/**
 * Reusable compact editorial hero for `/collections` and `/collections/:slug`.
 * Renders a 4-tile campaign mosaic on All Collections (replacing the old SVG placeholder)
 * and a distinct Phase 03 portrait banner on each individual category route.
 */
export default function CollectionHero({ current, totalCount, isFiltered }) {
  const theme = getCollectionTheme(current?.slug)
  const countLabel = `${String(totalCount).padStart(2, '0')} illustrative ${totalCount === 1 ? 'design' : 'designs'}`

  return (
    <section className={`col-hero col-hero--${theme.key}`}>
      <div className="col-hero__inner">
        <div className="col-hero__copy">
          <nav className="col-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={13} aria-hidden="true" />
            {current ? (
              <>
                <Link to="/collections">Collections</Link>
                <ChevronRight size={13} aria-hidden="true" />
                <span aria-current="page">{current.title}</span>
              </>
            ) : (
              <span aria-current="page">Collections</span>
            )}
          </nav>

          <p className="eyebrow"><span className="gold-dot" /> {theme.eyebrow}</p>
          <p className="col-hero__kicker">
            {current ? `PREM LEHANGA STUDIO · EDIT ${current.number}` : theme.kicker}
          </p>

          <h1>
            {current ? <SplitTitle title={current.title} /> : <>Explore our<br /><em>collections.</em></>}
          </h1>

          <p className="col-hero__lead">{current ? theme.description : theme.lead}</p>

          <div className="col-hero__meta">
            <span className="col-hero__count">
              {countLabel}{isFiltered ? ' matching view' : ''}
            </span>
          </div>

          <div className="col-hero__actions">
            <a className="button button--gold" href="#catalogue">
              Browse designs <ArrowDown size={15} />
            </a>
            <Link className="button button--outline-light" to="/contact">
              Private viewing <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>

        <div className="col-hero__visual">
          {current ? (
            <figure className="col-hero__portrait">
              <div className="col-hero__portrait-frame">
                <ImageAsset
                  src={current.image}
                  alt={current.imageAlt}
                  width={current.width || 864}
                  height={current.height || 1152}
                  sizes="(max-width: 760px) 84vw, 340px"
                  avifSrcSet={current.avifSrcSet}
                  webpSrcSet={current.webpSrcSet}
                  jpgSrcSet={current.jpgSrcSet}
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
              <figcaption className="col-hero__caption">
                {current.conceptMedia ? 'Editorial concept visual' : 'Illustrative collection visual'}
              </figcaption>
            </figure>
          ) : (
            <div className="col-hero__mosaic-wrap">
              <div className="col-hero__mosaic" aria-label="Featured collection previews">
                {theme.mosaic.map((tile, index) => (
                  <Link
                    key={tile.slug}
                    to={`/collections/${tile.slug}`}
                    className="col-mosaic-tile"
                    aria-label={`Explore ${tile.label}`}
                  >
                    <ImageAsset
                      src={tile.src}
                      alt={tile.alt}
                      width={tile.width || 864}
                      height={tile.height || 1152}
                      sizes="(max-width: 760px) 42vw, 200px"
                      avifSrcSet={tile.avifSrcSet}
                      webpSrcSet={tile.webpSrcSet}
                      jpgSrcSet={tile.jpgSrcSet}
                      loading={index < 2 ? 'eager' : 'lazy'}
                      fetchPriority={index === 0 ? 'high' : undefined}
                    />
                    <span className="col-mosaic-tile__label">{tile.label}</span>
                  </Link>
                ))}
              </div>
              <p className="col-hero__caption">{theme.disclosure}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
