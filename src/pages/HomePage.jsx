import { ArrowRight, ArrowUpRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCatalog } from '../context/CatalogContext'
import { collectionNote } from '../data/collections'
import { generatedImages } from '../data/generatedImages'
import { mediaNote, videoClips } from '../data/videos'
import HeroCampaign from '../components/HeroCampaign'
import FeaturedCarousel from '../components/FeaturedCarousel'
import ImageAsset from '../components/ImageAsset'
import InstagramMark from '../components/InstagramMark'
import VideoGallery from '../components/VideoGallery'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import EnquiryForm from '../components/EnquiryForm'
import PageMeta from '../components/PageMeta'

const occasionRoutes = [
  {
    number: '01',
    title: 'Wedding Ceremony',
    description: 'Statement bridal silhouettes imagined for the vows and central celebration.',
    to: '/collections/bridal-lehengas',
    cta: 'Bridal Lehengas',
  },
  {
    number: '02',
    title: 'Pre-Wedding & Rituals',
    description: 'Ivory and champagne ensembles composed for daylight ceremonies and intimate moments.',
    to: '/collections/wedding-couture',
    cta: 'Wedding Couture',
  },
  {
    number: '03',
    title: 'Evening Reception',
    description: 'Blush, rose-gold, and luminous evening edits suited for twilight celebrations.',
    to: '/collections/reception-edits',
    cta: 'Reception Edits',
  },
  {
    number: '04',
    title: 'Celebration & Drape',
    description: 'Handwoven-inspired sarees and festive occasion wear for family and guests.',
    to: '/collections/sarees-occasion-wear',
    cta: 'Occasion Wear',
  },
]

