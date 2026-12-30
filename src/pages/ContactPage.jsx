import { useMemo, useState } from 'react'
import { ArrowUpRight, ChevronDown, MapPin, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useCatalog } from '../context/CatalogContext'
import EnquiryForm from '../components/EnquiryForm'
import BookingLookup from '../components/BookingLookup'
import ContactChannels from '../components/support/ContactChannels'
import TrustSignals from '../components/support/TrustSignals'
import PageMeta from '../components/PageMeta'

export default function ContactPage() {
  const { brand, getProduct, faqItems } = useCatalog()
  const [searchParams, setSearchParams] = useSearchParams()
  const [openFaqId, setOpenFaqId] = useState(null)
  const previewFaqs = useMemo(() => faqItems.slice(0, 3), [faqItems])

  const { referencedProducts, hadInvalidSlug } = useMemo(() => {
    const single = searchParams.get('product') || ''
    const multi = searchParams.get('products') || ''
    const rawList = [
      ...(single ? [single] : []),
      ...(multi ? multi.split(',') : []),
    ].map((s) => s.trim()).filter(Boolean)
    const unique = [...new Set(rawList)]
    const valid = []
    let invalid = false
    for (const slug of unique) {
      const found = getProduct(slug)
      if (found) valid.push(found)
      else invalid = true
    }
    return { referencedProducts: valid, hadInvalidSlug: invalid }
  }, [searchParams, getProduct])

  const initialCollection = useMemo(() => {
    if (referencedProducts.length === 1) return referencedProducts[0].category
    const uniqueCats = [...new Set(referencedProducts.map((p) => p.category))]
    return uniqueCats.length === 1 ? uniqueCats[0] : ''
  }, [referencedProducts])

  const initialNote = useMemo(() => {
    if (referencedProducts.length === 0) return ''
    if (referencedProducts.length === 1) {
      const p = referencedProducts[0]
      return `I would like to enquire about ${p.title} (${p.category}, Ref: ${p.id || p.slug}).`
    }
    const lines = referencedProducts.map(
      (p, idx) => `${idx + 1}. ${p.title} (${p.category}, Ref: ${p.id || p.slug})`,
    )
    return `I would like to enquire about ${referencedProducts.length} saved designs:\n${lines.join('\n')}`
  }, [referencedProducts])

  function removeReferencedProduct(slugToRemove) {
    const nextSlugs = referencedProducts.map((p) => p.slug).filter((s) => s !== slugToRemove)
    const next = new URLSearchParams(searchParams)
    next.delete('product')
    if (nextSlugs.length === 1) {
      next.delete('products')
      next.set('product', nextSlugs[0])
    } else if (nextSlugs.length > 1) {
      next.set('products', nextSlugs.join(','))
    } else {
      next.delete('products')
    }
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="contact-page">
      <PageMeta title="Private Viewing & Studio Enquiries" description="Prepare a private viewing request and contact Prem Lehanga Studio on its verified Instagram profile." />
      <section className="contact-hero contact-hero--compact">
        <p className="eyebrow"><span className="gold-dot" /> Visit the studio</p>
        <h1>A moment<br />to <em>make yours.</em></h1>
        <p>Share a little about the occasion to submit a private viewing request, or reach out through our verified studio channel.</p>
        <div className="contact-hero__note">
          <MapPin size={16} />
          <span>
            {brand.verifiedAddress
              ? `${brand.verifiedAddress}${brand.businessHours ? ` · ${brand.businessHours}` : ''}`
              : 'Studio address and appointment hours are awaiting verification for this preview.'}
          </span>
        </div>
      </section>
      <section className="contact-content section-pad-dark">
        <div className="contact-content__form">
          <div className="contact-content__intro">
            <p className="eyebrow">Request a private viewing</p>
            <h2>Your dream<br />ensemble <em>awaits.</em></h2>
            <p>Submit a viewing request below to receive a unique booking reference. Every request starts as <strong>Pending</strong> and is not confirmed until the studio responds.</p>

            {referencedProducts.length === 1 && (
              <div className="contact-product-ref" role="status">
                <span>Preparing note for</span>{' '}
                <Link to={`/product/${referencedProducts[0].slug}`}>
                  {referencedProducts[0].title} <ArrowUpRight size={13} />
                </Link>
              </div>
            )}

            {referencedProducts.length > 1 && (
              <div className="contact-product-ref" role="status">
                <span>{referencedProducts.length} shortlisted designs included</span>
                <div className="contact-ref-list">
                  {referencedProducts.map((p) => (
                    <span key={p.slug} className="contact-ref-chip">
                      <Link to={`/product/${p.slug}`}>{p.title}</Link>
                      <button
                        type="button"
                        onClick={() => removeReferencedProduct(p.slug)}
                        aria-label={`Remove ${p.title} from enquiry`}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {hadInvalidSlug && (
              <p className="pd-disclaimer" role="status" style={{ color: 'var(--color-text-inverse-muted)', marginTop: 10 }}>
                Some referenced designs are no longer in this preview and were omitted safely.
              </p>
            )}
          </div>
          <EnquiryForm
            initialCollection={initialCollection}
            initialNote={initialNote}
            selectedProductSlugs={referencedProducts.map((p) => p.slug)}
          />
        </div>
        <aside className="contact-content__aside">
          <div className="contact-card">
            <span className="contact-card__index">01</span>
            <p className="eyebrow">Verified channels</p>
            <h3>Begin a<br /><em>conversation.</em></h3>
            <p>Only confirmed studio contact details are displayed below. Unavailable channels stay hidden until verified.</p>
            <ContactChannels variant="dark" whatsappMessage={initialNote} />
          </div>
          <div className="contact-card contact-card--secondary">
            <span className="contact-card__index">02</span>
            <p className="eyebrow">Before you visit</p>
            <h3>Clear, honest<br /><em>guidance.</em></h3>
            <p>Review how requests move from Pending to Confirmed, check lookup instructions, or read our policy drafts.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
              <Link className="text-link text-link--light" to="/appointment-policy">Appointment Policy <ArrowUpRight size={14} /></Link>
              <Link className="text-link text-link--light" to="/faq">Frequently Asked Questions <ArrowUpRight size={14} /></Link>
              <Link className="text-link text-link--light" to="/our-story">About the studio <ArrowUpRight size={14} /></Link>
            </div>
          </div>
        </aside>
      </section>
      <BookingLookup />
      <TrustSignals />
      <section className="contact-faq-preview" aria-label="Common viewing questions">
        <div className="contact-faq-preview__inner">
          <div className="contact-faq-preview__head">
            <div>
              <p className="eyebrow">Quick answers</p>
              <h2>Common <em>questions.</em></h2>
            </div>
            <Link className="button button--outline-dark" to="/faq">
              View all FAQs <ArrowUpRight size={15} />
            </Link>
          </div>
          <div className="faq-list">
            {previewFaqs.map((item) => {
              const expanded = openFaqId === item.id
              return (
                <div key={item.id} className="faq-item">
                  <button
                    type="button"
                    className="faq-trigger"
                    aria-expanded={expanded}
                    aria-controls={`contact-faq-${item.id}`}
                    onClick={() => setOpenFaqId(expanded ? null : item.id)}
                  >
                    <span className="faq-trigger__meta">
                      <span className="faq-trigger__cat">{item.category}</span>
                      <span className="faq-trigger__q">{item.question}</span>
                    </span>
                    <ChevronDown size={20} aria-hidden="true" />
                  </button>
                  {expanded && (
                    <div id={`contact-faq-${item.id}`} role="region" className="faq-panel">
                      <p>{item.answer}</p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>
      <section className="contact-bottom section-paper"><span className="eyebrow">A considered beginning</span><p>Original designs, studio availability and appointment details are best confirmed with Prem Lehanga Studio.</p><Link className="button button--outline-dark" to="/collections">Return to the collections <ArrowUpRight size={15} /></Link></section>
    </div>
  )
}
