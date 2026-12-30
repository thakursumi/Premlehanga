import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCatalog } from '../../context/CatalogContext'
import { generatedImages } from '../../data/generatedImages'
import { COUTURE_TRANSITION } from '../../lib/motion'
import ImageAsset from '../ImageAsset'

export default function CollectionsMegaMenu({
  id = 'collections-mega-menu',
  isOpen,
  onClose,
  onPointerEnter,
  onPointerLeave,
}) {
  const reduce = useReducedMotion()
  const { collections } = useCatalog()
  const spotlight = generatedImages['story-zardozi-macro']

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          id={id}
          className="mega-menu"
          role="region"
          aria-label="Collections menu"
          initial={reduce ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -8 }}
          transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.modal}
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
        >
          <div className="mega-menu__inner">
            <div className="mega-menu__categories">
              <div className="mega-menu__head">
                <p className="eyebrow">Browse by collection</p>
                <Link className="text-link" to="/collections" onClick={onClose}>
                  Explore All Collections <ArrowRight size={14} />
                </Link>
              </div>
              <div className="mega-menu__grid">
                {collections.map((collection) => (
                  <Link
                    key={collection.slug}
                    to={`/collections/${collection.slug}`}
                    className="mega-card"
                    onClick={onClose}
                  >
                    <div className="mega-card__media">
                      <ImageAsset
                        src={collection.image}
                        alt={collection.imageAlt}
                        width={collection.width || 864}
                        height={collection.height || 1152}
                        sizes="200px"
                        avifSrcSet={collection.avifSrcSet}
                        webpSrcSet={collection.webpSrcSet}
                        jpgSrcSet={collection.jpgSrcSet}
                        loading="lazy"
                      />
                    </div>
                    <div className="mega-card__meta">
                      <span className="eyebrow">{collection.number}</span>
                      <strong>{collection.title}</strong>
                      <small>{collection.short}</small>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <aside className="mega-menu__feature">
              <Link to="/lookbook" className="mega-feature" onClick={onClose}>
                <div className="mega-feature__media">
                  <ImageAsset
                    src={spotlight.src}
                    alt="Macro editorial concept detail of antique gold zardozi embroidery on deep burgundy raw silk."
                    width={spotlight.width}
                    height={spotlight.height}
                    sizes="260px"
                    avifSrcSet={spotlight.avifSrcSet}
                    webpSrcSet={spotlight.webpSrcSet}
                    jpgSrcSet={spotlight.jpgSrcSet}
                    loading="lazy"
                  />
                </div>
                <p className="eyebrow">Editorial concept</p>
                <strong>The Prem Edit, in motion</strong>
                <span className="mega-feature__cta">
                  View Lookbook <ArrowUpRight size={14} />
                </span>
              </Link>
            </aside>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