export default function HomePage() {
  const { brand, collections, products } = useCatalog()
  const bridalImg = generatedImages['bridal-edit-ivory']
  const craftImg = generatedImages['story-zardozi-macro']
  const brandImg = generatedImages['editorial-world-drape']

  return (
    <>
      <PageMeta
        title="Home"
        description="An independent digital concept for Prem Lehanga Studio. Explore illustrative bridal and occasion wear groupings and connect with the studio on Instagram."
      />

      {/* 01. Cinematic Luxury Hero (Phase 05) */}
      <HeroCampaign />

      {/* 02. Collection Discovery */}
      <section className="home-section home-section--ivory" id="world">
        <div className="home-section__inner">
          <div className="home-head">
            <SectionHeading
              eyebrow="The collection edit"
              title={<>An invitation<br /><em>to celebrate.</em></>}
              copy="Four illustrative groupings guiding discovery across bridal, wedding, reception, and occasion dressing."
            />
            <Link className="text-link" to="/collections">
              View all collections <ArrowUpRight size={15} />
            </Link>
          </div>
          <div className="home-collections-grid">
            {collections.map((collection) => (
              <Link
                key={collection.slug}
                to={`/collections/${collection.slug}`}
                className="home-collection-card"
              >
                <div className="home-collection-card__media">
                  <ImageAsset
                    src={collection.image}
                    alt={collection.imageAlt}
                    width={collection.width || 864}
                    height={collection.height || 1152}
                    sizes="(max-width: 480px) 92vw, (max-width: 1024px) 46vw, 23vw"
                    avifSrcSet={collection.avifSrcSet}
                    webpSrcSet={collection.webpSrcSet}
                    jpgSrcSet={collection.jpgSrcSet}
                  />
                </div>
                <div className="home-collection-card__body">
                  <div>
                    <span className="eyebrow">Edit · {collection.number}</span>
                    <h3>{collection.title}</h3>
                    <small>{collection.short}</small>
                  </div>
                  <span className="home-collection-card__arrow" aria-hidden="true">
                    <ArrowUpRight size={16} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
          <p className="editorial-note">{collectionNote}</p>
        </div>
      </section>

      {/* 03. Featured Creations — Balanced Carousel (Eliminates 4+1 orphan row) */}
      <section className="home-section home-section--parchment featured-section">
        <div className="home-section__inner">
          <div className="home-head">
            <SectionHeading
              eyebrow="Featured creations"
              title={<>A glimpse of what<br /><em>could be.</em></>}
              copy="Editorial concept previews paired with supplied studio stills. Titles and placements await studio confirmation."
            />
            <div className="home-head__meta">
              <span className="section-heading__number">
                {String(products.length).padStart(2, '0')} ILLUSTRATIVE {products.length === 1 ? 'LOOK' : 'LOOKS'}
              </span>
              <Link className="text-link" to="/collections">
                Explore the full edit <ArrowRight size={15} />
              </Link>
            </div>
          </div>
          <FeaturedCarousel products={products} />
          <div className="featured-footer-cta">
            <Link className="button button--outline-dark" to="/collections">
              Browse all collections <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* 04. Signature Bridal Editorial */}
      <section className="home-section home-section--wine">
        <div className="home-section__inner home-editorial">
          <Reveal className="home-editorial__media">
            <ImageAsset
              src={bridalImg.src}
              alt="Editorial concept portrait of a bride in an ivory and antique champagne embroidered raw-silk lehenga against a sunlit plaster backdrop."
              width={bridalImg.width}
              height={bridalImg.height}
              sizes="(max-width: 760px) 90vw, 490px"
              avifSrcSet={bridalImg.avifSrcSet}
              webpSrcSet={bridalImg.webpSrcSet}
              jpgSrcSet={bridalImg.jpgSrcSet}
            />
            <span className="home-editorial__frame" aria-hidden="true" />
          </Reveal>
          <div className="home-editorial__copy">
            <p className="eyebrow"><span className="gold-dot" /> The bridal edit</p>
            <h2>For the bride<br />who dreams<br /><em>in grandeur.</em></h2>
            <p>
              A wedding ensemble calls for proportion, stillness, and presence. Explore our illustrative bridal edit as a starting point for discovering silhouettes with the studio.
            </p>
            <Link className="button button--outline-light" to="/collections/bridal-lehengas">
              Discover bridal couture <ArrowUpRight size={15} />
            </Link>
            <p className="home-editorial__disclosure">
              Editorial concept visual · details confirmed by studio
            </p>
          </div>
        </div>
      </section>

      {/* 05. Explore by Occasion (Editorial Typographic Ledger) */}
      <section className="home-section home-section--white">
        <div className="home-section__inner">
          <div className="home-head">
            <SectionHeading
              eyebrow="Explore by occasion"
              title={<>Dressing for<br /><em>every moment.</em></>}
              copy="Navigate directly to each illustrative collection grouping matching your celebration."
            />
          </div>
          <div className="occasion-ledger">
            {occasionRoutes.map((item) => (
              <Link key={item.to} to={item.to} className="occasion-row">
                <span className="occasion-row__num">{item.number}</span>
                <h3 className="occasion-row__title">{item.title}</h3>
                <p className="occasion-row__desc">{item.description}</p>
                <span className="occasion-row__action">
                  {item.cta} <ArrowUpRight size={15} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 06. Craftsmanship & Detail (Aesthetic focus, zero fabricated manufacturing claims) */}
      <section className="home-section home-section--ivory">
        <div className="home-section__inner home-craft">
          <Reveal className="home-craft__copy">
            <p className="eyebrow"><span className="gold-dot" /> Texture & detail</p>
            <h2>Every surface<br />holds <em>a mood.</em></h2>
            <p>
              From dense metallic borders to translucent organza drapes, Indian occasion wear communicates up close. This concept leaves space for Prem Lehanga Studio’s verified garment photography and fabric specifications to shine.
            </p>
            <ul className="craft-pillars">
              <li><strong>Surface Aesthetic</strong><span>Rich textile folds & tonal contrast</span></li>
              <li><strong>Silhouette & Drape</strong><span>Balanced framing from blouse to hem</span></li>
              <li><strong>Verified Details</strong><span>Confirmed directly with the studio</span></li>
            </ul>
            <Link className="text-link" to="/our-story">
              Explore our story <ArrowUpRight size={15} />
            </Link>
          </Reveal>
          <Reveal className="home-craft__media" delay={0.08}>
            <ImageAsset
              src={craftImg.src}
              alt="Macro editorial concept detail of deep burgundy raw silk with antique champagne-gold zardozi, dabka, and ivory seed pearls."
              width={craftImg.width}
              height={craftImg.height}
              sizes="(max-width: 760px) 90vw, 490px"
              avifSrcSet={craftImg.avifSrcSet}
              webpSrcSet={craftImg.webpSrcSet}
              jpgSrcSet={craftImg.jpgSrcSet}
            />
            <span className="home-craft__caption">Editorial concept macro · not verified studio work</span>
          </Reveal>
        </div>
      </section>

      {/* 07. Curated Lookbook Preview (Real supplied reels, user-initiated playback) */}
      <section className="home-section home-section--parchment lookbook-section">
        <div className="home-section__inner">
          <div className="home-head">
            <SectionHeading
              eyebrow="The Prem edit"
              title={<>The collection,<br /><em>in motion.</em></>}
              copy="Selected studio clips ready to play at your pace — never autoplayed or preloaded."
            />
            <Link className="text-link" to="/lookbook">
              Enter the lookbook <ArrowUpRight size={15} />
            </Link>
          </div>
          <VideoGallery clips={[videoClips[0], videoClips[3], videoClips[4]]} className="video-gallery--preview" />
          <p className="editorial-note">{mediaNote}</p>
        </div>
      </section>

      {/* 08. Personal Viewing Experience */}
      <section className="home-section home-section--burgundy" id="appointment">
        <div className="home-section__inner home-viewing">
          <div className="home-viewing__intro">
            <p className="eyebrow"><span className="gold-dot" /> Private viewing</p>
            <h2>Your dream<br />ensemble <em>awaits.</em></h2>
            <p>
              Submit a private viewing request saved securely with status <strong>Pending</strong>. No slot is confirmed until the studio reviews and replies directly.
            </p>
            <ol className="viewing-steps">
              <li><span>01</span>Share your preferred date, occasion, and details</li>
              <li><span>02</span>Receive a unique booking reference and lookup token</li>
              <li><span>03</span>The studio confirms final timing via {brand.instagramHandle}</li>
            </ol>
          </div>
          <div className="home-viewing__panel">
            <EnquiryForm compact />
          </div>
        </div>
      </section>

      {/* 09. Brand Introduction */}
      <section className="home-section home-section--white">
        <div className="home-section__inner home-brand">
          <Reveal className="home-brand__media">
            <ImageAsset
              src={brandImg.src}
              alt="Editorial concept portrait of a South Asian model in a deep rose-mauve embroidered silk lehenga inside a sunlit heritage corridor."
              width={brandImg.width}
              height={brandImg.height}
              sizes="(max-width: 760px) 90vw, 440px"
              avifSrcSet={brandImg.avifSrcSet}
              webpSrcSet={brandImg.webpSrcSet}
              jpgSrcSet={brandImg.jpgSrcSet}
            />
          </Reveal>
          <div className="home-brand__copy">
            <p className="eyebrow"><span className="gold-dot" /> The world of Prem</p>
            <h2>Crafted for moments<br />that <em>last forever.</em></h2>
            <p className="home-brand__lead">
              The most meaningful occasions ask for a feeling all their own.
            </p>
            <p>
              Prem Lehanga Studio is presented here as a considered digital concept for bridal and celebratory Indian fashion. Verified brand history, artisans, and studio specifics will be introduced here once confirmed directly by the studio.
            </p>
            <Link className="button button--outline-dark" to="/our-story">
              Read our story <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* 10. Studio Journal & Contact */}
      <section className="home-section home-section--ivory">
        <div className="home-section__inner home-connect">
          <div className="connect-panel">
            <span className="connect-panel__icon" aria-hidden="true">
              <InstagramMark size={22} strokeWidth={1.3} />
            </span>
            <p className="eyebrow">The Instagram journal</p>
            <h3>Follow the <em>elegance.</em></h3>
            <span className="connect-panel__handle">{brand.instagramHandle}</span>
            <p>
              Visit the studio’s own profile for official posts, campaign updates, and direct messaging. No unverified feed is scraped or embedded here.
            </p>
            <a className="button button--outline-dark" href={brand.instagramUrl} target="_blank" rel="noreferrer">
              View on Instagram <ArrowUpRight size={15} />
            </a>
          </div>

          <div className="connect-panel">
            <span className="connect-panel__icon" aria-hidden="true">
              <MapPin size={22} strokeWidth={1.3} />
            </span>
            <p className="eyebrow">Visit by arrangement</p>
            <h3>Come closer to <em>the occasion.</em></h3>
            <p>
              {brand.studioVisitCopy} Exact location, opening hours, and appointment availability remain unverified in this preview and should be confirmed directly with the studio.
            </p>
            <Link className="button button--burgundy" to="/contact">
              Contact the studio <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
